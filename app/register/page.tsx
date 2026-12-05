import AuthShell from '../components/auth-shell';
import {careAuthConfig} from '../../lib/auth/config';
import {register} from './actions';
export const dynamic='force-dynamic';
export default async function Register({searchParams}:{searchParams:Promise<{status?:string}>}){
 const {status}=await searchParams;const enabled=!!careAuthConfig()&&process.env.CARE_REGISTRATION_ENABLED==='true';
 return <AuthShell title="Create your Smart Care account" description="For families and care professionals aged 18 or older. Staff accounts are provisioned separately.">{enabled?<form action={register} className="form"><label>Email<input type="email" name="email" autoComplete="email" maxLength={254} required/></label><label>Password<input type="password" name="password" autoComplete="new-password" minLength={12} maxLength={72} required/></label><label>Confirm password<input type="password" name="confirmation" autoComplete="new-password" minLength={12} maxLength={72} required/></label><label className="check"><input type="checkbox" name="adult" required/>I am at least 18 years old.</label>{status&&<p role="status">Please check your details and try again.</p>}<button className="primary">Create account</button></form>:<p>Registration is not available yet.</p>}<a href="/auth/verify">Already have a verification code?</a></AuthShell>;
}
