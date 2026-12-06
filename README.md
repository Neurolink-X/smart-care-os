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
Next.js App Router, TypeScript UI, dependency-light domain logic, server route handlers. A dedicated Supabase/PostgreSQL database was provisioned on 2026-12-05; migrations 001–014 applied, with 26 RLS-enabled application tables. Production hosting was verified from Git main. Database can be paused independently; booking and account flags remain off pending launch checks. Historical notes below describe the original development milestones, not current deployment state. No real caregiver data, pricing, identity documents or medical records are included.
Next phases: verified authentication and role-based access, private caregiver verification and consent, transactional booking and dispatch, family and caregiver dashboards, admin incident and audit workflows, payments, operational pilot. Require signed-off safeguarding policies, clinical credential validation, independent security review, regulatory review and operational staffing before accepting actual bookings. Never collect child or patient medical data in public intake. Do not use this service for emergencies; in India call 112.

## Security
Use a private secrets manager, separate production/staging databases, row-level security, least-privilege access, redacted logs, explicit guardian consent, encrypted document storage, retention limits and audit trails. No secrets or personal data in Git. Public repo contains code only. Demo requests are not bookings.

## Phase 2 extension
- Gated Supabase authentication, role-aware account views, five service detail pages, family request intake, caregiver applications and internal shortlist logic.
- SQL drafts 001 and 002 require isolated staging validation. Both account access and intake are disabled by default; database intake is independently disabled. No live bookings or automatic approvals.
- Pending: dedicated database, verified account provisioning, secure document upload, review and dispatch transactions, rate limits, full audit events, dependency lockfile and integration testing.

## Care operations extension
Six daily/monthly plan options, quote request intake, caregiver availability slots, feedback and complaint intake, PWA manifest and icon. SQL draft 003 is not deployed. Subscription activation, payments, earnings, review operations, notification delivery and automatic allocation remain gated and incomplete. No fake payments or live care confirmations.

Staff extension: MFA-gated read-only verification, request and support queues; advisory shift ranking and review checklist. See docs/remaining-gates.md for open production requirements. No staff mutations or real assignment enabled.

Registration extension: adult-only email signup and confirmation callback, gated by CARE_REGISTRATION_ENABLED, CARE_APP_URL and account access configuration. Trusted account activation is still manual and not implemented in UI. Finance and notifications are read-only views with draft 005, not payment processing, payout or notification delivery. All five database drafts are unapplied.

## Visual assets
Six original local vector illustrations integrated into home, service detail and care plan pages. See docs/image-assets.md. No external image requests.

Staff transactions extension: draft 006, approval/rejection forms and guarded provisional shift reservation. Both feature switches remain off; SQL is unapplied. No actual caregiver verification, booking confirmation or payment is represented. See docs/staff-transaction-rollout.md.

Booking offers extension: draft 007 provides role-specific quote views, independent acceptance, decline, pre-confirmation cancellation and replacement requeue. All booking controls remain off. Final confirmation, scheduled expiry, secure evidence review and actual payment are pending. See docs/booking-offers.md.

Pricing/lifecycle extension: versioned local rate cards and automatic price calculation, private cost structure, staff confirmation, check-in, completion, pre-start cancellation and incident review. Draft 008 is unapplied; no rates seeded or payments enabled. See docs/pricing-lifecycle.md.

## Resilience and regression
See docs/recovery-runbook.md for bounded preview recovery, auth dependency handling, route fallbacks, safe telemetry and public browser regression tests. Run npm run build then npm run test:e2e after installing Chromium. Dedicated database and authenticated integration testing remain mandatory.

Monitoring extension: local circuit breaker, independent monitoring schema, MFA-restricted incident console and scheduled application liveness probe. Configuration and staging validation pending. See recovery runbook.

Auth upgrade: branded email templates, verification and resend codes, password recovery, public account access requests, super-admin approval and staff TOTP challenge. SQL draft 009 is unapplied; SMTP, dedicated database, initial staff MFA enrollment and authenticated tests remain required. See docs/auth-release.md.

