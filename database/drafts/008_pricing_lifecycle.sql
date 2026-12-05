-- Unapplied staging draft. No default prices, no live financial transactions.
begin;
create table care_private.rate_cards(
 id uuid primary key default gen_random_uuid(),
 postal_code text not null check(postal_code ~ '^[1-9][0-9]{5}$'),
 service_id text not null check(service_id in ('baby-care','elder-care','home-nursing','recovery-care','physiotherapy')),
 shift text not null check(shift in ('day','night')),
 effective_from timestamptz not null,
 hourly_pay_paise integer not null check(hourly_pay_paise between 1 and 1000000),
 minimum_pay_paise integer not null check(minimum_pay_paise between 1 and 10000000),
 overhead_bps integer not null check(overhead_bps between 0 and 10000),
 margin_bps integer not null check(margin_bps between 0 and 5000),
 tax_bps integer not null check(tax_bps between 0 and 3000),
 approved_by uuid not null references public.care_accounts(id),
 created_at timestamptz not null default now(),
 unique(postal_code,service_id,shift,effective_from)
);
alter table care_private.rate_cards enable row level security;
revoke all on care_private.rate_cards from public,anon,authenticated;
alter table public.care_booking_offers add column rate_card_id uuid references care_private.rate_cards(id);
alter table public.care_booking_offers add column service_subtotal_paise integer;
alter table public.care_booking_offers add column tax_paise integer;
alter table public.care_booking_offers add column lifecycle_status text not null default 'proposal' check(lifecycle_status in ('proposal','confirmed','in_progress','completed','cancelled','incident_review'));
alter table public.care_booking_offers add column checked_in_at timestamptz;
alter table public.care_booking_offers add column completed_at timestamptz;
create function care_private.add_rate(p_pin text,p_service text,p_shift text,p_hourly integer,p_minimum integer,p_overhead integer,p_margin integer,p_tax integer) returns uuid
 language plpgsql security definer set search_path='' as $$
declare actor uuid; result uuid;
begin
 actor:=care_private.require_staff(array['admin','super_admin']);
 insert into care_private.rate_cards(postal_code,service_id,shift,effective_from,hourly_pay_paise,minimum_pay_paise,overhead_bps,margin_bps,tax_bps,approved_by)
 values(p_pin,p_service,p_shift,clock_timestamp(),p_hourly,p_minimum,p_overhead,p_margin,p_tax,actor) returning id into result;
 return result;
end $$;
create function care_private.price_offer() returns trigger language plpgsql security definer set search_path='' as $$
declare req public.care_requests%rowtype; rate care_private.rate_cards%rowtype; pay bigint; overhead bigint; subtotal bigint; tax bigint; duration numeric;
begin
 select * into req from public.care_requests where id=new.request_id;
 select * into rate from care_private.rate_cards where postal_code=req.postal_code and service_id=req.service_id and shift=req.shift and effective_from<=now() order by effective_from desc limit 1;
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
revoke all on function care_private.price_offer() from public,anon,authenticated;
create trigger apply_approved_price before insert on public.care_booking_offers for each row execute function care_private.price_offer();
-- Replace direct public manual quote endpoint with an automatic-price endpoint.
revoke execute on function public.care_publish_offer(uuid,integer,integer,text,text),care_private.publish_offer(uuid,integer,integer,text,text) from authenticated;
create function care_private.publish_priced(p_request uuid,p_name text,p_scope text) returns uuid language plpgsql security definer set search_path='' as $$
begin
 -- Existing publish function enforces staff permissions, reservation and feature gates; trigger sets authoritative amounts.
 return care_private.publish_offer(p_request,1,1,p_name,p_scope);
end $$;
create function care_private.list_rates() returns table(postal_code text,service_id text,shift text,hourly_pay_paise integer,minimum_pay_paise integer,overhead_bps integer,margin_bps integer,tax_bps integer,effective_from timestamptz)
 language plpgsql security definer set search_path='' as $$
begin
 perform care_private.require_staff(array['admin','super_admin']);
 return query select distinct on(r.postal_code,r.service_id,r.shift) r.postal_code,r.service_id,r.shift,r.hourly_pay_paise,r.minimum_pay_paise,r.overhead_bps,r.margin_bps,r.tax_bps,r.effective_from from care_private.rate_cards r order by r.postal_code,r.service_id,r.shift,r.effective_from desc limit 200;
