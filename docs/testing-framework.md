# Daykin quality framework
A green catalogue test is not proof of an operational booking. Distinguish source contract, disposable SQL integration, public browser regression, authenticated staging and production release.
 
| Feature | Actor and permission | Execution and evidence |
|---|---|---|
| Authentication | Family/customer, caregiver, dispatcher, reviewer, admin, super admin | Login/registration → verified auth → role and approval lookup → scoped workspace; negative expired/unverified identity and staff MFA |
| Address | Family owns; assigned worker after confirmation; authorized operations staff | Save form → server action → private address RPC → selected ID; foreign ID and cancellation privacy |
| Daily care | Family requests; admin/dispatcher reserve; caregiver and family accept; staff confirms | Form → insert/RLS → quote RPC → consent RPC → lifecycle RPC → notifications and UI; closed gate, duplicate and premature confirmation denied |
| Monthly care | Family requests; admin/super admin quote; customer accepts | Selected service and hours → plan request → rate-specific cycle → generated visits; recovery rates, immutable address, no invented estimate |
| Verification | Caregiver applies; reviewer/admin/super admin review | Application and evidence → checks → independent category approval; expired credentials not eligible |
| Attendance | Both participants attest; staff transitions | Attendance RPC → evidence → check-in/completion; invalid times and missing consent denied |
| Finance/support | Scoped participant and authorized staff | Stored prices, review/refund/feedback; no fake settlement |
| Governance | Super admin only for privileged account management; staff MFA | Reviewed actions → audited RPC; other roles blocked |
| Notifications | Owner only | Transactional events → scoped inbox; duplicates/cross-user data denied |
| Performance | All roles | Response budgets, query bounds, no authenticated cache; real device/load profiling remains separate |
 
Machine-readable feature inventory: `lib/quality-matrix.mjs`. A change must update its relevant positive, negative, role and integration checks. CI tests use synthetic identities in disposable PostgreSQL, not production. The mandatory operational SQL test invokes the actual reserve, publish, accept, confirm and cancel RPCs, rather than writing booking status directly.
 
## Running
- `npm test`: unit and source contracts.
- `npm run build && npm run typecheck`: production build and compile.
- `npm run test:e2e`: public mobile and desktop closed-mode regression.
- Database CI applies every draft then runs all transactional tests; the aggregate **Release gate** fails if any dependency fails or is skipped.
- `npm run test:staging`: actual UI and backend on dedicated synthetic staging; fail if configuration missing. No auth artifacts, screenshots or traces are retained. Never point it at production.
 
## Staging prerequisites and release controls
Paid hosted staging is not required. Mandatory CI uses the free standard public GitHub runner with a disposable local Supabase Docker stack, real Auth users and TOTP, all schema drafts, and scripts/test-local-auth-booking.mjs. This runs actual authenticated API booking, automatic dual-recipient delivery, privacy and lifecycle checks. It is not hosted production/browser E2E. For optional browser testing, use an isolated local stack and a locally hosted app (the existing remote staging configuration requires HTTPS and must never target production). Set a staging hostname containing staging; set STAGING_ALLOWED_HOST to that exact hostname, STAGING_BASE_URL to its HTTPS origin, STAGING_SYNTHETIC_ONLY=true and STAGING_TEST_PIN. Use disposable, approved test accounts for family, unrelated family, caregiver, dispatcher, reviewer, admin and super admin. Staff accounts must have actual enrolled TOTP factors; put emails, passwords and TOTP seeds in protected staging environment secrets named in the workflow. Seed only an approved non-clinical elder-care caregiver and approved local rate at the test PIN; no real users or personal records. Reset disposable data between runs. Restrict the GitHub staging environment to main and required reviewers. The test exercises actual request, saved address, worker availability, role isolation, offers, acceptance, confirmation, notification and cancellation; monthly selection is smoke coverage only. Full monthly quote/activation is covered in disposable SQL; authenticated monthly activation, attendance completion, registration/email delivery, load and restore need additional staging fixtures/tests.
 
Require the GitHub check **Release gate** in main branch protection/rulesets (no admin bypass) and connect Vercel deployment checks to the required CI result. For operational launch, require a successful authenticated staging run for the exact candidate and configuration, plus safety/credential review; a closed-mode green build is never sufficient. Repository rulesets, Vercel promotion controls, protected environments and staging infrastructure are externally configured, not enforced merely by committing this document. Until configured and verified, do not claim release enforcement or enable real booking gates. No actual orders may be accepted until these launch checks pass.

## Exhaustive source inventory (next coverage layer)
`npm run test:coverage` enumerates every App Router page, HTTP handler and exported server action and reports static JSX form/input/button controls with source locations. Unit CI fails when page/action/HTTP inventory drifts. This is a source inventory, not an assertion that every button or branch has an executed positive and negative test. Protected route browser checks derive their list from this inventory. HTTP regression covers valid preview, bad content types, malformed/oversized input, unauthorized readiness/evidence and unconfigured verification. Disposable operational SQL additionally checks missing MFA, worker decline, overlapping allocation and release. Actual concurrency, positive authorized evidence retrieval, configured email verification, registration, attendance and monthly browser activation remain staging work. Staging login context now explicitly uses the approved staging base URL. No launch gates changed.

## Booking account UI coverage
`npm run test:booking-auth` uses a local enabled-mode UI fixture with a deliberately non-routable auth endpoint, no real credentials and no account creation or booking writes. It verifies daily/monthly destinations, popup/sheet layout, focus/close behavior, registration form and recovery continuation. Mandatory CI executes this suite alongside closed-mode regression. The authenticated staging lifecycle now begins with the actual guest booking dialog, then verifies schedule retention after login and address save. Real sign-in, email verification and orders still require configured synthetic staging; no production gates changed.

## Automatic daily dispatch
Apply the reviewed `099-auto-dispatch.sql` draft before enabling its private control. Keep production disabled until staffing and rates are verified. New non-clinical daily requests match only approved, verified and available workers at the exact service PIN with a reviewed rate. The staff inbox receives the same request independently; unmatched requests remain in the staff queue. Workers receive scope, schedule, area and earnings before acceptance; exact private contact is released only after confirmation. Staging must enable automatic dispatch and use an eligible synthetic caregiver, then verify both inboxes without manually reserving or publishing an offer. Monthly and clinical requests retain reviewed workflows. The local UI-only and closed-mode test suites remain mandatory.

## Zero additional infrastructure policy
No paid Supabase branch, hosted staging project, paid runner, external testing API or persistent test deployment is required for mandatory CI. Use local Mailpit for future OTP delivery tests; external SMTP delivery remains a separate launch check. The local API test provisions synthetic pre-confirmed users, so it does not prove email delivery or every authenticated UI journey. No real credentials or production data enter CI.

## Free authenticated browser and email suite
The mandatory local-auth-booking job provisions a disposable local stack with genuine Auth, TOTP and local Mailpit, runs authenticated API tests, then synthetic browser sessions for all six roles plus a second family using Playwright against the loopback-only development server. Branded signup OTP delivery is tested locally; external SMTP and production accounts are not tested. No service-role key is exposed to the browser. CI success, not source presence, determines whether these tests passed.
