import {redirect} from 'next/navigation';
import {currentAccount} from '../../../lib/auth/server';
import {reviewAccess} from './actions';
export const dynamic='force-dynamic';
type Pending={id:string;role:string;created_at:string};
export default async function AccessReview({searchParams}:{searchParams:Promise<{status?:string}>}){
 const a=await currentAccount();if(!a||a.profile.role!=='super_admin')redirect('/account');
 const {data,error}=await a.client.auth.mfa.getAuthenticatorAssuranceLevel();if(error||data?.currentLevel!=='aal2')redirect('/auth/mfa');
 const {status}=await searchParams;const enabled=process.env.CARE_STAFF_OPERATIONS_ENABLED==='true';
 const r=enabled?await a.client.rpc('care_pending_accounts'):null;const rows=(r?.data??[]) as Pending[];
 return <main><a href="/account">← Account</a><section><h1>Account approvals</h1><p>Access approval is separate from caregiver professional verification.</p>{status&&<p role="status">{status==='saved'?'Decision recorded.':'Decision could not be saved.'}</p>}{!enabled?<p>Account approvals are not open yet.</p>:r?.error?<p>Account requests unavailable.</p>:rows.length?<div className="services">{rows.map(x=><article key={x.id}><h3>{x.role==='family'?'Family':'Caregiver'} account</h3><p>Reference {x.id.slice(0,8)}</p><p>{new Date(x.created_at).toLocaleDateString('en-IN')}</p><form className="form" action={reviewAccess}><input type="hidden" name="id" value={x.id}/><label className="check"><input type="checkbox" name="reviewed" required/>I reviewed this account request against the onboarding record.</label><button className="primary" name="decision" value="approved">Approve access</button><button name="decision" value="rejected">Reject access</button></form></article>)}</div>:<p>No pending account requests.</p>}</section></main>;
}
