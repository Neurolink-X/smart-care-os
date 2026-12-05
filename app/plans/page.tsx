import type {Metadata} from 'next';
import Link from 'next/link';
import {pageSeo} from '../../lib/seo.mjs';
import StructuredData from '../components/structured-data';
import MonthlyCards from '../components/monthly-cards';
import CareArt from '../components/care-art';
import {carePlans} from '../../lib/plans.mjs';
const title='Daily and Monthly Nanny & Elderly Care Plans | Smart Care';
const description='Explore daily, overnight and monthly care options, with locally reviewed quotes and individual care confirmation.';
export const metadata:Metadata=pageSeo('/plans',title,description);
export default function Plans(){
 return <main><StructuredData name={title} description={description} path="/plans"/><Link href="/">← Smart Care</Link><section><p className="eyebrow">FLEXIBLE CARE</p><h1>Care plans for your family</h1><p>Choose daily or monthly support. Quotes are prepared only after assessing needs and local caregiver availability. No automatic renewal or upfront charge.</p><div className="services">{carePlans.filter(p=>p.frequency==='daily').map(p=><article key={p.id}><CareArt id={p.serviceId}/><span className="tag">{p.frequency}</span><h3>{p.title}</h3><p>{p.description}</p><Link prefetch={false} href={'/account/plans?plan='+p.id}>Request plan →</Link></article>)}</div></section><MonthlyCards/></main>;
}
