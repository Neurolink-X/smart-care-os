-- Additive role governance and booking recovery; apply only after CI and review.
begin;
create table care_private.governance_control(singleton boolean primary key default true check(singleton),enabled boolean not null default false);
insert into care_private.governance_control values(true,false);
alter table care_private.governance_control enable row level security;
revoke all on care_private.governance_control from public,anon,authenticated;
create function care_private.governance_gate() returns void language plpgsql security invoker set search_path='' as $$
begin
 if not exists(select 1 from care_private.governance_control where enabled) then raise exception 'Governance unavailable' using errcode='55000';end if;
end$$;
revoke all on function care_private.governance_gate() from public,anon,authenticated;

-- Exact identifiers only; never return email, contact details, documents or passwords.
create function care_private.account_directory(p_role text,p_status text,p_offset integer) returns table(id uuid,role text,approval_status text,created_at timestamptz)
language plpgsql security definer set search_path='' as $$
begin
 perform care_private.require_staff(array['super_admin']);perform care_private.governance_gate();
 if p_role is not null and p_role not in ('family','caregiver','dispatcher','reviewer','admin','super_admin') then raise exception 'Invalid role';end if;
 if p_status is not null and p_status not in ('pending','approved','rejected','suspended') then raise exception 'Invalid status';end if;
 if p_offset is null or p_offset<0 or p_offset>10000 or p_offset%50<>0 then raise exception 'Invalid offset';end if;
 return query select a.id,a.role,a.approval_status,a.created_at from public.care_accounts a
 where (p_role is null or a.role=p_role) and (p_status is null or a.approval_status=p_status)
 order by a.created_at desc,a.id limit 51 offset p_offset;
end$$;
-- Only a separately recruited, verified identity without an existing role may be provisioned.
create function care_private.provision_staff(p_id uuid,p_role text,p_reviewed boolean) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid;
begin
 actor:=care_private.require_staff(array['super_admin']);perform care_private.governance_gate();
 if p_id is null or p_id=actor or p_role is null or p_role not in ('dispatcher','reviewer','admin') or p_reviewed is distinct from true then raise exception 'Invalid staff request';end if;
 if not exists(select 1 from auth.users u where u.id=p_id and u.email_confirmed_at is not null) then raise exception 'Verified identity required';end if;
 insert into public.care_accounts(id,role,active,approval_status) values(p_id,p_role,true,'approved') on conflict(id) do nothing;
 if not found then raise exception 'Existing account cannot be promoted';end if;
 insert into public.care_audit_events(actor_id,event_type,subject_id,decision) values(actor,'account_review',p_id,'staff_provisioned');
end$$;
-- No family/caregiver suspension or super-admin escalation through this endpoint.
create function care_private.staff_access(p_id uuid,p_action text,p_reviewed boolean) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid; target public.care_accounts%rowtype;
begin
 actor:=care_private.require_staff(array['super_admin']);perform care_private.governance_gate();
 if p_id is null or p_id=actor or p_action is null or p_action not in ('suspend','reinstate') or p_reviewed is distinct from true then raise exception 'Invalid staff action';end if;
 select * into target from public.care_accounts where id=p_id for update;
 if not found or target.role not in ('dispatcher','reviewer','admin') or (p_action='suspend' and target.approval_status<>'approved') or (p_action='reinstate' and target.approval_status<>'suspended') then raise exception 'Staff action unavailable';end if;
 if p_action='reinstate' and not exists(select 1 from auth.users u where u.id=p_id and u.email_confirmed_at is not null) then raise exception 'Verified identity required';end if;
 update public.care_accounts set active=p_action='reinstate',approval_status=case when p_action='reinstate' then 'approved' else 'suspended' end where id=p_id;
 insert into public.care_audit_events(actor_id,event_type,subject_id,decision) values(actor,'account_review',p_id,p_action);
