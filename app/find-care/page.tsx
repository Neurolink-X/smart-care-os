import type {Metadata} from 'next';
import Link from 'next/link';
import EditorialPage from '../components/editorial-page';
import RequestForm from '../request-form';
import {cookies} from 'next/headers';
import {bookingIntakeOpen} from '../../lib/intake-state';
import {careAuthConfig} from '../../lib/auth/config';
import {currentAccount} from '../../lib/auth/server';
import {pageSeo} from '../../lib/seo.mjs';
import {brand} from '../../lib/brand.mjs';
import {services} from '../../lib/care.mjs';
import {monthlyBudgets,formatMonthlyBudget,monthlyBudgetNote} from '../../lib/monthly-pricing.mjs';
import {carePlans} from '../../lib/plans.mjs';
const title='Find the right care',description='Choose your care needs and check your preferences.';
export const metadata:Metadata=pageSeo('/find-care',title+' | '+brand.name,description);
export default async function FindCare({searchParams}:{searchParams:Promise<{service?:string|string[];plan?:string|string[];hours?:string}>}){
 const q=await searchParams,plan=carePlans.find(p=>p.id===q.plan),service=services.find(s=>s.id===q.service);
 const selected=plan?.serviceId??service?.id??'elder-care';
 const shift=plan?.id.endsWith('-night')?'night':'day';
 const accountsAvailable=!!careAuthConfig();const open=accountsAvailable&&process.env.CARE_INTAKE_ENABLED==='true';
 const monthly=plan?.frequency==='monthly'?plan:null;const seniorPlan=!!plan&&['elder-care','recovery-care'].includes(plan.serviceId);
 const hasSessionCookie=accountsAvailable&&(await cookies()).getAll().some(c=>/^sb-.*-auth-token(?:\.\d+)?$/.test(c.name));
 const account=hasSessionCookie?await currentAccount().catch(()=>null):null;
 const signedIn=account?.profile.role==='family';const nonCustomer=!!account&&!signedIn;const bookingOpen=account?await bookingIntakeOpen(account):open;
 return <EditorialPage path="/find-care" title={title} description={description} kicker="YOUR CARE NEEDS"><section className="care-finder care-finder-first care-journey"><div className="care-finder-copy"><div className="care-selection-summary"><p className="eyebrow">{monthly?'MONTHLY CARE':'YOUR CARE SELECTION'}</p><h2>{monthly?(seniorPlan?'Senior & recovery care':monthly.title):'Choose your care service'}</h2>{monthly&&<p>Daytime, non-clinical support. Choose your preferred hours and review a local quote.</p>}<Link className="care-text-link" href={monthly?'/plans/monthly':'/plans'}>{monthly?'Change monthly plan':'Compare care plans'} →</Link></div>{monthly&&monthlyBudgets(monthly.id).length>0&&<details className="care-budget-disclosure"><summary>{monthly.title} budget examples</summary><div className="monthly-tier-list">{monthlyBudgets(monthly.id).map(t=><div key={t.id} className="monthly-tier"><div><strong>{t.name}</strong><small>{t.hours} hours/day · {t.days} visits</small></div><div><strong>{formatMonthlyBudget(t.rupees)}</strong><small>/ month estimate</small></div></div>)}</div><p className="note">{monthlyBudgetNote}</p></details>}</div><div className="care-finder-form" id="care-preferences"><h3>Choose care</h3><p className="care-form-intro">Choose the service you need. Your complete address and phone are collected securely in your customer account.</p><RequestForm key={selected+':'+shift+':'+(monthly?.id??'general')+':'+(q.hours??'')} initialService={selected} initialShift={shift} monthlyPlan={monthly?.id} initialHours={[2,4,8].includes(Number(q.hours))?Number(q.hours):undefined} accountsAvailable={accountsAvailable} bookingsOpen={bookingOpen} nonCustomer={nonCustomer} seniorPlan={seniorPlan} signedIn={signedIn}/><p className="care-finder-emergency">For emergencies in India, call <a href="tel:112">112</a>.</p></div></section><section className="care-next-steps"><h2>What happens next?</h2><ol><li><strong>Submit a request</strong><span>Choose your service address and confirm your details.</span></li><li><strong>Review a local quote</strong><span>Confirm caregiver availability, hours and price.</span></li><li><strong>Approve your care</strong><span>Care starts only after the required approvals and visit confirmation.</span></li></ol>{monthly&&<p className="note">Monthly renewals require your approval. No automatic payment.</p>}</section></EditorialPage>
}
