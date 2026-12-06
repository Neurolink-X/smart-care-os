'use server';
import {redirect} from 'next/navigation';
import {currentAccount} from '../../lib/auth/server';
import {bookingIntakeOpen,professionalOnboardingOpen} from '../../lib/intake-state';
import {bookingFormAddress} from '../../lib/address-server';
import {careDestination} from '../../lib/care-continuation.mjs';
import {sameMonthlyRequest} from '../../lib/booking-retry.mjs';
import {monthlyPreference} from '../../lib/booking-preferences.mjs';
import {carePlans,availabilityPayload,planPayload,feedbackPayload} from '../../lib/plans.mjs';
async function authorize(role:string,path:string){
 const a=await currentAccount();
 if(!a||a.profile.role!==role)redirect('/account');
 if(!await (role==='caregiver'&&path==='/account/availability'?professionalOnboardingOpen(a):bookingIntakeOpen(a)))redirect(path+'?status=disabled');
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
 const a=await currentAccount();if(!a||a.profile.role!=='family')redirect('/account');
 const next=careDestination({plan:form.get('planId'),hours:form.get('hours'),day:form.get('month'),hour:form.get('hour'),visits:form.get('days'),address:form.get('addressId'),need:form.get('need')});
 if(!await bookingIntakeOpen(a))redirect(next?.startsWith('/account/plans?')?next+'&status=disabled':'/account/plans?status=disabled');const plan=carePlans.find(p=>p.id===form.get('planId'));const pref=monthlyPreference({service:plan?.serviceId,month:form.get('month'),hour:form.get('hour'),hours:form.get('hours'),days:form.get('days'),need:form.get('need')});if(!pref)redirect(next?next+'&status=invalid':'/account/plans?status=invalid');if(form.get('nonEmergency')!=='on'||(plan?.serviceId==='baby-care'&&form.get('guardianConsent')!=='on'))redirect(next?next+'&status=invalid':'/account/plans?status=invalid');const address=await bookingFormAddress(a,form);
 if(!address)redirect(next?.startsWith('/account/plans?')?next+'&status=address':'/account/plans?status=address');
 const v=planPayload({planId:form.get('planId'),postalCode:address.postal_code,guardianConsent:form.get('guardianConsent')==='on',nonEmergency:form.get('nonEmergency')==='on'});
 if(!v||!carePlans.some(p=>p.id===v.planId&&p.frequency==='monthly'))redirect('/account/plans?status=invalid');
 const row={family_id:a.user.id,plan_id:v.planId,postal_code:v.postalCode,address_id:address.id,guardian_consent:v.guardianConsent,non_emergency:true,requested_month:pref.month,requested_hour:pref.hour,requested_minutes:pref.minutes,requested_days:pref.days,care_need:pref.need};
 let failed=false;try{const r=await a.client.from('care_plan_requests').insert(row);failed=!!r.error;}catch{failed=true;}
 if(failed){let existing=null;try{const r=await a.client.from('care_plan_requests').select('plan_id,postal_code,address_id,guardian_consent,requested_month,requested_hour,requested_minutes,requested_days,care_need').eq('family_id',a.user.id).eq('plan_id',row.plan_id).eq('postal_code',row.postal_code).in('status',['requested','quoted']).maybeSingle();existing=r.data;}catch{}if(!sameMonthlyRequest(existing,row)){const retryPath=careDestination({plan:v.planId,hours:form.get('hours'),day:form.get('month'),hour:form.get('hour'),visits:form.get('days'),address:address.id,need:form.get('need')});redirect(retryPath?retryPath+'&status=failed':'/account/plans?status=failed');}}
 redirect('/account/plans?status=saved');
}
export async function submitFeedback(form:FormData){
 const a=await authorize('family','/account/feedback');
 const v=feedbackPayload({requestId:form.get('requestId'),kind:form.get('kind'),rating:Number(form.get('rating')),category:form.get('category')});
 if(!v)redirect('/account/feedback?status=invalid');
 const {error}=await a.client.from('care_feedback').insert({family_id:a.user.id,request_id:v.requestId,kind:v.kind,rating:v.rating,category:v.category});
 redirect('/account/feedback?status='+(error?'failed':'saved'));
}
