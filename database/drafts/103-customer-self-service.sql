-- Activate verified self-service customers; keep professional and staff authorization unchanged.
begin;
create or replace function care_private.request_account(p_role text) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid;
begin
 actor:=care_private.require_booking_actor_identity();
 if p_role is null or p_role not in ('family','caregiver') then raise exception 'Invalid role' using errcode='22023'; end if;
 insert into public.care_accounts(id,role,active,approval_status)
 values(actor,p_role,p_role='family',case when p_role='family' then 'approved' else 'pending' end)
 on conflict(id) do nothing;
end $$;
-- Existing verified pending customers only; do not reactivate rejected or suspended users.
update public.care_accounts a set active=true,approval_status='approved'
where a.role='family' and a.approval_status='pending' and not a.active
and exists(select 1 from auth.users u where u.id=a.id and u.email_confirmed_at is not null
 and not coalesce(u.is_anonymous,false) and (u.banned_until is null or u.banned_until<=now()));
commit;
