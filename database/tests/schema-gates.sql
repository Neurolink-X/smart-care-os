-- Run only after all drafts against disposable PostgreSQL.
do $$begin
 if exists(select 1 from care_private.attendance_control where enabled) then raise exception 'Unsafe attendance gate';end if;
 if has_function_privilege('anon','public.care_attest_attendance(uuid,text)','EXECUTE') then raise exception 'Anonymous mutation allowed';end if;
 if has_table_privilege('authenticated','care_private.attendance_events','INSERT') then raise exception 'Direct attendance mutation allowed';end if;
 if has_function_privilege('authenticated','public.care_scan_evidence(uuid,boolean)','EXECUTE') then raise exception 'Untrusted scan allowed';end if;
 if exists(select 1 from care_private.support_control where enabled) then raise exception 'Unsafe support gate';end if;
 if exists(select 1 from care_private.reminder_control where enabled) then raise exception 'Unsafe reminder gate';end if;
end$$;
-- Test with a real PostgreSQL role and simulated empty JWT; auth.uid() is null.
set role authenticated;
do $$begin
 begin
  perform public.care_attest_attendance('11111111-1111-4111-8111-111111111111','arrival');
  raise exception 'Unexpected acceptance';
 exception when others then
  if sqlerrm<>'Attendance unavailable' then raise;end if;
 end;
end$$;
reset role;

-- Verify the dashboard's exact notification count with column grants and owner RLS.
begin;
insert into auth.users(id,email_confirmed_at) values
 ('31000000-0000-4000-8000-000000000001',now()),('31000000-0000-4000-8000-000000000002',now());
insert into public.care_accounts(id,role,active,approval_status) values
 ('31000000-0000-4000-8000-000000000001','family',true,'approved'),('31000000-0000-4000-8000-000000000002','caregiver',true,'approved');
insert into public.care_notifications(owner_id,kind,dedupe_key,read_at) values
 ('31000000-0000-4000-8000-000000000001','request_update',gen_random_uuid(),null),
 ('31000000-0000-4000-8000-000000000001','request_update',gen_random_uuid(),now()),
 ('31000000-0000-4000-8000-000000000002','application_update',gen_random_uuid(),null);
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"31000000-0000-4000-8000-000000000001","aal":"aal1"}',true);
do $$begin
 if has_column_privilege('authenticated','public.care_notifications','owner_id','SELECT') then raise exception 'Unexpected notification owner column access';end if;
 if (select count(id) from public.care_notifications where read_at is null)<>1 then raise exception 'Incorrect RLS-scoped unread count';end if;
 if (select count(id) from public.care_notifications)<>2 then raise exception 'Notification ownership leak';end if;
end$$;
select set_config('request.jwt.claims','{"sub":"31000000-0000-4000-8000-000000000002","aal":"aal1"}',true);
do $$begin
 if (select count(id) from public.care_notifications where read_at is null)<>1 or (select count(id) from public.care_notifications)<>1 then raise exception 'Caregiver notification count incorrect';end if;
end$$;
reset role;
rollback;
