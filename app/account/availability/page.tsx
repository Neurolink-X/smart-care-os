import Link from 'next/link';
import {redirect} from 'next/navigation';
import {professionalOnboardingOpen} from '../../../lib/intake-state';
import {currentAccount} from '../../../lib/auth/server';
import {addAvailability} from '../operations-actions';
export const dynamic='force-dynamic';
export default async function Availability({searchParams}:{searchParams:Promise<{status?:string}>}){
 const a=await currentAccount();if(!a||a.profile.role!=='caregiver')redirect('/account');
 const {status}=await searchParams;const enabled=await professionalOnboardingOpen(a);
 const {data,error}=await a.client.from('care_availability').select('id,starts_at,ends_at,postal_code').gte('ends_at',new Date().toISOString()).order('starts_at').limit(50);
 return <main><Link href="/account">← Account</Link><section><h1>Availability calendar</h1><p>All times in India Standard Time. Add future shifts of up to 12 hours.</p>{status&&<p role="status">{status==='saved'?'Availability saved.':'Unable to save availability.'}</p>}{enabled&&<form className="form" action={addAvailability}><label>Start<input name="startsAt" type="datetime-local" required/></label><label>End<input name="endsAt" type="datetime-local" required/></label><label>Service PIN<input name="postalCode" pattern="[1-9][0-9]{5}" maxLength={6} required/></label><button className="primary">Add shift</button></form>}{!enabled&&<p role="status">New availability submissions are not open yet. You can still review existing upcoming shifts.</p>}<h2>Upcoming and current availability</h2>{error?<p>Availability could not be loaded.</p>:data?.length?<div className="services">{data.map(s=><article key={s.id}><h3>{s.postal_code}</h3><p>{new Date(s.starts_at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})}</p><p>Until {new Date(s.ends_at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})}</p></article>)}</div>:<p>No upcoming availability recorded.</p>}</section></main>;
}
