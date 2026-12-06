import assert from 'node:assert/strict';
import { createHmac, randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createClient } from '@supabase/supabase-js';

const { LOCAL_API_URL, LOCAL_DB_URL, LOCAL_ANON_KEY, LOCAL_SERVICE_KEY } = process.env;
assert.equal(process.env.DAYKIN_DISPOSABLE_LOCAL, 'true');
assert.equal(LOCAL_API_URL, 'http://127.0.0.1:54321');
const db = new URL(LOCAL_DB_URL);
assert.ok(['127.0.0.1','localhost'].includes(db.hostname) && db.port === '54322' && db.pathname === '/postgres');
assert.ok(LOCAL_ANON_KEY && LOCAL_SERVICE_KEY);
const client = key => createClient(LOCAL_API_URL,key,{auth:{persistSession:false,autoRefreshToken:false}});
const root=client(LOCAL_SERVICE_KEY);
const unwrap = ({data,error}) => {if(error) throw new Error(error.message);return data;};
const sql = query => execFileSync('psql',['-X','-v','ON_ERROR_STOP=1',LOCAL_DB_URL,'-c',query],{stdio:'pipe'});
const password='Synthetic-'+randomUUID();
const users={};
for(const role of ['family','caregiver','super_admin','reviewer','other']){
 const email=role+'-'+randomUUID()+'@example.test';
 const {user}=unwrap(await root.auth.admin.createUser({email,password,email_confirm:true}));
 assert.match(user.id,/^[0-9a-f-]{36}$/);
 const api=client(LOCAL_ANON_KEY);
 unwrap(await api.auth.signInWithPassword({email,password}));
 users[role]={id:user.id,api};
}
const {family,caregiver,super_admin:staff,reviewer,other}=users;
sql(`insert into public.care_accounts(id,role,active,approval_status) values
('${family.id}','family',true,'approved'),('${other.id}','family',true,'approved'),
('${caregiver.id}','caregiver',true,'approved'),('${staff.id}','super_admin',true,'approved'),('${reviewer.id}','reviewer',true,'approved');
insert into public.caregiver_applications(caregiver_id,service_id,status,identity_verified,background_verified,safeguarding_verified,credential_verified,references_verified,documents_reviewed,verification_expires_at,reviewer_id,reviewed_at)
values('${caregiver.id}','elder-care','approved',true,true,true,true,true,true,now()+interval '30 days','${reviewer.id}',now());
insert into care_private.rate_cards(postal_code,service_id,shift,effective_from,hourly_pay_paise,minimum_pay_paise,overhead_bps,margin_bps,tax_bps,approved_by)
values('208001','elder-care','day',now()-interval '1 day',10000,10000,0,0,0,'${staff.id}');
update public.care_intake_control set enabled=true;
update care_private.operations_control set enabled=true;
update care_private.booking_control set enabled=true;
update care_private.lifecycle_control set enabled=true;
update care_private.auto_dispatch_control set enabled=true;`);
const address=unwrap(await family.api.rpc('care_save_address',{p_label:'Home',p_name:'Synthetic adult',p_phone:'9876543210',p_line1:'12 Synthetic Test Road',p_locality:'Test locality',p_landmark:'',p_city:'Kanpur',p_state:'UP',p_pin:'208001'}));
const date=new Date(Date.now()+2*86400000).toISOString().slice(0,10);
const start=new Date(date+'T09:00:00+05:30').toISOString();
const end=new Date(date+'T11:00:00+05:30').toISOString();
unwrap(await caregiver.api.from('care_availability').insert({caregiver_id:caregiver.id,postal_code:'208001',starts_at:start,ends_at:end}));
const key=randomUUID();
const request={family_id:family.id,service_id:'elder-care',postal_code:'208001',shift:'day',guardian_consent:false,non_emergency:true,idempotency_key:key,address_id:address,requested_start:start,requested_end:end,care_need:'mobility'};
unwrap(await family.api.from('care_requests').insert(request));
const saved=unwrap(await family.api.from('care_requests').select('id,status').eq('idempotency_key',key).single());
assert.equal(saved.status,'awaiting_confirmation');
assert.ok((await family.api.from('care_requests').insert(request)).error,'Duplicate order accepted');
const offers=unwrap(await caregiver.api.rpc('care_priced_offers'));
assert.equal(offers.length,1);
const offer=offers[0];
assert.equal(offer.amount_paise,20000);
const hasNotice=async (actor,kind)=>assert.ok(unwrap(await actor.api.from('care_notifications').select('kind').eq('kind',kind)).length>0,kind+' missing');
await hasNotice(caregiver,'worker_offer');
assert.equal(unwrap(await other.api.rpc('care_priced_offers')).length,0);
assert.ok((await other.api.rpc('care_respond_offer',{p_offer:offer.id,p_decision:'accept'})).error,'Foreign acceptance allowed');
assert.ok((await staff.api.rpc('care_staff_order_details',{p_requests:[saved.id]})).error,'Staff MFA bypass');
function totp(secret){
 const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let bits=0,val=0;const bytes=[];
 for(const c of secret.toUpperCase().replace(/=+$/,'')){const n=alphabet.indexOf(c);assert.ok(n>=0);val=(val<<5)|n;bits+=5;if(bits>=8){bits-=8;bytes.push((val>>bits)&255);}}
 const counter=Buffer.alloc(8);counter.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));
 const hash=createHmac('sha1',Buffer.from(bytes)).update(counter).digest();const offset=hash[hash.length-1]&15;
 return String((hash.readUInt32BE(offset)&0x7fffffff)%1000000).padStart(6,'0');
}
const factor=unwrap(await staff.api.auth.mfa.enroll({factorType:'totp',friendlyName:'Synthetic test'}));
unwrap(await staff.api.auth.mfa.challengeAndVerify({factorId:factor.id,code:totp(factor.totp.secret)}));
await hasNotice(staff,'staff_new_request');
const detail=unwrap(await staff.api.rpc('care_staff_order_details',{p_requests:[saved.id]}));
assert.equal(detail[0].phone,'9876543210');
const contact=()=>caregiver.api.rpc('care_offer_contacts',{p_offers:[offer.id]}).then(unwrap);
assert.equal((await contact())[0].phone,null);
unwrap(await caregiver.api.rpc('care_respond_offer',{p_offer:offer.id,p_decision:'accept'}));
unwrap(await family.api.rpc('care_respond_offer',{p_offer:offer.id,p_decision:'accept'}));
assert.equal(unwrap(await staff.api.rpc('care_advance_booking',{p_request:saved.id,p_action:'confirm',p_attested:true})),'confirmed');
assert.equal((await contact())[0].phone,'9876543210');
await hasNotice(family,'booking_confirmed');
await hasNotice(caregiver,'booking_confirmed');
unwrap(await staff.api.rpc('care_advance_booking',{p_request:saved.id,p_action:'cancel',p_attested:true}));
await hasNotice(caregiver,'booking_cancelled');
console.log('Real local Auth, MFA, automatic dispatch, dual inbox, privacy, confirmation and cancellation passed.');
