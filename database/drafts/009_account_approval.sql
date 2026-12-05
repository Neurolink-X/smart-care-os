-- Unapplied isolated staging draft; requires 001-008.
begin;
alter table public.care_accounts add column approval_status text not null default 'pending' check(approval_status in ('pending','approved','rejected','suspended'));
update public.care_accounts set approval_status='approved' where active;
alter table public.care_accounts add constraint account_active_approval check(active=(approval_status='approved'));
drop policy own_account on public.care_accounts;
create policy own_account on public.care_accounts for select to authenticated using(id=(select auth.uid()));
-- Existing access checks elsewhere still explicitly require active=true.
alter table public.care_audit_events drop constraint care_audit_events_event_type_check;
alter table public.care_audit_events add constraint care_audit_events_event_type_check check(event_type in ('verification_review','assignment_reserved','booking_confirmed','booking_cancelled','incident_opened','incident_resolved','account_review'));
create function care_private.request_account(p_role text) returns void language plpgsql security definer set search_path='' as $$
declare actor uuid;
begin
 actor:=care_private.require_booking_actor_identity();
 if p_role is null or p_role not in ('family','caregiver') then raise exception 'Invalid role' using errcode='22023';end if;
 insert into public.care_accounts(id,role,active,approval_status) values(actor,p_role,false,'pending') on conflict(id) do nothing;
end $$;
-- Only verified, nonanonymous identities with a live session can request an account.
create function care_private.require_booking_actor_identity() returns uuid language plpgsql security invoker set search_path='' as $$
declare actor uuid:=auth.uid();
begin
 if actor is null or coalesce(auth.jwt()->>'is_anonymous','false')='true' or not exists(select 1 from auth.users u where u.id=actor and u.email_confirmed_at is not null) or not exists(select 1 from auth.sessions s where s.user_id=actor and s.id::text=auth.jwt()->>'session_id') then raise exception 'Access denied' using errcode='42501';end if;
 return actor;
end $$;
revoke all on function care_private.require_booking_actor_identity() from public,anon,authenticated;
create function care_private.pending_accounts() returns table(id uuid,role text,created_at timestamptz) language plpgsql security definer set search_path='' as $$
begin
 perform care_private.require_staff(array['super_admin']);
 return query select a.id,a.role,a.created_at from public.care_accounts a where a.approval_status='pending' and a.role in ('family','caregiver') order by a.created_at limit 100;
end $$;
create function care_private.review_account(p_id uuid,p_decision text) returns void language plpgsql security definer set search_path='' as $$
declare actor uuid;
begin
 actor:=care_private.require_staff(array['super_admin']);
 if p_id=actor or p_decision is null or p_decision not in ('approved','rejected') then raise exception 'Invalid decision';end if;
 update public.care_accounts set approval_status=p_decision,active=p_decision='approved' where id=p_id and role in ('family','caregiver') and approval_status='pending' and exists(select 1 from auth.users u where u.id=p_id and u.email_confirmed_at is not null);
 if not found then raise exception 'Request unavailable';end if;
 insert into public.care_audit_events(actor_id,event_type,subject_id,decision) values(actor,'account_review',p_id,p_decision);
end $$;
revoke all on function care_private.request_account(text),care_private.pending_accounts(),care_private.review_account(uuid,text) from public,anon,authenticated;
grant execute on function care_private.request_account(text),care_private.pending_accounts(),care_private.review_account(uuid,text) to authenticated;
create function public.care_request_account(p_role text) returns void language sql security invoker set search_path='' as $$select care_private.request_account(p_role)$$;
create function public.care_pending_accounts() returns table(id uuid,role text,created_at timestamptz) language sql security invoker set search_path='' as $$select * from care_private.pending_accounts()$$;
create function public.care_review_account(p_id uuid,p_decision text) returns void language sql security invoker set search_path='' as $$select care_private.review_account(p_id,p_decision)$$;
revoke all on function public.care_request_account(text),public.care_pending_accounts(),public.care_review_account(uuid,text) from public,anon,authenticated;
grant execute on function public.care_request_account(text),public.care_pending_accounts(),public.care_review_account(uuid,text) to authenticated;
commit;