SEO and monthly care extension: canonical metadata, public sitemap, private route noindex, static service navigation, monthly quote/renewal workflow and monitoring readiness. See docs/seo-subscriptions.md. Draft 010 and monitoring schema are unapplied; feature gates default off.

Workspace and PWA update: role-scoped sidebar, isolated staff queue tabs, monthly plan cards, system/light/dark theme, local app logo, browser install detection, public offline fallback and request-scoped account lookup. Fixed draft 010 delimiter; database execution remains pending. See docs/platform-audit.md.

Support extension: draft 011 adds guarded complaint transitions, reopening, private audit events, in-app notifications and separately authorized refund review; no financial settlement. Hot-path indexes added; SQL unapplied. See docs/support-finance.md.

Verification extension: draft 012 private evidence intake/quarantine, trusted scan gate, reviewer acceptance, approval prerequisite, expiry queue, credential revocation and invalid-reservation replacement. Storage and scanner not configured. See docs/evidence-rollout.md.

Renewal extension: initial staff TOTP enrollment, gated credential reapplication, owner-scoped read status and deduplicated in-app reminder generator. Draft 013 and scheduler not activated; no email or payment automation. See docs/renewal-mfa-release.md.

Shift extension: two-party attendance confirmation, staff lifecycle checks, pre-start replacement and dedicated shift board. Draft 014 unapplied; disposable PostgreSQL schema CI added. See docs/shift-release.md.

## Care experience redesign
Shared responsive public navigation, service-first discovery, service-specific previews, care plan comparisons, FAQ, accessible auth and workspace styles. All source and original SVG illustrations remain in GitHub. See docs/design-references.md. No change to safety rules, real booking activation, or payment authorization.

## Responsive care photos and dashboard overview
CareArt uses two local WebP variants per service and hero when both are present under public/images/care; original SVG files remain a safe fallback. All 12 photo files must be committed together. Hero images are prioritized, secondary images are lazy-loaded; intrinsic dimensions and responsive sizes minimize layout shifts and transfer. All twelve WebP files were imported through the checksum-verified GitHub workflow on 2026-12-05 and merged into the redesign branch via PR #6. Production verification is separate. The new test checks complete pairs, format signature and size budget. Role-specific account overview now links to grouped modules and displays staff queue counts only when operations are enabled, distinguishing errors from zero workload. No authentication or operational gates changed. Authenticated validation remains required.

Final UI polish: compact accessible mobile navigation closes on route/anchor selection, outside click and Escape; skip navigation, clearer home service separation and consistent authenticated subpage spacing and controls. No fake prices or availability. Authenticated role testing remains a release blocker.

### Import the prepared care photo package
The checked-in manifest records the exact SHA-256, byte count and dimensions of all 12 optimized WebP assets. In a Git checkout run `python3 scripts/import-care-photos.py /path/to/smart-care-optimized-images.zip`, then `CARE_PHOTOS_REQUIRED=true npm test`. Commit the 12 files under public/images/care together. The importer uses only Python standard-library modules, validates the archive before writing and refuses to overwrite different existing files. The application never fetches third-party image URLs. Missing photos retain the original SVG fallback; release verification must explicitly enforce all 12 photos after importing. The manifest and importer alone are not the image binaries.

## Snehva brand refresh (development)
Snehva is the provisional single-word customer-facing brand. Technical repository, database, service IDs and existing domain remain unchanged. Light-first ocean blue/ivory/champagne palette preserves explicit theme preferences. Dedicated public services, find care, caregiver opportunities, safety, help, about and how-it-works pages; grouped day/night options. No operational gates changed. Trademark/domain clearance, authenticated validation and provider email template activation remain pending. The verified local photos are now committed. CI requires every photo and validates exact bytes; browser regression tests check successful image loading and responsive hero/card behavior.

## Daykin navigation and brand refresh
Daykin (Day-kin) is a provisional single-word brand. Existing repository/domain/database identifiers and PWA manifest id remain unchanged. The home-heart mark, brand lockup, metadata, email sources and offline page use the same identity. Branded loading shell only renders during real route loading, not a forced timed splash. Dedicated daily/monthly plans and service-preselected find-care routes replace long-page jumps. Plan previews preserve validated plan IDs and night/day selection; authenticated quote creation remains feature-gated. Local WebP photos retained. Formal name/domain clearance, actual authenticated role testing and installed-device launch validation are pending.

