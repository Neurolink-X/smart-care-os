-- Review-only. Requires drafts 001-005. Do not apply to existing projects.
begin;
create schema if not exists care_private;
revoke all on schema care_private from public,anon,authenticated;
grant usage on schema care_private to authenticated;
create table care_private.operations_control (
 singleton boolean primary key default true check(singleton),
 enabled boolean not null default false
);
insert into care_private.operations_control values(true,false);
alter table care_private.operations_control enable row level security;
revoke all on care_private.operations_control from public,anon,authenticated;
alter table public.caregiver_applications add column references_verified boolean not null default false;
alter table public.caregiver_applications add column documents_reviewed boolean not null default false;
alter table public.care_audit_events add column subject_id uuid;
alter table public.care_audit_events add column subject_service text;
alter table public.care_audit_events add column decision text;
create function care_private.require_staff(roles text[]) returns uuid
 language plpgsql security invoker set search_path='' as $$
declare actor uuid:=auth.uid();
begin
 if actor is null or coalesce(auth.jwt()->>'aal','') <> 'aal2' or coalesce(auth.jwt()->>'is_anonymous','false')='true'
 or not exists(select 1 from public.care_accounts a where a.id=actor and a.active and a.role=any(roles))
 or not exists(select 1 from auth.users u where u.id=actor and u.email_confirmed_at is not null)
 or not exists(select 1 from auth.sessions s where s.user_id=actor and s.id::text=auth.jwt()->>'session_id')
 then raise exception 'Access denied' using errcode='42501';end if;
 if not exists(select 1 from care_private.operations_control where enabled) then raise exception 'Operations unavailable' using errcode='55000';end if;
 return actor;
end $$;
revoke all on function care_private.require_staff(text[]) from public,anon,authenticated;
create function care_private.review_application(p_caregiver uuid,p_service text,p_decision text,p_checks boolean,p_expiry timestamptz,p_license boolean,p_license_expiry timestamptz) returns void
 language plpgsql security definer set search_path='' as $$
declare actor uuid; app public.caregiver_applications%rowtype; clinical boolean;
begin
 actor:=care_private.require_staff(array['reviewer','admin','super_admin']);
 if actor=p_caregiver or p_decision is null or p_decision not in ('approved','rejected') then raise exception 'Invalid decision' using errcode='22023';end if;
 select * into app from public.caregiver_applications where caregiver_id=p_caregiver and service_id=p_service for update;
 if not found or app.status not in ('pending','under_review') then raise exception 'Application unavailable' using errcode='55000';end if;
 if not exists(select 1 from public.care_accounts a where a.id=p_caregiver and a.active and a.role='caregiver') then raise exception 'Account unavailable' using errcode='55000';end if;
 clinical:=p_service in ('home-nursing','physiotherapy');
 if p_decision='approved' and (p_checks is distinct from true or p_expiry is null or p_expiry<=now() or p_expiry>now()+interval '1 year' or (clinical and (p_license is distinct from true or p_license_expiry is null or p_license_expiry<=now()))) then
  raise exception 'Verification incomplete' using errcode='22023';end if;
 update public.caregiver_applications set status=p_decision,reviewer_id=actor,reviewed_at=now(),
 identity_verified=p_decision='approved',background_verified=p_decision='approved',safeguarding_verified=p_decision='approved',credential_verified=p_decision='approved',
 references_verified=p_decision='approved',documents_reviewed=p_decision='approved',
 verification_expires_at=case when p_decision='approved' then p_expiry end,
 license_verified=(p_decision='approved' and clinical),license_expires_at=case when p_decision='approved' and clinical then p_license_expiry end
 where caregiver_id=p_caregiver and service_id=p_service;
 insert into public.care_audit_events(actor_id,event_type,subject_id,subject_service,decision) values(actor,'verification_review',p_caregiver,p_service,p_decision);
