-- Disposable CI transaction: fake JWTs only in isolated test DB, never production.
begin;
do $$begin
 if exists(select 1 from care_private.governance_control where enabled) then raise exception 'Unsafe governance gate';end if;
 if has_function_privilege('anon','public.care_provision_staff(uuid,text,boolean)','EXECUTE') or has_function_privilege('anon','public.care_booking_board(text,integer)','EXECUTE') or has_function_privilege('anon','public.care_close_incident(uuid,boolean,boolean)','EXECUTE') then raise exception 'Anonymous governance allowed';end if;
 if has_table_privilege('authenticated','care_private.governance_control','UPDATE') then raise exception 'Direct gate mutation allowed';end if;
end$$;
insert into auth.users(id,email_confirmed_at) values
 ('10000000-0000-4000-8000-000000000001',now()),('10000000-0000-4000-8000-000000000002',now()),('10000000-0000-4000-8000-000000000003',now()),('10000000-0000-4000-8000-000000000004',null);
insert into auth.sessions(id,user_id) values
 ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001'),('20000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000002'),('20000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000003');
insert into public.care_accounts(id,role,active,approval_status) values ('10000000-0000-4000-8000-000000000001','super_admin',true,'approved'),('10000000-0000-4000-8000-000000000003','family',true,'approved');
update care_private.operations_control set enabled=true;
update care_private.governance_control set enabled=true;
set role authenticated;
select set_config('request.jwt.claims','{"sub":"10000000-0000-4000-8000-000000000001","session_id":"20000000-0000-4000-8000-000000000003","aal":"aal1"}',true);
do $$begin
 begin perform public.care_provision_staff('10000000-0000-4000-8000-000000000002','dispatcher',true);raise exception 'UNEXPECTED';exception when insufficient_privilege then null;end;
end$$;
select set_config('request.jwt.claims','{"sub":"10000000-0000-4000-8000-000000000001","session_id":"20000000-0000-4000-8000-000000000001","aal":"aal1"}',true);
do $$begin
 begin perform public.care_provision_staff('10000000-0000-4000-8000-000000000002','super_admin',true);raise exception 'UNEXPECTED';exception when others then if sqlerrm<>'Invalid staff request' then raise;end if;end;
 begin perform public.care_provision_staff('10000000-0000-4000-8000-000000000003','admin',true);raise exception 'UNEXPECTED';exception when others then if sqlerrm<>'Existing account cannot be promoted' then raise;end if;end;
 begin perform public.care_provision_staff('10000000-0000-4000-8000-000000000004','admin',true);raise exception 'UNEXPECTED';exception when others then if sqlerrm<>'Verified identity required' then raise;end if;end;
 perform public.care_provision_staff('10000000-0000-4000-8000-000000000002','dispatcher',true);
 if not exists(select 1 from public.care_account_directory('dispatcher','approved',0) where id='10000000-0000-4000-8000-000000000002') then raise exception 'Provision not visible';end if;
 perform public.care_staff_access('10000000-0000-4000-8000-000000000002','suspend',true);
end$$;
select set_config('request.jwt.claims','{"sub":"10000000-0000-4000-8000-000000000002","session_id":"20000000-0000-4000-8000-000000000002","aal":"aal1"}',true);
do $$begin
 begin perform public.care_booking_board(null,0);raise exception 'UNEXPECTED';exception when insufficient_privilege then null;end;
end$$;
select set_config('request.jwt.claims','{"sub":"10000000-0000-4000-8000-000000000001","session_id":"20000000-0000-4000-8000-000000000001","aal":"aal1"}',true);
select public.care_staff_access('10000000-0000-4000-8000-000000000002','reinstate',true);
select set_config('request.jwt.claims','{"sub":"10000000-0000-4000-8000-000000000002","session_id":"20000000-0000-4000-8000-000000000002","aal":"aal1"}',true);
select count(*) from public.care_booking_board(null,0);
do $$begin
 begin perform public.care_account_directory(null,null,0);raise exception 'UNEXPECTED';exception when insufficient_privilege then null;end;
 begin perform public.care_close_incident('30000000-0000-4000-8000-000000000001',true,true);raise exception 'UNEXPECTED';exception when insufficient_privilege then null;end;
end$$;
reset role;
insert into public.care_requests(id,family_id,service_id,postal_code,shift,guardian_consent,status,idempotency_key,non_emergency) values
 ('30000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000003','elder-care','208001','day',false,'requested','40000000-0000-4000-8000-000000000001',true);
