-- Review-only draft; requires 001-006. All live booking controls default off.
begin;
create table care_private.booking_control (
 singleton boolean primary key default true check(singleton),
 enabled boolean not null default false
);
insert into care_private.booking_control values(true,false);
alter table care_private.booking_control enable row level security;
revoke all on care_private.booking_control from public,anon,authenticated;
create table public.care_booking_offers (
 id uuid primary key default gen_random_uuid(),
 assignment_id uuid not null unique references public.care_assignments(id),
 request_id uuid not null references public.care_requests(id),
 family_id uuid not null references public.care_accounts(id),
 caregiver_id uuid not null references public.care_accounts(id),
 service_id text not null,
 starts_at timestamptz not null,
 ends_at timestamptz not null,
 expires_at timestamptz not null,
 family_price_paise integer not null check(family_price_paise>0),
 caregiver_pay_paise integer not null check(caregiver_pay_paise>0 and caregiver_pay_paise<=family_price_paise),
 provider_display_name text not null check(length(provider_display_name) between 2 and 80),
 scope_summary text not null check(length(scope_summary) between 10 and 500),
 family_accepted_at timestamptz,
 caregiver_accepted_at timestamptz,
 status text not null default 'offered' check(status in ('offered','accepted','declined','expired','cancelled')),
 created_at timestamptz not null default now(),
 check(starts_at<ends_at and expires_at<=starts_at)
);
alter table public.care_booking_offers enable row level security;
revoke all on public.care_booking_offers from public,anon,authenticated;
-- Participant-specific projection via RPC avoids exposing counterpart identifiers or pay.
alter table public.care_audit_events add column offer_id uuid references public.care_booking_offers(id);
create function care_private.require_booking_actor() returns uuid language plpgsql security invoker set search_path='' as $$
declare actor uuid:=auth.uid();
begin
 if actor is null or coalesce(auth.jwt()->>'is_anonymous','false')='true'
 or not exists(select 1 from auth.users u where u.id=actor and u.email_confirmed_at is not null)
 or not exists(select 1 from auth.sessions s where s.user_id=actor and s.id::text=auth.jwt()->>'session_id')
 or not exists(select 1 from public.care_accounts a where a.id=actor and a.active)
 then raise exception 'Access denied' using errcode='42501'; end if;
 return actor;
end $$;
revoke all on function care_private.require_booking_actor() from public,anon,authenticated;
create function care_private.publish_offer(p_request uuid,p_price integer,p_pay integer,p_name text,p_scope text) returns uuid
 language plpgsql security definer set search_path='' as $$
declare actor uuid; req public.care_requests%rowtype; a public.care_assignments%rowtype; result uuid;
begin
 actor:=care_private.require_staff(array['dispatcher','admin','super_admin']);
 if not exists(select 1 from care_private.booking_control where enabled) then raise exception 'Booking unavailable';end if;
 select * into req from public.care_requests where id=p_request for update;
 if not found or req.status<>'awaiting_confirmation' then raise exception 'Request unavailable';end if;
 select * into a from public.care_assignments where request_id=req.id and status='reserved' for update;
 if not found or lower(a.period)<=now()+interval '30 minutes' then raise exception 'Reservation unavailable';end if;
 if p_price is null or p_pay is null or p_price<=0 or p_pay<=0 or p_pay>p_price then raise exception 'Invalid quote';end if;
 insert into public.care_booking_offers(assignment_id,request_id,family_id,caregiver_id,service_id,starts_at,ends_at,expires_at,family_price_paise,caregiver_pay_paise,provider_display_name,scope_summary)
 values(a.id,req.id,req.family_id,a.caregiver_id,req.service_id,lower(a.period),upper(a.period),least(now()+interval '24 hours',lower(a.period)-interval '15 minutes'),p_price,p_pay,btrim(p_name),btrim(p_scope)) returning id into result;
 insert into public.care_audit_events(actor_id,request_id,event_type,offer_id,decision) values(actor,req.id,'assignment_reserved',result,'offer_published');
 return result;
end $$;
create function care_private.my_offers() returns table(id uuid,service_id text,starts_at timestamptz,ends_at timestamptz,expires_at timestamptz,amount_paise integer,provider_display_name text,scope_summary text,status text,accepted boolean)
 language plpgsql security definer set search_path='' as $$
declare actor uuid;
begin
 actor:=care_private.require_booking_actor();
 return query select o.id,o.service_id,o.starts_at,o.ends_at,o.expires_at,
 case when o.family_id=actor then o.family_price_paise else o.caregiver_pay_paise end,
 case when o.family_id=actor then o.provider_display_name else null end,
 o.scope_summary,case when o.status='offered' and o.expires_at<=now() then 'expired' else o.status end,
 case when o.family_id=actor then o.family_accepted_at is not null else o.caregiver_accepted_at is not null end
 from public.care_booking_offers o where (o.family_id=actor or o.caregiver_id=actor) order by o.created_at desc limit 50;
