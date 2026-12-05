'use server';
import {redirect} from 'next/navigation';
import {currentAccount} from '../../../lib/auth/server';
import {staffInput,staffAccessInput,uuidInput} from '../../../lib/governance.mjs';
async function actor(roles:string[],path:string){
 const a=await currentAccount();if(!a||!roles.includes(a.profile.role))redirect('/account');
 if(process.env.CARE_GOVERNANCE_ENABLED!=='true'||process.env.CARE_STAFF_OPERATIONS_ENABLED!=='true')redirect(path+'?status=disabled');
 const {data,error}=await a.client.auth.mfa.getAuthenticatorAssuranceLevel();if(error||data?.currentLevel!=='aal2')redirect('/auth/mfa');
 return a;
}
export async function provisionStaff(f:FormData){
 const path='/account/governance',a=await actor(['super_admin'],path);
 const v=staffInput({id:f.get('id'),role:f.get('role'),reviewed:f.get('reviewed')==='on'});if(!v)redirect(path+'?status=invalid');
 const r=await a.client.rpc('care_provision_staff',{p_id:v.id,p_role:v.role,p_reviewed:true});redirect(path+'?status='+(r.error?'failed':'saved'));
}
export async function manageStaff(f:FormData){
 const path='/account/governance',a=await actor(['super_admin'],path);
 const v=staffAccessInput({id:f.get('id'),action:f.get('action'),reviewed:f.get('reviewed')==='on'});if(!v)redirect(path+'?status=invalid');
 const r=await a.client.rpc('care_staff_access',{p_id:v.id,p_action:v.action,p_reviewed:true});redirect(path+'?status='+(r.error?'failed':'saved'));
}
export async function releaseStale(f:FormData){
 const path='/account/booking-board',a=await actor(['dispatcher','admin','super_admin'],path);
 const id=uuidInput(f.get('id'));if(!id||f.get('reviewed')!=='on')redirect(path+'?status=invalid');
 const r=await a.client.rpc('care_release_stale_booking',{p_request:id,p_reviewed:true});redirect(path+'?status='+(r.error?'failed':'saved'));
}
export async function withdrawRequest(f:FormData){
 const a=await currentAccount();if(!a||a.profile.role!=='family')redirect('/account');
 if(process.env.CARE_GOVERNANCE_ENABLED!=='true')redirect('/account/requests?status=disabled');
 const id=uuidInput(f.get('id'));if(!id||f.get('reviewed')!=='on')redirect('/account/requests?status=invalid');
 const r=await a.client.rpc('care_withdraw_request',{p_request:id,p_reviewed:true});redirect('/account/requests?status='+(r.error?'failed':'saved'));
}

export async function closeIncident(f:FormData){
 const path='/account/booking-board',a=await actor(['super_admin'],path);
 if(process.env.CARE_LIFECYCLE_ENABLED!=='true')redirect(path+'?status=disabled');
 const id=uuidInput(f.get('id'));if(!id||f.get('handover')!=='on'||f.get('reviewed')!=='on')redirect(path+'?status=invalid');
 const r=await a.client.rpc('care_close_incident',{p_request:id,p_handover:true,p_reviewed:true});redirect(path+'?status='+(r.error?'failed':'incident_closed'));
}
