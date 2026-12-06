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
 if public.care_save_address('Home','Adult Test','9876543210','12 Test Road','Test locality','','Kanpur','UP','208001')<>aid then raise exception 'Repeated address did not reuse snapshot';end if;
 if (select count(*) from public.care_my_addresses())<>1 then raise exception 'Saved address unavailable';end if;
 perform set_config('test.address_id',aid::text,true);
 insert into public.care_requests(family_id,service_id,postal_code,shift,guardian_consent,non_emergency,idempotency_key,address_id,requested_start,requested_end,care_need)
 values(auth.uid(),'elder-care','208001','day',false,true,'74000000-0000-4000-8000-000000000001',aid,((now() at time zone 'Asia/Kolkata')::date+1+time '09:00') at time zone 'Asia/Kolkata',((now() at time zone 'Asia/Kolkata')::date+1+time '11:00') at time zone 'Asia/Kolkata','daily-living');
 perform set_config('test.request_id',(select id::text from public.care_requests where idempotency_key='74000000-0000-4000-8000-000000000001'),true);
 insert into public.care_plan_requests(family_id,plan_id,postal_code,guardian_consent,non_emergency,address_id,requested_month,requested_hour,requested_minutes,requested_days,care_need) values(auth.uid(),'elder-month','208001',false,true,aid,(date_trunc('month',now() at time zone 'Asia/Kolkata')+interval '1 month')::date,9,240,24,'daily-living');
 perform set_config('test.plan_id',(select id::text from public.care_plan_requests where plan_id='elder-month'),true);
 insert into public.care_plan_requests(family_id,plan_id,postal_code,guardian_consent,non_emergency,address_id,requested_month,requested_hour,requested_minutes,requested_days,care_need) values(auth.uid(),'recovery-month','208001',false,true,aid,(date_trunc('month',now() at time zone 'Asia/Kolkata')+interval '1 month')::date,9,240,12,'mobility');
 perform set_config('test.recovery_plan',(select id::text from public.care_plan_requests where plan_id='recovery-month'),true);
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
insert into care_private.rate_cards(id,postal_code,service_id,shift,effective_from,hourly_pay_paise,minimum_pay_paise,overhead_bps,margin_bps,tax_bps,approved_by) values('75000000-0000-4000-8000-000000000001','208001','elder-care','day',now()-interval '1 day',10000,10000,0,0,0,'71000000-0000-4000-8000-000000000004');
insert into public.care_booking_offers(id,assignment_id,request_id,family_id,caregiver_id,service_id,starts_at,ends_at,expires_at,family_price_paise,caregiver_pay_paise,provider_display_name,scope_summary)
select '76000000-0000-4000-8000-000000000001',a.id,a.request_id,'71000000-0000-4000-8000-000000000001',a.caregiver_id,a.service_id,lower(a.period),upper(a.period),now()+interval '12 hours',100,100,'Test professional','Synthetic non-clinical care scope' from public.care_assignments a where a.request_id=current_setting('test.request_id')::uuid;
update public.care_requests set status='awaiting_confirmation' where id=current_setting('test.request_id')::uuid;
set role authenticated;
do $$begin
 if has_function_privilege('anon','public.care_offer_contacts(uuid[])','EXECUTE') then raise exception 'Anonymous contact grant';end if;
 if (select locality from public.care_offer_contacts(array['76000000-0000-4000-8000-000000000001'::uuid])) is distinct from 'Test locality' then raise exception 'Offer locality unavailable';end if;
 if exists(select 1 from public.care_offer_contacts(array['76000000-0000-4000-8000-000000000001'::uuid]) where phone is not null or line1 is not null or contact_name is not null or landmark is not null) then raise exception 'Unconfirmed offer contact leak';end if;
 if (select postal_code from public.care_offer_areas() where offer_id='76000000-0000-4000-8000-000000000001') is distinct from '208001' then raise exception 'Worker PIN unavailable';end if;
 begin perform public.care_offer_address('76000000-0000-4000-8000-000000000001');raise exception 'UNEXPECTED';exception when insufficient_privilege then null;end;
 begin perform public.care_visit_address(current_setting('test.request_id')::uuid);raise exception 'UNEXPECTED';exception when insufficient_privilege then null;end;
