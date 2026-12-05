import {redirect} from 'next/navigation';
import {currentAccount} from '../../../lib/auth/server';
import {serviceName} from '../../../lib/display';
import {respondOffer} from './actions';
export const dynamic='force-dynamic';
type Offer={id:string;service_id:string;starts_at:string;ends_at:string;expires_at:string;amount_paise:number;provider_display_name:string|null;scope_summary:string;status:string;accepted:boolean;subtotal_paise:number|null;tax_paise:number|null;lifecycle_status:string};
const labels:Record<string,string>={offered:'Awaiting acceptance',accepted:'Awaiting final confirmation',declined:'Declined',expired:'Expired',cancelled:'Cancelled'};
const messages:Record<string,string>={accepted:'Your acceptance is recorded. This is not a confirmed booking.',released:'The offer was released.',expired:'This offer has expired.',failed:'Unable to complete the action.',disabled:'Booking offers are not open yet.',invalid:'Please check the offer.'};
const date=(s:string)=>new Date(s).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'});
export default async function Bookings({searchParams}:{searchParams:Promise<{status?:string}>}){
 const a=await currentAccount();if(!a||!['family','caregiver'].includes(a.profile.role))redirect('/account');
 const {status}=await searchParams;
 const enabled=process.env.CARE_BOOKING_OFFERS_ENABLED==='true';
 const result=enabled?await a.client.rpc('care_priced_offers'):null;
 const offers=(result?.data??[]) as Offer[];
 return <main><a href="/account">← Account</a><section><a href="/account/shifts">Attendance and shift management</a><h1>{a.profile.role==='family'?'My bookings':'My care offers'}</h1>{status&&<p role="status">{messages[status]||'Action unavailable.'}</p>}{!enabled?<p>Booking offers are not open yet.</p>:result?.error?<p>Offers could not be loaded.</p>:offers.length===0?<p>No offers yet.</p>:<div className="services">{offers.map(o=><article key={o.id}><h2>{serviceName(o.service_id)}</h2><p>{o.lifecycle_status==='proposal'?(labels[o.status]||'Status unavailable'):({confirmed:'Confirmed',in_progress:'Care in progress',completed:'Completed',cancelled:'Cancelled',incident_review:'Under review'} as Record<string,string>)[o.lifecycle_status]||'Status unavailable'}</p>{o.provider_display_name&&<p>Caregiver: {o.provider_display_name}</p>}<p>{o.scope_summary}</p><p>{date(o.starts_at)} – {date(o.ends_at)}</p><p>{a.profile.role==='family'?'Total quote':'Proposed earnings'}: {new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(o.amount_paise/100)}</p>{a.profile.role==='family'&&o.subtotal_paise!==null&&o.tax_paise!==null&&<p>Service ₹{(o.subtotal_paise/100).toFixed(2)} · Tax ₹{(o.tax_paise/100).toFixed(2)}</p>}{o.lifecycle_status==='proposal'&&['offered','accepted'].includes(o.status)&&<form action={respondOffer} className="form"><input type="hidden" name="offer" value={o.id}/>{!o.accepted&&<button className="primary" name="decision" value="accept">Accept offer</button>}<button name="decision" value="decline">Decline / request another match</button>{a.profile.role==='family'&&<button name="decision" value="cancel">Cancel request</button>}</form>}</article>)}</div>}</section></main>;
}
