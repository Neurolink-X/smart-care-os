-- Unapplied. Apply only on isolated staging after 001-010.
begin;
create table care_private.support_control(singleton boolean primary key default true check(singleton),enabled boolean not null default false);
insert into care_private.support_control values(true,false);
alter table care_private.support_control enable row level security;
revoke all on care_private.support_control from public,anon,authenticated;
create function care_private.support_gate() returns void language plpgsql security invoker set search_path='' as $$begin
 if not exists(select 1 from care_private.support_control where enabled) then raise exception 'Support operations unavailable';end if;
end$$;
revoke all on function care_private.support_gate() from public,anon,authenticated;
alter table public.care_feedback add column resolution_code text check(resolution_code in ('review_recorded','service_addressed','billing_reviewed','safety_reviewed','other_addressed'));
alter table public.care_feedback add column resolved_at timestamptz;
alter table public.care_feedback add constraint feedback_resolution_consistency check((status='resolved')=(resolved_at is not null and resolution_code is not null));
alter table public.care_audit_events drop constraint care_audit_events_event_type_check;
alter table public.care_audit_events add constraint care_audit_events_event_type_check check(event_type in ('verification_review','assignment_reserved','booking_confirmed','booking_cancelled','incident_opened','incident_resolved','account_review','subscription_review','support_review','refund_review'));
create index support_open_queue on public.care_feedback(category,created_at) where status in ('submitted','reviewing');
create index family_feedback_recent on public.care_feedback(family_id,created_at desc);
create index family_requests_recent on public.care_requests(family_id,created_at desc);
create index care_open_queue on public.care_requests(status,created_at);
create index caregiver_availability_lookup on public.care_availability(caregiver_id,postal_code,starts_at,ends_at);
create function care_private.manage_feedback(p_id uuid,p_action text,p_reviewed boolean) returns void
 language plpgsql security definer set search_path='' as $$
declare actor uuid; f public.care_feedback%rowtype; next_code text;
begin
 perform care_private.support_gate();
 actor:=care_private.require_staff(array['dispatcher','admin','super_admin']);
 if p_reviewed is distinct from true or p_action is null then raise exception 'Review required';end if;
 select * into f from public.care_feedback where id=p_id for update;
 if not found then raise exception 'Feedback unavailable';end if;
 if p_action='investigate' and f.status='submitted' then
  update public.care_feedback set status='reviewing' where id=f.id;
 elsif p_action='resolve' and f.status='reviewing' then
  if f.category='safety' then
   perform care_private.require_staff(array['super_admin']);
   if exists(select 1 from public.care_requests r where r.id=f.request_id and r.status in ('in_progress','incident_review')) then raise exception 'Care incident must be reconciled first';end if;
  elsif f.category='billing' then perform care_private.require_staff(array['admin','super_admin']);end if;
  next_code:=case when f.kind='review' then 'review_recorded' when f.category='safety' then 'safety_reviewed' when f.category='billing' then 'billing_reviewed' when f.category in ('attendance','conduct') then 'service_addressed' else 'other_addressed' end;
  update public.care_feedback set status='resolved',resolved_at=now(),resolution_code=next_code where id=f.id;
 else raise exception 'Invalid feedback transition';end if;
 insert into public.care_audit_events(actor_id,request_id,event_type,subject_id,decision) values(actor,f.request_id,'support_review',f.id,p_action);
 insert into public.care_notifications(owner_id,kind,dedupe_key) values(f.family_id,'support_update',gen_random_uuid());
end $$;
create function care_private.reopen_feedback(p_id uuid) returns void
 language plpgsql security definer set search_path='' as $$