end$$;
-- Operations board derives state from the locked lifecycle's own records; no fabricated availability.
create function care_private.booking_board(p_status text,p_offset integer) returns table(request_id uuid,service_id text,shift text,request_status text,created_at timestamptz,assignment_id uuid,offer_id uuid,offer_status text,lifecycle_status text,expires_at timestamptz,starts_at timestamptz,ends_at timestamptz,family_accepted boolean,caregiver_accepted boolean)
language plpgsql security definer set search_path='' as $$
begin
 perform care_private.require_staff(array['dispatcher','admin','super_admin']);perform care_private.governance_gate();
 if p_status is not null and p_status not in ('requested','screening','awaiting_confirmation','confirmed','in_progress','incident_review','completed','cancelled') then raise exception 'Invalid status';end if;
 if p_offset is null or p_offset<0 or p_offset>10000 or p_offset%50<>0 then raise exception 'Invalid offset';end if;
 return query select r.id,r.service_id,r.shift,r.status,r.created_at,a.id,o.id,o.status,o.lifecycle_status,o.expires_at,coalesce(o.starts_at,lower(a.period)),coalesce(o.ends_at,upper(a.period)),o.family_accepted_at is not null,o.caregiver_accepted_at is not null
 from public.care_requests r left join lateral(select x.* from public.care_assignments x where x.request_id=r.id order by (x.status in ('reserved','confirmed','in_progress')) desc,x.created_at desc,x.id limit 1) a on true
 left join lateral(select x.* from public.care_booking_offers x where x.assignment_id=a.id order by x.created_at desc,x.id limit 1) o on true
 where p_status is null or r.status=p_status order by (r.status='incident_review') desc,r.created_at desc,r.id limit 51 offset p_offset;
end$$;
-- Explicit release of an expired proposal or an unpublished reserved shift.
-- Lock order matches booking writers. Never release confirmed/in-progress care.
create function care_private.release_stale_booking(p_request uuid,p_reviewed boolean) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid; r public.care_requests%rowtype; a public.care_assignments%rowtype; o public.care_booking_offers%rowtype;
begin
 actor:=care_private.require_staff(array['dispatcher','admin','super_admin']);perform care_private.governance_gate();
 if p_reviewed is distinct from true then raise exception 'Review required';end if;
 select * into r from public.care_requests where id=p_request for update;
 if not found or r.status<>'awaiting_confirmation' then raise exception 'Request unavailable';end if;
 select * into a from public.care_assignments where request_id=r.id and status='reserved' for update;
 if not found then raise exception 'Reservation unavailable';end if;
 select * into o from public.care_booking_offers where assignment_id=a.id for update;
 if found then
  if o.lifecycle_status<>'proposal' or o.status not in ('offered','accepted') or o.expires_at>now() then raise exception 'Offer is not expired';end if;
  update public.care_booking_offers set status='expired' where id=o.id;
 end if;
 update public.care_assignments set status='cancelled' where id=a.id;
 update public.care_requests set status='screening' where id=r.id;
 insert into public.care_audit_events(actor_id,request_id,event_type,offer_id,decision) values(actor,r.id,'booking_cancelled',o.id,case when o.id is null then 'unpublished_reservation_released' else 'expired_offer_released' end);
end$$;
-- A family can withdraw its own unallocated request, never a confirmed visit or subscription slot.
create function care_private.withdraw_request(p_request uuid,p_reviewed boolean) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid; r public.care_requests%rowtype;
begin
 perform care_private.governance_gate();actor:=care_private.require_booking_actor();
 if p_reviewed is distinct from true or not exists(select 1 from public.care_accounts c where c.id=actor and c.active and c.role='family') then raise exception 'Access denied';end if;
 select * into r from public.care_requests where id=p_request and family_id=actor for update;
 if not found or r.status not in ('requested','screening') or r.monthly_cycle_id is not null or exists(select 1 from public.care_assignments a where a.request_id=r.id and a.status in ('reserved','confirmed','in_progress')) then raise exception 'Request unavailable';end if;
 update public.care_requests set status='cancelled' where id=r.id;
 insert into public.care_audit_events(actor_id,request_id,event_type,decision) values(actor,r.id,'booking_cancelled','family_withdrawn');
