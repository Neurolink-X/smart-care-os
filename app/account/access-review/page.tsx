import Link from 'next/link';
import {redirect} from 'next/navigation';
import {currentAccount} from '../../../lib/auth/server';
import {reviewAccess} from './actions';
export const dynamic='force-dynamic';
const filters=['all','pending','approved','rejected','suspended','unassigned','unverified'];
type Entry={id:string;email:string|null;display_name:string;providers:string[];email_verified:boolean;registered_at:string;last_sign_in:string|null;role:string|null;approval_status:string;active:boolean};
const stamp=(v:string|null)=>v?new Date(v).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'}):'Not recorded';
const href=(filter:string,page:number)=>'/account/access-review?filter='+filter+'&page='+page;
export default async function AccessReview({searchParams}:{searchParams:Promise<{status?:string;filter?:string;page?:string}>}){
 const a=await currentAccount();if(!a||a.profile.role!=='super_admin')redirect('/account');
 const q=await searchParams;const enabled=process.env.CARE_STAFF_OPERATIONS_ENABLED==='true';
 const filter=filters.includes(q.filter??'')?q.filter!:'all';
 const page=/^[0-9]{1,4}$/.test(q.page??'')?Math.min(2000,Number(q.page)):0;
 const r=enabled?await a.client.rpc('care_account_directory',{p_filter:filter,p_offset:page*50}):null;
 const rows=(r?.data??[]) as Entry[];
 return <main><Link href="/account">← Account</Link><section><h1>Users &amp; account approvals</h1><p>Registered identities, account status and access decisions. Professional service verification remains separate.</p>{q.status&&<p role="status">{q.status==='saved'?'Decision recorded.':'Decision could not be saved.'}</p>}
 <nav className="queue-tabs" aria-label="Filter accounts">{filters.map(x=><Link key={x} href={href(x,0)} aria-current={filter===x?'page':undefined}>{x==='unassigned'?'Onboarding incomplete':x[0].toUpperCase()+x.slice(1)}</Link>)}</nav>
 {!enabled?<p>Account management is not open yet.</p>:r?.error?<p role="alert">Account directory unavailable. Retry or contact support.</p>:rows.length?<div className="services">{rows.slice(0,50).map(x=><article key={x.id}><h3>{x.display_name||'Name not provided'}</h3><p>{x.email||'No email recorded'}</p><p><strong>{x.role||'Account type not selected'}</strong> · {x.approval_status} · {x.active?'Active':'Not active'}</p><p>Login method: {x.providers.join(', ')||'Not recorded'}<br/>Email: {x.email_verified?'Verified':'Not verified'}<br/>Registered: {stamp(x.registered_at)}<br/>Last sign-in: {stamp(x.last_sign_in)}</p><details><summary>Account reference</summary><code className="ops-reference">{x.id}</code></details>
 {x.approval_status==='pending'&&x.email_verified&&['family','caregiver'].includes(x.role??'')&&<form className="form" action={reviewAccess}><input type="hidden" name="id" value={x.id}/><label className="check"><input type="checkbox" name="reviewed" required/>I reviewed this account request against the onboarding record.</label><button className="primary" name="decision" value="approved">Approve access</button><button name="decision" value="rejected">Reject access</button></form>}</article>)}</div>:<p>No matching accounts.</p>}
 <div className="account-links">{page>0&&<Link href={href(filter,page-1)}>Previous page</Link>}{rows.length>50&&page<2000&&<Link href={href(filter,page+1)}>Next page</Link>}</div></section></main>;
}
