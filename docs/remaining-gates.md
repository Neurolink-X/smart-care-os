# Outstanding production workflows
Do not confuse a read-only queue or pure domain helper with a completed operational workflow.

1. Dedicated Supabase project: provision only in the explicitly selected organization after cost approval if required. Run drafts against isolated staging, convert to migrations, test RLS for all roles and apply security advisors.
2. Registration: verified email, invite/approval workflow, trusted role provisioning, MFA enrollment and recovery. Do not accept arbitrary roles from signup metadata.
3. Document verification: private per-applicant storage, malware scan, retention, restricted reviewer access with MFA, actual human reference and qualification checks. Approval and revocation must atomically update verification and audit event.
4. Assignment: reserve in a transaction, recheck account and credential validity through end of shift, ensure availability coverage, check overlap exclusion, obtain family acceptance, record audit event. Provide replacement and cancellation workflows. Advisory ranking is not an allocation.
5. Payments/earnings: agreed quote, immutable integer-paise ledger, reconciliation and refunds, payout controls, provider verification, no fake success or storage of payment credentials.
6. Subscriptions: plan quote approval, service period, recurring schedule, cancellation and replacement. No automatic charging before payment integration and consent.
7. Notifications: transactional outbox, retry/dedupe, delivery receipts, explicit opt-in, no sensitive child or clinical data in notifications. PWA installability and device tests still pending.
8. Support: trained incident responders, complaint resolution audit, moderation and escalation SLA. A submitted complaint is not monitored emergency response.
9. Release: build/typecheck, dependency lockfile, authenticated E2E, load and concurrency testing, restore drill, legal and safeguarding approval, staff and vetted caregiver pilot.