end$$;
revoke all on function care_private.account_directory(text,text,integer),care_private.provision_staff(uuid,text,boolean),care_private.staff_access(uuid,text,boolean),care_private.booking_board(text,integer),care_private.release_stale_booking(uuid,boolean),care_private.withdraw_request(uuid,boolean) from public,anon,authenticated;
grant execute on function care_private.account_directory(text,text,integer),care_private.provision_staff(uuid,text,boolean),care_private.staff_access(uuid,text,boolean),care_private.booking_board(text,integer),care_private.release_stale_booking(uuid,boolean),care_private.withdraw_request(uuid,boolean) to authenticated;
create function public.care_account_directory(p_role text,p_status text,p_offset integer) returns table(id uuid,role text,approval_status text,created_at timestamptz) language sql security invoker set search_path='' as $$select * from care_private.account_directory(p_role,p_status,p_offset)$$;
create function public.care_provision_staff(p_id uuid,p_role text,p_reviewed boolean) returns void language sql security invoker set search_path='' as $$select care_private.provision_staff(p_id,p_role,p_reviewed)$$;
create function public.care_staff_access(p_id uuid,p_action text,p_reviewed boolean) returns void language sql security invoker set search_path='' as $$select care_private.staff_access(p_id,p_action,p_reviewed)$$;
create function public.care_booking_board(p_status text,p_offset integer) returns table(request_id uuid,service_id text,shift text,request_status text,created_at timestamptz,assignment_id uuid,offer_id uuid,offer_status text,lifecycle_status text,expires_at timestamptz,starts_at timestamptz,ends_at timestamptz,family_accepted boolean,caregiver_accepted boolean) language sql security invoker set search_path='' as $$select * from care_private.booking_board(p_status,p_offset)$$;
create function public.care_release_stale_booking(p_request uuid,p_reviewed boolean) returns void language sql security invoker set search_path='' as $$select care_private.release_stale_booking(p_request,p_reviewed)$$;
create function public.care_withdraw_request(p_request uuid,p_reviewed boolean) returns void language sql security invoker set search_path='' as $$select care_private.withdraw_request(p_request,p_reviewed)$$;
revoke all on function public.care_account_directory(text,text,integer),public.care_provision_staff(uuid,text,boolean),public.care_staff_access(uuid,text,boolean),public.care_booking_board(text,integer),public.care_release_stale_booking(uuid,boolean),public.care_withdraw_request(uuid,boolean) from public,anon,authenticated;
grant execute on function public.care_account_directory(text,text,integer),public.care_provision_staff(uuid,text,boolean),public.care_staff_access(uuid,text,boolean),public.care_booking_board(text,integer),public.care_release_stale_booking(uuid,boolean),public.care_withdraw_request(uuid,boolean) to authenticated;

-- A reviewed incident may close the care assignment only after safe handover.
-- Closing is NOT a normal completion, settlement, refund or automatic replacement.
create function care_private.close_incident(p_request uuid,p_handover boolean,p_reviewed boolean) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid; r public.care_requests%rowtype; a public.care_assignments%rowtype; o public.care_booking_offers%rowtype;
begin
 actor:=care_private.require_staff(array['super_admin']);perform care_private.governance_gate();
 if p_handover is distinct from true or p_reviewed is distinct from true then raise exception 'Safety review required';end if;
 if not exists(select 1 from care_private.lifecycle_control where enabled) then raise exception 'Lifecycle unavailable';end if;
 select * into r from public.care_requests where id=p_request for update;
 if not found or r.status<>'incident_review' then raise exception 'Incident unavailable';end if;
 select * into a from public.care_assignments where request_id=r.id and status='in_progress' for update;
 if not found then raise exception 'Assignment unavailable';end if;
 select * into o from public.care_booking_offers where assignment_id=a.id for update;
 if not found or o.lifecycle_status<>'incident_review' then raise exception 'Incident unavailable';end if;
 update public.care_booking_offers set lifecycle_status='cancelled',status='cancelled' where id=o.id;
 update public.care_assignments set status='cancelled' where id=a.id;
 update public.care_requests set status='cancelled' where id=r.id;
 insert into public.care_audit_events(actor_id,request_id,event_type,offer_id,decision) values(actor,r.id,'incident_resolved',o.id,'reviewed_safe_handover');
end$$;
revoke all on function care_private.close_incident(uuid,boolean,boolean) from public,anon,authenticated;
grant execute on function care_private.close_incident(uuid,boolean,boolean) to authenticated;
create function public.care_close_incident(p_request uuid,p_handover boolean,p_reviewed boolean) returns void language sql security invoker set search_path='' as $$select care_private.close_incident(p_request,p_handover,p_reviewed)$$;
revoke all on function public.care_close_incident(uuid,boolean,boolean) from public,anon,authenticated;
grant execute on function public.care_close_incident(uuid,boolean,boolean) to authenticated;

commit;