declare actor uuid; f public.care_feedback%rowtype;
begin
 perform care_private.support_gate();
 actor:=care_private.require_booking_actor();
 select * into f from public.care_feedback where id=p_id for update;
 if not found or f.family_id<>actor or f.kind<>'complaint' or f.status<>'resolved' then raise exception 'Complaint unavailable';end if;
 if not exists(select 1 from public.care_accounts a where a.id=actor and a.role='family' and a.active) then raise exception 'Access denied';end if;
 update public.care_feedback set status='submitted',resolved_at=null,resolution_code=null where id=f.id;
 insert into public.care_audit_events(actor_id,request_id,event_type,subject_id,decision) values(actor,f.request_id,'support_review',f.id,'reopened');
end $$;
-- Refund requests are approval records only. No processor, cash movement, ledger mutation or fake settlement.
create table care_private.refund_requests(
 id uuid primary key default gen_random_uuid(),charge_id uuid not null references public.care_finance_entries(id),
 family_id uuid not null references public.care_accounts(id),request_id uuid not null references public.care_requests(id),
 amount_paise integer not null check(amount_paise>0),reason text not null check(reason in ('cancelled_care','billing_error','service_issue','other')),
 status text not null default 'requested' check(status in ('requested','reviewed','approved','rejected','withdrawn')),
 created_at timestamptz not null default now(),reviewed_by uuid references public.care_accounts(id),decided_by uuid references public.care_accounts(id),
 check(decided_by is null or decided_by is distinct from reviewed_by)
);
alter table care_private.refund_requests enable row level security;
revoke all on care_private.refund_requests from public,anon,authenticated;
create unique index one_pending_refund_per_charge on care_private.refund_requests(charge_id) where status in ('requested','reviewed','approved');
create function care_private.request_refund(p_charge uuid,p_amount integer,p_reason text) returns void
 language plpgsql security definer set search_path='' as $$
declare actor uuid; charge public.care_finance_entries%rowtype; prior_refunds bigint;
begin
 perform care_private.support_gate();
 actor:=care_private.require_booking_actor();
 if not exists(select 1 from public.care_accounts a where a.id=actor and a.active and a.role='family') then raise exception 'Access denied';end if;
 if p_amount is null or p_amount<=0 or p_reason is null or p_reason not in ('cancelled_care','billing_error','service_issue','other') then raise exception 'Invalid request';end if;
 select * into charge from public.care_finance_entries where id=p_charge and owner_id=actor and entry_kind='charge' and state='reconciled' for update;
 if not found then raise exception 'Verified charge unavailable';end if;
 -- No partial refund is approved against an already refunded charge until allocation of prior refunds is reconciled.
 select coalesce(sum(amount_paise),0) into prior_refunds from public.care_finance_entries where owner_id=actor and request_id=charge.request_id and entry_kind='refund' and state in ('pending','reconciled');
 if prior_refunds>0 or p_amount>charge.amount_paise then raise exception 'Refund reconciliation required';end if;
 insert into care_private.refund_requests(charge_id,family_id,request_id,amount_paise,reason) values(charge.id,actor,charge.request_id,p_amount,p_reason);
 insert into public.care_audit_events(actor_id,request_id,event_type,subject_id,decision) values(actor,charge.request_id,'refund_review',charge.id,'requested');
end $$;
create function care_private.refund_list(p_staff boolean) returns table(id uuid,amount_paise integer,reason text,status text,created_at timestamptz) language plpgsql security definer set search_path='' as $$
declare actor uuid;
begin
 if p_staff is true then actor:=care_private.require_staff(array['admin','super_admin']);else actor:=care_private.require_booking_actor();end if;
 return query select f.id,f.amount_paise,f.reason,f.status,f.created_at from care_private.refund_requests f where p_staff is true or f.family_id=actor order by f.created_at desc limit 100;
end $$;
create function care_private.manage_refund(p_id uuid,p_action text,p_reviewed boolean) returns void
 language plpgsql security definer set search_path='' as $$