end $$;
create function care_private.priced_offers() returns table(id uuid,service_id text,starts_at timestamptz,ends_at timestamptz,expires_at timestamptz,amount_paise integer,provider_display_name text,scope_summary text,status text,accepted boolean,subtotal_paise integer,tax_paise integer,lifecycle_status text)
 language plpgsql security definer set search_path='' as $$
declare actor uuid;
begin
 actor:=care_private.require_booking_actor();
 return query select o.id,o.service_id,o.starts_at,o.ends_at,o.expires_at,
 case when o.family_id=actor then o.family_price_paise else o.caregiver_pay_paise end,
 case when o.family_id=actor then o.provider_display_name else null end,o.scope_summary,
 case when o.lifecycle_status='proposal' and o.status in ('offered','accepted') and o.expires_at<=now() then 'expired' else o.status end,
 case when o.family_id=actor then o.family_accepted_at is not null else o.caregiver_accepted_at is not null end,
 case when o.family_id=actor then o.service_subtotal_paise else null end,case when o.family_id=actor then o.tax_paise else null end,o.lifecycle_status
 from public.care_booking_offers o where actor in (o.family_id,o.caregiver_id) order by o.created_at desc limit 50;
end $$;
-- Separate lifecycle switch: never enable until the care pilot and evidence workflow pass.
create table care_private.lifecycle_control(singleton boolean primary key default true check(singleton),enabled boolean not null default false);
insert into care_private.lifecycle_control values(true,false);
alter table care_private.lifecycle_control enable row level security;
revoke all on care_private.lifecycle_control from public,anon,authenticated;
create function care_private.advance_booking(p_request uuid,p_action text,p_attested boolean) returns text
 language plpgsql security definer set search_path='' as $$
declare actor uuid; req public.care_requests%rowtype; a public.care_assignments%rowtype; o public.care_booking_offers%rowtype; target text; audit_type text;
begin
 actor:=care_private.require_staff(array['dispatcher','admin','super_admin']);
 if not exists(select 1 from care_private.lifecycle_control where enabled) or p_attested is distinct from true then raise exception 'Lifecycle unavailable';end if;
 select * into req from public.care_requests where id=p_request for update;
 if not found then raise exception 'Request unavailable';end if;
 select * into a from public.care_assignments where request_id=req.id and status in ('reserved','confirmed','in_progress') for update;
 if not found then raise exception 'Assignment unavailable';end if;
 select * into o from public.care_booking_offers where assignment_id=a.id for update;
 if not found then raise exception 'Offer unavailable';end if;
 if p_action in ('confirm','check_in') then
  if not exists(select 1 from public.care_accounts c where c.id=o.caregiver_id and c.active and c.role='caregiver') or not exists(select 1 from public.care_accounts f where f.id=o.family_id and f.active and f.role='family') then raise exception 'Account unavailable';end if;
  if not exists(select 1 from public.caregiver_applications v where v.caregiver_id=o.caregiver_id and v.service_id=o.service_id and v.status='approved' and v.identity_verified and v.background_verified and v.safeguarding_verified and v.credential_verified and v.references_verified and v.documents_reviewed and v.verification_expires_at>o.ends_at and (o.service_id not in ('home-nursing','physiotherapy') or (v.license_verified and v.license_expires_at>o.ends_at))) then raise exception 'Verification unavailable';end if;
  if not exists(select 1 from public.care_availability v where v.caregiver_id=o.caregiver_id and v.postal_code=req.postal_code and v.starts_at<=o.starts_at and v.ends_at>=o.ends_at) or (req.service_id='baby-care' and not req.guardian_consent) then raise exception 'Care conditions unavailable';end if;
 end if;
 if p_action='confirm' and req.status='awaiting_confirmation' and a.status='reserved' and o.status='accepted' and o.lifecycle_status='proposal' and o.family_accepted_at is not null and o.caregiver_accepted_at is not null and o.rate_card_id is not null and o.expires_at>now() then
  target:='confirmed';audit_type:='booking_confirmed';
 elsif p_action='check_in' and req.status='confirmed' and a.status='confirmed' and o.lifecycle_status='confirmed' and now()>=o.starts_at-interval '15 minutes' and now()<o.ends_at then
  target:='in_progress';audit_type:='booking_confirmed';
 elsif p_action='complete' and req.status='in_progress' and a.status='in_progress' and o.lifecycle_status='in_progress' and now()>=o.ends_at then
  target:='completed';audit_type:='booking_confirmed';
 elsif p_action='cancel' and req.status in ('awaiting_confirmation','confirmed') and a.status in ('reserved','confirmed') and now()<o.starts_at then
  target:='cancelled';audit_type:='booking_cancelled';
 elsif p_action='incident' and req.status='in_progress' and a.status='in_progress' and o.lifecycle_status='in_progress' then
  target:='incident_review';audit_type:='incident_opened';
 else raise exception 'Invalid lifecycle transition';end if;
 update public.care_requests set status=target where id=req.id;
 if target<>'incident_review' then update public.care_assignments set status=target where id=a.id;end if;
 update public.care_booking_offers set lifecycle_status=target,status=case when target='cancelled' then 'cancelled' else status end,checked_in_at=case when target='in_progress' then now() else checked_in_at end,completed_at=case when target='completed' then now() else completed_at end where id=o.id;
 insert into public.care_audit_events(actor_id,request_id,event_type,offer_id,decision) values(actor,req.id,audit_type,o.id,p_action);
 return target;