set role authenticated;
select set_config('request.jwt.claims','{"sub":"10000000-0000-4000-8000-000000000003","session_id":"20000000-0000-4000-8000-000000000003","aal":"aal1"}',true);
do $$begin
 begin perform public.care_booking_board(null,0);raise exception 'UNEXPECTED';exception when insufficient_privilege then null;end;
 perform public.care_withdraw_request('30000000-0000-4000-8000-000000000001',true);
end$$;
reset role;
do $$begin
 if not exists(select 1 from public.care_requests where id='30000000-0000-4000-8000-000000000001' and status='cancelled') then raise exception 'Withdrawal failed';end if;
 if (select count(*) from public.care_audit_events where actor_id='10000000-0000-4000-8000-000000000001' and event_type='account_review')<>3 then raise exception 'Staff audit missing';end if;
end$$;

-- New command centre: all five services, terminal records, exact identifiers and role boundaries.
insert into public.care_requests(family_id,service_id,postal_code,shift,guardian_consent,status,idempotency_key,non_emergency)
select '10000000-0000-4000-8000-000000000003',s,'208001','day',true,'requested',gen_random_uuid(),true
from unnest(array['baby-care','home-nursing','recovery-care','physiotherapy']) as s;
do $$begin
 if has_function_privilege('anon','public.care_order_directory(text,text,uuid,integer)','EXECUTE') or has_function_privilege('anon','public.care_people_directory(text,text,uuid,integer)','EXECUTE') or has_function_privilege('anon','public.care_command_counts()','EXECUTE') then raise exception 'Anonymous command access';end if;
end$$;
set role authenticated;
select set_config('request.jwt.claims','{"sub":"10000000-0000-4000-8000-000000000001","session_id":"20000000-0000-4000-8000-000000000001","aal":"aal1"}',true);
do $$begin
 if (select count(*) from public.care_order_directory(null,null,null,0))<>5 then raise exception 'Missing service orders';end if;
 if (select count(*) from public.care_order_directory('cancelled','elder-care','30000000-0000-4000-8000-000000000001',0))<>1 then raise exception 'Terminal reference search failed';end if;
 if exists(select 1 from public.care_order_directory('requested','elder-care',null,0)) then raise exception 'Service/status filter failed';end if;
 if (select count(*) from public.care_people_directory('family','approved','10000000-0000-4000-8000-000000000003',0))<>1 then raise exception 'Account reference filter failed';end if;
 if (select sum(total) from public.care_command_counts() where kind='role')<>3 or (select sum(total) from public.care_command_counts() where kind='service')<>5 then raise exception 'Aggregate mismatch';end if;
end$$;
select set_config('request.jwt.claims','{"sub":"10000000-0000-4000-8000-000000000002","session_id":"20000000-0000-4000-8000-000000000002","aal":"aal1"}',true);
do $$begin
 if (select count(*) from public.care_order_directory(null,'baby-care',null,0))<>1 then raise exception 'Dispatcher service search failed';end if;
 begin perform public.care_people_directory(null,null,null,0);raise exception 'UNEXPECTED';exception when insufficient_privilege then null;end;
 begin perform public.care_command_counts();raise exception 'UNEXPECTED';exception when insufficient_privilege then null;end;
end$$;
select set_config('request.jwt.claims','{"sub":"10000000-0000-4000-8000-000000000003","session_id":"20000000-0000-4000-8000-000000000003","aal":"aal1"}',true);
do $$begin
 begin perform public.care_order_directory(null,null,null,0);raise exception 'UNEXPECTED';exception when insufficient_privilege then null;end;
end$$;
reset role;

-- Exercise multi-service onboarding with the actual restricted client role.
insert into auth.users(id,email_confirmed_at) values ('51000000-0000-4000-8000-000000000001',now());
insert into public.care_accounts(id,role,active,approval_status) values ('51000000-0000-4000-8000-000000000001','caregiver',true,'approved');
update public.care_intake_control set enabled=true;
set role authenticated;
select set_config('request.jwt.claims','{"sub":"51000000-0000-4000-8000-000000000001","aal":"aal1"}',true);
insert into public.caregiver_applications(caregiver_id,service_id)
 select '51000000-0000-4000-8000-000000000001',s from unnest(array['baby-care','elder-care','home-nursing','recovery-care','physiotherapy']) as s
 on conflict(caregiver_id,service_id) do nothing;
insert into public.caregiver_applications(caregiver_id,service_id) values ('51000000-0000-4000-8000-000000000001','baby-care')
 on conflict(caregiver_id,service_id) do nothing;
