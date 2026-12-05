-- Unapplied. Dedicated staging after 001-013. No auto-settlement or unattended handover.
begin;
create table care_private.attendance_control(singleton boolean primary key default true check(singleton),enabled boolean not null default false);
insert into care_private.attendance_control values(true,false);
alter table care_private.attendance_control enable row level security;
revoke all on care_private.attendance_control from public,anon,authenticated;
create table care_private.attendance_events(
 offer_id uuid not null references public.care_booking_offers(id),actor_id uuid not null references public.care_accounts(id),
 phase text not null check(phase in ('arrival','departure')),recorded_at timestamptz not null default clock_timestamp(),
 primary key(offer_id,actor_id,phase)
);
alter table care_private.attendance_events enable row level security;
revoke all on care_private.attendance_events from public,anon,authenticated;
create table care_private.replacement_requests(
 offer_id uuid primary key references public.care_booking_offers(id),requested_by uuid not null references public.care_accounts(id),
 reason text not null check(reason in ('caregiver_unavailable','family_request','schedule_conflict','safety_concern')),
 status text not null default 'requested' check(status in ('requested','released','withdrawn')),created_at timestamptz not null default now(),
 reviewed_by uuid references public.care_accounts(id),reviewed_at timestamptz
);
alter table care_private.replacement_requests enable row level security;
revoke all on care_private.replacement_requests from public,anon,authenticated;
create function care_private.attendance_gate() returns void language plpgsql security invoker set search_path='' as $$begin
 if not exists(select 1 from care_private.attendance_control where enabled) or not exists(select 1 from care_private.lifecycle_control where enabled) then raise exception 'Attendance unavailable';end if;
end$$;
revoke all on function care_private.attendance_gate() from public,anon,authenticated;
create function care_private.attest_attendance(p_offer uuid,p_phase text) returns void language plpgsql security definer set search_path='' as $$
declare actor uuid; o public.care_booking_offers%rowtype; r public.care_requests%rowtype; a public.care_assignments%rowtype;
begin
 perform care_private.attendance_gate();actor:=care_private.require_booking_actor();
 if p_phase is null or p_phase not in ('arrival','departure') then raise exception 'Invalid attendance phase';end if;
 select * into o from public.care_booking_offers where id=p_offer;
 if not found or actor not in (o.family_id,o.caregiver_id) then raise exception 'Access denied';end if;
 if not exists(select 1 from public.care_accounts c where c.id=actor and c.active and c.role=case when actor=o.family_id then 'family' else 'caregiver' end) then raise exception 'Access denied';end if;
 select * into r from public.care_requests where id=o.request_id for update;
 select * into a from public.care_assignments where id=o.assignment_id for update;
 select * into o from public.care_booking_offers where id=p_offer for update;
 if exists(select 1 from care_private.attendance_events e where e.offer_id=o.id and e.actor_id=actor and e.phase=p_phase) then return;end if;
 if p_phase='arrival' then
  if r.status<>'confirmed' or a.status<>'confirmed' or o.lifecycle_status<>'confirmed' or now()<o.starts_at-interval '15 minutes' or now()>=o.ends_at or exists(select 1 from care_private.replacement_requests x where x.offer_id=o.id and x.status='requested') then raise exception 'Arrival unavailable';end if;
 elsif r.status<>'in_progress' or a.status<>'in_progress' or o.lifecycle_status<>'in_progress' or now()<o.ends_at or now()>o.ends_at+interval '24 hours' then raise exception 'Departure unavailable';end if;
 insert into care_private.attendance_events(offer_id,actor_id,phase) values(o.id,actor,p_phase) on conflict do nothing;
end$$;
create function care_private.ask_replacement(p_offer uuid,p_reason text) returns void language plpgsql security definer set search_path='' as $$
declare actor uuid; o public.care_booking_offers%rowtype; r public.care_requests%rowtype; a public.care_assignments%rowtype;
begin
 perform care_private.attendance_gate();actor:=care_private.require_booking_actor();
 if p_reason is null or p_reason not in ('caregiver_unavailable','family_request','schedule_conflict','safety_concern') then raise exception 'Invalid reason';end if;
 select * into o from public.care_booking_offers where id=p_offer;
 if not found or actor not in (o.family_id,o.caregiver_id) then raise exception 'Access denied';end if;
 if not exists(select 1 from public.care_accounts c where c.id=actor and c.active and c.role=case when actor=o.family_id then 'family' else 'caregiver' end) then raise exception 'Access denied';end if;
 select * into r from public.care_requests where id=o.request_id for update;
 select * into a from public.care_assignments where id=o.assignment_id for update;
 select * into o from public.care_booking_offers where id=p_offer for update;
 if r.status<>'confirmed' or a.status<>'confirmed' or o.lifecycle_status<>'confirmed' or now()>=o.starts_at or exists(select 1 from care_private.attendance_events e where e.offer_id=o.id) then raise exception 'Coordinate with staff for safe handover';end if;
 insert into care_private.replacement_requests(offer_id,requested_by,reason) values(o.id,actor,p_reason) on conflict do nothing;
