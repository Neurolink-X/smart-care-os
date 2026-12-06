import {safeCareDestination} from '../../../lib/care-continuation.mjs';
import AuthShell from '../../components/auth-shell';
import PendingSubmit from '../../components/pending-submit';
import Link from 'next/link';
import {continuePath} from '../../../lib/care-continuation.mjs';
import {careAuthConfig} from '../../../lib/auth/config';
import {verifyEmail,resendConfirmation} from '../actions';
export const dynamic='force-dynamic';
export default async function Verify({searchParams}:{searchParams:Promise<{status?:string;next?:string}>}){
 const {status,next:requested}=await searchParams;const next=safeCareDestination(requested);const enabled=!!careAuthConfig()&&process.env.CARE_REGISTRATION_ENABLED==='true';
 return <AuthShell title="Verify your email" description="Enter the one-time code from your Daykin email.">{status&&<p role="status">{status==='sent'?'If verification is available for this email, check your inbox and spam folder. Already verified? Sign in.':status==='later'?'Please try again in a moment.':'Check your email and code, or request a new one.'}</p>}{enabled?<><form className="form" action={verifyEmail}>{next&&<input type="hidden" name="next" value={next}/>}<label>Email<input name="email" type="email" autoComplete="email" required maxLength={254}/></label><label>Verification code<input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required/></label><PendingSubmit label="Verify email" pendingLabel="Verifying…"/></form><form className="form" action={resendConfirmation}>{next&&<input type="hidden" name="next" value={next}/>}<label>Email for a new code<input name="email" type="email" autoComplete="email" required maxLength={254}/></label><PendingSubmit label="Resend verification code" pendingLabel="Sending…"/></form></>:<p>Email verification is not open yet.</p>}<Link href={continuePath('/login',next)}>Back to sign in</Link></AuthShell>;
}
