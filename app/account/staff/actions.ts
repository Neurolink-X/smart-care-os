'use server';
import {redirect} from 'next/navigation';
import {currentAccount} from '../../../lib/auth/server';
import {uuidInput} from '../../../lib/governance.mjs';
import {staffReviewInput,reservationInput} from '../../../lib/staff-input.mjs';
const root='/account/staff';
async function staff(roles:string[]){
 const a=await currentAccount();if(!a||!roles.includes(a.profile.role))redirect('/account');
 if(process.env.CARE_STAFF_OPERATIONS_ENABLED!=='true')redirect(root+'?status=disabled');
 const {data,error}=await a.client.auth.mfa.getAuthenticatorAssuranceLevel();
 if(error||data?.currentLevel!=='aal2')redirect(root+'?status=disabled');
 return a;
}
export async function reviewApplication(f:FormData){
 const a=await staff(['reviewer','admin','super_admin']);
 const checks=['identity','background','references','safeguarding','qualification','documents'].every(k=>f.get(k)==='on');
 const v=staffReviewInput({caregiver:f.get('caregiver'),service:f.get('service'),decision:f.get('decision'),checks,expiry:f.get('expiry')+'T23:59:59+05:30',license:f.get('license')==='on',licenseExpiry:f.get('licenseExpiry')+'T23:59:59+05:30'});
 if(!v)redirect(root+'?status=invalid');
 const {error}=await a.client.rpc('care_review_application',{p_caregiver:v.caregiver,p_service:v.service,p_decision:v.decision,p_checks:v.checks,p_expiry:v.expiry,p_license:v.license,p_license_expiry:v.licenseExpiry});
 redirect(root+'?status='+(error?'failed':'saved'));
}
export async function reserveShift(f:FormData){
 const a=await staff(['dispatcher','admin','super_admin']);
 const v=reservationInput({request:f.get('request'),start:f.get('start')+'+05:30',end:f.get('end')+'+05:30'});
 if(!v)redirect(root+'?status=invalid');
 const {data,error}=await a.client.rpc('care_reserve_shift',{p_request:v.request,p_start:v.start,p_end:v.end});
 redirect(root+'?'+new URLSearchParams({section:'bookings',request:v.request,status:error?'failed':data?'reserved':'unavailable'}));
}

export async function decideUnallocated(f:FormData){
 const a=await staff(['dispatcher','admin','super_admin']);
 const id=uuidInput(f.get('request'));const decision=f.get('decision');
 if(!id||!['review','decline'].includes(String(decision))||f.get('reviewed')!=='on')redirect(root+'?section=bookings&status=invalid');
 const {data,error}=await a.client.rpc('care_staff_decide_unallocated',{p_request:id,p_decision:decision});
 redirect(root+'?'+new URLSearchParams({section:'bookings',request:id,status:error?'failed':data==='cancelled'?'cancelled':'screening'}));
}
