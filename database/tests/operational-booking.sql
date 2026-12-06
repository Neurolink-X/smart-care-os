-- Mandatory disposable-DB integration. Only fixtures use privileged setup.
-- Every booking transition below calls the same RPC as the actual application.
begin;
insert into auth.users(id,email_confirmed_at)
select ('81000000-0000-4000-8000-00000000000'||n)::uuid,now() from generate_series(1,6)n;
insert into auth.sessions(id,user_id)
select ('82000000-0000-4000-8000-00000000000'||n)::uuid,('81000000-0000-4000-8000-00000000000'||n)::uuid from generate_series(1,6)n;
insert into public.care_accounts(id,role,active,approval_status) values
 ('81000000-0000-4000-8000-000000000001','family',true,'approved'),
 ('81000000-0000-4000-8000-000000000002','caregiver',true,'approved'),
 ('81000000-0000-4000-8000-000000000003','admin',true,'approved'),
 ('81000000-0000-4000-8000-000000000004','super_admin',true,'approved'),
 ('81000000-0000-4000-8000-000000000005','family',true,'approved'),
 ('81000000-0000-4000-8000-000000000006','reviewer',true,'approved');
insert into public.caregiver_applications(caregiver_id,service_id,status,identity_verified,background_verified,safeguarding_verified,credential_verified,references_verified,documents_reviewed,verification_expires_at,reviewer_id,reviewed_at)
values('81000000-0000-4000-8000-000000000002','elder-care','approved',true,true,true,true,true,true,now()+interval '30 days','81000000-0000-4000-8000-000000000006',now());
insert into care_private.rate_cards(postal_code,service_id,shift,effective_from,hourly_pay_paise,minimum_pay_paise,overhead_bps,margin_bps,tax_bps,approved_by)
values('208001','elder-care','day',now()-interval '1 day',10000,10000,0,0,0,'81000000-0000-4000-8000-000000000003');
select set_config('test.start',(((now() at time zone 'Asia/Kolkata')::date+1+time '09:00') at time zone 'Asia/Kolkata')::text,true);
-- Assert closed gate first, then exercise enabled paths only in this transaction.
set role authenticated;
select set_config('request.jwt.claims','{"sub":"81000000-0000-4000-8000-000000000001","session_id":"82000000-0000-4000-8000-000000000001","aal":"aal1"}',true);
select set_config('test.addr',public.care_save_address('Home','Synthetic adult','9876543210','12 Synthetic Test Road','Test locality','','Kanpur','UP','208001')::text,true);
do $$begin
 begin insert into public.care_requests(family_id,service_id,postal_code,shift,guardian_consent,non_emergency,idempotency_key,address_id,requested_start,requested_end,care_need)
 values(auth.uid(),'elder-care','208001','day',false,true,gen_random_uuid(),current_setting('test.addr')::uuid,current_setting('test.start')::timestamptz,current_setting('test.start')::timestamptz+interval '2 hours','mobility');raise exception 'Closed intake permitted submission';
 exception when insufficient_privilege then null;end;
end$$;
reset role;
-- A caregiver can prepare before launch, while customer booking remains closed.
update public.care_intake_control set onboarding_enabled=true;
set role authenticated;
select set_config('request.jwt.claims','{"sub":"81000000-0000-4000-8000-000000000002","session_id":"82000000-0000-4000-8000-000000000002","aal":"aal1"}',true);
insert into public.caregiver_applications(caregiver_id,service_id) values(auth.uid(),'baby-care');
insert into public.care_availability(caregiver_id,postal_code,starts_at,ends_at)
values(auth.uid(),'208002',current_setting('test.start')::timestamptz+interval '1 day',current_setting('test.start')::timestamptz+interval '1 day 2 hours');
select set_config('request.jwt.claims','{"sub":"81000000-0000-4000-8000-000000000001","session_id":"82000000-0000-4000-8000-000000000001","aal":"aal1"}',true);
do $$begin
 begin insert into public.care_requests(family_id,service_id,postal_code,shift,guardian_consent,non_emergency,idempotency_key,address_id,requested_start,requested_end,care_need)
 values(auth.uid(),'elder-care','208001','day',false,true,gen_random_uuid(),current_setting('test.addr')::uuid,current_setting('test.start')::timestamptz,current_setting('test.start')::timestamptz+interval '2 hours','mobility');raise exception 'Onboarding opened customer intake';
 exception when insufficient_privilege then null;end;
 begin insert into public.care_availability(caregiver_id,postal_code,starts_at,ends_at)
 values(auth.uid(),'208002',current_setting('test.start')::timestamptz,current_setting('test.start')::timestamptz+interval '2 hours');raise exception 'Family wrote caregiver availability';
 exception when insufficient_privilege then null;end;