end$$;
create function care_private.release_confirmed_replacement(p_offer uuid,p_reviewed boolean) returns void language plpgsql security definer set search_path='' as $$
declare actor uuid; o public.care_booking_offers%rowtype; r public.care_requests%rowtype; a public.care_assignments%rowtype; x care_private.replacement_requests%rowtype;
begin
 actor:=care_private.require_staff(array['dispatcher','admin','super_admin']);perform care_private.attendance_gate();
 if p_reviewed is distinct from true then raise exception 'Review required';end if;
 select * into o from public.care_booking_offers where id=p_offer;
 if not found then raise exception 'Offer unavailable';end if;
 select * into r from public.care_requests where id=o.request_id for update;
 select * into a from public.care_assignments where id=o.assignment_id for update;
 select * into o from public.care_booking_offers where id=p_offer for update;
 select * into x from care_private.replacement_requests where offer_id=o.id for update;
 if not found or x.status<>'requested' or r.status<>'confirmed' or a.status<>'confirmed' or o.lifecycle_status<>'confirmed' or now()>=o.starts_at or exists(select 1 from care_private.attendance_events e where e.offer_id=o.id) then raise exception 'Replacement unavailable';end if;
 -- Never release in-progress care. A fresh offer must be accepted by both participants.
 update public.care_booking_offers set status='cancelled',lifecycle_status='cancelled' where id=o.id;
 update public.care_assignments set status='cancelled' where id=a.id;
 update public.care_requests set status='screening' where id=r.id;
 update care_private.replacement_requests set status='released',reviewed_by=actor,reviewed_at=now() where offer_id=o.id;
 insert into public.care_audit_events(actor_id,request_id,event_type,offer_id,decision) values(actor,r.id,'booking_cancelled',o.id,'confirmed_replacement');
 insert into public.care_notifications(owner_id,kind,dedupe_key) values(o.family_id,'request_update',gen_random_uuid()),(o.caregiver_id,'request_update',gen_random_uuid());
end$$;
create function care_private.shift_board(p_staff boolean) returns table(offer_id uuid,request_id uuid,service_id text,starts_at timestamptz,ends_at timestamptz,lifecycle_status text,arrival_count bigint,departure_count bigint,my_arrival boolean,my_departure boolean,replacement_status text) language plpgsql security definer set search_path='' as $$
declare actor uuid;
begin
 if p_staff is true then actor:=care_private.require_staff(array['dispatcher','admin','super_admin']);else actor:=care_private.require_booking_actor();end if;
 return query select o.id,case when p_staff is true then o.request_id else null end,o.service_id,o.starts_at,o.ends_at,o.lifecycle_status,
 (select count(*) from care_private.attendance_events e where e.offer_id=o.id and e.phase='arrival'),
 (select count(*) from care_private.attendance_events e where e.offer_id=o.id and e.phase='departure'),
 exists(select 1 from care_private.attendance_events e where e.offer_id=o.id and e.actor_id=actor and e.phase='arrival'),
 exists(select 1 from care_private.attendance_events e where e.offer_id=o.id and e.actor_id=actor and e.phase='departure'),x.status
 from public.care_booking_offers o left join care_private.replacement_requests x on x.offer_id=o.id
 where (p_staff is true or actor in (o.family_id,o.caregiver_id)) and o.lifecycle_status in ('confirmed','in_progress','incident_review','completed')
 and o.ends_at>=now()-interval '7 days' order by o.starts_at limit 100;
end$$;
create or replace function care_private.advance_booking(p_request uuid,p_action text,p_attested boolean) returns text
 language plpgsql security definer set search_path='' as $$
