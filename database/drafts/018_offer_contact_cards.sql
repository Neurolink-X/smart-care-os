-- Batch projection of service location and authorized visit contact. No new public data grants.
begin;
create function care_private.offer_contacts(p_offers uuid[]) returns table(offer_id uuid,postal_code text,locality text,city text,state text,line1 text,landmark text,contact_name text,phone text,label text)
language plpgsql security definer set search_path='' as $$
declare actor uuid; actor_role text;
begin
 actor:=care_private.require_booking_actor();
 select a.role into actor_role from public.care_accounts a where a.id=actor and a.active and a.approval_status='approved';
 if actor_role is null or actor_role not in ('family','caregiver','dispatcher','admin','super_admin') then raise exception 'Access denied' using errcode='42501';end if;
 if actor_role in ('dispatcher','admin','super_admin') then perform care_private.require_staff(array['dispatcher','admin','super_admin']);end if;
 if p_offers is null or cardinality(p_offers)>100 then raise exception 'Invalid offer selection' using errcode='22023';end if;
 return query
 select o.id,r.postal_code,
  case when access.full_contact or access.area_only then d.locality end,
  case when access.full_contact or access.area_only then d.city end,
  case when access.full_contact or access.area_only then d.state end,
  case when access.full_contact then d.line1 end,
  case when access.full_contact then d.landmark end,
  case when access.full_contact then d.contact_name end,
  case when access.full_contact then d.phone end,
  case when access.full_contact then d.label end
 from public.care_booking_offers o
 join public.care_requests r on r.id=o.request_id and r.family_id=o.family_id
 left join public.care_assignments a on a.id=o.assignment_id and a.request_id=r.id and a.caregiver_id=o.caregiver_id
 left join care_private.service_addresses d on d.id=r.address_id and d.family_id=r.family_id
 cross join lateral (select
 (actor_role in ('dispatcher','admin','super_admin') or (actor_role='family' and o.family_id=actor) or
 (actor_role='caregiver' and o.caregiver_id=actor and o.lifecycle_status in ('confirmed','in_progress') and r.status in ('confirmed','in_progress') and a.status in ('confirmed','in_progress'))) as full_contact,
 (actor_role='caregiver' and o.caregiver_id=actor and o.lifecycle_status='proposal' and o.status in ('offered','accepted') and o.expires_at>now() and r.status='awaiting_confirmation' and a.status='reserved') as area_only
 ) access
 where o.id=any(p_offers) and (actor_role in ('dispatcher','admin','super_admin') or (actor_role='family' and o.family_id=actor) or (actor_role='caregiver' and o.caregiver_id=actor));
end$$;
create function public.care_offer_contacts(p_offers uuid[]) returns table(offer_id uuid,postal_code text,locality text,city text,state text,line1 text,landmark text,contact_name text,phone text,label text)
language sql security invoker set search_path='' as $$select * from care_private.offer_contacts(p_offers)$$;
revoke all on function care_private.offer_contacts(uuid[]),public.care_offer_contacts(uuid[]) from public,anon,authenticated;
grant execute on function care_private.offer_contacts(uuid[]),public.care_offer_contacts(uuid[]) to authenticated;
-- Staff-only bounded projection includes unassigned orders; no raw account or auth-table access.
create function care_private.staff_order_details(p_requests uuid[]) returns table(request_id uuid,postal_code text,locality text,city text,state text,line1 text,landmark text,contact_name text,phone text,label text,family_id uuid,caregiver_id uuid,assignment_status text,provider_display_name text,starts_at timestamptz,ends_at timestamptz,offer_status text,quote_paise integer,worker_pay_paise integer,family_accepted boolean,caregiver_accepted boolean,monthly_cycle_id uuid,guardian_consent boolean)
language plpgsql security definer set search_path='' as $$
begin
 perform care_private.require_staff(array['dispatcher','admin','super_admin']);
 if p_requests is null or cardinality(p_requests)>100 then raise exception 'Invalid order selection' using errcode='22023';end if;
 return query select r.id,r.postal_code,d.locality,d.city,d.state,d.line1,d.landmark,d.contact_name,d.phone,d.label,r.family_id,a.caregiver_id,a.status,o.provider_display_name,coalesce(o.starts_at,lower(a.period),r.planned_start),coalesce(o.ends_at,upper(a.period),r.planned_end),o.status,o.family_price_paise,o.caregiver_pay_paise,o.family_accepted_at is not null,o.caregiver_accepted_at is not null,r.monthly_cycle_id,r.guardian_consent
 from public.care_requests r
 left join care_private.service_addresses d on d.id=r.address_id and d.family_id=r.family_id
 left join lateral(select x.* from public.care_assignments x where x.request_id=r.id order by (x.status in ('reserved','confirmed','in_progress')) desc,x.created_at desc,x.id limit 1) a on true
 left join lateral(select x.* from public.care_booking_offers x where x.assignment_id=a.id order by x.created_at desc,x.id limit 1) o on true
 where r.id=any(p_requests);
end$$;
create function public.care_staff_order_details(p_requests uuid[]) returns table(request_id uuid,postal_code text,locality text,city text,state text,line1 text,landmark text,contact_name text,phone text,label text,family_id uuid,caregiver_id uuid,assignment_status text,provider_display_name text,starts_at timestamptz,ends_at timestamptz,offer_status text,quote_paise integer,worker_pay_paise integer,family_accepted boolean,caregiver_accepted boolean,monthly_cycle_id uuid,guardian_consent boolean)
language sql security invoker set search_path='' as $$select * from care_private.staff_order_details(p_requests)$$;
create function care_private.staff_plan_contacts(p_plans uuid[]) returns table(plan_id uuid,postal_code text,locality text,city text,state text,line1 text,landmark text,contact_name text,phone text,label text)
language plpgsql security definer set search_path='' as $$
begin
 perform care_private.require_staff(array['admin','super_admin']);
 if p_plans is null or cardinality(p_plans)>100 then raise exception 'Invalid plan selection' using errcode='22023';end if;
 return query select r.id,r.postal_code,d.locality,d.city,d.state,d.line1,d.landmark,d.contact_name,d.phone,d.label
 from public.care_plan_requests r left join care_private.service_addresses d on d.id=r.address_id and d.family_id=r.family_id where r.id=any(p_plans);
end$$;
create function public.care_staff_plan_contacts(p_plans uuid[]) returns table(plan_id uuid,postal_code text,locality text,city text,state text,line1 text,landmark text,contact_name text,phone text,label text)
language sql security invoker set search_path='' as $$select * from care_private.staff_plan_contacts(p_plans)$$;
revoke all on function care_private.staff_order_details(uuid[]),public.care_staff_order_details(uuid[]),care_private.staff_plan_contacts(uuid[]),public.care_staff_plan_contacts(uuid[]) from public,anon,authenticated;
grant execute on function care_private.staff_order_details(uuid[]),public.care_staff_order_details(uuid[]),care_private.staff_plan_contacts(uuid[]),public.care_staff_plan_contacts(uuid[]) to authenticated;
commit;
