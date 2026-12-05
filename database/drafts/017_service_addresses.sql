-- Additive address book. Apply with intake closed and deploy compatible client before reopening.
begin;
create table care_private.service_addresses(
 id uuid primary key default gen_random_uuid(),
 family_id uuid not null references public.care_accounts(id),
 label text not null check(label in ('Home','Work','Other')),
 contact_name text not null check(char_length(btrim(contact_name)) between 2 and 80),
 phone text not null check(phone ~ '^[6-9][0-9]{9}$'),
 line1 text not null check(char_length(btrim(line1)) between 3 and 160),
 locality text not null check(char_length(btrim(locality)) between 2 and 100),
 landmark text not null default '' check(char_length(landmark)<=100),
 city text not null check(char_length(btrim(city)) between 2 and 80),
 state text not null check(char_length(btrim(state)) between 2 and 80),
 postal_code text not null check(postal_code ~ '^[1-9][0-9]{5}$'),
 archived boolean not null default false,
 created_at timestamptz not null default now()
);
alter table care_private.service_addresses enable row level security;
revoke all on care_private.service_addresses from public,anon,authenticated;
create index service_addresses_owner on care_private.service_addresses(family_id,archived,created_at);
alter table public.care_requests add column address_id uuid references care_private.service_addresses(id);
alter table public.care_plan_requests add column address_id uuid references care_private.service_addresses(id);
grant insert(address_id) on public.care_requests,public.care_plan_requests to authenticated;
-- Existing rows remain intact. All new direct family requests require an address.
create policy family_address_required on public.care_requests as restrictive for insert to authenticated with check(address_id is not null);
create policy plan_address_required on public.care_plan_requests as restrictive for insert to authenticated with check(address_id is not null);
create function care_private.address_actor() returns uuid language plpgsql security invoker set search_path='' as $$
declare actor uuid;
begin
 actor:=care_private.require_booking_actor();
 if not exists(select 1 from public.care_accounts a where a.id=actor and a.role='family' and a.active and a.approval_status='approved') then raise exception 'Access denied' using errcode='42501';end if;
 return actor;
end$$;
create function public.care_my_addresses() returns table(id uuid,label text,contact_name text,phone text,line1 text,locality text,landmark text,city text,state text,postal_code text) language plpgsql security definer set search_path='' as $$
declare actor uuid;
begin
 actor:=care_private.address_actor();
 return query select a.id,a.label,a.contact_name,a.phone,a.line1,a.locality,a.landmark,a.city,a.state,a.postal_code from care_private.service_addresses a where a.family_id=actor and not a.archived order by a.created_at desc,a.id limit 20;
end$$;
create function public.care_save_address(p_label text,p_name text,p_phone text,p_line1 text,p_locality text,p_landmark text,p_city text,p_state text,p_pin text) returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid; result uuid;
begin
 actor:=care_private.address_actor();
 perform 1 from public.care_accounts where id=actor for update;
 if (select count(*) from care_private.service_addresses a where a.family_id=actor and not a.archived)>=20 then raise exception 'Address limit reached' using errcode='22023';end if;
 insert into care_private.service_addresses(family_id,label,contact_name,phone,line1,locality,landmark,city,state,postal_code)
 values(actor,p_label,btrim(p_name),p_phone,btrim(p_line1),btrim(p_locality),btrim(coalesce(p_landmark,'')),btrim(p_city),btrim(p_state),p_pin) returning id into result;
 return result;
