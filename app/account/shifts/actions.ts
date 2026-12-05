'use server';
import {redirect} from 'next/navigation';
import {currentAccount} from '../../../lib/auth/server';
import {shiftInput} from '../../../lib/shifts.mjs';
const root='/account/shifts?status=';
async function access(staff:boolean){
 const a=await currentAccount();if(!a||!(staff?['dispatcher','admin','super_admin']:['family','caregiver']).includes(a.profile.role))redirect('/account');
 if(process.env.CARE_ATTENDANCE_ENABLED!=='true')redirect(root+'disabled');
 if(staff){const {data,error}=await a.client.auth.mfa.getAuthenticatorAssuranceLevel();if(error||data?.currentLevel!=='aal2')redirect('/auth/mfa');}
 return a;
}
export async function attestShift(f:FormData){
 const a=await access(false),v=shiftInput({id:f.get('id'),value:f.get('phase'),reviewed:f.get('reviewed')==='on'},'attendance');if(!v)redirect(root+'invalid');
 const r=await a.client.rpc('care_attest_attendance',{p_offer:v.id,p_phase:v.value});redirect(root+(r.error?'failed':'saved'));
}
export async function askReplacement(f:FormData){
 const a=await access(false),v=shiftInput({id:f.get('id'),value:f.get('reason'),reviewed:f.get('reviewed')==='on'},'replacement');if(!v)redirect(root+'invalid');
 const r=await a.client.rpc('care_ask_replacement',{p_offer:v.id,p_reason:v.value});redirect(root+(r.error?'failed':'saved'));
}
export async function releaseReplacement(f:FormData){
 const a=await access(true),v=shiftInput({id:f.get('id'),reviewed:f.get('reviewed')==='on'},'release');if(!v)redirect(root+'invalid');
 const r=await a.client.rpc('care_release_confirmed_replacement',{p_offer:v.id,p_reviewed:true});redirect(root+(r.error?'failed':'saved'));
}
