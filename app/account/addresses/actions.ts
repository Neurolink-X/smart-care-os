'use server';
import {redirect} from 'next/navigation';
import {revalidatePath} from 'next/cache';
import {currentAccount} from '../../../lib/auth/server';
import {safeCareDestination,continuePath} from '../../../lib/care-continuation.mjs';
import {addressPayload,validAddressId} from '../../../lib/service-address.mjs';
export async function saveAddress(form:FormData){
 const a=await currentAccount();if(!a||a.profile.role!=='family')redirect('/account');
 const candidate=safeCareDestination(form.get('next'));const next=candidate==='/account/apply'?null:candidate;
 const payload=addressPayload(Object.fromEntries(form));
 if(!payload)redirect(continuePath('/account/addresses',next,'invalid'));
 const {data,error}=await a.client.rpc('care_save_address',payload);
 if(error||!validAddressId(data))redirect(continuePath('/account/addresses',next,'failed'));
 revalidatePath('/account/addresses');
 if(next&&next!=='/account/apply')redirect(next);
 redirect('/account/addresses?status=saved');
}
export async function archiveAddress(form:FormData){
 const a=await currentAccount();if(!a||a.profile.role!=='family')redirect('/account');
 const id=validAddressId(form.get('id'));if(!id)redirect('/account/addresses?status=invalid');
 const {error}=await a.client.rpc('care_archive_address',{p_id:id});
 revalidatePath('/account/addresses');redirect('/account/addresses?status='+(error?'failed':'archived'));
}
