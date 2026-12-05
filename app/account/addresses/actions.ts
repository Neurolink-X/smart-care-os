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
 const setup=form.get('setup')==='1'&&!next;const fail=(status:string)=>continuePath('/account/addresses',next,status)+(setup?'&setup=1':'');
 if(!payload)redirect(fail('invalid'));
 const {data,error}=await a.client.rpc('care_save_address',payload);
 if(error||!validAddressId(data))redirect(fail('failed'));
 revalidatePath('/account/addresses');
 if(next&&next!=='/account/apply'){const u=new URL(next,'https://local.invalid');u.searchParams.set('address',String(data));redirect(safeCareDestination(u.pathname+u.search)??'/account');}
 if(setup)redirect('/account');
 redirect('/account/addresses?status=saved');
}
export async function archiveAddress(form:FormData){
 const a=await currentAccount();if(!a||a.profile.role!=='family')redirect('/account');
 const id=validAddressId(form.get('id'));if(!id)redirect('/account/addresses?status=invalid');
 const {error}=await a.client.rpc('care_archive_address',{p_id:id});
 revalidatePath('/account/addresses');redirect('/account/addresses?status='+(error?'failed':'archived'));
}
