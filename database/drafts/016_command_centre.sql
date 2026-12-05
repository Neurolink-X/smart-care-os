-- Additive command-centre reads; retain existing gates and mutation contracts.
begin;
create function care_private.order_directory(p_status text,p_service text,p_request uuid,p_offset integer) returns table(request_id uuid,service_id text,shift text,request_status text,created_at timestamptz,assignment_id uuid,offer_id uuid,offer_status text,lifecycle_status text,expires_at timestamptz,starts_at timestamptz,ends_at timestamptz,family_accepted boolean,caregiver_accepted boolean)
language plpgsql security definer set search_path='' as $$
begin
 perform care_private.require_staff(array['dispatcher','admin','super_admin']);perform care_private.governance_gate();
 if p_status is not null and p_status not in ('requested','screening','awaiting_confirmation','confirmed','in_progress','incident_review','completed','cancelled') then raise exception 'Invalid status';end if;
 if p_service is not null and p_service not in ('baby-care','elder-care','home-nursing','recovery-care','physiotherapy') then raise exception 'Invalid service';end if;
 if p_offset is null or p_offset<0 or p_offset>10000 or p_offset%50<>0 then raise exception 'Invalid offset';end if;
 return query select r.id,r.service_id,r.shift,r.status,r.created_at,a.id,o.id,o.status,o.lifecycle_status,o.expires_at,coalesce(o.starts_at,lower(a.period)),coalesce(o.ends_at,upper(a.period)),o.family_accepted_at is not null,o.caregiver_accepted_at is not null
 from public.care_requests r left join lateral(select x.* from public.care_assignments x where x.request_id=r.id order by (x.status in ('reserved','confirmed','in_progress')) desc,x.created_at desc,x.id limit 1) a on true
 left join lateral(select x.* from public.care_booking_offers x where x.assignment_id=a.id order by x.created_at desc,x.id limit 1) o on true
 where (p_status is null or r.status=p_status) and (p_service is null or r.service_id=p_service) and (p_request is null or r.id=p_request) order by (r.status='incident_review') desc,r.created_at desc,r.id limit 51 offset p_offset;
end$$;
create function care_private.people_directory(p_role text,p_status text,p_id uuid,p_offset integer) returns table(id uuid,role text,approval_status text,created_at timestamptz)
language plpgsql security definer set search_path='' as $$
begin
 perform care_private.require_staff(array['super_admin']);perform care_private.governance_gate();
 if p_role is not null and p_role not in ('family','caregiver','dispatcher','reviewer','admin','super_admin') then raise exception 'Invalid role';end if;
 if p_status is not null and p_status not in ('pending','approved','rejected','suspended') then raise exception 'Invalid status';end if;
 if p_offset is null or p_offset<0 or p_offset>10000 or p_offset%50<>0 then raise exception 'Invalid offset';end if;
 return query select a.id,a.role,a.approval_status,a.created_at from public.care_accounts a
 where (p_role is null or a.role=p_role) and (p_status is null or a.approval_status=p_status) and (p_id is null or a.id=p_id)
 order by a.created_at desc,a.id limit 51 offset p_offset;
end$$;
revoke all on function care_private.order_directory(text,text,uuid,integer) from public,anon,authenticated;
grant execute on function care_private.order_directory(text,text,uuid,integer) to authenticated;
create function public.care_order_directory(p_status text,p_service text,p_request uuid,p_offset integer) returns table(request_id uuid,service_id text,shift text,request_status text,created_at timestamptz,assignment_id uuid,offer_id uuid,offer_status text,lifecycle_status text,expires_at timestamptz,starts_at timestamptz,ends_at timestamptz,family_accepted boolean,caregiver_accepted boolean) language sql security invoker set search_path='' as $$select * from care_private.order_directory(p_status,p_service,p_request,p_offset)$$;
revoke all on function public.care_order_directory(text,text,uuid,integer) from public,anon,authenticated;
grant execute on function public.care_order_directory(text,text,uuid,integer) to authenticated;
revoke all on function care_private.people_directory(text,text,uuid,integer) from public,anon,authenticated;
grant execute on function care_private.people_directory(text,text,uuid,integer) to authenticated;
create function public.care_people_directory(p_role text,p_status text,p_id uuid,p_offset integer) returns table(id uuid,role text,approval_status text,created_at timestamptz) language sql security invoker set search_path='' as $$select * from care_private.people_directory(p_role,p_status,p_id,p_offset)$$;
revoke all on function public.care_people_directory(text,text,uuid,integer) from public,anon,authenticated;
grant execute on function public.care_people_directory(text,text,uuid,integer) to authenticated;
create function care_private.command_counts() returns table(kind text,category text,total bigint)
language plpgsql security definer set search_path='' as $$
begin
 perform care_private.require_staff(array['super_admin']);perform care_private.governance_gate();
 return query select 'role'::text,a.role,count(*) from public.care_accounts a group by a.role
 union all select 'service'::text,r.service_id,count(*) from public.care_requests r group by r.service_id
 union all select 'state'::text,r.status,count(*) from public.care_requests r group by r.status;
end$$;
revoke all on function care_private.command_counts() from public,anon,authenticated;
grant execute on function care_private.command_counts() to authenticated;
create function public.care_command_counts() returns table(kind text,category text,total bigint) language sql security invoker set search_path='' as $$select * from care_private.command_counts()$$;
revoke all on function public.care_command_counts() from public,anon,authenticated;
grant execute on function public.care_command_counts() to authenticated;
commit;