end $$;
-- Staff visibility restricted to active lifecycle rows. No broad write grants.
create policy staff_active_care on public.care_requests for select to authenticated using(
 (select auth.jwt()->>'aal')='aal2' and status in ('confirmed','in_progress','incident_review')
 and exists(select 1 from public.care_accounts a where a.id=(select auth.uid()) and a.active and a.role in ('dispatcher','admin','super_admin'))
);
revoke all on function care_private.add_rate(text,text,text,integer,integer,integer,integer,integer),care_private.publish_priced(uuid,text,text),care_private.list_rates(),care_private.priced_offers(),care_private.advance_booking(uuid,text,boolean) from public,anon,authenticated;
grant execute on function care_private.add_rate(text,text,text,integer,integer,integer,integer,integer),care_private.publish_priced(uuid,text,text),care_private.list_rates(),care_private.priced_offers(),care_private.advance_booking(uuid,text,boolean) to authenticated;
create function public.care_add_rate(p_pin text,p_service text,p_shift text,p_hourly integer,p_minimum integer,p_overhead integer,p_margin integer,p_tax integer) returns uuid language sql security invoker set search_path='' as $$ select care_private.add_rate(p_pin,p_service,p_shift,p_hourly,p_minimum,p_overhead,p_margin,p_tax) $$;
create function public.care_publish_priced(p_request uuid,p_name text,p_scope text) returns uuid language sql security invoker set search_path='' as $$ select care_private.publish_priced(p_request,p_name,p_scope) $$;
create function public.care_list_rates() returns table(postal_code text,service_id text,shift text,hourly_pay_paise integer,minimum_pay_paise integer,overhead_bps integer,margin_bps integer,tax_bps integer,effective_from timestamptz) language sql security invoker set search_path='' as $$ select * from care_private.list_rates() $$;
create function public.care_priced_offers() returns table(id uuid,service_id text,starts_at timestamptz,ends_at timestamptz,expires_at timestamptz,amount_paise integer,provider_display_name text,scope_summary text,status text,accepted boolean,subtotal_paise integer,tax_paise integer,lifecycle_status text) language sql security invoker set search_path='' as $$ select * from care_private.priced_offers() $$;
create function public.care_advance_booking(p_request uuid,p_action text,p_attested boolean) returns text language sql security invoker set search_path='' as $$ select care_private.advance_booking(p_request,p_action,p_attested) $$;
revoke all on function public.care_add_rate(text,text,text,integer,integer,integer,integer,integer),public.care_publish_priced(uuid,text,text),public.care_list_rates(),public.care_priced_offers(),public.care_advance_booking(uuid,text,boolean) from public,anon,authenticated;
grant execute on function public.care_add_rate(text,text,text,integer,integer,integer,integer,integer),public.care_publish_priced(uuid,text,text),public.care_list_rates(),public.care_priced_offers(),public.care_advance_booking(uuid,text,boolean) to authenticated;
commit;
