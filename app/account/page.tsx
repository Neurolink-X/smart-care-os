import {staffRoles} from '../../lib/auth/input.mjs';
import {serviceName,statusName} from '../../lib/display';
import {redirect} from 'next/navigation';
import {currentAccount} from '../../lib/auth/server';
import {logout} from '../login/actions';
export const dynamic='force-dynamic';
const titles:Record<string,string>={family:'Family care',caregiver:'Caregiver workspace',dispatcher:'Care operations',reviewer:'Verification desk',admin:'Administration',super_admin:'Platform management'};
export default async function Account(){
  const account=await currentAccount();
  if(!account)redirect('/auth/access');
  const {profile,client}=account;
  if(staffRoles.includes(profile.role)){const {data,error}=await client.auth.mfa.getAuthenticatorAssuranceLevel();if(error)throw Error('Verification unavailable');if(data?.currentLevel!=='aal2')redirect('/auth/mfa');}
  if(!Object.hasOwn(titles,profile.role))redirect('/login?status=disabled');
  const family=profile.role==='family';
  const caregiver=profile.role==='caregiver';
  const result=family?await client.from('care_requests').select('id,service_id,status,created_at').order('created_at',{ascending:false}).limit(30):null;
  const application=caregiver?await client.from('caregiver_applications').select('service_id,status,created_at').order('created_at',{ascending:false}).limit(30):null;
  return <main><header><a className="brand" href="/">Smart<span>Care</span></a><form action={logout}><button className="primary">Sign out</button></form></header><section><p className="eyebrow">SECURE ACCOUNT</p><h1>{titles[profile.role]}</h1><div className="account-links"><a href="/account/notifications">Notifications</a>{(family||caregiver)&&<a href="/account/bookings">{family?"My bookings":"Care offers"}</a>}{(family||caregiver)&&<a href="/account/finance">{family?"Payment history":"Earnings history"}</a>}</div>{family?<><h2>My requests</h2>{result?.error?<p role="alert">Requests could not be loaded.</p>:result?.data?.length?<div className="services">{result.data.map(r=><article key={r.id}><h3>{serviceName(r.service_id)}</h3><p>{statusName(r.status)}</p><p>{new Date(r.created_at).toLocaleDateString('en-IN')}</p></article>)}</div>:<p>No care requests yet.</p>}<div className="account-links"><a className="primary" href="/account/new-request">Request care</a><a href="/account/plans">Care plans</a><a href="/account/feedback">Feedback &amp; support</a></div></>:caregiver?<><h2>Verification applications</h2>{application?.error?<p role="alert">Applications could not be loaded.</p>:application?.data?.length?<div className="services">{application.data.map(r=><article key={r.service_id}><h3>{serviceName(r.service_id)}</h3><p>{statusName(r.status)}</p></article>)}</div>:<p>No verification applications yet.</p>}<div className="account-links"><a className="primary" href="/account/apply">Apply for a care role</a><a href="/account/availability">Availability calendar</a></div><p>Care assignments require approval.</p></>:<div><p>Review and allocation are not available yet.</p><a className="primary" href="/account/staff">Open staff queues</a>{profile.role==='super_admin'&&<div className="account-links"><a href="/account/monitoring">Platform reliability</a><a href="/account/access-review">Account approvals</a></div>}</div>}</section></main>;
}
