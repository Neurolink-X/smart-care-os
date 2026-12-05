-- Apply ONLY to an independent monitoring Supabase project, never the care database.
begin;
create table public.ops_incidents(
 id uuid primary key default gen_random_uuid(),
 event text not null check(event in ('auth_refresh_failed','account_lookup_failed','request_error')),
 category text not null check(category in ('auth','database','server','route','action','proxy')),
 status text not null default 'open' check(status in ('open','acknowledged','investigating','mitigated','resolved')),
 occurrences bigint not null default 1,
 first_seen timestamptz not null default now(),last_seen timestamptz not null default now(),updated_at timestamptz not null default now()
);
create unique index ops_active_group on public.ops_incidents(event,category) where status<>'resolved';
create table public.ops_incident_history(
 id bigint generated always as identity primary key,incident_id uuid not null references public.ops_incidents(id),
 action text not null check(action in ('acknowledge','investigate','mitigate','resolve','reopen')),
 actor uuid not null,created_at timestamptz not null default now()
);
alter table public.ops_incidents enable row level security;
alter table public.ops_incident_history enable row level security;
revoke all on public.ops_incidents,public.ops_incident_history from public,anon,authenticated;
grant select,insert,update on public.ops_incidents to service_role;
grant select,insert on public.ops_incident_history to service_role;
grant usage,select on sequence public.ops_incident_history_id_seq to service_role;
create function public.record_ops_event(p_event text,p_category text) returns void language sql security invoker set search_path='' as $$
 insert into public.ops_incidents(event,category) values(p_event,p_category)
 on conflict(event,category) where status<>'resolved' do update set occurrences=public.ops_incidents.occurrences+1,last_seen=now(),updated_at=now(),status=case when public.ops_incidents.status='mitigated' then 'investigating' else public.ops_incidents.status end;
$$;
create function public.transition_ops_incident(p_id uuid,p_action text,p_actor uuid) returns boolean language plpgsql security invoker set search_path='' as $$
declare item public.ops_incidents%rowtype; target text;
begin
 select * into item from public.ops_incidents where id=p_id for update;
 if not found or p_actor is null then return false;end if;
 target:=case when item.status='open' and p_action='acknowledge' then 'acknowledged'
 when item.status='acknowledged' and p_action='investigate' then 'investigating'
 when item.status='investigating' and p_action='mitigate' then 'mitigated'
 when item.status='mitigated' and p_action='resolve' and item.last_seen<now()-interval '5 minutes' then 'resolved'
 when item.status='mitigated' and p_action='reopen' then 'investigating' end;
 if target is null then return false;end if;
 update public.ops_incidents set status=target,updated_at=now() where id=item.id;
 insert into public.ops_incident_history(incident_id,action,actor) values(item.id,p_action,p_actor);
 return true;
end $$;
revoke all on function public.record_ops_event(text,text),public.transition_ops_incident(uuid,text,uuid) from public,anon,authenticated;
grant execute on function public.record_ops_event(text,text),public.transition_ops_incident(uuid,text,uuid) to service_role;
commit;
