import AuthShell from '../../components/auth-shell';
import {careAuthConfig} from '../../../lib/auth/config';
import {resetPassword} from '../actions';
export const dynamic='force-dynamic';
export default async function Reset({searchParams}:{searchParams:Promise<{status?:string}>}){
 const {status}=await searchParams;const enabled=!!careAuthConfig()&&process.env.CARE_PASSWORD_RECOVERY_ENABLED==='true';
 return <AuthShell title="Create a new password" description="Use the one-time recovery code sent to your email.">{status&&<p role="status">Check your code and password, or request a new code.</p>}{enabled?<form className="form" action={resetPassword}><label>Email<input name="email" type="email" autoComplete="email" required maxLength={254}/></label><label>Recovery code<input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required/></label><label>New password<input name="password" type="password" minLength={12} maxLength={72} autoComplete="new-password" required/></label><label>Confirm new password<input name="confirmation" type="password" minLength={12} maxLength={72} autoComplete="new-password" required/></label><button className="primary">Reset password</button></form>:<p>Password recovery is not open yet.</p>}<a href="/forgot-password">Request a new code</a></AuthShell>;
}