end$$;
reset role;
update public.care_intake_control set onboarding_enabled=false;
update public.care_intake_control set enabled=true;
update care_private.operations_control set enabled=true;
update care_private.booking_control set enabled=true;
update care_private.lifecycle_control set enabled=true;
update care_private.governance_control set enabled=true;
set role authenticated;
-- Worker availability is submitted through the same restricted table as the UI.
select set_config('request.jwt.claims','{"sub":"81000000-0000-4000-8000-000000000002","session_id":"82000000-0000-4000-8000-000000000002","aal":"aal1"}',true);
insert into public.care_availability(caregiver_id,postal_code,starts_at,ends_at) values(auth.uid(),'208001',current_setting('test.start')::timestamptz,current_setting('test.start')::timestamptz+interval '2 hours');
select set_config('request.jwt.claims','{"sub":"81000000-0000-4000-8000-000000000001","session_id":"82000000-0000-4000-8000-000000000001","aal":"aal1"}',true);
insert into public.care_requests(family_id,service_id,postal_code,shift,guardian_consent,non_emergency,idempotency_key,address_id,requested_start,requested_end,care_need)
values(auth.uid(),'elder-care','208001','day',false,true,'83000000-0000-4000-8000-000000000001',current_setting('test.addr')::uuid,current_setting('test.start')::timestamptz,current_setting('test.start')::timestamptz+interval '2 hours','mobility');
select set_config('test.req',(select id::text from public.care_requests where idempotency_key='83000000-0000-4000-8000-000000000001'),true);
do $$begin
 if not exists(select 1 from public.care_notifications where kind='request_received') then raise exception 'Customer request notification missing';end if;
 begin insert into public.care_requests(family_id,service_id,postal_code,shift,guardian_consent,non_emergency,idempotency_key,address_id,requested_start,requested_end,care_need)
 values(auth.uid(),'elder-care','208001','day',false,true,'83000000-0000-4000-8000-000000000001',current_setting('test.addr')::uuid,current_setting('test.start')::timestamptz,current_setting('test.start')::timestamptz+interval '2 hours','mobility');raise exception 'Duplicate submission permitted';exception when unique_violation then null;end;
end$$;
-- Both admin roles see the same order. Admin reserves; super admin publishes and confirms.
select set_config('request.jwt.claims','{"sub":"81000000-0000-4000-8000-000000000003","session_id":"82000000-0000-4000-8000-000000000003","aal":"aal1"}',true);
do $$begin
 if (select phone from public.care_staff_order_details(array[current_setting('test.req')::uuid])) is distinct from '9876543210' then raise exception 'Admin order contact missing';end if;
 if not exists(select 1 from public.care_notifications where kind='staff_new_request') then raise exception 'Staff alert missing';end if;
 if public.care_reserve_shift(current_setting('test.req')::uuid,current_setting('test.start')::timestamptz,current_setting('test.start')::timestamptz+interval '2 hours') is null then raise exception 'Eligible matching failed';end if;