## Daykin bright identity
The local vector logo contains the complete Daykin wordmark as paths, not a separate text label. Light and dark assets share an original house/heart mark. The app icon uses the same mark; the branded route-loading shell, account/login, footer and offline page reuse it. Primary #1557D6, ink #142845, background #F6F9FF, surface #FFFFFF, soft #EAF2FF, warm accent #FFB68E. No remote fonts or images, new dependencies, forced splash delay or changes to auth/booking gates. Native installed PWA splash remains browser/OS controlled; provider email template deployment remains separate.

## Role governance and booking lifecycle console
Migration draft 015 adds a disabled-by-default governance gate, super-admin paginated account directory, independently recruited verified staff provisioning (dispatcher/reviewer/admin only), staff suspension/reinstatement, a role-restricted booking lifecycle board with terminal records and acceptance/expiry visibility, reviewed stale-reservation release, and family withdrawal of unallocated non-subscription requests. No self-service privileged registration, role escalation, account deletion, auto confirmation, unattended incident closure or payment settlement. All privileged operations use existing MFA/live-session checks and audit events. The app flag CARE_GOVERNANCE_ENABLED and database governance_control must both be enabled only after testing and launch review. Existing photo assets and business logic retained. The new SQL must pass disposable CI and real-environment validation before operational use.

## Unified workspace and care entry
One /account shell, one dashboard component and role-aware configuration. Shared metrics are loaded on the server from existing owner-filtered RLS tables and existing guarded RPCs; no duplicated APIs or dashboard copies. Disabled/unavailable metrics never become fake zero. Offer-response and access-approval counts are explicitly bounded by existing RPC limits. Daily/overnight plans use the ordinary request lifecycle; monthly plans use recurring quote intake. A strictly allowlisted care continuation preserves only service/shift/plan through login and OTP screens; authorization and consent are rechecked before intake. Pending approval does not constitute a booking; returning after approval may require selecting care again. The 015 governance migration was applied separately after CI; production gates remain off. CI checks referenced RPC names against SQL contracts and workspace links against page files. Real authenticated and operational end-to-end testing is still required.

## Service order command centre
Five services share one booking lifecycle and six authorization roles. Migration 016 adds gated staff order directory filters (service, status and exact reference), super-admin account directory filters and exact aggregate counts across registered accounts and all request states. No PII is exposed, no new grants on base tables, no automatic approvals or settlement. The existing operation queue retains the guarded mutation actions and can open an individual order. Caregivers can view category-specific application status and filter their latest 50 offers. Apply 016 only after disposable CI and dedicated database review; gates remain disabled pending operational validation.

## Multi-service professional onboarding
Public caregiver registration preserves the allowlisted professional application destination through login and OTP; access approval remains independent. After approval, one account can submit multiple categories atomically with duplicate-safe insert-only semantics. The common dashboard adapts verification states and recent offer counts to the selected category, with shared availability and notifications. Clinical expiry is included in displayed readiness; authoritative allocation and acceptance remain in existing SQL. Documents and shifts accept service navigation. No automatic approval, unsafe reassignment, or new clinical records. Rejected/revoked categories require staff review. Live scanner, account and actual booking E2E remain release blockers.

## Connected registration, navigation and release performance
The public footer and mobile menu link directly to the separate customer and professional entry choices on the shared registration route; verified role access remains server controlled. Account links use Next.js client navigation where possible and selective automatic prefetch, keeping private data no-store. Order metrics and the filtered offers page share one status classifier and preserve filters after actions. The 12 local photos are validated in CI, and the renderer no longer probes runtime filesystem availability. Public image caching is bounded; no private data is service-worker cached. Privacy and booking guidance are informational until formal legal/operational review. Migration 016 was applied to the dedicated Smart Care database and its three RPC grants verified; governance and intake gates remain off. Real authenticated browser and device performance checks are still required.

