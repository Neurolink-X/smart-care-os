import {redirect} from 'next/navigation';
import {currentAccount} from '../../../lib/auth/server';
import {monitorRead} from '../../../lib/monitoring/server';
import {transitionIncident} from './actions';
export const dynamic='force-dynamic';
const transitions:Record<string,string[]>={open:['acknowledge'],acknowledged:['investigate'],investigating:['mitigate'],mitigated:['resolve','reopen']};
export default async function Monitoring({searchParams}:{searchParams:Promise<{status?:string}>}){
 const a=await currentAccount();if(!a||a.profile.role!=='super_admin')redirect('/account');
 const {data,error}=await a.client.auth.mfa.getAuthenticatorAssuranceLevel();if(error||data?.currentLevel!=='aal2')redirect('/account/staff');
 const {status}=await searchParams;const r=await monitorRead();
 return <main><a href="/account">← Account</a><section><h1>Platform reliability</h1><p>Grouped technical incidents. No customer records or raw exception data are stored here.</p>{status&&<p role="status">{status==='saved'?'Incident updated.':'Incident update rejected. Verify recovery and permissions.'}</p>}{!r.configured?<p>Independent monitoring storage is not configured.</p>:r.error?<p>Monitoring storage unavailable. Use restricted runtime logs and independent uptime checks.</p>:<><p>{r.incidents.filter(i=>i.status!=='resolved').length} unresolved incidents in latest 100 groups</p><div className="services">{r.incidents.map(i=><article key={i.id}><h3>{i.category} · {i.event.replaceAll('_',' ')}</h3><p>{i.status} · {i.occurrences} occurrences</p><p>Last seen {new Date(i.last_seen).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})}</p>{transitions[i.status]?.length>0&&<form className="form" action={transitionIncident}><input type="hidden" name="id" value={i.id}/><label className="check"><input type="checkbox" name="verified" required/>I verified the evidence required for this transition, including recovery probes before resolution.</label>{transitions[i.status].map(action=><button key={action} name="action" value={action}>{action}</button>)}</form>}</article>)}</div>{!r.incidents.length&&<p>No incidents recorded. This does not prove dependency health.</p>}</>}</section></main>;
}
