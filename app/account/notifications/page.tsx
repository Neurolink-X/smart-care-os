import {redirect} from 'next/navigation';
import {currentAccount} from '../../../lib/auth/server';
export const dynamic='force-dynamic';
const labels:Record<string,string>={request_update:'Your care request was updated.',application_update:'Your caregiver application was updated.',plan_update:'Your care plan was updated.',support_update:'Your support request was updated.'};
export default async function Notifications(){
 const a=await currentAccount();if(!a)redirect('/login');
 const {data,error}=await a.client.from('care_notifications').select('id,kind,created_at').order('created_at',{ascending:false}).limit(50);
 return <main><a href="/account">← Account</a><section><h1>Notifications</h1><p>Private account updates. SMS, email and push delivery are not enabled.</p>{error?<p>Notifications could not be loaded.</p>:data?.length?<div className="services">{data.map(n=><article key={n.id}><h3>{labels[n.kind]||'Account update'}</h3><p>{new Date(n.created_at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})}</p></article>)}</div>:<p>No notifications yet.</p>}</section></main>;
}
