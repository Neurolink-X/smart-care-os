import type {Metadata} from 'next';
import Link from 'next/link';
import EditorialPage from '../components/editorial-page';
import {pageSeo} from '../../lib/seo.mjs';
const title='How care works',description='Understand the steps from your care needs to a reviewed plan and individual visit confirmation.';
export const metadata:Metadata=pageSeo('/how-it-works',title+' | Daykin',description);
export default function How(){return <EditorialPage path="/how-it-works" title={title} description={description} kicker="A CLEAR CARE JOURNEY"><section className="care-section"><div className="care-process">{[['Share your needs','Choose a service and schedule, then save your service address in your customer account.'],['Review a suitable match','Credentials, local availability and scope must be reviewed.'],['Approve the care plan','Review the price and terms. Both parties must accept before staff confirms a visit.']].map(([t,d],i)=><article key={t}><span>0{i+1}</span><h3>{t}</h3><p>{d}</p></article>)}</div></section><section className="care-careers"><div><h2>Start exploring your options</h2><p>Find care shows whether requests are currently available.</p></div><Link className="primary" href="/find-care">Find care →</Link></section></EditorialPage>}