end $$;
revoke all on function care_private.review_application(uuid,text,text,boolean,timestamptz,boolean,timestamptz) from public,anon,authenticated;
grant execute on function care_private.review_application(uuid,text,text,boolean,timestamptz,boolean,timestamptz) to authenticated;
create function public.care_review_application(p_caregiver uuid,p_service text,p_decision text,p_checks boolean,p_expiry timestamptz,p_license boolean,p_license_expiry timestamptz) returns void
 language sql security invoker set search_path='' as $$ select care_private.review_application(p_caregiver,p_service,p_decision,p_checks,p_expiry,p_license,p_license_expiry) $$;
revoke all on function public.care_review_application(uuid,text,text,boolean,timestamptz,boolean,timestamptz) from public,anon,authenticated;
grant execute on function public.care_review_application(uuid,text,text,boolean,timestamptz,boolean,timestamptz) to authenticated;

create function care_private.reserve_shift(p_request uuid,p_start timestamptz,p_end timestamptz) returns uuid
 language plpgsql security definer set search_path='' as $$
declare actor uuid; req public.care_requests%rowtype; candidate uuid; assigned uuid;
begin
 actor:=care_private.require_staff(array['dispatcher','admin','super_admin']);
 if p_start is null or p_end is null or p_start<now() or p_end<=p_start or p_end-p_start>interval '12 hours' or p_start>now()+interval '90 days' then raise exception 'Invalid shift' using errcode='22023';end if;
 select * into req from public.care_requests where id=p_request for update;
 if not found or req.status not in ('requested','screening') or not req.non_emergency or req.shift='live-in' then raise exception 'Request unavailable' using errcode='55000';end if;
 if not exists(select 1 from public.care_accounts a where a.id=req.family_id and a.active and a.role='family') then raise exception 'Account unavailable' using errcode='55000';end if;
 if req.service_id='baby-care' and not req.guardian_consent then raise exception 'Consent required' using errcode='22023';end if;
 -- Serialize by application row; the exclusion constraint is the final concurrency guard.
 select a.caregiver_id into candidate from public.caregiver_applications a
 join public.care_accounts c on c.id=a.caregiver_id
 where a.service_id=req.service_id and a.status='approved' and c.active and c.role='caregiver'
 and a.identity_verified and a.background_verified and a.safeguarding_verified and a.credential_verified and a.references_verified and a.documents_reviewed
 and a.verification_expires_at>p_end
 and (req.service_id not in ('home-nursing','physiotherapy') or (a.license_verified and a.license_expires_at>p_end))
 and exists(select 1 from public.care_availability v where v.caregiver_id=a.caregiver_id and v.postal_code=req.postal_code and v.starts_at<=p_start and v.ends_at>=p_end)
 and not exists(select 1 from public.care_assignments x where x.caregiver_id=a.caregiver_id and x.status in ('reserved','confirmed','in_progress') and x.period && tstzrange(p_start,p_end,'[)'))
 order by (select count(*) from public.care_assignments x where x.caregiver_id=a.caregiver_id and x.status in ('reserved','confirmed','in_progress')),a.caregiver_id
 limit 1 for update of a,c skip locked;
 if candidate is null then return null;end if;
 insert into public.care_assignments(request_id,caregiver_id,service_id,period,status) values(req.id,candidate,req.service_id,tstzrange(p_start,p_end,'[)'),'reserved') returning id into assigned;
 update public.care_requests set status='awaiting_confirmation' where id=req.id;
 insert into public.care_audit_events(actor_id,request_id,event_type,subject_id,subject_service) values(actor,req.id,'assignment_reserved',candidate,req.service_id);
 return assigned;
end $$;
revoke all on function care_private.reserve_shift(uuid,timestamptz,timestamptz) from public,anon,authenticated;
grant execute on function care_private.reserve_shift(uuid,timestamptz,timestamptz) to authenticated;
create function public.care_reserve_shift(p_request uuid,p_start timestamptz,p_end timestamptz) returns uuid
 language sql security invoker set search_path='' as $$ select care_private.reserve_shift(p_request,p_start,p_end) $$;
revoke all on function public.care_reserve_shift(uuid,timestamptz,timestamptz) from public,anon,authenticated;
grant execute on function public.care_reserve_shift(uuid,timestamptz,timestamptz) to authenticated;
-- No booking confirmation, check-in or automatic activation. Family and caregiver acceptance
-- and final revalidation are separate launch gates.
commit;
