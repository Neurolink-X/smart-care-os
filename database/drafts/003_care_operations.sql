-- Isolated staging only; requires 001 and 002.
begin;
create table public.care_availability(
 id uuid primary key default gen_random_uuid(), caregiver_id uuid not null references public.care_accounts(id),
 postal_code text not null check(postal_code ~ '^[1-9][0-9]{5}$'),
 starts_at timestamptz not null, ends_at timestamptz not null,
 check(ends_at>starts_at and ends_at-starts_at<=interval '12 hours'),
 exclude using gist(caregiver_id with =,tstzrange(starts_at,ends_at,'[)') with &&)
);
create table public.care_plan_requests(
 id uuid primary key default gen_random_uuid(),family_id uuid not null references public.care_accounts(id),
 plan_id text not null check(plan_id in ('baby-day','baby-night','baby-month','elder-day','elder-month','elder-night')),
 postal_code text not null check(postal_code ~ '^[1-9][0-9]{5}$'),
 guardian_consent boolean not null default false,non_emergency boolean not null check(non_emergency),
 status text not null default 'requested' check(status in ('requested','quoted','declined','cancelled')),
 created_at timestamptz not null default now(),
 check(plan_id not like 'baby-%' or guardian_consent)
);
create unique index one_open_plan on public.care_plan_requests(family_id,plan_id,postal_code) where status in ('requested','quoted');
create table public.care_feedback(
 id uuid primary key default gen_random_uuid(),family_id uuid not null references public.care_accounts(id),
 request_id uuid not null references public.care_requests(id),kind text not null check(kind in ('review','complaint')),
 rating smallint,category text,status text not null default 'submitted' check(status in ('submitted','reviewing','resolved')),
 created_at timestamptz not null default now(),
 check((kind='review' and rating is not null and rating between 1 and 5 and category is null) or
 (kind='complaint' and rating is null and category is not null and category in ('attendance','conduct','billing','safety','other')))
);
create unique index one_review_per_request on public.care_feedback(request_id) where kind='review';
alter table public.care_availability enable row level security;
alter table public.care_plan_requests enable row level security;
alter table public.care_feedback enable row level security;
revoke all on public.care_availability,public.care_plan_requests,public.care_feedback from public,anon,authenticated;
grant select on public.care_availability,public.care_plan_requests,public.care_feedback to authenticated;
grant insert(caregiver_id,postal_code,starts_at,ends_at) on public.care_availability to authenticated;
grant insert(family_id,plan_id,postal_code,guardian_consent,non_emergency) on public.care_plan_requests to authenticated;
grant insert(family_id,request_id,kind,rating,category) on public.care_feedback to authenticated;
create policy availability_own on public.care_availability for select to authenticated using(caregiver_id=(select auth.uid()) and exists(select 1 from public.care_accounts a where a.id=(select auth.uid()) and a.active and a.role='caregiver'));
create policy availability_submit on public.care_availability for insert to authenticated with check(caregiver_id=(select auth.uid()) and starts_at>=now() and starts_at<=now()+interval '90 days' and exists(select 1 from public.care_accounts a where a.id=(select auth.uid()) and a.active and a.role='caregiver') and exists(select 1 from public.care_intake_control c where c.enabled));
create policy plans_own on public.care_plan_requests for select to authenticated using(family_id=(select auth.uid()) and exists(select 1 from public.care_accounts a where a.id=(select auth.uid()) and a.active and a.role='family'));
create policy plans_submit on public.care_plan_requests for insert to authenticated with check(family_id=(select auth.uid()) and status='requested' and exists(select 1 from public.care_accounts a where a.id=(select auth.uid()) and a.active and a.role='family') and exists(select 1 from public.care_intake_control c where c.enabled));
create policy feedback_own on public.care_feedback for select to authenticated using(family_id=(select auth.uid()) and exists(select 1 from public.care_accounts a where a.id=(select auth.uid()) and a.active and a.role='family'));
create policy feedback_submit on public.care_feedback for insert to authenticated with check(family_id=(select auth.uid()) and status='submitted' and exists(select 1 from public.care_accounts a where a.id=(select auth.uid()) and a.active and a.role='family') and exists(select 1 from public.care_requests r where r.id=request_id and r.family_id=(select auth.uid()) and (kind='complaint' or r.status='completed')) and exists(select 1 from public.care_intake_control c where c.enabled));
commit;
