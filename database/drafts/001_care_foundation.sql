-- Review-only schema draft. Apply only to a NEW dedicated care project after staging tests.
begin;
create extension if not exists btree_gist with schema extensions;
set local search_path = public, extensions;
create table public.care_accounts (
  id uuid primary key references auth.users(id) on delete restrict,
  role text not null default 'family' check (role in ('family','caregiver','dispatcher','reviewer','admin','super_admin')),
  active boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.caregiver_applications (
  caregiver_id uuid not null references public.care_accounts(id),
  service_id text not null check (service_id in ('baby-care','elder-care','home-nursing','recovery-care','physiotherapy')),
  status text not null default 'pending' check (status in ('pending','under_review','approved','rejected','revoked')),
  identity_verified boolean not null default false,
  background_verified boolean not null default false,
  safeguarding_verified boolean not null default false,
  credential_verified boolean not null default false,
  license_verified boolean not null default false,
  verification_expires_at timestamptz,
  license_expires_at timestamptz,
  reviewer_id uuid references public.care_accounts(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (caregiver_id,service_id),
  check (status <> 'approved' or (
    identity_verified and background_verified and safeguarding_verified and credential_verified
    and reviewer_id is not null and reviewer_id <> caregiver_id and reviewed_at is not null
    and verification_expires_at is not null and verification_expires_at > reviewed_at
    and (service_id not in ('home-nursing','physiotherapy') or
      (license_verified and license_expires_at is not null and license_expires_at > reviewed_at))
  ))
);
create table public.care_requests (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.care_accounts(id),
  service_id text not null check (service_id in ('baby-care','elder-care','home-nursing','recovery-care','physiotherapy')),
  postal_code text not null check (postal_code ~ '^[1-9][0-9]{5}$'),
  shift text not null check (shift in ('day','night','live-in')),
  guardian_consent boolean not null default false,
  status text not null default 'requested' check (status in ('requested','screening','awaiting_confirmation','confirmed','in_progress','incident_review','completed','cancelled')),
  idempotency_key uuid not null,
  created_at timestamptz not null default now(),
  unique(family_id,idempotency_key),
  unique(id,service_id),
  check(service_id <> 'baby-care' or guardian_consent)
);
create table public.care_assignments (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null,
  caregiver_id uuid not null,
  service_id text not null,
  period tstzrange not null check (not isempty(period) and not lower_inf(period) and not upper_inf(period) and lower_inc(period) and not upper_inc(period)),
  status text not null default 'reserved' check(status in ('reserved','confirmed','in_progress','completed','cancelled')),
  created_at timestamptz not null default now(),
  foreign key(request_id,service_id) references public.care_requests(id,service_id),
  foreign key(caregiver_id,service_id) references public.caregiver_applications(caregiver_id,service_id),
  exclude using gist(caregiver_id with =,period with &&) where (status in ('reserved','confirmed','in_progress'))
);
create unique index one_active_assignment_per_request on public.care_assignments(request_id) where status in ('reserved','confirmed','in_progress');
create table public.care_audit_events (
  id bigint generated always as identity primary key,
  actor_id uuid not null references public.care_accounts(id),
  request_id uuid references public.care_requests(id),
  event_type text not null check(event_type in ('verification_review','assignment_reserved','booking_confirmed','booking_cancelled','incident_opened','incident_resolved')),
  created_at timestamptz not null default now()
);
alter table public.care_accounts enable row level security;
alter table public.caregiver_applications enable row level security;
alter table public.care_requests enable row level security;
alter table public.care_assignments enable row level security;
alter table public.care_audit_events enable row level security;
revoke all on public.care_accounts, public.caregiver_applications, public.care_requests, public.care_assignments, public.care_audit_events from public,anon,authenticated;
grant select on public.care_accounts,public.care_requests,public.caregiver_applications to authenticated;
create policy own_account on public.care_accounts for select to authenticated using (id=(select auth.uid()) and active);
create policy own_requests on public.care_requests for select to authenticated using (
  family_id=(select auth.uid()) and exists(select 1 from public.care_accounts a where a.id=(select auth.uid()) and a.role='family' and a.active)
);
create policy own_application on public.caregiver_applications for select to authenticated using (
  caregiver_id=(select auth.uid()) and exists(select 1 from public.care_accounts a where a.id=(select auth.uid()) and a.role='caregiver' and a.active)
);
-- No client writes or broad staff reads. Add reviewed transactional workflows before opening booking.
commit;
