begin;
-- Read only, approved super-admin with live session, bounded results, no credentials.
create or replace function care_private.account_directory(p_filter text,p_offset integer)
returns table(id uuid,email text,display_name text,providers text[],email_verified boolean,registered_at timestamptz,last_sign_in timestamptz,role text,approval_status text,active boolean)
language plpgsql security definer set search_path='' as $$
begin
 perform care_private.require_staff(array['super_admin']);
 if p_filter is null or p_filter not in ('all','pending','approved','rejected','suspended','unassigned','unverified') or p_offset is null or p_offset<0 or p_offset>100000 then raise exception 'Invalid directory filter' using errcode='22023'; end if;
 return query select u.id,u.email::text,
 left(coalesce(nullif(u.raw_user_meta_data->>'full_name',''),nullif(u.raw_user_meta_data->>'name',''),''),120),
 array(select distinct i.provider::text from auth.identities i where i.user_id=u.id order by i.provider::text),
 u.email_confirmed_at is not null,u.created_at,u.last_sign_in_at,a.role,coalesce(a.approval_status,'unassigned'),coalesce(a.active,false)
 from auth.users u left join public.care_accounts a on a.id=u.id
 where not coalesce(u.is_anonymous,false) and (p_filter='all' or (p_filter='unverified' and u.email_confirmed_at is null) or (p_filter='unassigned' and a.id is null) or a.approval_status=p_filter)
 order by u.created_at desc nulls last,u.id limit 51 offset p_offset;
end $$;
revoke all on function care_private.account_directory(text,integer) from public,anon;
grant execute on function care_private.account_directory(text,integer) to authenticated;
create or replace function public.care_account_directory(p_filter text,p_offset integer)
returns table(id uuid,email text,display_name text,providers text[],email_verified boolean,registered_at timestamptz,last_sign_in timestamptz,role text,approval_status text,active boolean)
language sql security invoker set search_path='' as $$ select * from care_private.account_directory(p_filter,p_offset) $$;
revoke all on function public.care_account_directory(text,integer) from public,anon;
grant execute on function public.care_account_directory(text,integer) to authenticated;
commit;
