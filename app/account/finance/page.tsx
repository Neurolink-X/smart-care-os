import Link from 'next/link';
import {statusName} from '../../../lib/display';
import {redirect} from 'next/navigation';
import {currentAccount} from '../../../lib/auth/server';
export const dynamic='force-dynamic';
export default async function Finance(){
 const a=await currentAccount();if(!a||!['family','caregiver'].includes(a.profile.role))redirect('/account');
 const {data,error}=await a.client.from('care_finance_entries').select('id,entry_kind,amount_paise,state,created_at').order('created_at',{ascending:false}).limit(50);
 return <main><Link href="/account">← Account</Link><section><h1>{a.profile.role==='family'?'Payment history':'Earnings history'}</h1><p>Online payments and payouts are not available yet.</p>{a.profile.role==='family'&&<Link href="/account/refunds">Refund requests</Link>}{error?<p>Financial records could not be loaded.</p>:data?.length?<div className="services">{data.map(e=><article key={e.id}><h3>{statusName(e.entry_kind)}</h3><p>{new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(e.amount_paise/100)}</p><p>{statusName(e.state)}</p></article>)}</div>:<p>No financial records yet.</p>}</section></main>;
}
