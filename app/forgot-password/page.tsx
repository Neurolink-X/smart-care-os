import {safeCareDestination,continuePath} from '../../lib/care-continuation.mjs';
import AuthShell from '../components/auth-shell';
import {careAuthConfig} from '../../lib/auth/config';
import {sendReset} from '../auth/actions';
export const dynamic='force-dynamic';
export default async function Forgot({searchParams}:{searchParams:Promise<{status?:string;next?:string}>}){
 const {status,next:requested}=await searchParams;const next=safeCareDestination(requested);const enabled=!!careAuthConfig()&&process.env.CARE_PASSWORD_RECOVERY_ENABLED==='true';
 return <AuthShell title="Forgot your password?" description="Enter your email to request a password reset code.">{status&&<p role="status">{status==='sent'?'If an account exists, check your email for a reset code.':'Please check your details or request a new code.'}</p>}{enabled?<form className="form" action={sendReset}>{next&&<input type="hidden" name="next" value={next}/>} <label>Email<input name="email" type="email" autoComplete="email" required maxLength={254}/></label><button className="primary">Send reset code</button></form>:<p>Password recovery is not open yet.</p>}<a href={continuePath('/auth/reset',next)}>Already have a reset code?</a></AuthShell>;
}
