import {careAuthConfig} from '../../lib/auth/config';
import {register} from './actions';
export const dynamic='force-dynamic';
export default async function Register({searchParams}:{searchParams:Promise<{status?:string}>}){
 const {status}=await searchParams;
 const enabled=!!careAuthConfig()&&process.env.CARE_REGISTRATION_ENABLED==='true';
 return <main><a href="/">← Smart Care</a><section className="request"><div><h1>Create your care account</h1><p>For adults only. Email verification and account activation are required. Caregiver and staff roles cannot be self-assigned.</p><a href="/login">Already registered? Sign in</a></div>{enabled?<form action={register} className="form"><label>Email<input type="email" name="email" autoComplete="email" maxLength={254} required/></label><label>Password<input type="password" name="password" autoComplete="new-password" minLength={12} maxLength={128} required/></label><label className="check"><input type="checkbox" name="adult" required/>I am at least 18 years old.</label>{status&&<p role="status">{status==='sent'?'If registration is available for this address, check your email. Account access still requires activation.':'Registration could not be completed. Please check your details.'}</p>}<button className="primary">Create account</button></form>:<article><h2>Registration not open</h2><p>Account registration is disabled until the care database and verification processes are validated.</p></article>}</section></main>;
}
