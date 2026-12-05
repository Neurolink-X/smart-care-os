-- Review-only, isolated staging after 001-009; no automatic charge or assignment.
begin;
create table care_private.subscription_control(singleton boolean primary key default true check(singleton),enabled boolean not null default false);
insert into care_private.subscription_control values(true,false);
alter table care_private.subscription_control enable row level security;
revoke all on care_private.subscription_control from public,anon,authenticated;
create table care_private.monthly_cycles(
 id uuid primary key default gen_random_uuid(),plan_request_id uuid not null references public.care_plan_requests(id),
 family_id uuid not null references public.care_accounts(id),rate_id uuid not null references care_private.rate_cards(id),
 previous_id uuid unique references care_private.monthly_cycles(id),
 period_start date not null check(extract(day from period_start)=1),period_end date not null,
 shift text not null check(shift in ('day','night')),minutes integer not null check(minutes between 60 and 720),
 shift_days integer not null check(shift_days between 1 and 26),start_hour integer not null check(start_hour between 0 and 23),
 subtotal_paise bigint not null check(subtotal_paise>0),tax_paise bigint not null check(tax_paise>=0),
 status text not null default 'quoted' check(status in ('quoted','accepted','active','ended','declined','cancelled')),
 renewal_requested boolean not null default false,expires_at timestamptz not null,
 created_at timestamptz not null default now(),accepted_at timestamptz,
 unique(plan_request_id,period_start),check(period_end=(period_start+interval '1 month')::date)
);
alter table care_private.monthly_cycles enable row level security;
revoke all on care_private.monthly_cycles from public,anon,authenticated;
alter table public.care_requests add column monthly_cycle_id uuid references care_private.monthly_cycles(id);
alter table public.care_requests add column planned_start timestamptz;
alter table public.care_requests add column planned_end timestamptz;
alter table public.care_requests add constraint recurring_shift_valid check((monthly_cycle_id is null and planned_start is null and planned_end is null) or (monthly_cycle_id is not null and planned_start is not null and planned_end>planned_start));
create unique index recurring_shift_once on public.care_requests(monthly_cycle_id,planned_start) where monthly_cycle_id is not null;
alter table public.care_audit_events drop constraint care_audit_events_event_type_check;
alter table public.care_audit_events add constraint care_audit_events_event_type_check check(event_type in ('verification_review','assignment_reserved','booking_confirmed','booking_cancelled','incident_opened','incident_resolved','account_review','subscription_review'));
create function care_private.subscription_gate() returns void language plpgsql security invoker set search_path='' as $$begin
 if not exists(select 1 from care_private.subscription_control where enabled) then raise exception 'Subscriptions unavailable';end if;
end$$;
revoke all on function care_private.subscription_gate() from public,anon,authenticated;
create function care_private.monthly_quote(p_request uuid,p_start date,p_shift text,p_minutes integer,p_days integer,p_hour integer) returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid; r public.care_plan_requests%rowtype; rate care_private.rate_cards%rowtype; prior care_private.monthly_cycles%rowtype; pay bigint; subtotal bigint; tax bigint; result uuid;
begin
 actor:=care_private.require_staff(array['admin','super_admin']);perform care_private.subscription_gate();
 if p_start is null or extract(day from p_start)<>1 or p_start<= (now() at time zone 'Asia/Kolkata')::date or p_start>((now() at time zone 'Asia/Kolkata')::date+interval '90 days')::date or p_shift is null or p_shift not in ('day','night') or p_minutes is null or p_minutes not between 60 and 720 or p_days is null or p_days not between 1 and 26 or p_hour is null or p_hour not between 0 and 23 then raise exception 'Invalid terms';end if;
 if p_days>(select count(*) from generate_series(p_start::timestamp,(p_start+interval '1 month'-interval '1 day')::timestamp,interval '1 day') g where extract(isodow from g)<>7) then raise exception 'Insufficient calendar days';end if;
 if (p_shift='day' and p_hour not between 6 and 17) or (p_shift='night' and p_hour between 6 and 17) then raise exception 'Shift and start time mismatch';end if;
 select * into r from public.care_plan_requests where id=p_request for update;
 if not found or r.plan_id not in ('baby-month','elder-month') or not r.non_emergency or (r.plan_id='baby-month' and not r.guardian_consent) or r.status not in ('requested','quoted') then raise exception 'Plan unavailable';end if;
 select * into prior from care_private.monthly_cycles where plan_request_id=r.id order by period_start desc limit 1 for update;
 if found and (not prior.renewal_requested or prior.status not in ('active','ended') or prior.period_end<>p_start) then raise exception 'Renewal not requested';end if;
 select * into rate from care_private.rate_cards where postal_code=r.postal_code and service_id=case when r.plan_id='baby-month' then 'baby-care' else 'elder-care' end and shift=p_shift and effective_from<=now() order by effective_from desc limit 1;
 if not found then raise exception 'Approved price missing';end if;
 pay:=greatest(rate.minimum_pay_paise,ceil(p_minutes::numeric*rate.hourly_pay_paise/60));
 subtotal:=ceil((pay+ceil(pay::numeric*rate.overhead_bps/10000))*10000/(10000-rate.margin_bps));
 tax:=ceil(subtotal::numeric*rate.tax_bps/10000);
 insert into care_private.monthly_cycles(plan_request_id,family_id,rate_id,previous_id,period_start,period_end,shift,minutes,shift_days,start_hour,subtotal_paise,tax_paise,expires_at)
 values(r.id,r.family_id,rate.id,prior.id,p_start,(p_start+interval '1 month')::date,p_shift,p_minutes,p_days,p_hour,subtotal*p_days,tax*p_days,least(now()+interval '7 days',p_start::timestamp at time zone 'Asia/Kolkata')) returning id into result;
 update public.care_plan_requests set status='quoted' where id=r.id;
 insert into public.care_audit_events(actor_id,event_type,subject_id,decision) values(actor,'subscription_review',result,'quoted');return result;