declare actor uuid; req public.care_requests%rowtype; a public.care_assignments%rowtype; o public.care_booking_offers%rowtype; target text; audit_type text;
begin
 actor:=care_private.require_staff(array['dispatcher','admin','super_admin']);
 if not exists(select 1 from care_private.lifecycle_control where enabled) or p_attested is distinct from true then raise exception 'Lifecycle unavailable';end if;
 select * into req from public.care_requests where id=p_request for update;
 if not found then raise exception 'Request unavailable';end if;
 select * into a from public.care_assignments where request_id=req.id and status in ('reserved','confirmed','in_progress') for update;
 if not found then raise exception 'Assignment unavailable';end if;
 select * into o from public.care_booking_offers where assignment_id=a.id for update;
 if not found then raise exception 'Offer unavailable';end if;
 if p_action='check_in' and exists(select 1 from care_private.replacement_requests x where x.offer_id=o.id and x.status='requested') then raise exception 'Replacement review required';end if;
 if p_action in ('check_in','complete') then
  if not exists(select 1 from care_private.attendance_control where enabled) then raise exception 'Attendance unavailable';end if;
  if (select count(*) from care_private.attendance_events e where e.offer_id=o.id and e.phase=case when p_action='check_in' then 'arrival' else 'departure' end and e.actor_id in (o.family_id,o.caregiver_id))<>2 then raise exception 'Both attendance confirmations required';end if;
 end if;
 if p_action in ('confirm','check_in') then
  if not exists(select 1 from public.care_accounts c where c.id=o.caregiver_id and c.active and c.role='caregiver') or not exists(select 1 from public.care_accounts f where f.id=o.family_id and f.active and f.role='family') then raise exception 'Account unavailable';end if;
  if not exists(select 1 from public.caregiver_applications v where v.caregiver_id=o.caregiver_id and v.service_id=o.service_id and v.status='approved' and v.identity_verified and v.background_verified and v.safeguarding_verified and v.credential_verified and v.references_verified and v.documents_reviewed and v.verification_expires_at>o.ends_at and (o.service_id not in ('home-nursing','physiotherapy') or (v.license_verified and v.license_expires_at>o.ends_at))) then raise exception 'Verification unavailable';end if;
  if not exists(select 1 from public.care_availability v where v.caregiver_id=o.caregiver_id and v.postal_code=req.postal_code and v.starts_at<=o.starts_at and v.ends_at>=o.ends_at) or (req.service_id='baby-care' and not req.guardian_consent) then raise exception 'Care conditions unavailable';end if;
 end if;
 if p_action='confirm' and req.status='awaiting_confirmation' and a.status='reserved' and o.status='accepted' and o.lifecycle_status='proposal' and o.family_accepted_at is not null and o.caregiver_accepted_at is not null and o.rate_card_id is not null and o.expires_at>now() then
  target:='confirmed';audit_type:='booking_confirmed';
 elsif p_action='check_in' and req.status='confirmed' and a.status='confirmed' and o.lifecycle_status='confirmed' and now()>=o.starts_at-interval '15 minutes' and now()<o.ends_at then
  target:='in_progress';audit_type:='booking_confirmed';
 elsif p_action='complete' and req.status='in_progress' and a.status='in_progress' and o.lifecycle_status='in_progress' and now()>=o.ends_at then
  target:='completed';audit_type:='booking_confirmed';
 elsif p_action='cancel' and req.status in ('awaiting_confirmation','confirmed') and a.status in ('reserved','confirmed') and now()<o.starts_at then
  target:='cancelled';audit_type:='booking_cancelled';
 elsif p_action='incident' and req.status='in_progress' and a.status='in_progress' and o.lifecycle_status='in_progress' then
  target:='incident_review';audit_type:='incident_opened';
 else raise exception 'Invalid lifecycle transition';end if;
 update public.care_requests set status=target where id=req.id;
 if target<>'incident_review' then update public.care_assignments set status=target where id=a.id;end if;
 update public.care_booking_offers set lifecycle_status=target,status=case when target='cancelled' then 'cancelled' else status end,checked_in_at=case when target='in_progress' then now() else checked_in_at end,completed_at=case when target='completed' then now() else completed_at end where id=o.id;
 insert into public.care_audit_events(actor_id,request_id,event_type,offer_id,decision) values(actor,req.id,audit_type,o.id,p_action);
 return target;
end $$;

revoke all on function care_private.attest_attendance(uuid,text),care_private.ask_replacement(uuid,text),care_private.release_confirmed_replacement(uuid,boolean),care_private.shift_board(boolean) from public,anon,authenticated;
grant execute on function care_private.attest_attendance(uuid,text),care_private.ask_replacement(uuid,text),care_private.release_confirmed_replacement(uuid,boolean),care_private.shift_board(boolean) to authenticated;
create function public.care_attest_attendance(p_offer uuid,p_phase text) returns void language sql security invoker set search_path='' as $$select care_private.attest_attendance(p_offer,p_phase)$$;
create function public.care_ask_replacement(p_offer uuid,p_reason text) returns void language sql security invoker set search_path='' as $$select care_private.ask_replacement(p_offer,p_reason)$$;
create function public.care_release_confirmed_replacement(p_offer uuid,p_reviewed boolean) returns void language sql security invoker set search_path='' as $$select care_private.release_confirmed_replacement(p_offer,p_reviewed)$$;
create function public.care_shift_board(p_staff boolean) returns table(offer_id uuid,request_id uuid,service_id text,starts_at timestamptz,ends_at timestamptz,lifecycle_status text,arrival_count bigint,departure_count bigint,my_arrival boolean,my_departure boolean,replacement_status text) language sql security invoker set search_path='' as $$select * from care_private.shift_board(p_staff)$$;
revoke all on function public.care_attest_attendance(uuid,text),public.care_ask_replacement(uuid,text),public.care_release_confirmed_replacement(uuid,boolean),public.care_shift_board(boolean) from public,anon,authenticated;
grant execute on function public.care_attest_attendance(uuid,text),public.care_ask_replacement(uuid,text),public.care_release_confirmed_replacement(uuid,boolean),public.care_shift_board(boolean) to authenticated;
commit;
