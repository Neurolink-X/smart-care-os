import {safeCareDestination} from '../../../lib/care-continuation.mjs';
import AuthShell from '../../components/auth-shell';
import {careAuthConfig} from '../../../lib/auth/config';
import {verifyEmail,resendConfirmation} from '../actions';
export const dynamic='force-dynamic';
export default async function Verify({searchParams}:{searchParams:Promise<{status?:string;next?:string}>}){
 const {status,next:requested}=await searchParams;const next=safeCareDestination(requested);const enabled=!!careAuthConfig()&&process.env.CARE_REGISTRATION_ENABLED==='true';
 return <AuthShell title="Verify your email" description="Enter the one-time code from your Daykin email.">{status&&<p role="status">{status==='sent'?'If confirmation is available for your email, check your inbox.':status==='later'?'Please try again in a moment.':'Check your email and code, or request a new one.'}</p>}{enabled?<><form className="form" action={verifyEmail}>{next&&<input type="hidden" name="next" value={next}/>}<label>Email<input name="email" type="email" autoComplete="email" required maxLength={254}/></label><label>Verification code<input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required/></label><button className="primary">Verify email</button></form><form className="form" action={resendConfirmation}>{next&&<input type="hidden" name="next" value={next}/>}<label>Email for a new code<input name="email" type="email" autoComplete="email" required maxLength={254}/></label><button>Resend verification code</button></form></>:<p>Email verification is not open yet.</p>}</AuthShell>;
}
