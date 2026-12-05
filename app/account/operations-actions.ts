'use server';
import {redirect} from 'next/navigation';
import {currentAccount} from '../../lib/auth/server';
import {bookingAddress} from '../../lib/address-server';
import {careDestination} from '../../lib/care-continuation.mjs';
import {carePlans,availabilityPayload,planPayload,feedbackPayload} from '../../lib/plans.mjs';
async function authorize(role:string,path:string){
 const a=await currentAccount();
 if(!a||a.profile.role!==role)redirect('/account');
 if(process.env.CARE_INTAKE_ENABLED!=='true')redirect(path+'?status=disabled');
 return a;
}
export async function addAvailability(form:FormData){
 const a=await authorize('caregiver','/account/availability');
 const v=availabilityPayload({startsAt:form.get('startsAt')+'+05:30',endsAt:form.get('endsAt')+'+05:30',postalCode:form.get('postalCode')});
 if(!v)redirect('/account/availability?status=invalid');
 const {error}=await a.client.from('care_availability').insert({caregiver_id:a.user.id,starts_at:v.startsAt,ends_at:v.endsAt,postal_code:v.postalCode});
 redirect('/account/availability?status='+(error?'failed':'saved'));
}
export async function requestPlan(form:FormData){
 const a=await authorize('family','/account/plans');
 const next=careDestination({plan:form.get('planId')});const address=await bookingAddress(a,form.get('addressId'));
 if(!address)redirect(next?.startsWith('/account/plans?')?next+'&status=address':'/account/plans?status=address');
 const v=planPayload({planId:form.get('planId'),postalCode:address.postal_code,guardianConsent:form.get('guardianConsent')==='on',nonEmergency:form.get('nonEmergency')==='on'});
 if(!v||!carePlans.some(p=>p.id===v.planId&&p.frequency==='monthly'))redirect('/account/plans?status=invalid');
 const {error}=await a.client.from('care_plan_requests').insert({family_id:a.user.id,plan_id:v.planId,postal_code:v.postalCode,address_id:address.id,guardian_consent:v.guardianConsent,non_emergency:true});
 redirect('/account/plans?status='+(error?'failed':'saved'));
}
export async function submitFeedback(form:FormData){
 const a=await authorize('family','/account/feedback');
 const v=feedbackPayload({requestId:form.get('requestId'),kind:form.get('kind'),rating:Number(form.get('rating')),category:form.get('category')});
 if(!v)redirect('/account/feedback?status=invalid');
 const {error}=await a.client.from('care_feedback').insert({family_id:a.user.id,request_id:v.requestId,kind:v.kind,rating:v.rating,category:v.category});
 redirect('/account/feedback?status='+(error?'failed':'saved'));
}
