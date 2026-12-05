import Link from 'next/link';
import {randomUUID} from 'node:crypto';
import {redirect} from 'next/navigation';
import {currentAccount} from '../../../lib/auth/server';
import CareBookingForm from '../../components/care-booking-form';
import {bookingIntakeOpen} from '../../../lib/intake-state';
import {ownAddresses} from '../../../lib/address-server';
import {careDestination,continuePath} from '../../../lib/care-continuation.mjs';
import {dailyDateBounds} from '../../../lib/booking-preferences.mjs';
import {services} from '../../../lib/care.mjs';
import {submitCareRequest} from '../intake-actions';
export const dynamic='force-dynamic';
export default async function NewRequest({searchParams}:{searchParams:Promise<{status?:string;service?:string;shift?:string;hours?:string;day?:string;hour?:string;address?:string;need?:string}>}){
 const a=await currentAccount();if(!a||a.profile.role!=='family')redirect('/account');
 const {status,service,shift,hours,day,hour,address,need}=await searchParams;const selected=services.find(s=>s.id===service)?.id??'elder-care';
 const [enabled,saved]=await Promise.all([bookingIntakeOpen(a),ownAddresses(a)]);
 if(!saved.error&&!saved.addresses.length)redirect(continuePath('/account/addresses',careDestination({service:selected,shift,hours,day,hour,need})));
 const {today,tomorrow,lastDay}=dailyDateBounds();
 return <main><Link href="/account">← My account</Link><h1>Request care</h1><p>Choose care, confirm your preferred time and address, then review and send your request.</p><CareBookingForm monthly={false} initial={selected} initialShift={shift} addresses={saved.addresses} error={saved.error} months={[]} today={today} initialDate={day&&/^\d{4}-\d{2}-\d{2}$/.test(day)&&day>=today&&day<=lastDay?day:tomorrow} initialHours={[1,2,4,6,8,10,12].includes(Number(hours))?Number(hours):undefined} initialHour={hour} initialNeed={need} initialAddress={address} lastDay={lastDay} token={randomUUID()} action={submitCareRequest} status={status} bookingsOpen={enabled}/></main>;
}
