# Care account and database rollout

This phase adds invitation-only account access and role-aware read-only dashboard scaffolding. Account creation, self-registration, verification decisions and real booking writes are disabled until a dedicated staging database is available.

1. Create a separate Smart Care project; never reuse or deactivate another application's database.
2. Validate the review-only SQL under database/drafts using a fresh staging project, then generate a migration with Supabase CLI. Run database advisors, RLS role-isolation tests, concurrency tests and rollback tests.
3. Disable public signup until invitation and account provisioning workflows are implemented. Require email confirmation. Staff accounts must be provisioned by trusted operators, never by client metadata. No public admin signup.
4. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in the deployment; never expose a service-role key. Keep CARE_ACCOUNTS_ENABLED=false until validation. Configure HTTPS and approved redirect origins; enforce MFA for privileged staff before opening any privileged actions.
5. Provision synthetic test accounts with approved role rows. Test account suspension, email verification, cross-user access, cookie refresh, and sign-out. Enable accounts only after signed-off tests.
6. Next implement transactional assignment and booking writes; database exclusion constraint alone does not establish caregiver eligibility. Recheck credentials at assignment and check-in, prevent race conditions and maintain append-only audit events.

References: https://supabase.com/docs/guides/auth/server-side/creating-a-client and https://supabase.com/docs/guides/database/postgres/row-level-security
