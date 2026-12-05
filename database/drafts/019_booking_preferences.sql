-- Add customer preferences separately from agreed/assigned schedules. Existing requests stay intact.
begin;
alter table public.care_requests add column requested_start timestamptz,add column requested_end timestamptz,add column care_need text;
alter table public.care_plan_requests add column requested_month date,add column requested_hour integer,add column requested_minutes integer,add column requested_days integer,add column care_need text;
create function care_private.valid_care_need(p_service text,p_need text) returns boolean language sql immutable set search_path='' as $$select coalesce(p_need='general' or case p_service when 'baby-care' then p_need in ('routine','supervision','meal-support') when 'elder-care' then p_need in ('daily-living','mobility','companionship','meal-support') when 'recovery-care' then p_need in ('daily-living','mobility') when 'home-nursing' then p_need='clinical-assessment' when 'physiotherapy' then p_need='clinical-assessment' else false end,false)$$;
revoke all on function care_private.valid_care_need(text,text) from public,anon,authenticated;
grant execute on function care_private.valid_care_need(text,text) to authenticated;
alter table public.care_requests add constraint requested_schedule_valid check((requested_start is null and requested_end is null and care_need is null) or (requested_start is not null and requested_end is not null and extract(epoch from requested_end-requested_start)/3600 in (1,2,4,6,8,10,12) and shift=case when extract(hour from requested_start at time zone 'Asia/Kolkata') between 6 and 17 then 'day' else 'night' end and care_private.valid_care_need(service_id,care_need)));
alter table public.care_plan_requests add constraint requested_month_valid check((requested_month is null and requested_hour is null and requested_minutes is null and requested_days is null and care_need is null) or (requested_month is not null and extract(day from requested_month)=1 and requested_hour is not null and requested_hour between 6 and 17 and requested_minutes is not null and requested_minutes in (120,240,480) and requested_days is not null and requested_days in (12,24) and care_private.valid_care_need(case when plan_id='baby-month' then 'baby-care' when plan_id='elder-month' then 'elder-care' end,care_need)));
grant insert(requested_start,requested_end,care_need),select(requested_start,requested_end,care_need) on public.care_requests to authenticated;
grant insert(requested_month,requested_hour,requested_minutes,requested_days,care_need) on public.care_plan_requests to authenticated;
create policy family_schedule_required on public.care_requests as restrictive for insert to authenticated with check(requested_start>now() and requested_start<=now()+interval '90 days' and requested_end is not null and care_need is not null);
create policy family_month_preference_required on public.care_plan_requests as restrictive for insert to authenticated with check(requested_month::timestamp at time zone 'Asia/Kolkata'>now() and requested_month::timestamp at time zone 'Asia/Kolkata'<=now()+interval '90 days' and requested_hour is not null and requested_minutes is not null and requested_days is not null and care_need is not null);
-- Copy the structured care preference into generated visits, never private medical notes.
create function care_private.inherit_month_need() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.monthly_cycle_id is not null then
 select p.care_need into new.care_need from care_private.monthly_cycles c join public.care_plan_requests p on p.id=c.plan_request_id where c.id=new.monthly_cycle_id and c.family_id=new.family_id;
 if new.care_need is not null then new.requested_start:=new.planned_start;new.requested_end:=new.planned_end;
 -- Actual monthly quote can have other durations than the initial preference. Keep preference fields empty when not representable.
 if extract(epoch from new.requested_end-new.requested_start)/3600 not in (1,2,4,6,8,10,12) then new.requested_start:=null;new.requested_end:=null;new.care_need:=null;end if;
 end if;
 end if;
 return new;
end$$;
revoke all on function care_private.inherit_month_need() from public,anon,authenticated;
create trigger inherit_month_need before insert on public.care_requests for each row execute function care_private.inherit_month_need();
commit;
