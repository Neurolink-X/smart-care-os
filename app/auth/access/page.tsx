import {redirect} from 'next/navigation';
import {safeCareDestination,continuePath} from '../../../lib/care-continuation.mjs';
import {brand} from '../../../lib/brand.mjs';
import AuthShell from '../../components/auth-shell';
import {verifiedIdentity,ownProfile} from '../../../lib/auth/session';
import {accountDestination} from '../../../lib/auth/input.mjs';
import {requestAccess} from '../actions';
import {logout} from '../../login/actions';
export const dynamic='force-dynamic';
export default async function Access({searchParams}:{searchParams:Promise<{status?:string;next?:string}>}){
 const {status,next:requested}=await searchParams;const next=safeCareDestination(requested);
 const a=await verifiedIdentity();if(!a)redirect(continuePath('/login',next));
 const profile=await ownProfile(a);
 if(profile?.active){const {data,error}=await a.client.auth.mfa.getAuthenticatorAssuranceLevel();if(error)throw Error('Account temporarily unavailable');redirect(profile.role==='caregiver'&&next==='/account/apply'?next:profile.role==='family'&&next&&next!=='/account/apply'?next:accountDestination(profile,data?.currentLevel));}
 return <AuthShell title={profile?'Account status':'Choose how you use '+brand.name} description={profile?.approval_status==='rejected'?'Your access request was not approved.':profile?.approval_status==='suspended'?'Access has been suspended. Contact your authorized onboarding team.':profile?'Your account is awaiting approval.':'Your email is verified. Request access for your intended role. Service categories can be added after account approval.'}>{!profile&&process.env.CARE_REGISTRATION_ENABLED==='true'&&<form className="form" action={requestAccess}>{next&&<input type="hidden" name="next" value={next}/>}<label>Account type<select name="role" defaultValue={next==='/account/apply'?'caregiver':'family'}><option value="family">Family / customer</option><option value="caregiver">Caregiver / care professional</option></select></label><label className="check"><input type="checkbox" name="adult" required/>I am at least 18 years old.</label>{status&&<p role="status">Please check your request and try again.</p>}<button className="primary">Request account access</button></form>}{!profile&&<section className="staff-onboarding-note"><h2>Already recruited as staff?</h2><p>Do not submit a family or caregiver application. Share this reference privately with your authorized super admin after identity review.</p><code className="ops-reference">{a.user.id}</code><p>Once staff access is provisioned, sign in again and complete MFA.</p></section>}<form action={logout}><button>Sign out</button></form></AuthShell>;
}
