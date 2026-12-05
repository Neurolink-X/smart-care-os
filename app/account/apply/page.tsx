import {redirect} from 'next/navigation';
import {currentAccount} from '../../../lib/auth/server';
import {services} from '../../../lib/care.mjs';
import {submitCareApplication} from '../intake-actions';
export const dynamic='force-dynamic';
export default async function Apply({searchParams}:{searchParams:Promise<{status?:string}>}){
  const account=await currentAccount();
  if(!account||account.profile.role!=='caregiver')redirect('/account');
  const {status}=await searchParams;
  return <main><a href="/account">← My account</a><section className="request"><div><h1>Join the care team</h1><p>Apply for a service category. Identity, references, safeguarding and role-specific qualifications must be reviewed before any assignment.</p><p>Do not upload identity or medical documents here.</p></div>{process.env.CARE_INTAKE_ENABLED!=='true'?<article><h2>Applications not open</h2><p>Caregiver verification is being prepared.</p></article>:<form action={submitCareApplication} className="form"><label>Care category<select name="serviceId">{services.map(s=><option key={s.id} value={s.id}>{s.title}</option>)}</select></label><label className="check"><input type="checkbox" name="accuracyConfirmed" required/>I understand that applying does not establish professional qualifications or approval.</label>{status&&<p role="alert">Application could not be saved. Please retry.</p>}<button className="primary">Submit application</button></form>}</section></main>;
}