end$$;
create function care_private.monthly_list(p_staff boolean) returns table(id uuid,plan_request_id uuid,plan_id text,period_start date,period_end date,shift text,minutes integer,shift_days integer,start_hour integer,subtotal_paise bigint,tax_paise bigint,status text,renewal_requested boolean,expires_at timestamptz) language plpgsql security definer set search_path='' as $$
declare actor uuid;
begin
 if p_staff is true then actor:=care_private.require_staff(array['admin','super_admin']);else actor:=care_private.require_booking_actor();end if;
 return query select c.id,c.plan_request_id,r.plan_id,c.period_start,c.period_end,c.shift,c.minutes,c.shift_days,c.start_hour,c.subtotal_paise,c.tax_paise,c.status,c.renewal_requested,c.expires_at from care_private.monthly_cycles c join public.care_plan_requests r on r.id=c.plan_request_id where p_staff is true or c.family_id=actor order by c.created_at desc limit 100;
end$$;
create function care_private.monthly_manage(p_id uuid,p_action text) returns void language plpgsql security definer set search_path='' as $$
declare actor uuid; c care_private.monthly_cycles%rowtype; r public.care_plan_requests%rowtype; target text; d date; t timestamptz; n integer:=0;
begin
 perform care_private.subscription_gate();
 if p_action in ('activate','end') then actor:=care_private.require_staff(array['admin','super_admin']);else actor:=care_private.require_booking_actor();end if;
 select * into c from care_private.monthly_cycles where id=p_id for update;
 if not found then raise exception 'Cycle unavailable';end if;
 select * into r from public.care_plan_requests where id=c.plan_request_id;
 if p_action not in ('activate','end') and (actor<>c.family_id or not exists(select 1 from public.care_accounts a where a.id=actor and a.active and a.role='family')) then raise exception 'Access denied';end if;
 target:=c.status;
 if p_action='accept' and c.status='quoted' and c.expires_at>now() then target:='accepted';
 elsif p_action='decline' and c.status='quoted' then target:='declined';
 elsif p_action='renew' and c.status in ('active','ended') and not c.renewal_requested then update care_private.monthly_cycles set renewal_requested=true where id=c.id;
 elsif p_action='activate' and c.status='accepted' and c.period_start::timestamp at time zone 'Asia/Kolkata'>now() and exists(select 1 from public.care_accounts a where a.id=c.family_id and a.active and a.role='family') then
  -- First N Monday-Saturday days, explicitly shown in quote. Requests only; dispatch and acceptance remain individual.
  for d in select g::date from generate_series(c.period_start::timestamp,(c.period_end-1)::timestamp,interval '1 day') g where extract(isodow from g)<>7 order by g limit c.shift_days loop
   t:=(d::timestamp+make_interval(hours=>c.start_hour)) at time zone 'Asia/Kolkata';
   insert into public.care_requests(family_id,service_id,postal_code,shift,guardian_consent,non_emergency,idempotency_key,monthly_cycle_id,planned_start,planned_end)
   values(c.family_id,case when r.plan_id='baby-month' then 'baby-care' else 'elder-care' end,r.postal_code,c.shift,r.guardian_consent,true,gen_random_uuid(),c.id,t,t+make_interval(mins=>c.minutes));
   n:=n+1;
  end loop;
  if n<>c.shift_days then raise exception 'Insufficient calendar days';end if;
  target:='active';
 elsif p_action='cancel_future' and c.status in ('accepted','active') then
  perform 1 from public.care_requests q where q.monthly_cycle_id=c.id order by q.id for update;
  if exists(select 1 from public.care_requests q where q.monthly_cycle_id=c.id and q.status not in ('requested','screening','cancelled','completed')) then raise exception 'Staff must reconcile assigned care first';end if;
  update public.care_requests set status='cancelled' where monthly_cycle_id=c.id and status in ('requested','screening');target:='cancelled';
 elsif p_action='end' and c.status='active' and c.period_end::timestamp at time zone 'Asia/Kolkata'<=now() and not exists(select 1 from public.care_requests q where q.monthly_cycle_id=c.id and q.status not in ('completed','cancelled')) then target:='ended';
 else raise exception 'Invalid subscription transition';end if;
 update care_private.monthly_cycles set status=target,accepted_at=case when p_action='accept' then now() else accepted_at end where id=c.id;
 insert into public.care_audit_events(actor_id,event_type,subject_id,decision) values(actor,'subscription_review',c.id,p_action);