end$$;
select set_config('request.jwt.claims','{"sub":"81000000-0000-4000-8000-000000000004","session_id":"82000000-0000-4000-8000-000000000004","aal":"aal1"}',true);
select set_config('test.offer',public.care_publish_priced(current_setting('test.req')::uuid,'Synthetic professional','Synthetic mobility assistance')::text,true);
do $$begin
 begin perform public.care_advance_booking(current_setting('test.req')::uuid,'confirm',true);raise exception 'Premature confirmation';exception when others then if sqlerrm<>'Invalid lifecycle transition' then raise;end if;end;
end$$;
select set_config('request.jwt.claims','{"sub":"81000000-0000-4000-8000-000000000005","session_id":"82000000-0000-4000-8000-000000000005","aal":"aal1"}',true);
do $$begin
 if exists(select 1 from public.care_priced_offers()) or exists(select 1 from public.care_offer_contacts(array[current_setting('test.offer')::uuid])) then raise exception 'Cross-account offer leak';end if;
 begin perform public.care_respond_offer(current_setting('test.offer')::uuid,'accept');raise exception 'Foreign acceptance';exception when insufficient_privilege then null;end;
end$$;
select set_config('request.jwt.claims','{"sub":"81000000-0000-4000-8000-000000000002","session_id":"82000000-0000-4000-8000-000000000002","aal":"aal1"}',true);
do $$begin
 if (select amount_paise from public.care_priced_offers() where id=current_setting('test.offer')::uuid) is distinct from 20000 then raise exception 'Wrong worker quote';end if;
 if exists(select 1 from public.care_offer_contacts(array[current_setting('test.offer')::uuid]) where phone is not null or line1 is not null) then raise exception 'Unconfirmed contact leak';end if;
 perform public.care_respond_offer(current_setting('test.offer')::uuid,'accept');
end$$;
select set_config('request.jwt.claims','{"sub":"81000000-0000-4000-8000-000000000001","session_id":"82000000-0000-4000-8000-000000000001","aal":"aal1"}',true);
do $$begin
 if not exists(select 1 from public.care_notifications where kind='worker_accepted') then raise exception 'Worker acceptance notification missing';end if;
 perform public.care_respond_offer(current_setting('test.offer')::uuid,'accept');
end$$;
select set_config('request.jwt.claims','{"sub":"81000000-0000-4000-8000-000000000004","session_id":"82000000-0000-4000-8000-000000000004","aal":"aal1"}',true);
do $$begin
 if not exists(select 1 from public.care_notifications where kind='offer_ready_to_confirm') then raise exception 'Ready to confirm notification missing';end if;
 if public.care_advance_booking(current_setting('test.req')::uuid,'confirm',true)<>'confirmed' then raise exception 'Confirmation failed';end if;
end$$;
select set_config('request.jwt.claims','{"sub":"81000000-0000-4000-8000-000000000002","session_id":"82000000-0000-4000-8000-000000000002","aal":"aal1"}',true);
do $$begin
 if (select phone from public.care_offer_contacts(array[current_setting('test.offer')::uuid])) is distinct from '9876543210' then raise exception 'Worker confirmed contact missing';end if;
 if (select count(id) from public.care_notifications where kind='booking_confirmed')<>1 then raise exception 'Worker confirmation missing/duplicated';end if;
end$$;
select set_config('request.jwt.claims','{"sub":"81000000-0000-4000-8000-000000000001","session_id":"82000000-0000-4000-8000-000000000001","aal":"aal1"}',true);
do $$begin
 if (select status from public.care_requests where id=current_setting('test.req')::uuid) is distinct from 'confirmed' then raise exception 'Customer status mismatch';end if;
 if (select count(id) from public.care_notifications where kind='booking_confirmed')<>1 then raise exception 'Customer confirmation missing/duplicated';end if;