## Account identity and role-specific journey
Authentication is shared; business data and authorization are not. Signup intent is a non-authoritative preference persisted in user metadata for resuming email confirmation. Only the verified account request RPC writes a pending family/caregiver role, with one row per identity. Existing role cannot be overwritten by choosing a different registration or login link. Approved role and active status are checked server-side. Staff require MFA; first-time approved professionals without categories enter service onboarding; returning professionals enter their role workspace; approved customers enter their own care workspace or a validated customer booking destination. No self-service role escalation, no automatic credential approval. Existing RLS and staff gates retained.

## Mobile brand and affordable monthly budgets
The public mobile header uses an icon-only accessible menu, the homepage uses one side-integrated responsive photograph with a feathered edge, and the footer retains account, service, safety and privacy links in a compact layout. PWA manifest uses a versioned Daykin wordmark icon; browser/OS controls the native launch screen. The custom full-screen route splash is replaced with a non-blocking progress indicator. Installed clients may need a refreshed manifest or reinstall. Monthly non-clinical budgets are centralized in `lib/monthly-pricing.mjs` (2/4/8 hours, 24 daytime visits). They are proposed indicative budgets, not a binding rate card; provider pay, location, tax, travel and actual scope require review. Existing plan IDs, quote RPC, intake gates and approvals are unchanged. Clinical services are excluded from these estimates. Pricing references: https://hemmo.in/care ; https://www.mothertouchservices.com/pricing.php ; https://elderlycare247.com/care-types/companion-care/ (checked 2026-12-05). Real device splash and local unit economics must be verified before launch.

## Responsive layout safeguards
`app/responsive.css` centralizes fluid typography, minimum grid widths, text wrapping, monthly card padding and footer hierarchy, without a new font or JavaScript dependency. Legacy mobile link hiding is restricted to header navigation. All three plan tabs remain accessible on small screens. Monthly overview uses a full-width uncropped photo on mobile and a padded copy/image layout on larger screens. Public and account layouts share safeguards; production authenticated roles still require device testing.

## Full-width care journey
Monthly cards and the care finder no longer sit inside a second padded card. Mobile outer gutters are 12px, with one card-level inset. Monthly selection retains its service and daytime scope; changing plans returns to the monthly catalogue. Budget examples are not a saved tier selection: exact hours and quotes are reviewed separately. After a valid preview, enabled intake routes monthly requests to account plans rather than daily requests. PIN and consent are deliberately reconfirmed in the authenticated form, not passed in URLs. Closed intake remains explicit and no booking/payment is created. Public responsive tests include minimum width and the monthly preview route. Authenticated production E2E remains pending.

## Service address and session-aware booking (migration 017)
Apply 017 in the dedicated care database with intake closed before deploying this client. Existing requests without an address remain readable. New family-created daily and monthly requests require an owned saved address and derive their PIN server-side; recurring visits inherit the original plan address. Address records are immutable snapshots, archived addresses are excluded from future selections; edit by adding a replacement. Maximum 20 active addresses. Private RPCs verify live sessions and roles, no direct table grants; assigned workers can view exact address/phone only for confirmed/in-progress assignments; MFA operations staff may review specific requests. No GPS, public collection, paid geocoding or contact details in query URLs. Valid signed-in customers skip login. Retention/deletion procedures and authenticated production E2E remain required before intake opens.

### Address-first care journey
Approved customers without saved addresses see a non-blocking setup prompt on the dashboard, with a skip path. When intake is open, the public finder collects only service/shift; the verified account continuation bypasses login for valid sessions. Full address with PIN and adult contact is collected once in the protected address book. Daily and selected monthly requests without addresses route directly to setup and return to the chosen service/plan; existing customers select saved addresses and no longer re-enter PIN. Consent is required in the final request. Closed-intake preference preview remains optional and does not check actual availability. No operational gate was enabled.

### Worker order contact cards (018)
Booking and shift cards show locality/city/PIN on eligible live offers; confirmed or in-progress assigned workers see full street, landmark, adult contact and a visible click-to-call number directly on the card. Access is evaluated in a single bounded server RPC per list, not one query per order. Cancelled/completed worker cards do not include private contact; customers and MFA-authorized staff retain appropriate history access. Migration 018 must be applied before rollout. Legacy requests without addresses and RPC failures display an explicit unavailable state and a protected detail-page link.

