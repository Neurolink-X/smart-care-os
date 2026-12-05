import {redirect} from 'next/navigation';
import {currentAccount} from '../../../lib/auth/server';
export const dynamic='force-dynamic';
export default async function Staff(){
 const a=await currentAccount();if(!a||!['reviewer','dispatcher','admin','super_admin'].includes(a.profile.role))redirect('/account');
 const {data:mfa,error:mfaError}=await a.client.auth.mfa.getAuthenticatorAssuranceLevel();
 if(mfaError||mfa?.currentLevel!=='aal2')return <main><a href="/account">← Account</a><section><h1>Additional verification required</h1><p>Staff operations require a verified MFA session. Staff MFA enrollment must be configured before use.</p></section></main>;
 const review=['reviewer','admin','super_admin'].includes(a.profile.role);
 const dispatch=['dispatcher','admin','super_admin'].includes(a.profile.role);
 const [applications,requests,feedback]=await Promise.all([
  review?a.client.from('caregiver_applications').select('caregiver_id,service_id,status,created_at').in('status',['pending','under_review']).order('created_at').limit(50):null,
  dispatch?a.client.from('care_requests').select('id,service_id,status,shift,created_at').in('status',['requested','screening','awaiting_confirmation']).order('created_at').limit(50):null,
  dispatch?a.client.from('care_feedback').select('id,kind,category,status').in('status',['submitted','reviewing']).limit(50):null
 ]);
 return <main><a href="/account">← Account</a><section><p className="eyebrow">STAFF OPERATIONS</p><h1>Care operations desk</h1><p>Read-only queues. Approval and allocation require independently reviewed workflows.</p>{review&&<section><h2>Verification queue</h2>{applications?.error?<p>Queue unavailable.</p>:applications?.data?.length?<div className="services">{applications.data.map(r=><article key={r.caregiver_id+r.service_id}><h3>{r.service_id}</h3><p>{r.status}</p><p>Application {r.caregiver_id.slice(0,8)}</p></article>)}</div>:<p>No pending applications.</p>}</section>}{dispatch&&<section><h2>Booking queue</h2>{requests?.error?<p>Queue unavailable.</p>:requests?.data?.length?<div className="services">{requests.data.map(r=><article key={r.id}><h3>{r.service_id}</h3><p>{r.shift} · {r.status}</p><p>Request {r.id.slice(0,8)}</p></article>)}</div>:<p>No open requests.</p>}<h2>Support queue</h2>{feedback?.error?<p>Queue unavailable.</p>:feedback?.data?.length?<div className="services">{feedback.data.map(f=><article key={f.id}><h3>{f.kind}</h3><p>{f.category||'Rating'} · {f.status}</p></article>)}</div>:<p>No open feedback.</p>}</section>}</section></main>;
}
