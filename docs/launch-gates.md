# Production launch gates

- Family, caregiver, dispatcher, compliance reviewer, admin and super-admin access must be independently enforced server-side. Admin UI is never an authorization boundary.
- Caregiver verification: identity, background checks, professional credentials, references, training, expiry, revocation and supervisor sign-off. No automated approval.
- Child care: guardian consent, age-appropriate scope, safeguarding training, incident escalation, no public child profile or image.
- Elderly and clinical care: explicit consent and care plan, clinical tasks restricted to appropriately qualified practitioners; non-clinical caregivers must not diagnose or prescribe.
- Booking: idempotency key, database transaction, overlapping shift exclusion, eligibility recheck at assignment and check-in, cancellation and replacement policies.
- Privacy: purpose limitation, role-scoped RLS, private document storage, retention and deletion, auditable access, consent withdrawal. Verify applicable Indian law before launch.
- Reliability: monitoring, rate limits, no secrets in logs, backups and restore exercise, mobile accessibility, authenticated E2E and load tests.
- Payments: transparent quotes, receipt reconciliation, refund workflows, no fake confirmation or default pricing.
- Release: operations and legal sign-off, independent security review, vetted provider pilot and emergency escalation drills. No real bookings until every gate passes.
