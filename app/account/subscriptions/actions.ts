'use server';
import {redirect} from 'next/navigation';
import {currentAccount} from '../../../lib/auth/server';
import {monthlyQuoteInput,monthlyActionInput} from '../../../lib/subscriptions.mjs';
const root='/account/subscriptions';
async function access(){
 const a=await currentAccount();if(!a||!['family','admin','super_admin'].includes(a.profile.role))redirect('/account');
 if(process.env.CARE_SUBSCRIPTIONS_ENABLED!=='true')redirect(root+'?status=disabled');
 if(a.profile.role!=='family'){const {data,error}=await a.client.auth.mfa.getAuthenticatorAssuranceLevel();if(error||data?.currentLevel!=='aal2')redirect('/auth/mfa');}
 return a;
}
export async function quoteMonthly(f:FormData){
 const a=await access();if(a.profile.role==='family')redirect('/account');
 const v=monthlyQuoteInput({request:f.get('request'),start:f.get('start'),shift:f.get('shift'),minutes:f.get('minutes'),days:f.get('days'),hour:f.get('hour'),reviewed:f.get('reviewed')==='on'});
 if(!v)redirect(root+'?status=invalid');
 const r=await a.client.rpc('care_monthly_quote',{p_request:v.request,p_start:v.start,p_shift:v.shift,p_minutes:v.minutes,p_days:v.days,p_hour:v.hour});
 redirect(root+'?status='+(r.error?'failed':'saved'));
}
export async function manageMonthly(f:FormData){
 const a=await access();const v=monthlyActionInput({id:f.get('id'),action:f.get('action'),reviewed:f.get('reviewed')==='on'});
 if(!v||(a.profile.role==='family'?!['accept','decline','renew','cancel_future'].includes(v.action):!['activate','end'].includes(v.action)))redirect(root+'?status=invalid');
 const r=await a.client.rpc('care_monthly_manage',{p_id:v.id,p_action:v.action});
 redirect(root+'?status='+(r.error?'failed':'saved'));
}
