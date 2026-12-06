import {safeCareDestination,continuePath} from '../../../lib/care-continuation.mjs';
import AuthShell from '../../components/auth-shell';
import {careAuthConfig} from '../../../lib/auth/config';
import {resetPassword} from '../actions';
export const dynamic='force-dynamic';
export default async function Reset({searchParams}:{searchParams:Promise<{status?:string;next?:string}>}){
 const {status,next:requested}=await searchParams;const next=safeCareDestination(requested);const enabled=!!careAuthConfig()&&process.env.CARE_PASSWORD_RECOVERY_ENABLED==='true';
 return <AuthShell title="Create a new password" description="Use the one-time recovery code sent to your email.">{status&&<p role="status">Check your code and password, or request a new code.</p>}{enabled?<form className="form" action={resetPassword}>{next&&<input type="hidden" name="next" value={next}/>} <label>Email<input name="email" type="email" autoComplete="email" required maxLength={254}/></label><label>Recovery code<input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required/></label><p className="note">Minimum 8 characters.</p><label>New password<input name="password" type="password" minLength={8} maxLength={72} autoComplete="new-password" required/></label><label>Confirm new password<input name="confirmation" type="password" minLength={8} maxLength={72} autoComplete="new-password" required/></label><button className="primary">Reset password</button></form>:<p>Password recovery is not open yet.</p>}<a href={continuePath('/forgot-password',next)}>Request a new code</a></AuthShell>;
}
