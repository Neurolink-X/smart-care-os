-- Extend the existing recurring lifecycle to recovery assistance.
begin;
alter table public.care_plan_requests drop constraint care_plan_requests_plan_id_check;
alter table public.care_plan_requests add constraint care_plan_requests_plan_id_check check(plan_id in ('baby-day','baby-night','baby-month','elder-day','elder-month','elder-night','recovery-month'));
alter table public.care_plan_requests drop constraint requested_month_valid;
alter table public.care_plan_requests add constraint requested_month_valid check((requested_month is null and requested_hour is null and requested_minutes is null and requested_days is null and care_need is null) or (requested_month is not null and extract(day from requested_month)=1 and requested_hour is not null and requested_hour between 6 and 17 and requested_minutes is not null and requested_minutes in (120,240,480) and requested_days is not null and requested_days in (12,24) and care_private.valid_care_need(case when plan_id='baby-month' then 'baby-care' when plan_id='elder-month' then 'elder-care' when plan_id='recovery-month' then 'recovery-care' end,care_need)));
alter policy staff_monthly_plans on public.care_plan_requests using((select auth.jwt()->>'aal')='aal2' and plan_id in ('baby-month','elder-month','recovery-month') and exists(select 1 from public.care_accounts a where a.id=(select auth.uid()) and a.active and a.role in ('admin','super_admin')));
create or replace function care_private.monthly_quote(p_request uuid,p_start date,p_shift text,p_minutes integer,p_days integer,p_hour integer) returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid; r public.care_plan_requests%rowtype; rate care_private.rate_cards%rowtype; prior care_private.monthly_cycles%rowtype; pay bigint; subtotal bigint; tax bigint; result uuid;
begin
 actor:=care_private.require_staff(array['admin','super_admin']);perform care_private.subscription_gate();
 if p_start is null or extract(day from p_start)<>1 or p_start<= (now() at time zone 'Asia/Kolkata')::date or p_start>((now() at time zone 'Asia/Kolkata')::date+interval '90 days')::date or p_shift is null or p_shift not in ('day','night') or p_minutes is null or p_minutes not between 60 and 720 or p_days is null or p_days not between 1 and 26 or p_hour is null or p_hour not between 0 and 23 then raise exception 'Invalid terms';end if;
 if p_days>(select count(*) from generate_series(p_start::timestamp,(p_start+interval '1 month'-interval '1 day')::timestamp,interval '1 day') g where extract(isodow from g)<>7) then raise exception 'Insufficient calendar days';end if;
 if (p_shift='day' and p_hour not between 6 and 17) or (p_shift='night' and p_hour between 6 and 17) then raise exception 'Shift and start time mismatch';end if;
 select * into r from public.care_plan_requests where id=p_request for update;
 if not found or r.plan_id not in ('baby-month','elder-month','recovery-month') or not r.non_emergency or (r.plan_id='baby-month' and not r.guardian_consent) or r.status not in ('requested','quoted') then raise exception 'Plan unavailable';end if;
 select * into prior from care_private.monthly_cycles where plan_request_id=r.id order by period_start desc limit 1 for update;
 if found and (not prior.renewal_requested or prior.status not in ('active','ended') or prior.period_end<>p_start) then raise exception 'Renewal not requested';end if;
 select * into rate from care_private.rate_cards where postal_code=r.postal_code and service_id=case r.plan_id when 'baby-month' then 'baby-care' when 'recovery-month' then 'recovery-care' else 'elder-care' end and shift=p_shift and effective_from<=now() order by effective_from desc limit 1;
 if not found then raise exception 'Approved price missing';end if;
 pay:=greatest(rate.minimum_pay_paise,ceil(p_minutes::numeric*rate.hourly_pay_paise/60));
 subtotal:=ceil((pay+ceil(pay::numeric*rate.overhead_bps/10000))*10000/(10000-rate.margin_bps));
 tax:=ceil(subtotal::numeric*rate.tax_bps/10000);
 insert into care_private.monthly_cycles(plan_request_id,family_id,rate_id,previous_id,period_start,period_end,shift,minutes,shift_days,start_hour,subtotal_paise,tax_paise,expires_at)
 values(r.id,r.family_id,rate.id,prior.id,p_start,(p_start+interval '1 month')::date,p_shift,p_minutes,p_days,p_hour,subtotal*p_days,tax*p_days,least(now()+interval '7 days',p_start::timestamp at time zone 'Asia/Kolkata')) returning id into result;
 update public.care_plan_requests set status='quoted' where id=r.id;
 insert into public.care_audit_events(actor_id,event_type,subject_id,decision) values(actor,'subscription_review',result,'quoted');return result;
end$$;
create or replace function care_private.monthly_manage(p_id uuid,p_action text) returns void language plpgsql security definer set search_path='' as $$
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
   values(c.family_id,case r.plan_id when 'baby-month' then 'baby-care' when 'recovery-month' then 'recovery-care' else 'elder-care' end,r.postal_code,c.shift,r.guardian_consent,true,gen_random_uuid(),c.id,t,t+make_interval(mins=>c.minutes));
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
commit;
