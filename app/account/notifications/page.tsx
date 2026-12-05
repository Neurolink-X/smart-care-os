import Link from 'next/link';
import {bookingEventLabels,bookingEventLink} from '../../../lib/booking-events.mjs';
import {markRead} from './actions';
import {redirect} from 'next/navigation';
import {currentAccount} from '../../../lib/auth/server';
export const dynamic='force-dynamic';
const labels:Record<string,string>={...bookingEventLabels,request_update:'Your care request was updated.',application_update:'Your caregiver application was updated.',plan_update:'Your care plan was updated.',support_update:'Your support request was updated.',credential_reminder:'Your caregiver verification is due. Review your documents.',subscription_reminder:'Your monthly care period is ending. Review your renewal options.'};
export default async function Notifications({searchParams}:{searchParams:Promise<{status?:string}>}){
 const a=await currentAccount();if(!a)redirect('/login');
 const {status}=await searchParams;const enabled=process.env.CARE_NOTIFICATIONS_ENABLED==='true';
 const {data,error}=await a.client.from('care_notifications').select('id,kind,created_at,read_at').order('created_at',{ascending:false}).limit(50);
 return <main><Link href="/account">← Account</Link><section><h1>Notifications</h1><p>Booking confirmations and account updates.</p>{status&&<p role="status">Unable to update notification.</p>}{data&&<p>{data.filter(n=>!n.read_at).length} unread in latest 50 updates</p>}{error?<p>Notifications could not be loaded.</p>:data?.length?<div className="services">{data.map(n=><article key={n.id}><h3>{labels[n.kind]||'Account update'}</h3><p>{new Date(n.created_at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})}</p>{enabled&&!n.read_at&&<form action={markRead}><input type="hidden" name="id" value={n.id}/><button>Mark as read</button></form>}{bookingEventLink(n.kind,a.profile.role)&&<Link href={bookingEventLink(n.kind,a.profile.role)!}>View details →</Link>}{n.kind==='credential_reminder'&&<Link href="/account/evidence">Review verification</Link>}{n.kind==='subscription_reminder'&&<Link href="/account/subscriptions">Review monthly care</Link>}</article>)}</div>:<p>No notifications yet.</p>}</section></main>;
}
