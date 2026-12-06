'use server';
import {redirect} from 'next/navigation';
import {currentAccount} from '../../lib/auth/server';
import {bookingIntakeOpen} from '../../lib/intake-state';
import {bookingFormAddress} from '../../lib/address-server';
import {careDestination} from '../../lib/care-continuation.mjs';
import {dailyPreference} from '../../lib/booking-preferences.mjs';
import {requestPayload,multiApplicationPayload} from '../../lib/intake.mjs';
import {revalidatePath} from 'next/cache';
export async function submitCareRequest(form:FormData){
  const account=await currentAccount();
  if(!account||account.profile.role!=='family')redirect('/account');
  const pref=dailyPreference({service:form.get('serviceId'),date:form.get('date'),time:form.get('time'),hours:form.get('hours'),need:form.get('need')});
  const hour=String(parseInt(String(form.get('time')),10));
  const next=careDestination({service:form.get('serviceId'),shift:pref?.shift??(Number(hour)>=6&&Number(hour)<18?'day':'night'),day:form.get('date'),hour,hours:form.get('hours'),address:form.get('addressId'),need:form.get('need')});
  if(!await bookingIntakeOpen(account))redirect(next?next+'&status=disabled':'/account/new-request?status=disabled');
  if(!pref)redirect(next?next+'&status=invalid':'/account/new-request?status=invalid');
  if(form.get('notEmergency')!=='on'||(form.get('serviceId')==='baby-care'&&form.get('guardianConsent')!=='on'))redirect(next?next+'&status=invalid':'/account/new-request?status=invalid');
  const address=await bookingFormAddress(account,form);
  if(!address)redirect(next?next+'&status=address':'/account/new-request?status=address');
  const parsed=requestPayload({serviceId:form.get('serviceId'),postalCode:address.postal_code,shift:pref.shift,guardianConsent:form.get('guardianConsent')==='on',emergency:form.get('notEmergency')!=='on',idempotencyKey:form.get('idempotencyKey')});
  if(!parsed.ok||!parsed.value)redirect(next?next+'&status=invalid':'/account/new-request?status=invalid');
  const v=parsed.value;
  const row={family_id:account.user.id,service_id:v.serviceId,postal_code:v.postalCode,address_id:address.id,shift:v.shift,guardian_consent:v.guardianConsent,non_emergency:true,idempotency_key:v.idempotencyKey,requested_start:pref.start,requested_end:pref.end,care_need:pref.need};
  const {error}=await account.client.from('care_requests').insert(row);
  if(error){
    if(error.code==='23505'){
      const {data:existing}=await account.client.from('care_requests').select('id,service_id,postal_code,shift,guardian_consent,address_id,requested_start,requested_end,care_need').eq('family_id',account.user.id).eq('idempotency_key',v.idempotencyKey).maybeSingle();
      if(existing&&existing.service_id===v.serviceId&&existing.postal_code===v.postalCode&&existing.address_id===address.id&&existing.shift===v.shift&&existing.guardian_consent===v.guardianConsent&&Date.parse(existing.requested_start)===Date.parse(pref.start)&&Date.parse(existing.requested_end)===Date.parse(pref.end)&&existing.care_need===pref.need){revalidatePath('/account');redirect('/account/requests?status=created');}
    }
    redirect(next?next+'&status=failed':'/account/new-request?status=failed');
  }
  revalidatePath('/account');redirect('/account/requests?status=created');
}
export async function submitCareApplication(form:FormData){
  const account=await currentAccount();
  if(!account||account.profile.role!=='caregiver')redirect('/account');
  if(!await bookingIntakeOpen(account))redirect('/account/apply?status=disabled');
  const parsed=multiApplicationPayload({serviceIds:form.getAll('serviceId'),accuracyConfirmed:form.get('accuracyConfirmed')==='on'});
  if(!parsed.ok||!parsed.value)redirect('/account/apply?status=invalid');
  const rows=parsed.value.serviceIds.map(service_id=>({caregiver_id:account.user.id,service_id}));
  const {error}=await account.client.from('caregiver_applications').upsert(rows,{onConflict:'caregiver_id,service_id',ignoreDuplicates:true});
  if(error)redirect('/account/apply?status=failed');
  revalidatePath('/account');revalidatePath('/account/apply');redirect('/account/apply?status=saved');
}
