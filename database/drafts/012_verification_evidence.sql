-- Review-only. Apply to isolated staging after 001-011. All gates default off.
begin;
create table care_private.evidence_control(singleton boolean primary key default true check(singleton),enabled boolean not null default false);
insert into care_private.evidence_control values(true,false);
alter table care_private.evidence_control enable row level security;
revoke all on care_private.evidence_control from public,anon,authenticated;
create table care_private.caregiver_evidence(
 id uuid primary key default gen_random_uuid(),caregiver_id uuid not null,service_id text not null,
 kind text not null check(kind in ('identity','background','references','safeguarding','qualification','license')),
 mime text not null check(mime in ('application/pdf','image/jpeg','image/png')),
 status text not null default 'reserved' check(status in ('reserved','quarantined','clean','accepted','rejected')),
 created_at timestamptz not null default now(),reviewed_by uuid references public.care_accounts(id),
 reviewed_at timestamptz,scan_at timestamptz,
 foreign key(caregiver_id,service_id) references public.caregiver_applications(caregiver_id,service_id),
 check(status not in ('clean','accepted') or scan_at is not null),
 check(status<>'accepted' or (reviewed_by is not null and reviewed_at is not null))
);
alter table care_private.caregiver_evidence enable row level security;
revoke all on care_private.caregiver_evidence from public,anon,authenticated;
create unique index one_current_evidence on care_private.caregiver_evidence(caregiver_id,service_id,kind) where status<>'rejected';
-- Provision this exact PRIVATE bucket with Storage API before testing:
-- care-evidence, max file size 768 KiB, MIME types application/pdf,image/jpeg,image/png.
create function care_private.evidence_gate() returns void language plpgsql security invoker set search_path='' as $$begin
 if not exists(select 1 from care_private.evidence_control where enabled) then raise exception 'Evidence intake unavailable';end if;
end$$;
revoke all on function care_private.evidence_gate() from public,anon,authenticated;
create function care_private.reserve_evidence(p_service text,p_kind text,p_mime text) returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid; app public.caregiver_applications%rowtype; result uuid;
begin
 perform care_private.evidence_gate();actor:=care_private.require_booking_actor();
 if not exists(select 1 from public.care_accounts a where a.id=actor and a.active and a.role='caregiver') then raise exception 'Access denied';end if;
 select * into app from public.caregiver_applications where caregiver_id=actor and service_id=p_service for update;
 if not found or app.status not in ('pending','under_review') then raise exception 'Application unavailable';end if;
 if (select count(*) from care_private.caregiver_evidence e where e.caregiver_id=actor and e.service_id=p_service)>=24 then raise exception 'Evidence limit reached';end if;
 insert into care_private.caregiver_evidence(caregiver_id,service_id,kind,mime) values(actor,p_service,p_kind,p_mime) returning id into result;return result;
end$$;
-- RLS checks exact reserved object, current role, verified session and gate.
create function care_private.evidence_storage_allowed(p_name text,p_read boolean) returns boolean language plpgsql security definer set search_path='' as $$
declare actor uuid; e care_private.caregiver_evidence%rowtype;
begin
 if not exists(select 1 from care_private.evidence_control where enabled) then return false;end if;
 actor:=care_private.require_booking_actor();
 select * into e from care_private.caregiver_evidence x where x.caregiver_id::text||'/'||x.id::text=p_name;
 if not found then return false;end if;
 if p_read then
  return e.status in ('clean','accepted') and coalesce(auth.jwt()->>'aal','')='aal2' and exists(select 1 from public.care_accounts a where a.id=actor and a.active and a.role in ('reviewer','admin','super_admin'));
 end if;
 return e.caregiver_id=actor and e.status='reserved' and e.created_at>now()-interval '15 minutes'
 and exists(select 1 from public.care_accounts a where a.id=actor and a.active and a.role='caregiver')
 and exists(select 1 from public.caregiver_applications a where a.caregiver_id=actor and a.service_id=e.service_id and a.status in ('pending','under_review'));
