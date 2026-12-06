import {redirect} from 'next/navigation';
import AuthShell from '../../components/auth-shell';
import {verifiedIdentity,ownProfile} from '../../../lib/auth/session';
import {staffRoles} from '../../../lib/auth/input.mjs';
import Enrollment from './enrollment';
import {enrollmentRestartAllowed} from '../../../lib/renewals.mjs';
import {verifyFactor} from './actions';
import {logout} from '../../login/actions';
export const dynamic='force-dynamic';
export default async function MFA({searchParams}:{searchParams:Promise<{status?:string}>}){
 const a=await verifiedIdentity();if(!a)redirect('/login');
 const p=await ownProfile(a);if(!p?.active||p.approval_status!=='approved'||!staffRoles.includes(p.role))redirect('/auth/access');
 const {data:aal,error:aalError}=await a.client.auth.mfa.getAuthenticatorAssuranceLevel();if(aalError)throw Error('Verification unavailable');if(aal?.currentLevel==='aal2')redirect('/account');
 const {data,error}=await a.client.auth.mfa.listFactors();const factors=data?.totp.filter(x=>x.status==='verified')??[];
 const {status}=await searchParams;
 return <AuthShell title="Verify your identity" description="Staff access requires an authenticator code.">{status&&<p role="alert">Check your authenticator code and try again.</p>}{error?<p>Verification is temporarily unavailable.</p>:factors.length?<form className="form" action={verifyFactor}><label>Authenticator<select name="factorId">{factors.map((f,i)=><option key={f.id} value={f.id}>Authenticator {i+1}</option>)}</select></label><label>Security code<input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required/></label><button className="primary">Verify</button></form>:process.env.CARE_MFA_ENROLLMENT_ENABLED==='true'&&enrollmentRestartAllowed(data?.all)?<Enrollment restart={!!data?.all.length}/>:<p>Contact your authorized account administrator to arrange authenticator enrollment. Staff access is blocked until setup is complete.</p>}<form action={logout}><button className="secondary-action">Sign out</button></form></AuthShell>;
}
