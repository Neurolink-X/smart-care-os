# Daykin production activation
Production database migrations 001–021, 098 and 099 are installed as of 2026-12-06. The production deployment from PR #26 is ready. Database readiness is separate from operational approval.
 
## Preflight
Run `database/checks/launch-preflight.sql` as the database owner in the intended project. This is a read-only diagnostic and exposes no user identifiers or contact information. A positive result is necessary but not sufficient: availability and rate matches are potential matches, not guarantees of a specific shift or service price. It does not verify email delivery, staffing, legal review, every service, or live browser sessions.
 
## Controlled launch order
1. Configure verified transactional email, canonical HTTPS site URL, branded OTP templates, rate limits and abuse protection. Verify real code delivery and account recovery.
2. Project owner creates the first independently verified staff identity in Supabase Auth and provisions its approved super_admin business role through a trusted operator. Enable account access and staff MFA enrollment for the controlled onboarding period; verify enrolled TOTP. Never grant a privileged role from public signup metadata. Do not open booking intake during onboarding.
3. Recruit actual caregivers; review identity, references, background, safeguarding, scope-specific credentials and document evidence, then verify availability. Add reviewed location, service and shift-specific rate cards. Do not invent workers, credential approvals or prices.
4. Set up isolated synthetic staging, following testing-framework.md. Run the authenticated browser lifecycle with actual staging customer, worker and staff sessions. Verify unauthorized cross-account access is denied, both recipient queues receive the committed request, worker decline/reassignment, acceptance, final confirmation and cancellation. Do not use production for synthetic care orders. Monthly and clinical services retain staff review.
5. Re-run preflight. Require actual operational staffing, approved prices, safeguarding and incident-response readiness, exact-candidate staging pass and production security review before enabling intake. Turn on matching environment and database controls for reviewed capabilities, with narrowly scoped nonclinical pilot first. Confirm live notification routing and monitor errors. If controls fail, disable new intake while maintaining existing booking support.
 
## Current blockers
At initial verification, production had zero verified users, MFA-enabled super admins, eligible workers and effective rate cards; all five daily booking gates were off. No isolated staging branch or deployment existed. The Supabase staging branch requires cost authorization. No activation, synthetic production records, or provider email changes were made by this PR.
