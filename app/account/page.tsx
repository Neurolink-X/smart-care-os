import Link from 'next/link';
import {redirect} from 'next/navigation';
import {currentAccount} from '../../lib/auth/server';
import {dashboardConfig} from '../../lib/workspace-dashboard.mjs';
import {loadWorkspaceDashboard} from '../../lib/workspace-dashboard.server';
import {serviceName,statusName} from '../../lib/display';
type DashboardLink={label:string;href:string;group:string;description:string};
type DashboardConfig={title:string;subtitle:string;roleLabel:string;primary:DashboardLink|undefined;focus:DashboardLink[];links:DashboardLink[];history:string|null};
export const dynamic='force-dynamic';
export default async function Account(){
 const a=await currentAccount();if(!a)redirect('/auth/access');
 const c=dashboardConfig(a.profile.role) as DashboardConfig|null;if(!c||!c.primary)redirect('/login?status=disabled');
 const {metrics,recent,recentError,operationsOpen}=await loadWorkspaceDashboard(a);
 const groups=[...new Set(c.links.map(x=>x.group))];
 return <main className="account-overview unified-dashboard">
  <section className="dashboard-hero"><div><p className="eyebrow">{c.roleLabel.toUpperCase()} WORKSPACE</p><h1>{c.title}</h1><p>{c.subtitle}</p></div><Link href={c.primary.href} className="primary" prefetch={false}>{c.primary.label} <span aria-hidden="true">→</span></Link></section>
  {!operationsOpen&&<p className="dashboard-state">New operational actions are not open yet. Existing records and available workspace tools can still be reviewed.</p>}
  <section className="dashboard-section"><div className="dashboard-section-heading"><div><h2>At a glance</h2><p>Current account-visible records, not estimated activity.</p></div><Link href="/account/notifications">Notifications →</Link></div><div className="unified-metrics">{metrics.map(m=><Link key={m.label} href={m.href} prefetch={false} className="unified-metric"><span className="metric-label">{m.label}</span><strong className={m.state==='ready'?'':'metric-not-ready'}>{m.state==='ready'?m.value:m.state==='disabled'?'Not open':'Unavailable'}</strong><small>{m.detail}</small><span className="dashboard-arrow" aria-hidden="true">→</span></Link>)}</div></section>
  <section className="dashboard-section"><div className="dashboard-section-heading"><div><h2>Priority actions</h2><p>Start with the most relevant tasks for your role.</p></div></div><div className="dashboard-priorities">{c.focus.map((x,i)=><Link className="dashboard-action" key={x.href} href={x.href} prefetch={false}><span className="dashboard-action-index" aria-hidden="true">{String(i+1).padStart(2,'0')}</span><div><h3>{x.label}</h3><p>{x.description}</p></div><span aria-hidden="true">→</span></Link>)}</div></section>
  {c.history&&<section className="dashboard-section"><div className="dashboard-section-heading"><h2>{c.history}</h2><Link href={a.profile.role==='family'?'/account/requests':'/account/apply'}>View all →</Link></div>{recentError?<p role="alert" className="dashboard-state">Records could not be loaded. Open the relevant workspace to retry.</p>:recent.length?<div className="dashboard-history">{recent.map(x=><article key={x.key}><div><h3>{serviceName(x.service)}</h3><p>{new Date(x.created).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata'})}</p></div><span className="tag">{statusName(x.status)}</span></article>)}</div>:<div className="dashboard-state">No records yet. <Link href={a.profile.role==='family'?'/account/new-request':'/account/apply'}>Get started →</Link></div>}</section>}
  <section className="dashboard-section"><div className="dashboard-section-heading"><div><h2>All workspace tools</h2><p>Access the same modules from your account menu.</p></div></div>{groups.map(group=><div className="dashboard-module-group" key={group}><h3>{group}</h3><div className="dashboard-modules">{c.links.filter(x=>x.group===group).map(x=><Link key={x.href} href={x.href} prefetch={false}><div><strong>{x.label}</strong><p>{x.description}</p></div><span aria-hidden="true">→</span></Link>)}</div></div>)}</section>
 </main>;
}
