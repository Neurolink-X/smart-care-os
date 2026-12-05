-- Disposable SQL CI only; synthetic addresses and identities; no production data.
begin;
insert into auth.users(id,email_confirmed_at) values
 ('71000000-0000-4000-8000-000000000001',now()),('71000000-0000-4000-8000-000000000002',now()),('71000000-0000-4000-8000-000000000003',now()),('71000000-0000-4000-8000-000000000004',now());
insert into auth.sessions(id,user_id) select ('72000000-0000-4000-8000-00000000000'||n)::uuid,('71000000-0000-4000-8000-00000000000'||n)::uuid from generate_series(1,4) n;
insert into public.care_accounts(id,role,active,approval_status) values
 ('71000000-0000-4000-8000-000000000001','family',true,'approved'),
 ('71000000-0000-4000-8000-000000000002','family',true,'approved'),
 ('71000000-0000-4000-8000-000000000003','caregiver',true,'approved'),
 ('71000000-0000-4000-8000-000000000004','super_admin',true,'approved');
update public.care_intake_control set enabled=true;
update care_private.operations_control set enabled=true;
do $$begin
 if has_function_privilege('anon','public.care_my_addresses()','EXECUTE') or has_function_privilege('anon','public.care_visit_address(uuid)','EXECUTE') or has_table_privilege('authenticated','care_private.service_addresses','SELECT') then raise exception 'Address disclosure grant';end if;
end$$;
set role authenticated;
select set_config('request.jwt.claims','{"sub":"71000000-0000-4000-8000-000000000001","session_id":"72000000-0000-4000-8000-000000000001","aal":"aal1"}',true);
do $$declare aid uuid;
begin
 aid:=public.care_save_address('Home','Adult Test','9876543210','12 Test Road','Test locality','','Kanpur','UP','208001');
 if (select count(*) from public.care_my_addresses())<>1 then raise exception 'Saved address unavailable';end if;
 perform set_config('test.address_id',aid::text,true);
 insert into public.care_requests(family_id,service_id,postal_code,shift,guardian_consent,non_emergency,idempotency_key,address_id)
 values(auth.uid(),'elder-care','208001','day',false,true,'74000000-0000-4000-8000-000000000001',aid);
 perform set_config('test.request_id',(select id::text from public.care_requests where idempotency_key='74000000-0000-4000-8000-000000000001'),true);
 insert into public.care_plan_requests(family_id,plan_id,postal_code,guardian_consent,non_emergency,address_id) values(auth.uid(),'elder-month','208001',false,true,aid);
 perform set_config('test.plan_id',(select id::text from public.care_plan_requests where plan_id='elder-month'),true);
 if (select phone from public.care_visit_address(current_setting('test.request_id')::uuid))<>'9876543210' then raise exception 'Owner address unavailable';end if;
 begin insert into public.care_requests(family_id,service_id,postal_code,shift,guardian_consent,non_emergency,idempotency_key,address_id) values(auth.uid(),'elder-care','208002','day',false,true,gen_random_uuid(),aid);raise exception 'UNEXPECTED';exception when insufficient_privilege then null;end;
 begin insert into public.care_requests(family_id,service_id,postal_code,shift,guardian_consent,non_emergency,idempotency_key) values(auth.uid(),'elder-care','208001','day',false,true,gen_random_uuid());raise exception 'UNEXPECTED';exception when insufficient_privilege then null;end;
end$$;
select set_config('request.jwt.claims','{"sub":"71000000-0000-4000-8000-000000000002","session_id":"72000000-0000-4000-8000-000000000002","aal":"aal1"}',true);
do $$begin
 if exists(select 1 from public.care_my_addresses()) then raise exception 'Cross-account address leak';end if;
 begin perform public.care_visit_address(current_setting('test.request_id')::uuid);raise exception 'UNEXPECTED';exception when insufficient_privilege then null;end;
 begin perform public.care_archive_address(current_setting('test.address_id')::uuid);raise exception 'UNEXPECTED';exception when insufficient_privilege then null;end;
 begin insert into public.care_requests(family_id,service_id,postal_code,shift,guardian_consent,non_emergency,idempotency_key,address_id) values(auth.uid(),'elder-care','208001','day',false,true,gen_random_uuid(),current_setting('test.address_id')::uuid);raise exception 'UNEXPECTED';exception when insufficient_privilege then null;end;
