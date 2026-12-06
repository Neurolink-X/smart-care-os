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
  values(assigned,req.id,req.family_id,candidate,req.service_id,req.requested_start,req.requested_end,least(now()+interval '24 hours',req.requested_start-interval '15 minutes'),1,1,'Verified caregiver',case req.care_need when 'routine' then 'Daily routine' when 'supervision' then 'Supervision' when 'meal-support' then 'Meal assistance' when 'daily-living' then 'Daily living support' when 'mobility' then 'Mobility assistance' when 'companionship' then 'Companionship' else 'Discuss with care team' end || '. Provisional offer; scope subject to care-team review.') returning id into offer;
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

-- Staff may independently accept an unallocated request for processing or decline it.
-- An assigned order must use the existing guarded lifecycle cancellation/confirmation RPC.
create or replace function care_private.staff_decide_unallocated(p_request uuid,p_decision text)
returns text language plpgsql security definer set search_path='' as $$
declare actor uuid; req public.care_requests%rowtype; target text;
begin
 actor:=care_private.require_staff(array['dispatcher','admin','super_admin']);
 if p_decision is null or p_decision not in ('review','decline') then raise exception 'Invalid decision' using errcode='22023';end if;
 select * into req from public.care_requests where id=p_request for update;
 if not found or req.monthly_cycle_id is not null or req.status not in ('requested','screening')
 or exists(select 1 from public.care_assignments a where a.request_id=req.id and a.status in ('reserved','confirmed','in_progress')) then raise exception 'Request unavailable' using errcode='55000';end if;
 target:=case p_decision when 'review' then 'screening' else 'cancelled' end;
 if req.status=target then return target;end if;
 update public.care_requests set status=target where id=req.id;
 insert into public.care_audit_events(actor_id,request_id,event_type,decision)
 values(actor,req.id,case when target='cancelled' then 'booking_cancelled' else 'assignment_reserved' end,case when target='cancelled' then 'staff_declined_unallocated' else 'staff_accepted_for_review' end);
 return target;
end $$;
revoke all on function care_private.staff_decide_unallocated(uuid,text) from public,anon,authenticated;
grant execute on function care_private.staff_decide_unallocated(uuid,text) to authenticated;
create or replace function public.care_staff_decide_unallocated(p_request uuid,p_decision text)
returns text language sql security invoker set search_path='' as $$
 select care_private.staff_decide_unallocated(p_request,p_decision)
$$;
revoke all on function public.care_staff_decide_unallocated(uuid,text) from public,anon,authenticated;
grant execute on function public.care_staff_decide_unallocated(uuid,text) to authenticated;
