-- Separate professional onboarding from customer booking intake.
-- Both gates are false by default; no customer or dispatch policy is changed.
begin;
alter table public.care_intake_control add column if not exists onboarding_enabled boolean not null default false;
grant select(onboarding_enabled) on public.care_intake_control to authenticated;
alter policy availability_submit on public.care_availability with check (
 caregiver_id=(select auth.uid()) and starts_at>=now() and starts_at<=now()+interval '90 days'
 and exists(select 1 from public.care_accounts a where a.id=(select auth.uid()) and a.active and a.role='caregiver' and a.approval_status='approved')
 and exists(select 1 from public.care_intake_control c where c.enabled or c.onboarding_enabled)
);
alter policy caregiver_apply on public.caregiver_applications with check (
 caregiver_id=(select auth.uid()) and status='pending'
 and not identity_verified and not background_verified and not safeguarding_verified and not credential_verified and not license_verified
 and not references_verified and not documents_reviewed
 and reviewer_id is null and reviewed_at is null and verification_expires_at is null and license_expires_at is null
 and exists(select 1 from public.care_accounts a where a.id=(select auth.uid()) and a.active and a.role='caregiver' and a.approval_status='approved')
 and exists(select 1 from public.care_intake_control c where c.enabled or c.onboarding_enabled)
);
commit;