end$$;
reset role;
update public.care_booking_offers set status='accepted',lifecycle_status='confirmed',family_accepted_at=now(),caregiver_accepted_at=now() where id='76000000-0000-4000-8000-000000000001';
update public.care_assignments set status='confirmed' where request_id=current_setting('test.request_id')::uuid;
update public.care_requests set status='confirmed' where id=current_setting('test.request_id')::uuid;
set role authenticated;
do $$begin
 if (select phone from public.care_visit_address(current_setting('test.request_id')::uuid)) is distinct from '9876543210' then raise exception 'Confirmed worker cannot see contact';end if;
 if (select phone from public.care_offer_address('76000000-0000-4000-8000-000000000001')) is distinct from '9876543210' then raise exception 'Confirmed offer address unavailable';end if;
 if (select phone from public.care_offer_contacts(array['76000000-0000-4000-8000-000000000001'::uuid])) is distinct from '9876543210' then raise exception 'Confirmed card contact unavailable';end if;
 if (select line1 from public.care_offer_contacts(array['76000000-0000-4000-8000-000000000001'::uuid])) is distinct from '12 Test Road' then raise exception 'Confirmed card street unavailable';end if;
end$$;
reset role;
update public.care_booking_offers set status='cancelled',lifecycle_status='cancelled' where id='76000000-0000-4000-8000-000000000001';
update public.care_assignments set status='cancelled' where request_id=current_setting('test.request_id')::uuid;
update public.care_requests set status='cancelled' where id=current_setting('test.request_id')::uuid;
set role authenticated;
do $$begin
 begin perform public.care_visit_address(current_setting('test.request_id')::uuid);raise exception 'UNEXPECTED';exception when insufficient_privilege then null;end;
end$$;
do $$begin
 if exists(select 1 from public.care_offer_contacts(array['76000000-0000-4000-8000-000000000001'::uuid]) where phone is not null or line1 is not null) then raise exception 'Cancelled worker contact leak';end if;
end$$;
select set_config('request.jwt.claims','{"sub":"71000000-0000-4000-8000-000000000002","session_id":"72000000-0000-4000-8000-000000000002","aal":"aal1"}',true);
do $$begin
 if exists(select 1 from public.care_offer_contacts(array['76000000-0000-4000-8000-000000000001'::uuid])) then raise exception 'Other family contact leak';end if;
 begin perform public.care_staff_order_details(array[current_setting('test.request_id')::uuid]);raise exception 'UNEXPECTED';exception when insufficient_privilege then null;end;
 begin perform public.care_staff_plan_contacts(array[current_setting('test.plan_id')::uuid]);raise exception 'UNEXPECTED';exception when insufficient_privilege then null;end;
end$$;
select set_config('request.jwt.claims','{"sub":"71000000-0000-4000-8000-000000000004","session_id":"72000000-0000-4000-8000-000000000003","aal":"aal1"}',true);
do $$begin
 begin perform public.care_visit_address(current_setting('test.request_id')::uuid);raise exception 'UNEXPECTED';exception when insufficient_privilege then null;end;
end$$;
select set_config('request.jwt.claims','{"sub":"71000000-0000-4000-8000-000000000004","session_id":"72000000-0000-4000-8000-000000000004","aal":"aal1"}',true);
do $$begin
 if (select phone from public.care_visit_address(current_setting('test.request_id')::uuid)) is distinct from '9876543210' then raise exception 'Staff contact unavailable';end if;
 if (select phone from public.care_plan_address(current_setting('test.plan_id')::uuid)) is distinct from '9876543210' then raise exception 'Staff monthly contact unavailable';end if;
 if (select phone from public.care_staff_order_details(array[current_setting('test.request_id')::uuid])) is distinct from '9876543210' then raise exception 'Staff card contact unavailable';end if;
 if (select worker_pay_paise from public.care_staff_order_details(array[current_setting('test.request_id')::uuid])) is null then raise exception 'Staff earnings quote unavailable';end if;
 if (select phone from public.care_staff_plan_contacts(array[current_setting('test.plan_id')::uuid])) is distinct from '9876543210' then raise exception 'Staff plan card contact unavailable';end if;
 if has_function_privilege('anon','public.care_staff_order_details(uuid[])','EXECUTE') or has_function_privilege('anon','public.care_staff_plan_contacts(uuid[])','EXECUTE') then raise exception 'Anonymous staff detail grant';end if;
end$$;
select set_config('request.jwt.claims','{"sub":"71000000-0000-4000-8000-000000000001","session_id":"72000000-0000-4000-8000-000000000001","aal":"aal1"}',true);
do $$begin
 perform public.care_archive_address(current_setting('test.address_id')::uuid);
 if exists(select 1 from public.care_my_addresses()) then raise exception 'Archive failed';end if;
 if (select phone from public.care_visit_address(current_setting('test.request_id')::uuid)) is distinct from '9876543210' then raise exception 'History changed';end if;
 begin insert into public.care_plan_requests(family_id,plan_id,postal_code,guardian_consent,non_emergency,address_id) values(auth.uid(),'baby-month','208001',true,true,current_setting('test.address_id')::uuid);raise exception 'UNEXPECTED';exception when insufficient_privilege then null;end;
