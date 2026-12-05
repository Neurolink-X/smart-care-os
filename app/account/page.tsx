import {serviceName,statusName} from '../../lib/display';
import {redirect} from 'next/navigation';
import {currentAccount} from '../../lib/auth/server';
import Link from 'next/link';
import {workspaceLinks} from '../../lib/workspace.mjs';
export const dynamic='force-dynamic';
const titles:Record<string,string>={family:'Family care',caregiver:'Caregiver workspace',dispatcher:'Care operations',reviewer:'Verification desk',admin:'Administration',super_admin:'Platform management'};
const descriptions:Record<string,string>={family:'Manage your care requests, plans and confirmed visits.',caregiver:'Manage your credentials, availability and care offers.',dispatcher:'Review booking requests, coordinate shifts and support.',reviewer:'Review applications and professional credentials.',admin:'Manage care operations, pricing and customer support.',super_admin:'Oversee operations, account governance and platform reliability.'};
export default async function Account(){
 const account=await currentAccount();if(!account)redirect('/auth/access');
 const {profile,client}=account;const role=profile.role;if(!Object.hasOwn(titles,role))redirect('/login?status=disabled');
 const family=role==='family',caregiver=role==='caregiver',staff=!family&&!caregiver;
 const canReview=['reviewer','admin','super_admin'].includes(role),canDispatch=['dispatcher','admin','super_admin'].includes(role);
 const enabled=staff&&process.env.CARE_STAFF_OPERATIONS_ENABLED==='true';
 const [result,application,verification,bookings,support]=await Promise.all([
 family?client.from('care_requests').select('id,service_id,status,created_at').order('created_at',{ascending:false}).limit(30):null,
 caregiver?client.from('caregiver_applications').select('service_id,status,created_at').order('created_at',{ascending:false}).limit(30):null,
 enabled&&canReview?client.from('caregiver_applications').select('service_id',{count:'exact',head:true}).in('status',['pending','under_review']):null,
 enabled&&canDispatch?client.from('care_requests').select('id',{count:'exact',head:true}).in('status',['requested','screening','awaiting_confirmation','confirmed','in_progress','incident_review']):null,
 enabled&&canDispatch?client.from('care_feedback').select('id',{count:'exact',head:true}).in('status',['submitted','reviewing']):null
 ]);
 const links=workspaceLinks(role).filter(x=>x.href!=='/account');const groups=[...new Set(links.map(x=>x.group))];
 const metrics=[{label:'Verification queue',href:'/account/staff?section=verification',value:verification,visible:canReview},{label:'Open care requests',href:'/account/staff?section=bookings',value:bookings,visible:canDispatch},{label:'Open support items',href:'/account/staff?section=support',value:support,visible:canDispatch}].filter(x=>x.visible);
 return <main className="account-overview"><section className="overview-intro"><p className="eyebrow">SECURE WORKSPACE</p><h1>{titles[role]}</h1><p>{descriptions[role]}</p>{family&&<Link className="primary" href="/account/new-request" prefetch={false}>Request care →</Link>}{caregiver&&<Link className="primary" href="/account/apply" prefetch={false}>Manage verification →</Link>}</section>
 {staff&&<section><h2>Operations at a glance</h2>{canDispatch&&<p><Link href="/account/booking-board">Open complete booking lifecycle →</Link></p>}{role==='super_admin'&&<p><Link href="/account/governance">People and access management →</Link></p>}<p className="note">{enabled?'Current role-visible workload.':'Operational controls are not active yet.'}</p><div className="dashboard-grid">{metrics.map(m=><Link key={m.href} className="dashboard-card overview-metric" href={m.href} prefetch={false}><p>{m.label}</p><strong>{!enabled?'Not active':m.value?.error||m.value?.count==null?'Unavailable':m.value.count}</strong><span>Review queue →</span></Link>)}</div></section>}
 {family&&<section><div className="care-section-head"><h2>Recent care requests</h2><Link href="/account/requests">View all requests →</Link></div>{result?.error?<p role="alert">Requests could not be loaded.</p>:result?.data?.length?<div className="overview-history">{result.data.map(r=><article key={r.id}><div><h3>{serviceName(r.service_id)}</h3><p>{new Date(r.created_at).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata'})}</p></div><span className="tag">{statusName(r.status)}</span></article>)}</div>:<div className="overview-empty"><h3>No care requests yet</h3><p>Choose the support you need to get started.</p><Link href="/services">Explore services →</Link></div>}</section>}
 {caregiver&&<section><h2>Verification applications</h2>{application?.error?<p role="alert">Applications could not be loaded.</p>:application?.data?.length?<div className="overview-history">{application.data.map(r=><article key={r.service_id}><h3>{serviceName(r.service_id)}</h3><span className="tag">{statusName(r.status)}</span></article>)}</div>:<div className="overview-empty"><h3>No verification applications yet</h3><p>Care assignments require independent approval.</p><Link href="/account/apply" prefetch={false}>Apply for a care role →</Link></div>}</section>}
 {groups.map(group=><section key={group}><h2>{group}</h2><div className="dashboard-grid">{links.filter(x=>x.group===group).map(x=><Link key={x.href} className="dashboard-card overview-link" href={x.href} prefetch={false}><h3>{x.label}</h3><span>Open workspace →</span></Link>)}</div></section>)}</main>;
}
