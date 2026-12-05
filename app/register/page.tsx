import {safeCareDestination,continuePath} from '../../lib/care-continuation.mjs';
import Link from 'next/link';
import {brand} from '../../lib/brand.mjs';
import AuthShell from '../components/auth-shell';
import {careAuthConfig} from '../../lib/auth/config';
import {register} from './actions';
export const dynamic='force-dynamic';
export default async function Register({searchParams}:{searchParams:Promise<{status?:string;next?:string}>}){
 const {status,next:requested}=await searchParams;const next=safeCareDestination(requested);const enabled=!!careAuthConfig()&&process.env.CARE_REGISTRATION_ENABLED==='true';
 return <AuthShell title={next==='/account/apply'?'Join '+brand.name+' as a care professional':'Create your '+brand.name+' account'} description="For adults aged 18 or older. Verify your email before requesting family or caregiver access. Staff access is approved separately."><div className="onboarding-roles"><article><h3>Family / customer</h3><p>Request care, manage bookings and recurring plans.</p></article><article><h3>Care professional</h3><p>Apply, submit credentials and manage care shifts.</p></article><article><h3>Recruited staff</h3><p>Verify your email, then share your account reference privately with the authorized onboarding team. Staff roles cannot be self-selected.</p></article></div>{enabled?<form action={register} className="form">{next&&<input type="hidden" name="next" value={next}/>}<label>Email<input type="email" name="email" autoComplete="email" maxLength={254} required/></label><label>Password<input type="password" name="password" autoComplete="new-password" minLength={12} maxLength={72} required/></label><label>Confirm password<input type="password" name="confirmation" autoComplete="new-password" minLength={12} maxLength={72} required/></label><label className="check"><input type="checkbox" name="adult" required/>I am at least 18 years old.</label>{status&&<p role="status">Please check your details and try again.</p>}<button className="primary">Create account</button></form>:<p>Registration is not available yet.</p>}<Link href={continuePath("/auth/verify",next)}>Already have a verification code?</Link></AuthShell>;
}
