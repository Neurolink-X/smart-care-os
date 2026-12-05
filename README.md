# Smart Care OS

India-first managed care platform: baby care, elder care and home healthcare.

## Run locally
Node.js 22 LTS or newer supported LTS. Run npm install, npm test, npm run dev. Open http://localhost:3000.
Run npm run build before release.

## Implemented in this foundation
- Responsive public service discovery and transparent request flow.
- Shared service catalog and server-side input validation.
- Request preview endpoint; it deliberately does not store or confirm bookings.
- Fail-closed caregiver eligibility rules and explicit booking state transitions.
- Unit tests and CI workflow.

## Architecture
Next.js App Router, TypeScript UI, dependency-light domain logic, server route handlers. A dedicated Supabase/PostgreSQL database is planned, not provisioned. No real caregiver data, pricing, identity documents or medical records are included.
Next phases: verified authentication and role-based access, private caregiver verification and consent, transactional booking and dispatch, family and caregiver dashboards, admin incident and audit workflows, payments, operational pilot. Require signed-off safeguarding policies, clinical credential validation, independent security review, regulatory review and operational staffing before accepting actual bookings. Never collect child or patient medical data in public intake. Do not use this service for emergencies; in India call 112.

## Security
Use a private secrets manager, separate production/staging databases, row-level security, least-privilege access, redacted logs, explicit guardian consent, encrypted document storage, retention limits and audit trails. No secrets or personal data in Git. Public repo contains code only. Demo requests are not bookings.
