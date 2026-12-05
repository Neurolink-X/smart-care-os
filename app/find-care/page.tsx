import type {Metadata} from 'next';
import Link from 'next/link';
import EditorialPage from '../components/editorial-page';
import RequestForm from '../request-form';
import {pageSeo} from '../../lib/seo.mjs';
import {brand} from '../../lib/brand.mjs';
import {services} from '../../lib/care.mjs';
import {careDestination,continuePath} from '../../lib/care-continuation.mjs';
import {monthlyBudgets,formatMonthlyBudget,monthlyBudgetNote} from '../../lib/monthly-pricing.mjs';
import {carePlans} from '../../lib/plans.mjs';
const title='Find the right care',description='Review your service, PIN code and preferred shift before requesting a care plan.';
export const metadata:Metadata=pageSeo('/find-care',title+' | '+brand.name,description);
export default async function FindCare({searchParams}:{searchParams:Promise<{service?:string|string[];plan?:string|string[]}>}){
 const q=await searchParams,plan=carePlans.find(p=>p.id===q.plan),service=services.find(s=>s.id===q.service);
 const selected=plan?.serviceId??service?.id??'elder-care';
 const shift=plan?.id.endsWith('-night')?'night':'day';
 const open=process.env.CARE_ACCOUNTS_ENABLED==='true'&&process.env.CARE_INTAKE_ENABLED==='true';
 return <EditorialPage path="/find-care" title={title} description={description} kicker="YOUR CARE NEEDS"><section className="care-finder care-finder-first"><div className="care-finder-copy"><p className="eyebrow">YOUR SELECTED CARE</p><h2>{plan?.title??services.find(s=>s.id===selected)?.title}</h2>{plan&&<p>{plan.description}</p>}{plan?.frequency==='monthly'&&<div className="monthly-tier-list" aria-label="Monthly budget examples">{monthlyBudgets(plan.id).map(t=><div key={t.id} className="monthly-tier"><div><strong>{t.name}</strong><small>{t.hours} hours/day · {t.days} visits</small></div><div><strong>{formatMonthlyBudget(t.rupees)}</strong><small>/ month estimate</small></div></div>)}<p className="note">{monthlyBudgetNote}</p></div>}<p>This preview checks preferences only. No booking, confirmed availability or payment is created.</p>{plan&&<p>{plan.frequency==='monthly'?'Monthly pricing and renewal require separate approval.':'Pricing depends on location and agreed hours.'}</p>}<p>Not an emergency service. Call <a href="tel:112">112</a> in India for emergencies.</p>{plan&&!open&&<p className="note">Quote requests are not open yet. You can review your care preferences below.</p>}{plan?.frequency==='monthly'&&open&&<Link className="secondary-action" href={continuePath('/auth/access',careDestination({plan:plan.id}))} prefetch={false}>Request a reviewed monthly quote →</Link>}<Link className="care-text-link" href="/plans">Compare care plans →</Link></div><div className="care-finder-form"><h3>Care preferences</h3><RequestForm key={selected+':'+shift} initialService={selected} initialShift={shift} allowContinue={open&&plan?.frequency!=='monthly'}/></div></section></EditorialPage>
}
