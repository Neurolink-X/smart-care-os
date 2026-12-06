-- Read-only launch preflight. Run as the project database owner; no PII is returned.
with gates as (
 select 'intake' as gate,enabled from public.care_intake_control
 union all select 'operations',enabled from care_private.operations_control
 union all select 'booking',enabled from care_private.booking_control
 union all select 'lifecycle',enabled from care_private.lifecycle_control
 union all select 'auto_dispatch',enabled from care_private.auto_dispatch_control
), eligible as (
 select distinct a.caregiver_id,a.service_id,v.postal_code
 from public.caregiver_applications a
 join public.care_accounts c on c.id=a.caregiver_id
 join public.care_availability v on v.caregiver_id=a.caregiver_id
 where a.status='approved' and c.role='caregiver' and c.active and c.approval_status='approved'
 and a.identity_verified and a.background_verified and a.safeguarding_verified
 and a.credential_verified and a.references_verified and a.documents_reviewed
 and a.verification_expires_at>v.ends_at and v.ends_at>greatest(now()+interval '30 minutes',v.starts_at)
 and a.service_id not in ('home-nursing','physiotherapy')
 and exists(select 1 from care_private.rate_cards r where r.service_id=a.service_id
 and r.postal_code=v.postal_code and r.effective_from<=now())
), counts as (
 select
 (select count(*) from auth.users where email_confirmed_at is not null) verified_users,
 (select count(*) from public.care_accounts c join auth.users u on u.id=c.id
  where c.role='super_admin' and c.active and c.approval_status='approved' and u.email_confirmed_at is not null
  and exists(select 1 from auth.mfa_factors f where f.user_id=c.id and f.status='verified')) mfa_super_admins,
 (select count(*) from eligible) eligible_worker_service_pin_combinations,
 (select count(*) from care_private.rate_cards where effective_from<=now()) effective_rate_cards,
 (select count(*) from gates where enabled) enabled_booking_gates
)
select *, case when mfa_super_admins>0 and eligible_worker_service_pin_combinations>0
 and effective_rate_cards>0 then 'database_prerequisites_present_external_review_required'
 else 'blocked_missing_operational_prerequisites' end as readiness,
 (select jsonb_object_agg(gate,enabled) from gates) as gates
from counts;
