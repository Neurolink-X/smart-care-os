-- Review-only. Dedicated staging after 001-012. No recurring charge or auto-approval.
begin;
alter table public.caregiver_applications add column renewal_generation integer not null default 0 check(renewal_generation>=0);
alter table care_private.caregiver_evidence add column generation integer not null default 0 check(generation>=0);
alter table care_private.caregiver_evidence drop constraint caregiver_evidence_status_check;
alter table care_private.caregiver_evidence add constraint caregiver_evidence_status_check check(status in ('reserved','quarantined','clean','accepted','rejected','superseded'));
drop index care_private.one_current_evidence;
create unique index one_current_evidence on care_private.caregiver_evidence(caregiver_id,service_id,kind) where status not in ('rejected','superseded');
create or replace function care_private.reserve_evidence(p_service text,p_kind text,p_mime text) returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid; app public.caregiver_applications%rowtype; result uuid;
begin
 perform care_private.evidence_gate();actor:=care_private.require_booking_actor();
 if not exists(select 1 from public.care_accounts a where a.id=actor and a.active and a.role='caregiver') then raise exception 'Access denied';end if;
 select * into app from public.caregiver_applications where caregiver_id=actor and service_id=p_service for update;
 if not found or app.status not in ('pending','under_review') then raise exception 'Application unavailable';end if;
 if (select count(*) from care_private.caregiver_evidence e where e.caregiver_id=actor and e.service_id=p_service and e.generation=app.renewal_generation)>=24 then raise exception 'Evidence limit reached';end if;
 insert into care_private.caregiver_evidence(caregiver_id,service_id,kind,mime,generation) values(actor,p_service,p_kind,p_mime,app.renewal_generation) returning id into result;return result;
end$$;

create function care_private.begin_credential_renewal(p_service text) returns void language plpgsql security definer set search_path='' as $$
declare actor uuid; app public.caregiver_applications%rowtype;
begin
 perform care_private.evidence_gate();actor:=care_private.require_booking_actor();
 if not exists(select 1 from public.care_accounts a where a.id=actor and a.active and a.role='caregiver') then raise exception 'Access denied';end if;
 select * into app from public.caregiver_applications where caregiver_id=actor and service_id=p_service for update;
 if not found or app.status<>'approved' or least(app.verification_expires_at,coalesce(app.license_expires_at,app.verification_expires_at))>now()+interval '30 days' then raise exception 'Renewal unavailable';end if;
 if exists(select 1 from public.care_assignments a where a.caregiver_id=actor and a.service_id=p_service and a.status in ('reserved','confirmed','in_progress')) then raise exception 'Coordinate existing care with staff first';end if;
 update care_private.caregiver_evidence set status='superseded' where caregiver_id=actor and service_id=p_service and status<>'superseded';
 update public.caregiver_applications set status='pending',renewal_generation=renewal_generation+1,identity_verified=false,background_verified=false,safeguarding_verified=false,credential_verified=false,references_verified=false,documents_reviewed=false,license_verified=false,verification_expires_at=null,license_expires_at=null,reviewer_id=null,reviewed_at=null where caregiver_id=actor and service_id=p_service;
 insert into public.care_audit_events(actor_id,event_type,subject_id,subject_service,decision) values(actor,'verification_review',actor,p_service,'renewal_started');
 insert into public.care_notifications(owner_id,kind,dedupe_key) values(actor,'application_update',gen_random_uuid());
end$$;
revoke all on function care_private.begin_credential_renewal(text) from public,anon,authenticated;
grant execute on function care_private.begin_credential_renewal(text) to authenticated;
create function public.care_begin_credential_renewal(p_service text) returns void language sql security invoker set search_path='' as $$select care_private.begin_credential_renewal(p_service)$$;
revoke all on function public.care_begin_credential_renewal(text) from public,anon,authenticated;
grant execute on function public.care_begin_credential_renewal(text) to authenticated;
alter table public.care_notifications add column read_at timestamptz;
grant select(read_at) on public.care_notifications to authenticated;
alter table public.care_notifications drop constraint care_notifications_kind_check;
alter table public.care_notifications add constraint care_notifications_kind_check check(kind in ('request_update','application_update','plan_update','support_update','credential_reminder','subscription_reminder'));
create index notifications_owner_recent on public.care_notifications(owner_id,created_at desc);
create function care_private.mark_notice_read(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
declare actor uuid;
begin
 actor:=care_private.require_booking_actor();
 update public.care_notifications set read_at=coalesce(read_at,now()) where owner_id=actor and id=p_id;
 if not found then raise exception 'Notice unavailable';end if;
end$$;
revoke all on function care_private.mark_notice_read(uuid) from public,anon,authenticated;
grant execute on function care_private.mark_notice_read(uuid) to authenticated;
create function public.care_mark_notice_read(p_id uuid) returns void language sql security invoker set search_path='' as $$select care_private.mark_notice_read(p_id)$$;
revoke all on function public.care_mark_notice_read(uuid) from public,anon,authenticated;
grant execute on function public.care_mark_notice_read(uuid) to authenticated;
create table care_private.reminder_control(singleton boolean primary key default true check(singleton),enabled boolean not null default false,last_success_at timestamptz,last_inserted integer);
insert into care_private.reminder_control values(true,false,null,null);
alter table care_private.reminder_control enable row level security;
revoke all on care_private.reminder_control from public,anon,authenticated;
-- Only the database scheduler/owner can call this; never an authenticated public user.
create function care_private.generate_due_reminders() returns integer language plpgsql security invoker set search_path='' as $$
declare today date:=(now() at time zone 'Asia/Kolkata')::date; n integer:=0; more integer:=0;
begin
 if not exists(select 1 from care_private.reminder_control where enabled) then return 0;end if;
 if not pg_try_advisory_xact_lock(8201413) then return 0;end if;
 with due as (
 select a.caregiver_id,a.service_id,a.renewal_generation,(least(a.verification_expires_at,coalesce(a.license_expires_at,a.verification_expires_at)) at time zone 'Asia/Kolkata')::date as expiry
 from public.caregiver_applications a join public.care_accounts c on c.id=a.caregiver_id and c.active and c.role='caregiver'
 where a.status='approved' and a.verification_expires_at is not null
 ), reminders as (
 select d.*,case when expiry<=today then 'expired' when expiry<=today+1 then '1' when expiry<=today+7 then '7' when expiry<=today+30 then '30' end as stage from due d where expiry<=today+30
 )
 insert into public.care_notifications(owner_id,kind,dedupe_key)
 select caregiver_id,'credential_reminder',md5('credential:'||caregiver_id::text||':'||service_id||':'||renewal_generation::text||':'||expiry::text||':'||stage)::uuid from reminders
 on conflict(owner_id,dedupe_key) do nothing;
 get diagnostics n=row_count;
 insert into public.care_notifications(owner_id,kind,dedupe_key)
 select c.family_id,'subscription_reminder',md5('cycle:'||c.id::text||':'||case when c.period_end<=today+1 then '1' else '7' end)::uuid
 from care_private.monthly_cycles c join public.care_accounts a on a.id=c.family_id and a.active and a.role='family'
 where c.status='active' and not c.renewal_requested and c.period_end between today and today+7
 on conflict(owner_id,dedupe_key) do nothing;
 get diagnostics more=row_count;
 update care_private.reminder_control set last_success_at=now(),last_inserted=n+more where singleton;
 return n+more;
end$$;
revoke all on function care_private.generate_due_reminders() from public,anon,authenticated;
commit;