end$$;
select set_config('request.jwt.claims','{"sub":"81000000-0000-4000-8000-000000000003","session_id":"82000000-0000-4000-8000-000000000003","aal":"aal1"}',true);
select public.care_advance_booking(current_setting('test.req')::uuid,'cancel',true);
select set_config('request.jwt.claims','{"sub":"81000000-0000-4000-8000-000000000002","session_id":"82000000-0000-4000-8000-000000000002","aal":"aal1"}',true);
do $$begin
 if exists(select 1 from public.care_offer_contacts(array[current_setting('test.offer')::uuid]) where phone is not null or line1 is not null) then raise exception 'Cancelled worker contact leak';end if;
 if not exists(select 1 from public.care_notifications where kind='booking_cancelled') then raise exception 'Cancellation notification missing';end if;
end$$;
reset role;
-- Exercise worker decline, competing reservation, safe release and reallocation.
set role authenticated;
select set_config('request.jwt.claims','{"sub":"81000000-0000-4000-8000-000000000001","session_id":"82000000-0000-4000-8000-000000000001","aal":"aal1"}',true);
insert into public.care_requests(family_id,service_id,postal_code,shift,guardian_consent,non_emergency,idempotency_key,address_id,requested_start,requested_end,care_need)
select auth.uid(),'elder-care','208001','day',false,true,gen_random_uuid(),current_setting('test.addr')::uuid,current_setting('test.start')::timestamptz,current_setting('test.start')::timestamptz+interval '2 hours','mobility' from generate_series(1,2);
select set_config('test.retry',(select id::text from public.care_requests where status='requested' order by id limit 1),true);
select set_config('test.competing',(select id::text from public.care_requests where status='requested' and id<>current_setting('test.retry')::uuid limit 1),true);
select set_config('request.jwt.claims','{"sub":"81000000-0000-4000-8000-000000000003","session_id":"82000000-0000-4000-8000-000000000005","aal":"aal1"}',true);
do $$begin
 begin perform public.care_reserve_shift(current_setting('test.retry')::uuid,current_setting('test.start')::timestamptz,current_setting('test.start')::timestamptz+interval '2 hours');raise exception 'Foreign session accepted';exception when insufficient_privilege then null;end;
end$$;
select set_config('request.jwt.claims','{"sub":"81000000-0000-4000-8000-000000000003","session_id":"82000000-0000-4000-8000-000000000003","aal":"aal1"}',true);
do $$begin
 if public.care_reserve_shift(current_setting('test.retry')::uuid,current_setting('test.start')::timestamptz,current_setting('test.start')::timestamptz+interval '2 hours') is null then raise exception 'Retry reservation failed';end if;
 if public.care_reserve_shift(current_setting('test.competing')::uuid,current_setting('test.start')::timestamptz,current_setting('test.start')::timestamptz+interval '2 hours') is not null then raise exception 'Overlapping worker reservation';end if;
end$$;
select set_config('test.retry_offer',public.care_publish_priced(current_setting('test.retry')::uuid,'Synthetic professional','Synthetic retry')::text,true);
select set_config('request.jwt.claims','{"sub":"81000000-0000-4000-8000-000000000002","session_id":"82000000-0000-4000-8000-000000000002","aal":"aal1"}',true);
do $$begin
 if public.care_respond_offer(current_setting('test.retry_offer')::uuid,'decline')<>'released' then raise exception 'Worker decline failed';end if;
 if exists(select 1 from public.care_offer_contacts(array[current_setting('test.retry_offer')::uuid]) where phone is not null or line1 is not null) then raise exception 'Declined offer contact leak';end if;
end$$;
select set_config('request.jwt.claims','{"sub":"81000000-0000-4000-8000-000000000003","session_id":"82000000-0000-4000-8000-000000000003","aal":"aal1"}',true);
do $$begin
 if public.care_reserve_shift(current_setting('test.competing')::uuid,current_setting('test.start')::timestamptz,current_setting('test.start')::timestamptz+interval '2 hours') is null then raise exception 'Declined reservation did not release worker';end if;