do $$begin
 if (select count(*) from public.caregiver_applications where status='pending')<>5 then raise exception 'Multi-service onboarding failed';end if;
 begin update public.caregiver_applications set status='approved' where service_id='baby-care';raise exception 'UNEXPECTED';exception when insufficient_privilege then null;end;
 begin insert into public.caregiver_applications(caregiver_id,service_id) values ('10000000-0000-4000-8000-000000000003','baby-care');raise exception 'UNEXPECTED';exception when insufficient_privilege then null;end;
end$$;
reset role;

-- Account type is immutable for self-service users, even when calling the RPC directly.
insert into auth.users(id,email_confirmed_at) values
 ('61000000-0000-4000-8000-000000000001',now()),('61000000-0000-4000-8000-000000000002',now());
insert into auth.sessions(id,user_id) values
 ('62000000-0000-4000-8000-000000000001','61000000-0000-4000-8000-000000000001'),
 ('62000000-0000-4000-8000-000000000002','61000000-0000-4000-8000-000000000002');
set role authenticated;
select set_config('request.jwt.claims','{"sub":"61000000-0000-4000-8000-000000000001","session_id":"62000000-0000-4000-8000-000000000001","aal":"aal1"}',true);
do $$begin
 perform public.care_request_account('family');
 perform public.care_request_account('caregiver');
 if not exists(select 1 from public.care_accounts where id=auth.uid() and role='family' and not active and approval_status='pending') then raise exception 'Customer role overwritten';end if;
 begin perform public.care_request_account('super_admin');raise exception 'UNEXPECTED';exception when invalid_parameter_value then null;end;
 begin update public.care_accounts set role='super_admin' where id=auth.uid();raise exception 'UNEXPECTED';exception when insufficient_privilege then null;end;
end$$;
select set_config('request.jwt.claims','{"sub":"61000000-0000-4000-8000-000000000002","session_id":"62000000-0000-4000-8000-000000000002","aal":"aal1"}',true);
do $$begin
 perform public.care_request_account('caregiver');
 perform public.care_request_account('family');
 if not exists(select 1 from public.care_accounts where id=auth.uid() and role='caregiver' and not active and approval_status='pending') then raise exception 'Professional role overwritten';end if;
 if exists(select 1 from public.care_accounts where id='61000000-0000-4000-8000-000000000001') then raise exception 'Cross-account profile disclosure';end if;
 begin insert into public.caregiver_applications(caregiver_id,service_id) values(auth.uid(),'baby-care');raise exception 'UNEXPECTED';exception when insufficient_privilege then null;end;
end$$;
reset role;

-- Identity directory: include unverified and unassigned identities, deny forged and non-staff sessions.
update auth.users set email='google-fixture@example.test',raw_user_meta_data='{"full_name":"Fixture Google User"}' where id='10000000-0000-4000-8000-000000000004';
insert into auth.identities(user_id,provider) values ('10000000-0000-4000-8000-000000000004','google');
do $$begin
 if has_function_privilege('anon','public.care_account_directory(text,integer)','EXECUTE') or has_function_privilege('anon','care_private.account_directory(text,integer)','EXECUTE') then raise exception 'Anonymous identity directory allowed';end if;
end$$;
set role authenticated;
select set_config('request.jwt.claims','{"sub":"10000000-0000-4000-8000-000000000001","session_id":"20000000-0000-4000-8000-000000000001","aal":"aal1"}',true);
do $$begin
 if not exists(select 1 from public.care_account_directory('unassigned',0) where email='google-fixture@example.test' and 'google'=any(providers) and not email_verified and approval_status='unassigned') then raise exception 'Missing pre-onboarding identity';end if;
 if not exists(select 1 from public.care_account_directory('approved',0) where role='super_admin') then raise exception 'Approved identity missing';end if;
 begin perform public.care_account_directory('all',-1);raise exception 'UNEXPECTED';exception when invalid_parameter_value then null;end;
end$$;
select set_config('request.jwt.claims','{"sub":"10000000-0000-4000-8000-000000000003","session_id":"20000000-0000-4000-8000-000000000003","aal":"aal1"}',true);
do $$begin
 begin perform public.care_account_directory('all',0);raise exception 'UNEXPECTED';exception when insufficient_privilege then null;end;
end$$;
select set_config('request.jwt.claims','{"sub":"10000000-0000-4000-8000-000000000001","session_id":"20000000-0000-4000-8000-000000000003","aal":"aal1"}',true);
do $$begin
 begin perform public.care_account_directory('all',0);raise exception 'UNEXPECTED';exception when insufficient_privilege then null;end;
end$$;
reset role;
rollback;
