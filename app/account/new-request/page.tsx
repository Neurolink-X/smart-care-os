import Link from 'next/link';
import {randomUUID} from 'node:crypto';
import {redirect} from 'next/navigation';
import {currentAccount} from '../../../lib/auth/server';
import AddressPicker from '../../components/address-picker';
import {ownAddresses} from '../../../lib/address-server';
import {careDestination,continuePath} from '../../../lib/care-continuation.mjs';
import {services} from '../../../lib/care.mjs';
import {submitCareRequest} from '../intake-actions';
export const dynamic='force-dynamic';
export default async function NewRequest({searchParams}:{searchParams:Promise<{status?:string;service?:string;shift?:string}>}){
  const account=await currentAccount();
  if(!account||account.profile.role!=='family')redirect('/account');
  const {status,service,shift}=await searchParams;
  const selected=services.some(s=>s.id===service)?service:'elder-care';
  const preferred=['day','night','live-in'].includes(shift??'')?shift:'day';
  const enabled=process.env.CARE_INTAKE_ENABLED==='true';const saved=enabled?await ownAddresses(account):{addresses:[],error:false};
  const next=careDestination({service:selected??'elder-care',shift:preferred});
  if(enabled&&!saved.error&&!saved.addresses.length)redirect(continuePath('/account/addresses',next));
  return <main><Link href="/account">← My account</Link><section className="request care-account-request"><div><h1>Request care</h1><p>Confirm your service, address and shift. A request does not guarantee a booking.</p><p>Do not include names, medical records or information identifying a child. For emergencies call 112.</p></div>{process.env.CARE_INTAKE_ENABLED!=='true'?<article><h2>Care requests are not open yet</h2><p>Please check again later.</p></article>:<form className="form" action={submitCareRequest}><input type="hidden" name="idempotencyKey" value={randomUUID()}/><label>Service<select name="serviceId" defaultValue={selected}>{services.map(s=><option key={s.id} value={s.id}>{s.title}</option>)}</select></label><AddressPicker addresses={saved.addresses} error={saved.error} next={next}/><label>Shift<select name="shift" defaultValue={preferred}><option value="day">Day</option><option value="night">Night</option><option value="live-in">Live-in</option></select></label><label className="check"><input name="guardianConsent" type="checkbox"/>For child care, I confirm parent or legal guardian approval.</label><label className="check"><input name="notEmergency" type="checkbox" required/>This is not an emergency.</label>{status&&<p role="alert">{status==='address'?'Choose an available service address before submitting.':'Request could not be saved. Check details and retry.'}</p>}<button className="primary" disabled={saved.error||!saved.addresses.length}>Submit care request</button></form>}</section></main>;
}
