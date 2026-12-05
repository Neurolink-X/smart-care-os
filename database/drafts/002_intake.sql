-- Review-only: run after 001 on isolated staging, not on an existing application.
begin;
alter table public.care_requests add column non_emergency boolean not null default false;
alter table public.care_requests add constraint non_emergency_attestation check(non_emergency);
-- A database-level kill switch complements the deployment feature flag.
create table public.care_intake_control (
 singleton boolean primary key default true check(singleton),
 enabled boolean not null default false
);
insert into public.care_intake_control(singleton,enabled) values(true,false);
alter table public.care_intake_control enable row level security;
revoke all on public.care_intake_control from public,anon,authenticated;
grant select(enabled) on public.care_intake_control to authenticated;
create policy intake_control_read on public.care_intake_control for select to authenticated using(true);
-- Client roles cannot set verification, reviewer or request status fields.
grant insert(family_id,service_id,postal_code,shift,guardian_consent,non_emergency,idempotency_key) on public.care_requests to authenticated;
grant insert(caregiver_id,service_id) on public.caregiver_applications to authenticated;
create policy family_submit on public.care_requests for insert to authenticated with check(
 family_id=(select auth.uid()) and status='requested' and non_emergency
 and exists(select 1 from public.care_accounts a where a.id=(select auth.uid()) and a.active and a.role='family')
 and exists(select 1 from public.care_intake_control c where c.enabled)
);
create policy caregiver_apply on public.caregiver_applications for insert to authenticated with check(
 caregiver_id=(select auth.uid()) and status='pending'
 and not identity_verified and not background_verified and not safeguarding_verified and not credential_verified and not license_verified
 and reviewer_id is null and reviewed_at is null and verification_expires_at is null and license_expires_at is null
 and exists(select 1 from public.care_accounts a where a.id=(select auth.uid()) and a.active and a.role='caregiver')
 and exists(select 1 from public.care_intake_control c where c.enabled)
);
-- No UPDATE or DELETE grants. Review and booking assignment remain separate privileged workflows.
commit;