end$$;
reset role;
-- Recovery quote and activation must use recovery rates, not elderly alias.
update care_private.subscription_control set enabled=true;
insert into care_private.rate_cards(id,postal_code,service_id,shift,effective_from,hourly_pay_paise,minimum_pay_paise,overhead_bps,margin_bps,tax_bps,approved_by) values('75000000-0000-4000-8000-000000000002','208001','recovery-care','day',now()-interval '1 day',15000,15000,0,0,0,'71000000-0000-4000-8000-000000000004');
set role authenticated;
select set_config('request.jwt.claims','{"sub":"71000000-0000-4000-8000-000000000004","session_id":"72000000-0000-4000-8000-000000000004","aal":"aal1"}',true);
select set_config('test.recovery_cycle',public.care_monthly_quote(current_setting('test.recovery_plan')::uuid,(date_trunc('month',now() at time zone 'Asia/Kolkata')+interval '1 month')::date,'day',240,12,9)::text,true);
select set_config('request.jwt.claims','{"sub":"71000000-0000-4000-8000-000000000001","session_id":"72000000-0000-4000-8000-000000000001","aal":"aal1"}',true);
select public.care_monthly_manage(current_setting('test.recovery_cycle')::uuid,'accept');
select set_config('request.jwt.claims','{"sub":"71000000-0000-4000-8000-000000000004","session_id":"72000000-0000-4000-8000-000000000004","aal":"aal1"}',true);
select public.care_monthly_manage(current_setting('test.recovery_cycle')::uuid,'activate');
reset role;
do $$begin
 if (select count(*) from public.care_requests where monthly_cycle_id=current_setting('test.recovery_cycle')::uuid and service_id='recovery-care' and address_id=current_setting('test.address_id')::uuid and care_need='mobility')<>12 then raise exception 'Recovery recurring lifecycle failed';end if;
 if (select rate_id from care_private.monthly_cycles where id=current_setting('test.recovery_cycle')::uuid) is distinct from '75000000-0000-4000-8000-000000000002'::uuid then raise exception 'Wrong recovery rate';end if;
end$$;
-- Generated monthly visits inherit the immutable original address, even after archive.
insert into care_private.monthly_cycles(id,plan_request_id,family_id,rate_id,period_start,period_end,shift,minutes,shift_days,start_hour,subtotal_paise,tax_paise,status,expires_at)
values('77000000-0000-4000-8000-000000000001',current_setting('test.plan_id')::uuid,'71000000-0000-4000-8000-000000000001','75000000-0000-4000-8000-000000000001','2030-01-01','2030-02-01','day',120,24,9,480000,0,'active',now()+interval '1 day');
insert into public.care_requests(family_id,service_id,postal_code,shift,guardian_consent,non_emergency,idempotency_key,monthly_cycle_id,planned_start,planned_end)
values('71000000-0000-4000-8000-000000000001','elder-care','208001','day',false,true,'74000000-0000-4000-8000-000000000002','77000000-0000-4000-8000-000000000001','2030-01-01 03:30+00','2030-01-01 05:30+00');
do $$begin
 if (select address_id from public.care_requests where idempotency_key='74000000-0000-4000-8000-000000000002') is distinct from current_setting('test.address_id')::uuid then raise exception 'Recurring address inheritance failed';end if;
end$$;
-- Check notifications are transactional and scoped; repeated same-state writes must not resend confirmation.
do $$begin
 if (select count(*) from public.care_notifications where owner_id='71000000-0000-4000-8000-000000000001' and kind='booking_confirmed')<>1 then raise exception 'Customer confirmation notification missing or duplicate';end if;
 if (select count(*) from public.care_notifications where owner_id='71000000-0000-4000-8000-000000000003' and kind='booking_confirmed')<>1 then raise exception 'Worker confirmation notification missing or duplicate';end if;
 if (select count(*) from public.care_notifications where owner_id='71000000-0000-4000-8000-000000000004' and kind='staff_new_request')<>1 then raise exception 'Staff request alert missing or duplicate';end if;
 if (select count(*) from public.care_notifications where owner_id='71000000-0000-4000-8000-000000000001' and kind='monthly_activated')<>1 then raise exception 'Monthly activation alert missing';end if;
 if exists(select 1 from public.care_notifications where owner_id='71000000-0000-4000-8000-000000000002') then raise exception 'Unrelated account notification';end if;
end$$;
update public.care_requests set status=status where id=current_setting('test.request_id')::uuid;
update public.care_booking_offers set lifecycle_status=lifecycle_status where id='76000000-0000-4000-8000-000000000001';
do $$begin
 if (select count(*) from public.care_notifications where kind='booking_confirmed' and owner_id in ('71000000-0000-4000-8000-000000000001','71000000-0000-4000-8000-000000000003'))<>2 then raise exception 'Duplicate confirmation on no-op';end if;
end$$;
rollback;
