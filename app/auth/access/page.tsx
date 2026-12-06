import Link from 'next/link';
import {redirect} from 'next/navigation';
import {safeCareDestination,continuePath} from '../../../lib/care-continuation.mjs';
import AuthShell from '../../components/auth-shell';
import {verifiedIdentity,ownProfile} from '../../../lib/auth/session';
import {verifiedDestination,preferredSelfRole,accessStatus} from '../../../lib/auth/journey.mjs';
import {displayNameInput} from '../../../lib/auth/input.mjs';
import {requestAccess} from '../actions';
import {logout} from '../../login/actions';
export const dynamic='force-dynamic';
export default async function Access({searchParams}:{searchParams:Promise<{status?:string;next?:string}>}){
 const {status,next:requested}=await searchParams;const next=safeCareDestination(requested);
 const a=await verifiedIdentity();if(!a)redirect(continuePath('/login',next));
 const profile=await ownProfile(a);
 if(profile?.active&&profile.approval_status==='approved'){
  let hasServices:boolean|undefined;
  if(profile.role==='caregiver'&&next!=='/account/apply'){const r=await a.client.from('caregiver_applications').select('service_id').eq('caregiver_id',a.user.id).limit(1);if(r.error)throw Error('Account temporarily unavailable');hasServices=!!r.data?.length;}
  const destination=verifiedDestination(profile,undefined,next,hasServices);if(destination!=='/auth/access')redirect(destination);
 }
 const name=displayNameInput(a.user.user_metadata?.full_name??a.user.user_metadata?.name)??'';
 const role=preferredSelfRole(a.user.user_metadata?.registration_intent,next);
 const description=profile?.approval_status==='rejected'?'Your access request was not approved. Contact authorized support for review.':profile?.approval_status==='suspended'?'Access has been suspended. Contact authorized support.':profile?'Your account is awaiting approval. Sign in again or check your status after review.':'Your email is verified. Customers can start immediately; care professionals require approval.';
 return <AuthShell title={accessStatus(profile)} description={description}>
 {profile&&<section className="account-links"><strong>Account type: {profile.role==='family'?'Customer / family':profile.role==='caregiver'?'Care professional':'Staff'}</strong><span className="tag">{profile.approval_status}</span><Link href={continuePath('/auth/access',next)}>Check account status</Link><Link href="/help">Get help</Link></section>}
 {!profile&&process.env.CARE_REGISTRATION_ENABLED==='true'&&<form className="form" action={requestAccess}>{next&&<input type="hidden" name="next" value={next}/>}<label>Full name<input name="full_name" autoComplete="name" minLength={2} maxLength={120} defaultValue={name} required/></label><fieldset><legend>Confirm account type</legend><label className="check"><input type="radio" name="role" value="family" defaultChecked={role==='family'} required/><span><strong>Customer / family</strong><br/>Book and manage care for your family.</span></label><label className="check"><input type="radio" name="role" value="caregiver" defaultChecked={role==='caregiver'} required/><span><strong>Care professional</strong><br/>Apply for service categories, complete verification and receive eligible work.</span></label></fieldset><p>Customers can book after account setup. Care professionals require review before receiving work. Your selected account type is saved securely.</p><label className="check"><input type="checkbox" name="adult" required/>I am at least 18 years old.</label>{status&&<p role="status">{status==='role_locked'?'An account type already exists. Sign in with your existing role.':'Please check your request and try again.'}</p>}<button className="primary">Continue</button></form>}
 {!profile&&<section className="staff-onboarding-note"><h2>Already recruited as staff?</h2><p>Do not submit a family or caregiver application. Share this reference privately with your authorized super admin after identity review.</p><code className="ops-reference">{a.user.id}</code><p>Once staff access is provisioned, sign in again with your email and password.</p></section>}
 <form action={logout}><button className="primary">Sign out</button></form></AuthShell>;
}