end$$;
create function public.care_archive_address(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
declare actor uuid;
begin
 actor:=care_private.address_actor();
 update care_private.service_addresses set archived=true where id=p_id and family_id=actor and not archived;
 if not found then raise exception 'Address unavailable' using errcode='42501';end if;
end$$;
-- Immutable address details are the booking snapshot; archive only removes them from future selection.
-- Monthly generated visits inherit the original plan address, even if archived afterwards.
create function care_private.bind_service_address() returns trigger language plpgsql security definer set search_path='' as $$
declare saved care_private.service_addresses%rowtype; recurring boolean:=false;
begin
 if tg_table_name='care_requests' then
  if new.monthly_cycle_id is not null then
   recurring:=true;
   select r.address_id into new.address_id from care_private.monthly_cycles c join public.care_plan_requests r on r.id=c.plan_request_id where c.id=new.monthly_cycle_id and c.family_id=new.family_id and r.family_id=new.family_id;
   if not found then raise exception 'Plan address unavailable' using errcode='42501';end if;
  end if;
 end if;
 if new.address_id is null then return new;end if;
 select * into saved from care_private.service_addresses a where a.id=new.address_id for share;
 if not found or saved.family_id<>new.family_id or saved.postal_code<>new.postal_code or (saved.archived and not recurring) then raise exception 'Address unavailable' using errcode='42501';end if;
 return new;
end$$;
create trigger bind_request_address before insert on public.care_requests for each row execute function care_private.bind_service_address();
create trigger bind_plan_address before insert on public.care_plan_requests for each row execute function care_private.bind_service_address();
-- Only the owner, confirmed assigned professional, or MFA-verified operations staff can view a specific request.
create function public.care_visit_address(p_request uuid) returns table(label text,contact_name text,phone text,line1 text,locality text,landmark text,city text,state text,postal_code text) language plpgsql security definer set search_path='' as $$
declare actor uuid; actor_role text; req public.care_requests%rowtype;
begin
 actor:=care_private.require_booking_actor();
 select role into actor_role from public.care_accounts where id=actor and active and approval_status='approved';
 select * into req from public.care_requests where id=p_request;
 if not found or actor_role is null then raise exception 'Access denied' using errcode='42501';end if;
 if actor_role='family' and req.family_id=actor then null;
 elsif actor_role='caregiver' and req.status in ('confirmed','in_progress') and exists(select 1 from public.care_assignments a where a.request_id=req.id and a.caregiver_id=actor and a.status in ('confirmed','in_progress')) then null;
 elsif actor_role in ('dispatcher','admin','super_admin') then perform care_private.require_staff(array['dispatcher','admin','super_admin']);
 else raise exception 'Access denied' using errcode='42501';end if;
 return query select a.label,a.contact_name,a.phone,a.line1,a.locality,a.landmark,a.city,a.state,a.postal_code from care_private.service_addresses a where a.id=req.address_id and a.family_id=req.family_id;
end$$;
revoke all on function care_private.address_actor(),care_private.bind_service_address(),public.care_my_addresses(),public.care_save_address(text,text,text,text,text,text,text,text,text),public.care_archive_address(uuid),public.care_visit_address(uuid) from public,anon,authenticated;
grant execute on function public.care_my_addresses(),public.care_save_address(text,text,text,text,text,text,text,text,text),public.care_archive_address(uuid),public.care_visit_address(uuid) to authenticated;
-- Offer-scoped access avoids exposing request identifiers on worker lists.
create function public.care_offer_address(p_offer uuid) returns table(label text,contact_name text,phone text,line1 text,locality text,landmark text,city text,state text,postal_code text) language plpgsql security definer set search_path='' as $$
declare actor uuid; o public.care_booking_offers%rowtype; actor_role text;
begin
 actor:=care_private.require_booking_actor();
 select role into actor_role from public.care_accounts where id=actor and active and approval_status='approved';
 select * into o from public.care_booking_offers where id=p_offer;
 if not found or actor_role is null then raise exception 'Access denied' using errcode='42501';end if;
 if actor_role='family' and o.family_id=actor then null;
 elsif actor_role='caregiver' and o.caregiver_id=actor and o.lifecycle_status in ('confirmed','in_progress') and exists(select 1 from public.care_assignments a where a.id=o.assignment_id and a.caregiver_id=actor and a.status in ('confirmed','in_progress')) then null;
 elsif actor_role in ('dispatcher','admin','super_admin') then perform care_private.require_staff(array['dispatcher','admin','super_admin']);
 else raise exception 'Access denied' using errcode='42501';end if;
 return query select * from public.care_visit_address(o.request_id);
end$$;
create function public.care_plan_address(p_plan uuid) returns table(label text,contact_name text,phone text,line1 text,locality text,landmark text,city text,state text,postal_code text) language plpgsql security definer set search_path='' as $$
declare actor uuid; actor_role text; req public.care_plan_requests%rowtype;
begin
 actor:=care_private.require_booking_actor();
 select role into actor_role from public.care_accounts where id=actor and active and approval_status='approved';
 select * into req from public.care_plan_requests where id=p_plan;
 if not found or actor_role is null then raise exception 'Access denied' using errcode='42501';end if;
 if actor_role='family' and req.family_id=actor then null;
 elsif actor_role in ('admin','super_admin') then perform care_private.require_staff(array['admin','super_admin']);
 else raise exception 'Access denied' using errcode='42501';end if;
 return query select a.label,a.contact_name,a.phone,a.line1,a.locality,a.landmark,a.city,a.state,a.postal_code from care_private.service_addresses a where a.id=req.address_id and a.family_id=req.family_id;
end$$;
revoke all on function public.care_offer_address(uuid),public.care_plan_address(uuid) from public,anon,authenticated;
grant execute on function public.care_offer_address(uuid),public.care_plan_address(uuid) to authenticated;
-- Before confirmation, offer participants see only service PIN, not street or phone.
create function public.care_offer_areas() returns table(offer_id uuid,postal_code text) language plpgsql security definer set search_path='' as $$
declare actor uuid;
begin
 actor:=care_private.require_booking_actor();
 if not exists(select 1 from public.care_accounts a where a.id=actor and a.active and a.approval_status='approved' and a.role in ('family','caregiver')) then raise exception 'Access denied' using errcode='42501';end if;
 return query select o.id,r.postal_code from public.care_booking_offers o join public.care_requests r on r.id=o.request_id where actor in (o.family_id,o.caregiver_id) order by o.created_at desc limit 50;
end$$;
revoke all on function public.care_offer_areas() from public,anon,authenticated;
grant execute on function public.care_offer_areas() to authenticated;
commit;
