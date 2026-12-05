import {redirect} from 'next/navigation';
import {currentAccount} from '../../../lib/auth/server';
import {serviceName,statusName} from '../../../lib/display';
import {services} from '../../../lib/care.mjs';
import {submitCareApplication} from '../intake-actions';
export const dynamic='force-dynamic';
export default async function Apply({searchParams}:{searchParams:Promise<{status?:string}>}){
  const account=await currentAccount();
  if(!account||account.profile.role!=='caregiver')redirect('/account');
  const {status}=await searchParams;
  const {data,error}=await account.client.from('caregiver_applications').select('service_id,status,verification_expires_at,license_expires_at').order('service_id');
  return <main><a href="/account">← My account</a><section className="request"><div><h1>Join the care team</h1><p>Apply for a service category. Identity, references, safeguarding and role-specific qualifications must be reviewed before any assignment.</p><p>After submitting an application, use <a href="/account/evidence">private verification documents</a> when intake is open.</p></div>{process.env.CARE_INTAKE_ENABLED!=='true'?<article><h2>Applications not open</h2><p>Please check again later.</p></article>:<form action={submitCareApplication} className="form"><label>Care category<select name="serviceId">{services.map(s=><option key={s.id} value={s.id}>{s.title}</option>)}</select></label><label className="check"><input type="checkbox" name="accuracyConfirmed" required/>I understand that approval is required before accepting care work.</label>{status&&<p role="alert">Application could not be saved. Please retry.</p>}<button className="primary">Submit application</button></form>}</section><section><h2>My service categories</h2><p>Every category is reviewed independently. An approved category still requires current credentials and availability before accepting work.</p>{error?<p role="alert">Service applications could not be loaded.</p>:data?.length?<div className="services">{data.map(x=><article key={x.service_id}><h3>{serviceName(x.service_id)}</h3><p>{statusName(x.status)}</p>{x.verification_expires_at&&<p>Verification expiry: {new Date(x.verification_expires_at).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata'})}</p>}{x.license_expires_at&&<p>License expiry: {new Date(x.license_expires_at).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata'})}</p>}<a href="/account/evidence">Manage verification →</a></article>)}</div>:<p>No service applications yet.</p>}</section></main>;
}