end$$;
reset role;
do $$begin
 if (select status from public.care_requests where id=current_setting('test.retry')::uuid)<>'screening' then raise exception 'Declined request not returned to screening';end if;
 if (select count(*) from public.care_assignments where caregiver_id='81000000-0000-4000-8000-000000000002' and status in ('reserved','confirmed','in_progress'))<>1 then raise exception 'Active assignment count mismatch';end if;
end$$;
-- Automatic intake and decline/reassignment use the same real database tables and RPCs.
insert into auth.users(id,email_confirmed_at) values('81000000-0000-4000-8000-000000000007',now());
insert into auth.sessions(id,user_id) values('82000000-0000-4000-8000-000000000007','81000000-0000-4000-8000-000000000007');
insert into public.care_accounts(id,role,active,approval_status) values('81000000-0000-4000-8000-000000000007','caregiver',true,'approved');
insert into public.caregiver_applications(caregiver_id,service_id,status,identity_verified,background_verified,safeguarding_verified,credential_verified,references_verified,documents_reviewed,verification_expires_at,reviewer_id,reviewed_at)
values('81000000-0000-4000-8000-000000000007','elder-care','approved',true,true,true,true,true,true,now()+interval '30 days','81000000-0000-4000-8000-000000000006',now());
select set_config('test.auto_start',(current_setting('test.start')::timestamptz+interval '2 days')::text,true);
insert into public.care_availability(caregiver_id,postal_code,starts_at,ends_at)
select id,'208001',current_setting('test.auto_start')::timestamptz,current_setting('test.auto_start')::timestamptz+interval '2 hours'
from public.care_accounts where id in ('81000000-0000-4000-8000-000000000002','81000000-0000-4000-8000-000000000007');
select set_config('test.staff_before',(select count(*)::text from public.care_notifications where owner_id='81000000-0000-4000-8000-000000000004' and kind='staff_new_request'),true);
update care_private.auto_dispatch_control set enabled=true;
set role authenticated;
select set_config('request.jwt.claims','{"sub":"81000000-0000-4000-8000-000000000001","session_id":"82000000-0000-4000-8000-000000000001","aal":"aal1"}',true);
insert into public.care_requests(family_id,service_id,postal_code,shift,guardian_consent,non_emergency,idempotency_key,address_id,requested_start,requested_end,care_need)
values(auth.uid(),'elder-care','208001','day',false,true,'83000000-0000-4000-8000-000000000007',current_setting('test.addr')::uuid,current_setting('test.auto_start')::timestamptz,current_setting('test.auto_start')::timestamptz+interval '2 hours','mobility');
select set_config('test.auto_req',(select id::text from public.care_requests where idempotency_key='83000000-0000-4000-8000-000000000007'),true);
reset role;
select set_config('test.auto_offer',(select id::text from public.care_booking_offers where request_id=current_setting('test.auto_req')::uuid),true);
select set_config('test.auto_worker',(select caregiver_id::text from public.care_booking_offers where id=current_setting('test.auto_offer')::uuid),true);
do $$begin
 if current_setting('test.auto_offer',true) is null or current_setting('test.auto_offer')='' then raise exception 'Automatic offer missing';end if;
 if (select status from public.care_requests where id=current_setting('test.auto_req')::uuid)<>'awaiting_confirmation' then raise exception 'Automatic request status mismatch';end if;
 if not exists(select 1 from public.care_notifications where owner_id=current_setting('test.auto_worker')::uuid and kind='worker_offer') then raise exception 'Automatic worker notification missing';end if;
 if (select count(*) from public.care_notifications where owner_id='81000000-0000-4000-8000-000000000004' and kind='staff_new_request')<>current_setting('test.staff_before')::int+1 then raise exception 'Super admin notification missing or duplicated for new request';end if;
