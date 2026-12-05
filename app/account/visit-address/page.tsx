import Link from 'next/link';
import {redirect} from 'next/navigation';
import {currentAccount} from '../../../lib/auth/server';
import {validAddressId} from '../../../lib/service-address.mjs';
import type {ServiceAddress} from '../../../lib/address-server';
export const dynamic='force-dynamic';
export default async function VisitAddress({searchParams}:{searchParams:Promise<{request?:string;offer?:string;plan?:string}>}){
 const a=await currentAccount();if(!a)redirect('/auth/access');
 const {request,offer,plan}=await searchParams,id=validAddressId(request),offerId=validAddressId(offer),planId=validAddressId(plan);
 const r=id?await a.client.rpc('care_visit_address',{p_request:id}):offerId?await a.client.rpc('care_offer_address',{p_offer:offerId}):planId?await a.client.rpc('care_plan_address',{p_plan:planId}):null;
 const address=r?.data?.[0] as Omit<ServiceAddress,'id'>|undefined;
 return <main><Link href={a.profile.role==='family'?'/account/requests':'/account/shifts'}>← My care workspace</Link><h1>Service address</h1>{!r||r.error||!address?<p role="status">Address unavailable. It may belong to an earlier request or may not be accessible at this stage. Contact authorized support if needed.</p>:<article className="dashboard-card"><h2>{address.label}</h2><p>{address.line1}, {address.locality}{address.landmark?', '+address.landmark:''}, {address.city}, {address.state} {address.postal_code}</p><p>Adult contact: {address.contact_name}</p><a className="primary visit-call" href={'tel:+91'+address.phone}>Call customer · +91 {address.phone}</a><p className="note">Use these details only for the agreed care visit.</p></article>}</main>;
}
