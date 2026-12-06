import {redirect} from 'next/navigation';
import {verifiedIdentity} from '../../lib/auth/session';
import {safeCareDestination,continuePath} from '../../lib/care-continuation.mjs';
import Link from 'next/link';
import Brand from '../components/brand';
import {careAuthConfig} from '../../lib/auth/config';
import {login} from './actions';
export const dynamic='force-dynamic';
export default async function Login({searchParams}:{searchParams:Promise<{status?:string;next?:string}>}){
  const {status,next:requested}=await searchParams;const next=safeCareDestination(requested);
  if(!status&&await verifiedIdentity())redirect(continuePath('/auth/access',next));
  const accounts=!!careAuthConfig();
  if(!accounts)return <main className="care-login"><section className="auth-card"><Brand/><h1>Accounts not open yet</h1><p>Account access is currently unavailable. You can explore care without signing in.</p><Link className="primary" href="/find-care">Explore care options →</Link></section></main>;
  return <main className="care-login"><section className="request"><div><Brand/><h1>Welcome back</h1><p>{next&&next!=='/account/apply'?'Sign in to continue your selected care request. Your schedule is retained.':'Sign in with your registered email. Your verified account type determines your workspace.'}</p><div className="account-links">{process.env.CARE_REGISTRATION_ENABLED==='true'&&<><Link href={continuePath("/register",next)}>Create account</Link>{(!next||next==='/account/apply')&&<Link href="/register?next=%2Faccount%2Fapply">Join as a professional</Link>}</>}{process.env.CARE_PASSWORD_RECOVERY_ENABLED==='true'&&<Link href={continuePath('/forgot-password',next)}>Forgot password?</Link>}<Link href={continuePath("/auth/verify",next)}>Verify email</Link></div>{status==='reset'&&<p role="status">Password updated. Sign in with your new password.</p>}{status==='reset_review'&&<p role="status">Password updated. Review your active sessions with support.</p>}{status==='later'&&<p role="status">Please try again in a moment.</p>}{status==='pending_activation'&&<p role="status">Email confirmation received. Account activation is required before access.</p>}</div>{careAuthConfig()?<form className="form" action={login}>{next&&<input type="hidden" name="next" value={next}/>}<label>Email<input name="email" type="email" autoComplete="email" required maxLength={254}/></label><label>Password<input name="password" type="password" autoComplete="current-password" maxLength={128} required/></label>{status==='invalid'&&<p role="alert">Unable to sign in. Check your email and password.</p>}<button className="primary">Sign in</button></form>:<article><h2>Accounts not open yet</h2><p>Account access is not available yet.</p><Link href="/">Explore care services</Link></article>}</section></main>;
}