end $$;
create function care_private.respond_offer(p_offer uuid,p_decision text) returns text
 language plpgsql security definer set search_path='' as $$
declare actor uuid; o public.care_booking_offers%rowtype; req public.care_requests%rowtype; a public.care_assignments%rowtype;
begin
 actor:=care_private.require_booking_actor();
 if not exists(select 1 from care_private.booking_control where enabled) then raise exception 'Booking unavailable';end if;
 if p_decision is null or p_decision not in ('accept','decline','cancel') then raise exception 'Invalid decision';end if;
 select * into o from public.care_booking_offers where id=p_offer;
 if not found or actor not in (o.family_id,o.caregiver_id) then raise exception 'Access denied' using errcode='42501';end if;
 -- All writers acquire request, assignment, offer locks in this order.
 select * into req from public.care_requests where id=o.request_id for update;
 select * into a from public.care_assignments where id=o.assignment_id for update;
 select * into o from public.care_booking_offers where id=p_offer for update;
 if o.status not in ('offered','accepted') or a.status<>'reserved' or req.status<>'awaiting_confirmation' then raise exception 'Offer unavailable';end if;
 if o.expires_at<=now() then
  update public.care_booking_offers set status='expired' where id=o.id;
  update public.care_assignments set status='cancelled' where id=a.id;
  update public.care_requests set status='screening' where id=req.id;
  insert into public.care_audit_events(actor_id,request_id,event_type,offer_id,decision) values(actor,req.id,'booking_cancelled',o.id,'expired');
  return 'expired';
 end if;
 if p_decision in ('decline','cancel') then
  update public.care_booking_offers set status=case when p_decision='cancel' then 'cancelled' else 'declined' end where id=o.id;
  update public.care_assignments set status='cancelled' where id=a.id;
  update public.care_requests set status=case when p_decision='cancel' and actor=o.family_id then 'cancelled' else 'screening' end where id=req.id;
  insert into public.care_audit_events(actor_id,request_id,event_type,offer_id,decision) values(actor,req.id,'booking_cancelled',o.id,p_decision);
  return 'released';
 end if;
 if not exists(select 1 from public.care_accounts c where c.id=o.caregiver_id and c.active and c.role='caregiver') or not exists(select 1 from public.care_accounts f where f.id=o.family_id and f.active and f.role='family') then raise exception 'Account unavailable';end if;
 if not exists(select 1 from public.caregiver_applications v where v.caregiver_id=o.caregiver_id and v.service_id=o.service_id and v.status='approved' and v.identity_verified and v.background_verified and v.safeguarding_verified and v.credential_verified and v.references_verified and v.documents_reviewed and v.verification_expires_at>o.ends_at and (o.service_id not in ('home-nursing','physiotherapy') or (v.license_verified and v.license_expires_at>o.ends_at))) then raise exception 'Caregiver unavailable';end if;
 update public.care_booking_offers set family_accepted_at=case when actor=family_id then coalesce(family_accepted_at,now()) else family_accepted_at end,caregiver_accepted_at=case when actor=caregiver_id then coalesce(caregiver_accepted_at,now()) else caregiver_accepted_at end where id=o.id returning * into o;
 if o.family_accepted_at is not null and o.caregiver_accepted_at is not null then
  update public.care_booking_offers set status='accepted' where id=o.id;
 end if;
 insert into public.care_audit_events(actor_id,request_id,event_type,offer_id,decision) values(actor,req.id,'assignment_reserved',o.id,'participant_accepted');
 return 'accepted';
end $$;
revoke all on function care_private.publish_offer(uuid,integer,integer,text,text),care_private.my_offers(),care_private.respond_offer(uuid,text) from public,anon,authenticated;
grant execute on function care_private.publish_offer(uuid,integer,integer,text,text),care_private.my_offers(),care_private.respond_offer(uuid,text) to authenticated;
create function public.care_publish_offer(p_request uuid,p_price integer,p_pay integer,p_name text,p_scope text) returns uuid language sql security invoker set search_path='' as $$ select care_private.publish_offer(p_request,p_price,p_pay,p_name,p_scope) $$;
create function public.care_my_offers() returns table(id uuid,service_id text,starts_at timestamptz,ends_at timestamptz,expires_at timestamptz,amount_paise integer,provider_display_name text,scope_summary text,status text,accepted boolean) language sql security invoker set search_path='' as $$ select * from care_private.my_offers() $$;
create function public.care_respond_offer(p_offer uuid,p_decision text) returns text language sql security invoker set search_path='' as $$ select care_private.respond_offer(p_offer,p_decision) $$;
revoke all on function public.care_publish_offer(uuid,integer,integer,text,text),public.care_my_offers(),public.care_respond_offer(uuid,text) from public,anon,authenticated;
grant execute on function public.care_publish_offer(uuid,integer,integer,text,text),public.care_my_offers(),public.care_respond_offer(uuid,text) to authenticated;
-- Accepted proposals intentionally remain awaiting confirmation until independent launch checks.
commit;
