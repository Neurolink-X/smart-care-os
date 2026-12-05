-- Review-only: no client writes, payment processor or delivery integration.
begin;
create table public.care_finance_entries(
 id uuid primary key default gen_random_uuid(),owner_id uuid not null references public.care_accounts(id),
 request_id uuid not null references public.care_requests(id),
 entry_kind text not null check(entry_kind in ('charge','refund','earning','payout')),
 amount_paise integer not null check(amount_paise>0),
 state text not null check(state in ('pending','reconciled','reversed')),
 reconciliation_ref text not null unique,
 created_at timestamptz not null default now()
);
create table public.care_notifications(
 id uuid primary key default gen_random_uuid(),owner_id uuid not null references public.care_accounts(id),
 kind text not null check(kind in ('request_update','application_update','plan_update','support_update')),
 dedupe_key uuid not null,created_at timestamptz not null default now(),unique(owner_id,dedupe_key)
);
alter table public.care_finance_entries enable row level security;
alter table public.care_notifications enable row level security;
revoke all on public.care_finance_entries,public.care_notifications from public,anon,authenticated;
grant select(id,entry_kind,amount_paise,state,created_at) on public.care_finance_entries to authenticated;
grant select(id,kind,created_at) on public.care_notifications to authenticated;
create policy own_finance on public.care_finance_entries for select to authenticated using(owner_id=(select auth.uid()) and exists(select 1 from public.care_accounts a where a.id=(select auth.uid()) and a.active and a.role in ('family','caregiver')));
create policy own_notifications on public.care_notifications for select to authenticated using(owner_id=(select auth.uid()) and exists(select 1 from public.care_accounts a where a.id=(select auth.uid()) and a.active));
commit;
