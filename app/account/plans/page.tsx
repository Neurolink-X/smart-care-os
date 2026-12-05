import AddressPicker from '../../components/address-picker';
import {ownAddresses} from '../../../lib/address-server';
import {statusName} from '../../../lib/display';
import {redirect} from 'next/navigation';
import {currentAccount} from '../../../lib/auth/server';
import Link from 'next/link';
import {careDestination,continuePath} from '../../../lib/care-continuation.mjs';
import {monthlyBudgets,formatMonthlyBudget,monthlyBudgetNote} from '../../../lib/monthly-pricing.mjs';
import {carePlans} from '../../../lib/plans.mjs';
import {requestPlan} from '../operations-actions';
export const dynamic='force-dynamic';
export default async function Plans({searchParams}:{searchParams:Promise<{status?:string,plan?:string}>}){
 const a=await currentAccount();if(!a||a.profile.role!=='family')redirect('/account');
 const {status,plan}=await searchParams;
 const selected=carePlans.find(p=>p.id===plan);if(selected?.frequency==='daily'){const destination=careDestination({plan:selected.id});if(destination)redirect(destination);}
 const monthly=carePlans.filter(p=>p.frequency==='monthly');
 const enabled=process.env.CARE_INTAKE_ENABLED==='true';const saved=enabled?await ownAddresses(a):{addresses:[],error:false};const next=careDestination({plan:selected?.id??'baby-month'});
 if(enabled&&selected?.frequency==='monthly'&&!saved.error&&!saved.addresses.length)redirect(continuePath('/account/addresses',next));
 const {data,error}=await a.client.from('care_plan_requests').select('id,plan_id,status,created_at').order('created_at',{ascending:false}).limit(30);
 return <main><Link href="/account">← Account</Link><section><h1>My care plans</h1><p><Link href="/account/new-request">Request daily or overnight care →</Link></p><Link className="primary" href="/account/subscriptions">Manage monthly care</Link><p>Request a quote. No subscription is active until a separate agreement is approved.</p>{selected?.frequency==='monthly'&&<div className="monthly-tier-list"><h2>Budget examples for {selected.title}</h2>{monthlyBudgets(selected.id).map(t=><div key={t.id} className="monthly-tier"><div><strong>{t.name}</strong><small>{t.hours} hours/day · {t.days} visits</small></div><div><strong>{formatMonthlyBudget(t.rupees)}</strong><small>/ month estimate</small></div></div>)}<p className="note">{monthlyBudgetNote} These are estimates only. Staff reviews your preferred hours and final quote after you submit a request.</p></div>}{status&&<p role="status">{status==='saved'?'Monthly quote request submitted. Review the status below. No care or payment is confirmed.':status==='address'?'Choose an available service address before submitting.':status==='disabled'?'New monthly quote requests are not open yet.':'Unable to submit plan request. Check your details and retry.'}</p>}{process.env.CARE_INTAKE_ENABLED==='true'&&<form className="form" action={requestPlan}><label>Plan<select name="planId" defaultValue={monthly.some(p=>p.id===plan)?plan:undefined}>{monthly.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select></label><AddressPicker addresses={saved.addresses} error={saved.error} next={next}/><label className="check"><input name="guardianConsent" type="checkbox"/>For child care, guardian approval is confirmed.</label><label className="check"><input name="nonEmergency" type="checkbox" required/>This is not an emergency.</label><button className="primary" disabled={saved.error||!saved.addresses.length}>Request plan quote</button></form>}{process.env.CARE_INTAKE_ENABLED!=='true'&&<p role="status">New monthly quote requests are not open yet. Existing plan requests remain visible below.</p>}<h2>Plan requests</h2>{error?<p>Plans could not be loaded.</p>:data?.length?<div className="services">{data.map(p=><article key={p.id}><h3>{carePlans.find(x=>x.id===p.plan_id)?.title||p.plan_id}</h3><p>{statusName(p.status)}</p><Link href={'/account/visit-address?plan='+p.id} prefetch={false}>View service address →</Link></article>)}</div>:<p>No plan requests yet.</p>}</section></main>;
}