end$$;
revoke all on function care_private.evidence_storage_allowed(text,boolean) from public,anon,authenticated;
grant execute on function care_private.evidence_storage_allowed(text,boolean) to authenticated;
create policy care_evidence_insert on storage.objects for insert to authenticated with check(bucket_id='care-evidence' and care_private.evidence_storage_allowed(name,false));
create policy care_evidence_read on storage.objects for select to authenticated using(bucket_id='care-evidence' and care_private.evidence_storage_allowed(name,true));
create function care_private.submit_evidence(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
declare actor uuid; e care_private.caregiver_evidence%rowtype;
begin
 perform care_private.evidence_gate();actor:=care_private.require_booking_actor();
 select * into e from care_private.caregiver_evidence where id=p_id and caregiver_id=actor for update;
 if not found or e.status<>'reserved' then raise exception 'Evidence unavailable';end if;
 if not exists(select 1 from storage.objects o where o.bucket_id='care-evidence' and o.name=actor::text||'/'||p_id::text) then raise exception 'Upload incomplete';end if;
 update care_private.caregiver_evidence set status='quarantined' where id=p_id;
end$$;
-- The scanner must be an independently authenticated trusted worker; never expose its key.
-- No scanner configured: all uploaded files remain quarantined and approval is blocked.
create function public.care_scan_evidence(p_id uuid,p_clean boolean) returns void language plpgsql security invoker set search_path='' as $$
begin
 if p_clean is null then raise exception 'Scan result required';end if;
 update care_private.caregiver_evidence e set status=case when p_clean then 'clean' else 'rejected' end,scan_at=now()
 where e.id=p_id and e.status='quarantined' and exists(select 1 from storage.objects o where o.bucket_id='care-evidence' and o.name=e.caregiver_id::text||'/'||e.id::text);
 if not found then raise exception 'Evidence unavailable';end if;
end$$;
grant usage on schema care_private to service_role;
grant select,update on care_private.caregiver_evidence to service_role;
revoke all on function public.care_scan_evidence(uuid,boolean) from public,anon,authenticated;
grant execute on function public.care_scan_evidence(uuid,boolean) to service_role;
create function care_private.evidence_list(p_staff boolean) returns table(id uuid,caregiver_id uuid,service_id text,kind text,status text,created_at timestamptz) language plpgsql security definer set search_path='' as $$
declare actor uuid;
begin
 if p_staff is true then actor:=care_private.require_staff(array['reviewer','admin','super_admin']);else actor:=care_private.require_booking_actor();end if;
 return query select e.id,e.caregiver_id,e.service_id,e.kind,e.status,e.created_at from care_private.caregiver_evidence e where p_staff is true or e.caregiver_id=actor order by e.created_at desc limit 100;
end$$;
create function care_private.review_evidence(p_id uuid,p_decision text) returns void language plpgsql security definer set search_path='' as $$
declare actor uuid; e care_private.caregiver_evidence%rowtype;
begin
 perform care_private.evidence_gate();actor:=care_private.require_staff(array['reviewer','admin','super_admin']);
 if p_decision is null or p_decision not in ('accepted','rejected') then raise exception 'Invalid decision';end if;
 select * into e from care_private.caregiver_evidence where id=p_id for update;
 if not found or e.status<>'clean' or e.caregiver_id=actor then raise exception 'Evidence unavailable';end if;
 update care_private.caregiver_evidence set status=p_decision,reviewed_by=actor,reviewed_at=now() where id=e.id;
 insert into public.care_audit_events(actor_id,event_type,subject_id,subject_service,decision) values(actor,'verification_review',e.id,e.service_id,p_decision);
 insert into public.care_notifications(owner_id,kind,dedupe_key) values(e.caregiver_id,'application_update',gen_random_uuid());
end$$;
-- Approval cannot rely only on checked boxes; require scanned and independently reviewed evidence.
create function care_private.require_evidence_for_approval() returns trigger language plpgsql security definer set search_path='' as $$
declare required_kind text;
begin
 if new.status='approved' and old.status<>'approved' then
  perform care_private.evidence_gate();
  foreach required_kind in array array['identity','background','references','safeguarding','qualification'] loop
   if not exists(select 1 from care_private.caregiver_evidence e where e.caregiver_id=new.caregiver_id and e.service_id=new.service_id and e.kind=required_kind and e.status='accepted') then raise exception 'Evidence incomplete';end if;
  end loop;
  if new.service_id in ('home-nursing','physiotherapy') and not exists(select 1 from care_private.caregiver_evidence e where e.caregiver_id=new.caregiver_id and e.service_id=new.service_id and e.kind='license' and e.status='accepted') then raise exception 'License evidence incomplete';end if;
 end if;
 return new;
end$$;
revoke all on function care_private.require_evidence_for_approval() from public,anon,authenticated;
create trigger require_reviewed_evidence before update of status on public.caregiver_applications for each row execute function care_private.require_evidence_for_approval();
create function care_private.credential_queue() returns table(caregiver_id uuid,service_id text,status text,verification_expires_at timestamptz,license_expires_at timestamptz,active_assignments bigint) language plpgsql security definer set search_path='' as $$
begin
 perform care_private.require_staff(array['reviewer','admin','super_admin']);
 return query select a.caregiver_id,a.service_id,a.status,a.verification_expires_at,a.license_expires_at,(select count(*) from public.care_assignments x where x.caregiver_id=a.caregiver_id and x.service_id=a.service_id and x.status in ('reserved','confirmed','in_progress')) from public.caregiver_applications a where a.status in ('approved','revoked') order by least(a.verification_expires_at,coalesce(a.license_expires_at,a.verification_expires_at)) nulls first limit 100;
end$$;
create function care_private.revoke_credential(p_caregiver uuid,p_service text,p_reason text) returns void language plpgsql security definer set search_path='' as $$
declare actor uuid;
begin
 actor:=care_private.require_staff(array['super_admin']);
 if p_reason is null or p_reason not in ('expired','verification_failed','safety_concern','professional_restriction') then raise exception 'Invalid reason';end if;
 update public.caregiver_applications set status='revoked' where caregiver_id=p_caregiver and service_id=p_service and status='approved';
 if not found then raise exception 'Credential unavailable';end if;
 insert into public.care_audit_events(actor_id,event_type,subject_id,subject_service,decision) values(actor,'verification_review',p_caregiver,p_service,p_reason);
 insert into public.care_notifications(owner_id,kind,dedupe_key) values(p_caregiver,'application_update',gen_random_uuid());
 -- Preserve ongoing/confirmed care for explicit supervised handover; existing eligibility checks block new allocations and check-ins.
end$$;
create function care_private.requeue_invalid_reservation(p_request uuid) returns void language plpgsql security definer set search_path='' as $$
declare actor uuid; r public.care_requests%rowtype; a public.care_assignments%rowtype;
begin
 actor:=care_private.require_staff(array['dispatcher','admin','super_admin']);
 select * into r from public.care_requests where id=p_request for update;
 if not found or r.status<>'awaiting_confirmation' then raise exception 'Request unavailable';end if;
 select * into a from public.care_assignments where request_id=r.id and status='reserved' for update;
 if not found then raise exception 'Reservation unavailable';end if;
 if exists(select 1 from public.caregiver_applications v join public.care_accounts c on c.id=v.caregiver_id where v.caregiver_id=a.caregiver_id and v.service_id=a.service_id and c.active and v.status='approved' and v.verification_expires_at>upper(a.period) and (v.service_id not in ('home-nursing','physiotherapy') or (v.license_verified and v.license_expires_at>upper(a.period)))) then raise exception 'Reservation still eligible';end if;
 update public.care_booking_offers set status='cancelled',lifecycle_status='cancelled' where assignment_id=a.id and lifecycle_status='proposal';
 update public.care_assignments set status='cancelled' where id=a.id;
 update public.care_requests set status='screening' where id=r.id;
 insert into public.care_audit_events(actor_id,request_id,event_type,subject_id,decision) values(actor,r.id,'booking_cancelled',a.caregiver_id,'credential_replacement');
 insert into public.care_notifications(owner_id,kind,dedupe_key) values(r.family_id,'request_update',gen_random_uuid()),(a.caregiver_id,'request_update',gen_random_uuid());
end$$;
revoke all on function care_private.reserve_evidence(text,text,text),care_private.submit_evidence(uuid),care_private.evidence_list(boolean),care_private.review_evidence(uuid,text),care_private.credential_queue(),care_private.revoke_credential(uuid,text,text),care_private.requeue_invalid_reservation(uuid) from public,anon,authenticated;
grant execute on function care_private.reserve_evidence(text,text,text),care_private.submit_evidence(uuid),care_private.evidence_list(boolean),care_private.review_evidence(uuid,text),care_private.credential_queue(),care_private.revoke_credential(uuid,text,text),care_private.requeue_invalid_reservation(uuid) to authenticated;
create function public.care_reserve_evidence(p_service text,p_kind text,p_mime text) returns uuid language sql security invoker set search_path='' as $$select care_private.reserve_evidence(p_service,p_kind,p_mime)$$;
create function public.care_submit_evidence(p_id uuid) returns void language sql security invoker set search_path='' as $$select care_private.submit_evidence(p_id)$$;
create function public.care_evidence_list(p_staff boolean) returns table(id uuid,caregiver_id uuid,service_id text,kind text,status text,created_at timestamptz) language sql security invoker set search_path='' as $$select * from care_private.evidence_list(p_staff)$$;
create function public.care_review_evidence(p_id uuid,p_decision text) returns void language sql security invoker set search_path='' as $$select care_private.review_evidence(p_id,p_decision)$$;
create function public.care_credential_queue() returns table(caregiver_id uuid,service_id text,status text,verification_expires_at timestamptz,license_expires_at timestamptz,active_assignments bigint) language sql security invoker set search_path='' as $$select * from care_private.credential_queue()$$;
create function public.care_revoke_credential(p_caregiver uuid,p_service text,p_reason text) returns void language sql security invoker set search_path='' as $$select care_private.revoke_credential(p_caregiver,p_service,p_reason)$$;
create function public.care_requeue_invalid_reservation(p_request uuid) returns void language sql security invoker set search_path='' as $$select care_private.requeue_invalid_reservation(p_request)$$;
revoke all on function public.care_reserve_evidence(text,text,text),public.care_submit_evidence(uuid),public.care_evidence_list(boolean),public.care_review_evidence(uuid,text),public.care_credential_queue(),public.care_revoke_credential(uuid,text,text),public.care_requeue_invalid_reservation(uuid) from public,anon,authenticated;
grant execute on function public.care_reserve_evidence(text,text,text),public.care_submit_evidence(uuid),public.care_evidence_list(boolean),public.care_review_evidence(uuid,text),public.care_credential_queue(),public.care_revoke_credential(uuid,text,text),public.care_requeue_invalid_reservation(uuid) to authenticated;
commit;