end$$;
-- Avoid conflicting proposed slot times and protect accepted monthly pricing. Each visit remains an individually consented booking.
create function care_private.guard_recurring_assignment() returns trigger language plpgsql security definer set search_path='' as $$
declare r public.care_requests%rowtype;
begin select * into r from public.care_requests where id=new.request_id;
 if r.monthly_cycle_id is not null and (lower(new.period)<>r.planned_start or upper(new.period)<>r.planned_end or not exists(select 1 from care_private.monthly_cycles c where c.id=r.monthly_cycle_id and c.status='active')) then raise exception 'Recurring slot unavailable';end if;
 return new;end$$;
revoke all on function care_private.guard_recurring_assignment() from public,anon,authenticated;
create trigger recurring_assignment_guard before insert on public.care_assignments for each row execute function care_private.guard_recurring_assignment();
-- Staff sees only monthly plan requests via existing RLS + role check.
create policy staff_monthly_plans on public.care_plan_requests for select to authenticated using((select auth.jwt()->>'aal')='aal2' and plan_id in ('baby-month','elder-month') and exists(select 1 from public.care_accounts a where a.id=(select auth.uid()) and a.active and a.role in ('admin','super_admin')));
revoke all on function care_private.monthly_quote(uuid,date,text,integer,integer,integer),care_private.monthly_list(boolean),care_private.monthly_manage(uuid,text) from public,anon,authenticated;
grant execute on function care_private.monthly_quote(uuid,date,text,integer,integer,integer),care_private.monthly_list(boolean),care_private.monthly_manage(uuid,text) to authenticated;
create function public.care_monthly_quote(p_request uuid,p_start date,p_shift text,p_minutes integer,p_days integer,p_hour integer) returns uuid language sql security invoker set search_path='' as $$select care_private.monthly_quote(p_request,p_start,p_shift,p_minutes,p_days,p_hour)$$;
create function public.care_monthly_list(p_staff boolean) returns table(id uuid,plan_request_id uuid,plan_id text,period_start date,period_end date,shift text,minutes integer,shift_days integer,start_hour integer,subtotal_paise bigint,tax_paise bigint,status text,renewal_requested boolean,expires_at timestamptz) language sql security invoker set search_path='' as $$select * from care_private.monthly_list(p_staff)$$;
create function public.care_monthly_manage(p_id uuid,p_action text) returns void language sql security invoker set search_path='' as $$select care_private.monthly_manage(p_id,p_action)$$;
revoke all on function public.care_monthly_quote(uuid,date,text,integer,integer,integer),public.care_monthly_list(boolean),public.care_monthly_manage(uuid,text) from public,anon,authenticated;
grant execute on function public.care_monthly_quote(uuid,date,text,integer,integer,integer),public.care_monthly_list(boolean),public.care_monthly_manage(uuid,text) to authenticated;
create or replace function care_private.price_offer() returns trigger language plpgsql security definer set search_path='' as $$
declare req public.care_requests%rowtype; rate care_private.rate_cards%rowtype; pay bigint; overhead bigint; subtotal bigint; tax bigint; duration numeric;
begin
 select * into req from public.care_requests where id=new.request_id;
 if req.monthly_cycle_id is not null then
 select rc.* into rate from care_private.rate_cards rc join care_private.monthly_cycles c on c.rate_id=rc.id where c.id=req.monthly_cycle_id and c.status='active';
 else
 select * into rate from care_private.rate_cards where postal_code=req.postal_code and service_id=req.service_id and shift=req.shift and effective_from<=now() order by effective_from desc limit 1;
 end if;
 if not found then raise exception 'No approved rate card';end if;
 duration:=extract(epoch from(new.ends_at-new.starts_at))/3600;
 if duration<=0 or duration>12 then raise exception 'Invalid duration';end if;
 pay:=greatest(rate.minimum_pay_paise,ceil(duration*rate.hourly_pay_paise));
 overhead:=ceil(pay::numeric*rate.overhead_bps/10000);
 subtotal:=ceil((pay+overhead)::numeric*10000/(10000-rate.margin_bps));
 tax:=ceil(subtotal::numeric*rate.tax_bps/10000);
 new.rate_card_id:=rate.id;new.caregiver_pay_paise:=pay;new.service_subtotal_paise:=subtotal;new.tax_paise:=tax;new.family_price_paise:=subtotal+tax;
 return new;
end $$;

commit;
