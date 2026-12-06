-- Additive indexes and race-safe reuse of identical immutable address snapshots.
begin;
create index if not exists care_requests_family_recent on public.care_requests(family_id,created_at desc,id);
create index if not exists care_requests_staff_open on public.care_requests(created_at desc,id) where status in ('requested','screening','awaiting_confirmation','confirmed','in_progress','incident_review');
create index if not exists care_availability_matching on public.care_availability(caregiver_id,postal_code,starts_at,ends_at);
create index if not exists caregiver_applications_matching on public.caregiver_applications(service_id,verification_expires_at,caregiver_id) where status='approved';
create index if not exists care_assignments_worker_history on public.care_assignments(caregiver_id,request_id);
create index if not exists care_assignments_request_history on public.care_assignments(request_id,created_at desc,id);
create index if not exists care_offers_family_recent on public.care_booking_offers(family_id,created_at desc,id);
create index if not exists care_offers_worker_recent on public.care_booking_offers(caregiver_id,created_at desc,id);
create index if not exists care_plan_family_recent on public.care_plan_requests(family_id,created_at desc,id);
create index if not exists care_notifications_owner_recent on public.care_notifications(owner_id,created_at desc,id);
create index if not exists care_notifications_owner_unread on public.care_notifications(owner_id) where read_at is null;
create or replace function public.care_save_address(p_label text,p_name text,p_phone text,p_line1 text,p_locality text,p_landmark text,p_city text,p_state text,p_pin text) returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid; result uuid;
begin
 actor:=care_private.address_actor();
 perform 1 from public.care_accounts where id=actor for update;
 select a.id into result from care_private.service_addresses a where a.family_id=actor and not a.archived and a.label=p_label and a.contact_name=btrim(p_name) and a.phone=p_phone and a.line1=btrim(p_line1) and a.locality=btrim(p_locality) and a.landmark=btrim(coalesce(p_landmark,'')) and a.city=btrim(p_city) and a.state=btrim(p_state) and a.postal_code=p_pin order by a.created_at desc,a.id limit 1;
 if found then return result;end if;
 if (select count(*) from care_private.service_addresses a where a.family_id=actor and not a.archived)>=20 then raise exception 'Address limit reached' using errcode='22023';end if;
 insert into care_private.service_addresses(family_id,label,contact_name,phone,line1,locality,landmark,city,state,postal_code)
 values(actor,p_label,btrim(p_name),p_phone,btrim(p_line1),btrim(p_locality),btrim(coalesce(p_landmark,'')),btrim(p_city),btrim(p_state),p_pin) returning id into result;
 return result;
end$$;

commit;