Admin and Super Admin use the same bounded staff-only order detail projection across active operations and complete history, including unassigned requests. It renders complete address/contact, allocation, schedule, actual stored quote amounts and acceptance directly on cards. Monthly quote requests and cycles show address/contact inline. Existing guarded allocation, acceptance, cancellation, replacement, incident and commercial actions remain authoritative; no bypass or new finance mutation. Dispatcher access is confined to operational order data; monthly contact projection requires admin/super admin. MFA and existing database staff checks remain mandatory.

### Simple booking preferences (019)
One shared customer form, three compact sections: choose care, when/where, review/request. Daily preferences are date, hourly start and duration; monthly preferences are the next calendar month, daytime start, 2/4/8 hours and 12/24 visits. Monthly tier selection survives auth and address continuation. Structured optional care category only (no medical notes). Daily staff reservation is prefilled with the requested time; monthly quote opens the selected request with its preferences. Final schedule and prices still require reviewed offer and participant acceptance. Live-in option removed from this active intake (not supported by allocation). New direct authenticated inserts require preferences; existing rows remain. Migration 019 required before rollout. No booking gates opened.

### Unified discovery and recovery monthly (020)
Public Find care no longer displays the obsolete PIN preview or fake preview success, even when booking intake is disabled. When accounts are enabled, signed-in customers continue directly to their protected booking/address flow; approved customers can review the same three-section form and save addresses while intake is closed, but submission remains disabled unless both the environment and database intake gates are open. Full saved contact/address is shown in review. Senior monthly selection offers elderly assistance or recovery assistance; recovery has its own plan ID, local rate, monthly generated recovery-care visits and no fabricated estimate. The two main public monthly cards remain. Clinical care requires separate professional review. No launch gates changed.

### Booking lifecycle events (021)
Database triggers create in-app notifications atomically with committed customer requests, offer publication and participant acceptance, final confirmation, care progress, cancellation and monthly quotes/activation. Repeated unchanged state does not resend confirmation. Staff gets new-request and ready-to-confirm alerts; notifications contain no contact data and link only to existing role-checked pages. Monthly activation avoids one new-request notification per generated visit. Existing credential, availability, consent, rate and MFA checks stay in force. SMS, email, WhatsApp, background delivery and auto-dispatch are not enabled by this migration. Production safety gates remain unchanged.

### Monthly merchandising and loading states
Monthly cards include service-specific non-clinical scope, suitable family use cases, direct tier selection, clear estimate caveats and FAQs. Recovery care retains individually reviewed rates. Responsive branded skeletons cover public routes, workspace, address, booking and monthly pages; CSS-only motion respects reduced-motion settings. Booking/address submit controls reflect pending server actions and prevent repeated clicks. Daily default date is tomorrow in IST (today remains selectable); monthly dashboard without a specific plan permits all monthly services. Existing safety gates stay closed until verified launch.

### Shared quality and release framework
See [Daykin testing framework](docs/testing-framework.md) for feature contracts, real roles, mandatory transactional booking integration and authenticated synthetic staging. Public closed-mode browser success does not establish operational readiness. CI Release gate aggregates required code and database results; external branch/deployment enforcement and protected staging setup must be verified separately.

### Scalability
See [capacity and reliability](docs/scalability.md). A bounded public HTTP load smoke is mandatory CI; full authenticated 10k capacity remains unverified.

## Free-only testing infrastructure
Mandatory authenticated booking API integration uses a disposable local Supabase Docker stack on standard public GitHub Actions runners. No paid branch or persistent hosted staging is required. All schema drafts, real Auth login and MFA, automatic worker and Super Admin inbox delivery, RLS privacy, acceptance, confirmation and cancellation are checked. Synthetic pre-confirmed accounts do not prove email delivery. Production booking gates remain separate from test configuration; no production data or keys are used.

Free CI now also runs a local authenticated Playwright booking lifecycle and genuine Mailpit signup OTP verification. Production sender verification, staffing and commercial hosting eligibility remain distinct. See docs/production-activation.md for the free-only launch policy. Do not claim the suite passed until the exact commit's CI is green.
