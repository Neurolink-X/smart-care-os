-- Opt-in automatic daily dispatch. Never grants a family a staff privilege.
create table if not exists care_private.auto_dispatch_control(
 singleton boolean primary key default true check(singleton),
 enabled boolean not null default false
);
alter table care_private.auto_dispatch_control enable row level security;
revoke all on care_private.auto_dispatch_control from public,anon,authenticated;
insert into care_private.auto_dispatch_control(singleton,enabled) values(true,false) on conflict do nothing;

create or replace function care_private.auto_dispatch_daily() returns trigger
language plpgsql security definer set search_path='' as $$
declare candidate uuid; assigned uuid; offer uuid; req public.care_requests%rowtype;
begin
 if new.monthly_cycle_id is not null then return new; end if;
 if tg_op='UPDATE' then
  if old.status<>'awaiting_confirmation' or new.status<>'screening' then return new; end if;
 elsif new.status<>'requested' then return new;
 end if;
 if not exists(select 1 from care_private.auto_dispatch_control where enabled)
 or not exists(select 1 from public.care_intake_control where enabled)
 or not exists(select 1 from care_private.operations_control where enabled)
 or not exists(select 1 from care_private.booking_control where enabled) then return new; end if;
 -- Clinical scope needs staff assessment before sending an offer.
 if new.service_id in ('home-nursing','physiotherapy') then return new; end if;
 if new.address_id is null or not new.non_emergency or (new.service_id='baby-care' and not new.guardian_consent)
 or new.requested_start is null or new.requested_end is null or new.requested_start<=now()+interval '30 minutes'
 or new.requested_end<=new.requested_start or new.requested_end-new.requested_start>interval '12 hours'
 or new.requested_start>now()+interval '90 days' then return new; end if;
 if not exists(select 1 from public.care_accounts f where f.id=new.family_id and f.active and f.role='family' and f.approval_status='approved') then return new;end if;
 if not exists(select 1 from care_private.rate_cards rc where rc.postal_code=new.postal_code and rc.service_id=new.service_id and rc.shift=new.shift and rc.effective_from<=now()) then return new;end if;
 -- The inserting/updating transaction owns the request lock. Serialize eligible worker selection
 -- with the same row locking and exclusion constraint used by manual staff assignment.
 select * into req from public.care_requests where id=new.id for update;
 if req.status not in ('requested','screening') or exists(select 1 from public.care_assignments a where a.request_id=req.id and a.status in ('reserved','confirmed','in_progress')) then return new;end if;
 select a.caregiver_id into candidate
 from public.caregiver_applications a join public.care_accounts c on c.id=a.caregiver_id
 where a.service_id=req.service_id and a.status='approved' and c.active and c.role='caregiver' and c.approval_status='approved'
 and a.identity_verified and a.background_verified and a.safeguarding_verified and a.credential_verified and a.references_verified and a.documents_reviewed
 and a.verification_expires_at>req.requested_end
 and exists(select 1 from public.care_availability v where v.caregiver_id=a.caregiver_id and v.postal_code=req.postal_code and v.starts_at<=req.requested_start and v.ends_at>=req.requested_end)
 and not exists(select 1 from public.care_assignments x where x.caregiver_id=a.caregiver_id and x.status in ('reserved','confirmed','in_progress') and x.period && tstzrange(req.requested_start,req.requested_end,'[)'))
 and not exists(select 1 from public.care_assignments x where x.request_id=req.id and x.caregiver_id=a.caregiver_id)
 order by (select count(*) from public.care_assignments x where x.caregiver_id=a.caregiver_id and x.status in ('reserved','confirmed','in_progress')),a.caregiver_id
 limit 1 for update of a,c skip locked;
 if candidate is null then return new; end if;
 begin
  insert into public.care_assignments(request_id,caregiver_id,service_id,period,status)
  values(req.id,candidate,req.service_id,tstzrange(req.requested_start,req.requested_end,'[)'),'reserved') returning id into assigned;
  update public.care_requests set status='awaiting_confirmation' where id=req.id;
  -- Existing price trigger replaces placeholders with approved rates before constraints run.
  -- Existing offer-event trigger delivers worker and customer inbox notifications.
  insert into public.care_booking_offers(assignment_id,request_id,family_id,caregiver_id,service_id,starts_at,ends_at,expires_at,family_price_paise,caregiver_pay_paise,provider_display_name,scope_summary)
  values(assigned,req.id,req.family_id,candidate,req.service_id,req.requested_start,req.requested_end,least(now()+interval '24 hours',req.requested_start-interval '15 minutes'),1,1,'Verified caregiver','Provisional care offer. Confirm the agreed scope with the care team before service.') returning id into offer;
  insert into public.care_audit_events(actor_id,request_id,event_type,subject_id,subject_service,offer_id,decision)
  values(req.family_id,req.id,'assignment_reserved',candidate,req.service_id,offer,'automatic_dispatch');
 exception when exclusion_violation or unique_violation then
  -- No partial reservation or duplicate offer. Existing staff queue remains the fallback.
  return new;
 end;
 return new;
end $$;
revoke all on function care_private.auto_dispatch_daily() from public,anon,authenticated;
drop trigger if exists z_auto_dispatch_daily on public.care_requests;
create trigger z_auto_dispatch_daily after insert or update of status on public.care_requests
for each row execute function care_private.auto_dispatch_daily();
