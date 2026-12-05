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
commit;
