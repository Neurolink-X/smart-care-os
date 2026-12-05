'use server';
import {redirect} from 'next/navigation';
import {currentAccount} from '../../../lib/auth/server';
import {services} from '../../../lib/care.mjs';
import {offerFilterStates} from '../../../lib/professional.mjs';
import {filterValue} from '../../../lib/governance.mjs';
import {offerInput,responseInput} from '../../../lib/booking-input.mjs';
export async function publishOffer(f:FormData){
 const a=await currentAccount();if(!a||!['dispatcher','admin','super_admin'].includes(a.profile.role))redirect('/account');
 if(process.env.CARE_BOOKING_OFFERS_ENABLED!=='true')redirect('/account/staff?section=bookings&status=disabled');
 const {data:mfa,error:mfaError}=await a.client.auth.mfa.getAuthenticatorAssuranceLevel();
 if(mfaError||mfa?.currentLevel!=='aal2')redirect('/account/staff?section=bookings&status=disabled');
 const v=offerInput({request:f.get('request'),price:'0.01',pay:'0.01',name:f.get('name'),scope:f.get('scope'),reviewed:f.get('reviewed')==='on'});
 if(!v)redirect('/account/staff?section=bookings&status=invalid');
 const {error}=await a.client.rpc('care_publish_priced',{p_request:v.request,p_name:v.name,p_scope:v.scope});
 redirect('/account/staff?'+new URLSearchParams({section:'bookings',request:v.request,status:error?'failed':'saved'}));
}
export async function respondOffer(f:FormData){
 const a=await currentAccount();if(!a||!['family','caregiver'].includes(a.profile.role))redirect('/account');
 if(process.env.CARE_BOOKING_OFFERS_ENABLED!=='true')redirect('/account/bookings?status=disabled');
 const v=responseInput({offer:f.get('offer'),decision:f.get('decision')});
 if(!v)redirect('/account/bookings?status=invalid');
 const {data,error}=await a.client.rpc('care_respond_offer',{p_offer:v.offer,p_decision:v.decision});
 const q=new URLSearchParams({status:error?'failed':data==='expired'?'expired':data==='released'?'released':'accepted'});
 const service=filterValue(f.get('service'),services.map(s=>s.id)),state=filterValue(f.get('state'),offerFilterStates);if(service)q.set('service',service);if(state)q.set('state',state);
 redirect('/account/bookings?'+q);
}