declare actor uuid; f care_private.refund_requests%rowtype; target text; charge public.care_finance_entries%rowtype;
begin
 perform care_private.support_gate();
 if p_reviewed is distinct from true or p_action is null then raise exception 'Review required';end if;
 if p_action='withdraw' then actor:=care_private.require_booking_actor();
 elsif p_action='review' then actor:=care_private.require_staff(array['admin','super_admin']);
 elsif p_action in ('approve','reject') then actor:=care_private.require_staff(array['super_admin']);
 else raise exception 'Invalid action';end if;
 select * into f from care_private.refund_requests where id=p_id for update;
 if not found then raise exception 'Refund unavailable';end if;
 if p_action='withdraw' and actor=f.family_id and f.status in ('requested','reviewed') then target:='withdrawn';
 elsif p_action='review' and f.status='requested' then target:='reviewed';
 elsif p_action in ('approve','reject') and f.status='reviewed' and f.reviewed_by is not null and actor<>f.reviewed_by then
  if p_action='approve' then
   select * into charge from public.care_finance_entries where id=f.charge_id and owner_id=f.family_id and entry_kind='charge' and state='reconciled' for update;
   if not found or f.amount_paise>charge.amount_paise or exists(select 1 from public.care_finance_entries l where l.owner_id=f.family_id and l.request_id=f.request_id and l.entry_kind='refund' and l.state in ('pending','reconciled')) then raise exception 'Charge requires reconciliation';end if;
  end if;
  target:=case when p_action='approve' then 'approved' else 'rejected' end;
 else raise exception 'Invalid refund transition';end if;
 update care_private.refund_requests set status=target,reviewed_by=case when p_action='review' then actor else reviewed_by end,decided_by=case when p_action in ('approve','reject') then actor else decided_by end where id=f.id;
 insert into public.care_audit_events(actor_id,request_id,event_type,subject_id,decision) values(actor,f.request_id,'refund_review',f.id,p_action);
 insert into public.care_notifications(owner_id,kind,dedupe_key) values(f.family_id,'support_update',gen_random_uuid());
end $$;
revoke all on function care_private.manage_feedback(uuid,text,boolean),care_private.reopen_feedback(uuid),care_private.request_refund(uuid,integer,text),care_private.refund_list(boolean),care_private.manage_refund(uuid,text,boolean) from public,anon,authenticated;
grant execute on function care_private.manage_feedback(uuid,text,boolean),care_private.reopen_feedback(uuid),care_private.request_refund(uuid,integer,text),care_private.refund_list(boolean),care_private.manage_refund(uuid,text,boolean) to authenticated;
create function public.care_manage_feedback(p_id uuid,p_action text,p_reviewed boolean) returns void language sql security invoker set search_path='' as $$select care_private.manage_feedback(p_id,p_action,p_reviewed)$$;
create function public.care_reopen_feedback(p_id uuid) returns void language sql security invoker set search_path='' as $$select care_private.reopen_feedback(p_id)$$;
create function public.care_request_refund(p_charge uuid,p_amount integer,p_reason text) returns void language sql security invoker set search_path='' as $$select care_private.request_refund(p_charge,p_amount,p_reason)$$;
create function public.care_refund_list(p_staff boolean) returns table(id uuid,amount_paise integer,reason text,status text,created_at timestamptz) language sql security invoker set search_path='' as $$select * from care_private.refund_list(p_staff)$$;
create function public.care_manage_refund(p_id uuid,p_action text,p_reviewed boolean) returns void language sql security invoker set search_path='' as $$select care_private.manage_refund(p_id,p_action,p_reviewed)$$;
revoke all on function public.care_manage_feedback(uuid,text,boolean),public.care_reopen_feedback(uuid),public.care_request_refund(uuid,integer,text),public.care_refund_list(boolean),public.care_manage_refund(uuid,text,boolean) from public,anon,authenticated;
grant execute on function public.care_manage_feedback(uuid,text,boolean),public.care_reopen_feedback(uuid),public.care_request_refund(uuid,integer,text),public.care_refund_list(boolean),public.care_manage_refund(uuid,text,boolean) to authenticated;
commit;
