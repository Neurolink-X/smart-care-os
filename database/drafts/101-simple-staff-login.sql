-- Password-only staff access is an intentional temporary product decision.
-- Preserve verified identity, active approved role, live session, and existing operation gates.
begin;
create or replace function care_private.staff_session_allowed(roles text[]) returns boolean
language sql stable security definer set search_path='' as $$
 select auth.uid() is not null
 and coalesce(auth.jwt()->>'is_anonymous','false') <> 'true'
 and coalesce(auth.jwt()->>'aal','') in ('aal1','aal2')
 and exists(select 1 from public.care_accounts a where a.id=auth.uid() and a.active and a.approval_status='approved' and a.role=any(roles))
 and exists(select 1 from auth.users u where u.id=auth.uid() and u.email_confirmed_at is not null)
 and exists(select 1 from auth.sessions s where s.user_id=auth.uid() and s.id::text=auth.jwt()->>'session_id')
$$;
revoke all on function care_private.staff_session_allowed(text[]) from public,anon;
grant execute on function care_private.staff_session_allowed(text[]) to authenticated;
create or replace function care_private.require_staff(roles text[]) returns uuid
language plpgsql set search_path='' as $$
begin
 if not care_private.staff_session_allowed(roles) then raise exception 'Access denied' using errcode='42501';end if;
 if not exists(select 1 from care_private.operations_control where enabled) then raise exception 'Operations unavailable' using errcode='55000';end if;
 return auth.uid();
end $$;
alter policy staff_review_queue on public.caregiver_applications using (status in ('pending','under_review') and (select care_private.staff_session_allowed(array['reviewer','admin','super_admin'])));
alter policy staff_dispatch_queue on public.care_requests using (status in ('requested','screening','awaiting_confirmation') and (select care_private.staff_session_allowed(array['dispatcher','admin','super_admin'])));
alter policy staff_active_care on public.care_requests using (status in ('confirmed','in_progress','incident_review') and (select care_private.staff_session_allowed(array['dispatcher','admin','super_admin'])));
alter policy staff_support_queue on public.care_feedback using (status in ('submitted','reviewing') and (select care_private.staff_session_allowed(array['dispatcher','admin','super_admin'])));
alter policy staff_monthly_plans on public.care_plan_requests using (plan_id in ('baby-month','elder-month','recovery-month') and (select care_private.staff_session_allowed(array['admin','super_admin'])));
create or replace function care_private.evidence_storage_allowed(p_name text,p_read boolean) returns boolean
language plpgsql security definer set search_path='' as $$
declare actor uuid; e care_private.caregiver_evidence%rowtype;
begin
 if not exists(select 1 from care_private.evidence_control where enabled) then return false;end if;
 actor:=care_private.require_booking_actor();
 select * into e from care_private.caregiver_evidence x where x.caregiver_id::text||'/'||x.id::text=p_name;
 if not found then return false;end if;
 if p_read then
  return e.status in ('clean','accepted') and care_private.staff_session_allowed(array['reviewer','admin','super_admin']);
 end if;
 return e.caregiver_id=actor and e.status='reserved' and e.created_at>now()-interval '15 minutes'
 and exists(select 1 from public.care_accounts a where a.id=actor and a.active and a.role='caregiver')
 and exists(select 1 from public.caregiver_applications a where a.caregiver_id=actor and a.service_id=e.service_id and a.status in ('pending','under_review'));
end $$;
commit;
