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
