-- Transactional in-app event delivery. No external messaging, no PII in notification payloads.
begin;
alter table public.care_notifications drop constraint care_notifications_kind_check;
alter table public.care_notifications add constraint care_notifications_kind_check check(kind in ('request_update','application_update','plan_update','support_update','credential_reminder','subscription_reminder','request_received','request_matching','offer_ready','worker_offer','worker_accepted','customer_accepted','offer_ready_to_confirm','booking_confirmed','care_started','care_completed','booking_cancelled','offer_released','staff_new_request','staff_new_plan','monthly_request_received','monthly_quote_ready','monthly_quote_accepted','monthly_activated','monthly_declined','monthly_cancelled','monthly_ended','care_incident'));
create function care_private.notify_booking_staff(p_kind text,p_commercial boolean) returns void language sql security definer set search_path='' as $$
 insert into public.care_notifications(owner_id,kind,dedupe_key)
 select a.id,p_kind,gen_random_uuid() from public.care_accounts a
 where a.active and a.approval_status='approved' and (a.role in ('admin','super_admin') or (not p_commercial and a.role='dispatcher'));
$$;
create function care_private.booking_request_event() returns trigger language plpgsql security definer set search_path='' as $$
declare k text;
begin
 if tg_op='INSERT' then
  -- Monthly activation already sends a single plan event; avoid a notification per generated visit.
  if new.monthly_cycle_id is null then
   insert into public.care_notifications(owner_id,kind,dedupe_key) values(new.family_id,'request_received',gen_random_uuid());
   perform care_private.notify_booking_staff('staff_new_request',false);
  end if;
 elsif old.status is distinct from new.status then
  k:=case new.status when 'screening' then 'request_matching' when 'confirmed' then 'booking_confirmed' when 'in_progress' then 'care_started' when 'completed' then 'care_completed' when 'cancelled' then 'booking_cancelled' when 'incident_review' then 'care_incident' else null end;
  if k is not null then insert into public.care_notifications(owner_id,kind,dedupe_key) values(new.family_id,k,gen_random_uuid());end if;
 end if;
 return new;
end$$;
create function care_private.booking_offer_event() returns trigger language plpgsql security definer set search_path='' as $$
declare k text;
begin
 if tg_op='INSERT' then
  insert into public.care_notifications(owner_id,kind,dedupe_key) values(new.family_id,'offer_ready',gen_random_uuid()),(new.caregiver_id,'worker_offer',gen_random_uuid());
 else
  if old.caregiver_accepted_at is null and new.caregiver_accepted_at is not null then insert into public.care_notifications(owner_id,kind,dedupe_key) values(new.family_id,'worker_accepted',gen_random_uuid());end if;
  if old.family_accepted_at is null and new.family_accepted_at is not null then insert into public.care_notifications(owner_id,kind,dedupe_key) values(new.caregiver_id,'customer_accepted',gen_random_uuid());end if;
  if old.status is distinct from new.status and new.status='accepted' and new.family_accepted_at is not null and new.caregiver_accepted_at is not null then perform care_private.notify_booking_staff('offer_ready_to_confirm',false);end if;
  if old.lifecycle_status is distinct from new.lifecycle_status then
   k:=case new.lifecycle_status when 'confirmed' then 'booking_confirmed' when 'in_progress' then 'care_started' when 'completed' then 'care_completed' when 'cancelled' then 'booking_cancelled' when 'incident_review' then 'care_incident' else null end;
   if k is not null then insert into public.care_notifications(owner_id,kind,dedupe_key) values(new.caregiver_id,k,gen_random_uuid());end if;
  elsif old.status is distinct from new.status and new.status in ('declined','expired','cancelled') then
   insert into public.care_notifications(owner_id,kind,dedupe_key) values(new.family_id,'offer_released',gen_random_uuid()),(new.caregiver_id,'offer_released',gen_random_uuid());
  end if;
 end if;
 return new;
end$$;
create function care_private.monthly_request_event() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.care_notifications(owner_id,kind,dedupe_key) values(new.family_id,'monthly_request_received',gen_random_uuid());
 perform care_private.notify_booking_staff('staff_new_plan',true);
 return new;
end$$;
create function care_private.monthly_cycle_event() returns trigger language plpgsql security definer set search_path='' as $$
declare k text;
begin
 if tg_op='INSERT' then
  if new.status='quoted' then insert into public.care_notifications(owner_id,kind,dedupe_key) values(new.family_id,'monthly_quote_ready',gen_random_uuid());end if;
 elsif old.status is distinct from new.status then
  k:=case new.status when 'accepted' then 'monthly_quote_accepted' when 'active' then 'monthly_activated' when 'declined' then 'monthly_declined' when 'cancelled' then 'monthly_cancelled' when 'ended' then 'monthly_ended' else null end;
  if k is not null then insert into public.care_notifications(owner_id,kind,dedupe_key) values(new.family_id,k,gen_random_uuid());end if;
  if new.status='accepted' then perform care_private.notify_booking_staff('monthly_quote_accepted',true);end if;
 end if;
 return new;
end$$;
revoke all on function care_private.notify_booking_staff(text,boolean),care_private.booking_request_event(),care_private.booking_offer_event(),care_private.monthly_request_event(),care_private.monthly_cycle_event() from public,anon,authenticated;
create trigger booking_request_event after insert or update of status on public.care_requests for each row execute function care_private.booking_request_event();
create trigger booking_offer_event after insert or update of status,lifecycle_status,family_accepted_at,caregiver_accepted_at on public.care_booking_offers for each row execute function care_private.booking_offer_event();
create trigger monthly_request_event after insert on public.care_plan_requests for each row execute function care_private.monthly_request_event();
create trigger monthly_cycle_event after insert or update of status on care_private.monthly_cycles for each row execute function care_private.monthly_cycle_event();
commit;