end$$;
set role authenticated;
select set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('test.auto_worker'),'session_id',case when current_setting('test.auto_worker')='81000000-0000-4000-8000-000000000002' then '82000000-0000-4000-8000-000000000002' else '82000000-0000-4000-8000-000000000007' end,'aal','aal1')::text,true);
do $$begin
 if not exists(select 1 from public.care_priced_offers() where id=current_setting('test.auto_offer')::uuid and amount_paise=20000 and starts_at=current_setting('test.auto_start')::timestamptz and scope_summary like 'Mobility assistance%') then raise exception 'Automatic worker offer details missing or incorrect';end if;
 if not exists(select 1 from public.care_offer_contacts(array[current_setting('test.auto_offer')::uuid]) where postal_code='208001' and locality is not null and phone is null and line1 is null) then raise exception 'Automatic worker contact scope incorrect';end if;
end$$;
select set_config('request.jwt.claims','{"sub":"81000000-0000-4000-8000-000000000004","session_id":"82000000-0000-4000-8000-000000000004","aal":"aal1"}',true);
do $$begin
 if not exists(select 1 from public.care_staff_order_details(array[current_setting('test.auto_req')::uuid]) where request_id=current_setting('test.auto_req')::uuid and caregiver_id=current_setting('test.auto_worker')::uuid and phone='9876543210' and line1 is not null and quote_paise=20000 and starts_at=current_setting('test.auto_start')::timestamptz) then raise exception 'Super admin exact order details missing or incorrect';end if;
end$$;
select set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('test.auto_worker'),'session_id',case when current_setting('test.auto_worker')='81000000-0000-4000-8000-000000000002' then '82000000-0000-4000-8000-000000000002' else '82000000-0000-4000-8000-000000000007' end,'aal','aal1')::text,true);
select public.care_respond_offer(current_setting('test.auto_offer')::uuid,'decline');
reset role;
do $$begin
 if (select count(*) from public.care_assignments where request_id=current_setting('test.auto_req')::uuid and status='reserved')<>1 then raise exception 'Reassignment missing or duplicate';end if;
 if not exists(select 1 from public.care_booking_offers where request_id=current_setting('test.auto_req')::uuid and caregiver_id<>current_setting('test.auto_worker')::uuid and status='offered') then raise exception 'Offer was not routed to another worker';end if;
 if (select status from public.care_requests where id=current_setting('test.auto_req')::uuid)<>'awaiting_confirmation' then raise exception 'Reassignment status mismatch';end if;
end$$;
-- Unallocated requests remain actionable even if no worker matches.
set role authenticated;
select set_config('request.jwt.claims','{"sub":"81000000-0000-4000-8000-000000000001","session_id":"82000000-0000-4000-8000-000000000001","aal":"aal1"}',true);
insert into public.care_requests(family_id,service_id,postal_code,shift,guardian_consent,non_emergency,idempotency_key,address_id,requested_start,requested_end,care_need)
values(auth.uid(),'elder-care','208001','day',false,true,'83000000-0000-4000-8000-000000000008',current_setting('test.addr')::uuid,current_setting('test.auto_start')::timestamptz+interval '3 days',current_setting('test.auto_start')::timestamptz+interval '3 days 2 hours','mobility');
select set_config('test.no_worker',(select id::text from public.care_requests where idempotency_key='83000000-0000-4000-8000-000000000008'),true);
do $$begin
 if (select status from public.care_requests where id=current_setting('test.no_worker')::uuid)<>'requested' then raise exception 'Unmatched request was not retained';end if;
 begin perform public.care_staff_decide_unallocated(current_setting('test.no_worker')::uuid,'review');raise exception 'Family staff privilege leak';exception when insufficient_privilege then null;end;
end$$;
select set_config('request.jwt.claims','{"sub":"81000000-0000-4000-8000-000000000004","session_id":"82000000-0000-4000-8000-000000000004","aal":"aal1"}',true);
do $$begin
 if public.care_staff_decide_unallocated(current_setting('test.no_worker')::uuid,'review')<>'screening' then raise exception 'Staff review failed';end if;
 if public.care_staff_decide_unallocated(current_setting('test.no_worker')::uuid,'decline')<>'cancelled' then raise exception 'Staff decline failed';end if;
end$$;
reset role;
rollback;
