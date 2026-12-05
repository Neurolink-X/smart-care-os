import Link from 'next/link';
import {randomUUID} from 'node:crypto';
import {redirect} from 'next/navigation';
import {currentAccount} from '../../../lib/auth/server';
import CareBookingForm from '../../components/care-booking-form';
import {ownAddresses} from '../../../lib/address-server';
import {careDestination,continuePath} from '../../../lib/care-continuation.mjs';
import {services} from '../../../lib/care.mjs';
import {submitCareRequest} from '../intake-actions';
export const dynamic='force-dynamic';
export default async function NewRequest({searchParams}:{searchParams:Promise<{status?:string;service?:string;shift?:string}>}){
 const a=await currentAccount();if(!a||a.profile.role!=='family')redirect('/account');
 const {status,service,shift}=await searchParams;const selected=services.find(s=>s.id===service)?.id??'elder-care';
 const enabled=process.env.CARE_INTAKE_ENABLED==='true';const saved=enabled?await ownAddresses(a):{addresses:[],error:false};
 if(enabled&&!saved.error&&!saved.addresses.length)redirect(continuePath('/account/addresses',careDestination({service:selected,shift})));
 const now=Date.now(),today=new Date(now+19800000).toISOString().slice(0,10),lastDay=new Date(now+90*86400000+19800000).toISOString().slice(0,10);
 return <main><Link href="/account">← My account</Link><h1>Request care</h1><p>Choose care, confirm your preferred time and address, then send your request. For emergencies call 112.</p>{enabled?<CareBookingForm monthly={false} initial={selected} initialShift={shift} addresses={saved.addresses} error={saved.error} months={[]} today={today} lastDay={lastDay} token={randomUUID()} action={submitCareRequest} status={status}/>:<p>Care requests are not open yet.</p>}</main>;
}
