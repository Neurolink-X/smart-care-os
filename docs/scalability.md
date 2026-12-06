# Capacity and reliability
10,000 concurrent users is a target, not verified capacity. Model sessions, request rate, registration/email spikes, login and write bursts separately. 10,000 bookings per minute implies ~167 writes/sec; 10,000 in one second is a different requirement.
 
## Foundation
- Staggered dashboard refresh: staff 20–35 seconds, others 45–75 seconds; hidden tabs, active edits and overlapping refreshes suppressed.
- Owner/queue/matching/notification indexes; identical active address reuse under existing owner lock; no deletion.
- Daily uncertain writes reconcile exact content and preserve the original retry UUID; monthly open-plan duplicate reconciliation checks exact schedule.
- Mandatory local HTTP smoke: 100 concurrent clients, 400 read-only requests, zero errors and p95 <=5s. Reports p50/p95/p99 and throughput. Not authenticated or production capacity evidence.
 
## Required before 10k operational claim
1. Isolated synthetic staging with verified test accounts, actual signup/email/login, booking/acceptance and privacy checks. No production data.
2. Verify Supabase auth and SMTP limits, shared distributed rate limiting, bot controls, backpressure and Retry-After. No blind write retries.
3. Measure query plans, connection pools, compute, disk/IOPS and lock waits. Use concurrent index rollout on large existing tables.
4. Replace synchronous matching with transactional outbox and bounded durable queue, idempotent claims, lease/retry/dead-letter recovery. Preserve immediate request/staff receipt. Bound notification fanout.
5. Ramp 100/500/1000/2500/5000/10000 concurrent synthetic clients with distributed load generators, mixed signup/login/daily/monthly requests, worker actions, retries, spikes, soak and dependency outages.
6. Proposed targets: zero lost/duplicate orders, double assignments or unauthorized disclosure; p95 public <=1s, login/intake <=2s, p99 <=5s, unexpected errors <0.1%, bounded queue lag and tracked delivery. Measure before promising.
7. Alert on saturation, latency, locks, quota and email failures, queue age and worker capacity. Run isolated backup restore and rollback drills, agree recovery objectives.
 
## Run public load
npm run test:load:public against local port 3115. For approved staging set LOAD_BASE_URL to exact HTTPS origin, LOAD_ALLOWED_HOST to hostname containing staging, LOAD_SYNTHETIC_ONLY=true, LOAD_CONCURRENCY and LOAD_REQUESTS. This script does not test authentication or booking writes. Do not target production or run large tests without approved infrastructure budget.
