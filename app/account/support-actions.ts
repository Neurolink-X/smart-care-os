'use server';
import {redirect} from 'next/navigation';
import {currentAccount} from '../../lib/auth/server';
import {decisionInput,refundInput} from '../../lib/support.mjs';
async function authorized(roles:string[],path:string){
 const a=await currentAccount();if(!a||!roles.includes(a.profile.role))redirect('/account');
 if(process.env.CARE_SUPPORT_ENABLED!=='true')redirect(path+'status=disabled');
 if(a.profile.role!=='family'){const {data,error}=await a.client.auth.mfa.getAuthenticatorAssuranceLevel();if(error||data?.currentLevel!=='aal2')redirect('/auth/mfa');}
 return a;
}
export async function manageFeedback(f:FormData){
 const path='/account/staff?section=support&';const a=await authorized(['dispatcher','admin','super_admin'],path);
 const v=decisionInput({id:f.get('id'),action:f.get('action'),reviewed:f.get('reviewed')==='on'},['investigate','resolve']);
 if(!v)redirect(path+'status=invalid');
 const r=await a.client.rpc('care_manage_feedback',{p_id:v.id,p_action:v.action,p_reviewed:true});
 redirect(path+'status='+(r.error?'failed':'saved'));
}
export async function reopenFeedback(f:FormData){
 const path='/account/feedback?';const a=await authorized(['family'],path);
 const v=decisionInput({id:f.get('id'),action:'reopen',reviewed:f.get('reviewed')==='on'},['reopen']);if(!v)redirect(path+'status=invalid');
 const r=await a.client.rpc('care_reopen_feedback',{p_id:v.id});redirect(path+'status='+(r.error?'failed':'saved'));
}
export async function requestRefund(f:FormData){
 const path='/account/refunds?';const a=await authorized(['family'],path);
 const v=refundInput({charge:f.get('charge'),amount:f.get('amount'),reason:f.get('reason')});if(!v)redirect(path+'status=invalid');
 const r=await a.client.rpc('care_request_refund',{p_charge:v.charge,p_amount:v.amount,p_reason:v.reason});redirect(path+'status='+(r.error?'failed':'saved'));
}
export async function manageRefund(f:FormData){
 const path='/account/refunds?';const a=await authorized(['family','admin','super_admin'],path);
 const allowed=a.profile.role==='family'?['withdraw']:a.profile.role==='admin'?['review']:['review','approve','reject'];
 const v=decisionInput({id:f.get('id'),action:f.get('action'),reviewed:f.get('reviewed')==='on'},allowed);if(!v)redirect(path+'status=invalid');
 const r=await a.client.rpc('care_manage_refund',{p_id:v.id,p_action:v.action,p_reviewed:true});redirect(path+'status='+(r.error?'failed':'saved'));
}
