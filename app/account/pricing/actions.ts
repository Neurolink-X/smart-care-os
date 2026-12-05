'use server';
import {redirect} from 'next/navigation';
import {currentAccount} from '../../../lib/auth/server';
import {rateInput,lifecycleInput} from '../../../lib/pricing.mjs';
export async function saveRate(f:FormData){
 const a=await currentAccount();if(!a||!['admin','super_admin'].includes(a.profile.role))redirect('/account');
 if(process.env.CARE_STAFF_OPERATIONS_ENABLED!=='true')redirect('/account/pricing?status=disabled');
 const {data,error}=await a.client.auth.mfa.getAuthenticatorAssuranceLevel();if(error||data?.currentLevel!=='aal2')redirect('/account');
 const v=rateInput({pin:f.get('pin'),service:f.get('service'),shift:f.get('shift'),hourly:f.get('hourly'),minimum:f.get('minimum'),overhead:f.get('overhead'),margin:f.get('margin'),tax:f.get('tax'),approved:f.get('approved')==='on'});
 if(!v)redirect('/account/pricing?status=invalid');
 const result=await a.client.rpc('care_add_rate',{p_pin:v.pin,p_service:v.service,p_shift:v.shift,p_hourly:v.hourly,p_minimum:v.minimum,p_overhead:v.overhead,p_margin:v.margin,p_tax:v.tax});
 redirect('/account/pricing?status='+(result.error?'failed':'saved'));
}
export async function advanceBooking(f:FormData){
 const a=await currentAccount();if(!a||!['dispatcher','admin','super_admin'].includes(a.profile.role))redirect('/account');
 if(process.env.CARE_LIFECYCLE_ENABLED!=='true')redirect('/account/staff?section=bookings&status=disabled');
 const {data,error}=await a.client.auth.mfa.getAuthenticatorAssuranceLevel();if(error||data?.currentLevel!=='aal2')redirect('/account');
 const v=lifecycleInput({request:f.get('request'),action:f.get('action'),attested:f.get('attested')==='on'});if(!v)redirect('/account/staff?section=bookings&status=invalid');
 const result=await a.client.rpc('care_advance_booking',{p_request:v.request,p_action:v.action,p_attested:true});
 const status=result.error?'failed':typeof result.data==='string'?result.data:'saved';
 const params=new URLSearchParams({section:'bookings',status});if(!['completed','cancelled'].includes(status))params.set('request',v.request);
 redirect('/account/staff?'+params);
}