end$$;
select set_config('request.jwt.claims','{"sub":"71000000-0000-4000-8000-000000000003","session_id":"72000000-0000-4000-8000-000000000003","aal":"aal1"}',true);
do $$begin
 begin perform public.care_visit_address(current_setting('test.request_id')::uuid);raise exception 'UNEXPECTED';exception when insufficient_privilege then null;end;
 begin perform public.care_my_addresses();raise exception 'UNEXPECTED';exception when insufficient_privilege then null;end;
end$$;
reset role;
insert into public.caregiver_applications(caregiver_id,service_id) values('71000000-0000-4000-8000-000000000003','elder-care');
insert into public.care_assignments(request_id,caregiver_id,service_id,period,status) values(current_setting('test.request_id')::uuid,'71000000-0000-4000-8000-000000000003','elder-care',tstzrange(now()+interval '1 day',now()+interval '1 day 2 hours','[)'),'reserved');
set role authenticated;
do $$begin
 begin perform public.care_visit_address(current_setting('test.request_id')::uuid);raise exception 'UNEXPECTED';exception when insufficient_privilege then null;end;
end$$;
reset role;
update public.care_assignments set status='confirmed' where request_id=current_setting('test.request_id')::uuid;
update public.care_requests set status='confirmed' where id=current_setting('test.request_id')::uuid;
set role authenticated;
do $$begin
 if (select phone from public.care_visit_address(current_setting('test.request_id')::uuid)) is distinct from '9876543210' then raise exception 'Confirmed worker cannot see contact';end if;
end$$;
reset role;
update public.care_assignments set status='cancelled' where request_id=current_setting('test.request_id')::uuid;
update public.care_requests set status='cancelled' where id=current_setting('test.request_id')::uuid;
set role authenticated;
do $$begin
 begin perform public.care_visit_address(current_setting('test.request_id')::uuid);raise exception 'UNEXPECTED';exception when insufficient_privilege then null;end;
end$$;
select set_config('request.jwt.claims','{"sub":"71000000-0000-4000-8000-000000000004","session_id":"72000000-0000-4000-8000-000000000004","aal":"aal1"}',true);
do $$begin
 begin perform public.care_visit_address(current_setting('test.request_id')::uuid);raise exception 'UNEXPECTED';exception when insufficient_privilege then null;end;
end$$;
select set_config('request.jwt.claims','{"sub":"71000000-0000-4000-8000-000000000004","session_id":"72000000-0000-4000-8000-000000000004","aal":"aal2"}',true);
do $$begin
 if (select phone from public.care_visit_address(current_setting('test.request_id')::uuid)) is distinct from '9876543210' then raise exception 'Staff contact unavailable';end if;
 if (select phone from public.care_plan_address(current_setting('test.plan_id')::uuid)) is distinct from '9876543210' then raise exception 'Staff monthly contact unavailable';end if;
end$$;
select set_config('request.jwt.claims','{"sub":"71000000-0000-4000-8000-000000000001","session_id":"72000000-0000-4000-8000-000000000001","aal":"aal1"}',true);
do $$begin
 perform public.care_archive_address(current_setting('test.address_id')::uuid);
 if exists(select 1 from public.care_my_addresses()) then raise exception 'Archive failed';end if;
 if (select phone from public.care_visit_address(current_setting('test.request_id')::uuid)) is distinct from '9876543210' then raise exception 'History changed';end if;
 begin insert into public.care_plan_requests(family_id,plan_id,postal_code,guardian_consent,non_emergency,address_id) values(auth.uid(),'baby-month','208001',true,true,current_setting('test.address_id')::uuid);raise exception 'UNEXPECTED';exception when insufficient_privilege then null;end;
end$$;
reset role;
rollback;
