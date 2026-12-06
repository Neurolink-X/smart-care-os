import assert from 'node:assert/strict';
import {createHmac,randomUUID} from 'node:crypto';
import {execFileSync,spawn} from 'node:child_process';
import {createClient} from '@supabase/supabase-js';
const {LOCAL_API_URL,LOCAL_DB_URL,LOCAL_ANON_KEY,LOCAL_SERVICE_KEY}=process.env;
assert.equal(process.env.DAYKIN_DISPOSABLE_LOCAL,'true');
assert.equal(LOCAL_API_URL,'http://127.0.0.1:54321');
const db=new URL(LOCAL_DB_URL);
assert.ok(['127.0.0.1','localhost'].includes(db.hostname)&&db.port==='54322'&&db.pathname==='/postgres');
assert.ok(LOCAL_ANON_KEY&&LOCAL_SERVICE_KEY);
const root=createClient(LOCAL_API_URL,LOCAL_SERVICE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const client=()=>createClient(LOCAL_API_URL,LOCAL_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const unwrap=({data,error})=>{if(error)throw Error(error.message);return data;};
const sql=q=>execFileSync('psql',['-X','-v','ON_ERROR_STOP=1',LOCAL_DB_URL,'-c',q],{stdio:'pipe'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function totp(secret){
 const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let bits=0,value=0;const bytes=[];
 for(const c of secret.toUpperCase().replace(/=+$/,'')){const n=alphabet.indexOf(c);assert.ok(n>=0);value=(value<<5)|n;bits+=5;if(bits>=8){bits-=8;bytes.push((value>>>bits)&255);}}
 const count=Buffer.alloc(8);count.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));
 const h=createHmac('sha1',Buffer.from(bytes)).update(count).digest();return String((h.readUInt32BE(h[h.length-1]&15)&0x7fffffff)%1000000).padStart(6,'0');
}
const env={...process.env,STAGING_BASE_URL:'http://127.0.0.1:3116',STAGING_ALLOWED_HOST:'127.0.0.1:3116',STAGING_SYNTHETIC_ONLY:'true',STAGING_TEST_PIN:'208002',NEXT_PUBLIC_SUPABASE_URL:LOCAL_API_URL,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:LOCAL_ANON_KEY,CARE_APP_URL:'http://127.0.0.1:3116'};
delete env.LOCAL_SERVICE_KEY;delete env.LOCAL_DB_URL;delete env.SERVICE_ROLE_KEY;delete env.DB_URL;
for(const key of ['ACCOUNTS','INTAKE','REGISTRATION','STAFF_OPERATIONS','BOOKING_OFFERS','LIFECYCLE','PASSWORD_RECOVERY','SUBSCRIPTIONS','NOTIFICATIONS','GOVERNANCE','MFA_ENROLLMENT'])env['CARE_'+key+'_ENABLED']='true';
for(const key of ['CARE_MONITOR_URL','CARE_MONITOR_SECRET','CARE_READINESS_SECRET'])delete env[key];
const ids={};
for(const [role,dbRole] of Object.entries({FAMILY:'family',OTHER_FAMILY:'family',CAREGIVER:'caregiver',ADMIN:'admin',SUPER_ADMIN:'super_admin',DISPATCHER:'dispatcher',REVIEWER:'reviewer'})){
 const email='browser-'+role.toLowerCase().replaceAll('_','-')+'-'+randomUUID()+'@example.test',password='Synthetic-'+randomUUID();
 const {user}=unwrap(await root.auth.admin.createUser({email,password,email_confirm:true}));
 assert.match(user.id,/^[0-9a-f-]{36}$/);ids[role]=user.id;
 env['STAGING_'+role+'_EMAIL']=email;env['STAGING_'+role+'_PASSWORD']=password;
 sql(`insert into public.care_accounts(id,role,active,approval_status) values ('${user.id}','${dbRole}',true,'approved');`);
 if(['ADMIN','SUPER_ADMIN','DISPATCHER','REVIEWER'].includes(role)){
  const api=client();unwrap(await api.auth.signInWithPassword({email,password}));
  const f=unwrap(await api.auth.mfa.enroll({factorType:'totp',friendlyName:'Browser QA'}));
  unwrap(await api.auth.mfa.challengeAndVerify({factorId:f.id,code:totp(f.totp.secret)}));
  env['STAGING_'+role+'_TOTP']=f.totp.secret;
 }
}
sql(`insert into public.caregiver_applications(caregiver_id,service_id,status,identity_verified,background_verified,safeguarding_verified,credential_verified,references_verified,documents_reviewed,verification_expires_at,reviewer_id,reviewed_at) values('${ids.CAREGIVER}','elder-care','approved',true,true,true,true,true,true,now()+interval '30 days','${ids.REVIEWER}',now());
insert into care_private.rate_cards(postal_code,service_id,shift,effective_from,hourly_pay_paise,minimum_pay_paise,overhead_bps,margin_bps,tax_bps,approved_by) values('208002','elder-care','day',now()-interval '1 day',10000,10000,0,0,0,'${ids.ADMIN}');
update care_private.governance_control set enabled=true;
update care_private.subscription_control set enabled=true;`);
const email='otp-'+randomUUID()+'@example.test',password='Synthetic-'+randomUUID(),auth=client();
const signup=unwrap(await auth.auth.signUp({email,password}));
assert.equal(signup.session,null,'Email confirmation must be required');
async function codeFromMail(){
 for(let i=0;i<30;i++){
  const res=await fetch('http://127.0.0.1:54324/api/v1/messages');
  if(res.ok){
   const data=await res.json();const message=data.messages?.find(m=>m.To?.some(t=>t.Address===email));
   if(message){const r=await fetch('http://127.0.0.1:54324/api/v1/message/'+encodeURIComponent(message.ID));const mail=await r.json();
    const match=String(mail.HTML??'').match(/>\s*(\d{6})\s*<\/p>/);if(match)return match[1];
   }
  }
  await sleep(1000);
 }
 throw Error('Local email OTP was not delivered');
}
const token=await codeFromMail();
const verified=unwrap(await auth.auth.verifyOtp({email,token,type:'signup'}));assert.ok(verified.session);
unwrap(await auth.auth.signOut());
unwrap(await auth.auth.signInWithPassword({email,password}));
console.log('Local branded verification email, OTP and subsequent login passed.');
const app=spawn(process.execPath,['node_modules/next/dist/bin/next','dev','--hostname','127.0.0.1','--port','3116'],{env,stdio:['ignore','ignore','ignore']});
try{
 let ready=false;
 for(let i=0;i<90;i++){if(app.exitCode!==null)throw Error('Local app exited');try{const r=await fetch(env.STAGING_BASE_URL+'/api/health/live',{signal:AbortSignal.timeout(4000)});if(r.ok){ready=true;break;}}catch{}await sleep(1000);}
 assert.ok(ready,'Local app did not start');
 execFileSync(process.execPath,['node_modules/@playwright/test/cli.js','test','--config=playwright.staging.config.ts'],{env,stdio:'inherit'});
}finally{app.kill('SIGTERM');}
