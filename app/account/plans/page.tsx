import {statusName} from '../../../lib/display';
import {redirect} from 'next/navigation';
import {currentAccount} from '../../../lib/auth/server';
import {carePlans} from '../../../lib/plans.mjs';
import {requestPlan} from '../operations-actions';
export const dynamic='force-dynamic';
export default async function Plans({searchParams}:{searchParams:Promise<{status?:string,plan?:string}>}){
 const a=await currentAccount();if(!a||a.profile.role!=='family')redirect('/account');
 const {status,plan}=await searchParams;
 const {data,error}=await a.client.from('care_plan_requests').select('id,plan_id,status,created_at').order('created_at',{ascending:false}).limit(30);
 return <main><a href="/account">← Account</a><section><h1>My care plans</h1><a className="primary" href="/account/subscriptions">Manage monthly care</a><p>Request a quote. No subscription is active until a separate agreement is approved.</p>{status&&<p role="status">{status==='saved'?'Plan request saved.':'Unable to submit plan request.'}</p>}{process.env.CARE_INTAKE_ENABLED==='true'&&<form className="form" action={requestPlan}><label>Plan<select name="planId" defaultValue={carePlans.some(p=>p.id===plan)?plan:undefined}>{carePlans.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select></label><label>PIN code<input name="postalCode" pattern="[1-9][0-9]{5}" maxLength={6} required/></label><label className="check"><input name="guardianConsent" type="checkbox"/>For child care, guardian approval is confirmed.</label><label className="check"><input name="nonEmergency" type="checkbox" required/>This is not an emergency.</label><button className="primary">Request plan quote</button></form>}<h2>Plan requests</h2>{error?<p>Plans could not be loaded.</p>:data?.length?<div className="services">{data.map(p=><article key={p.id}><h3>{carePlans.find(x=>x.id===p.plan_id)?.title||p.plan_id}</h3><p>{statusName(p.status)}</p></article>)}</div>:<p>No plan requests yet.</p>}</section></main>;
}
