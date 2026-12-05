import type {Metadata} from 'next';
import Link from 'next/link';
import {pageSeo} from '../../lib/seo.mjs';
import StructuredData from '../components/structured-data';
import MonthlyCards from '../components/monthly-cards';
import CareArt from '../components/care-art';
import {PublicHeader,PublicFooter,CareStandards} from '../components/public-shell';
import {carePlans} from '../../lib/plans.mjs';
const title='Daily and Monthly Nanny & Elderly Care Plans | Smart Care';
const description='Explore daily, overnight and monthly care options, with locally reviewed quotes and individual care confirmation.';
export const metadata:Metadata=pageSeo('/plans',title,description);
export default function Plans(){return <><PublicHeader/><main id="care-main" className="care-public"><StructuredData name={title} description={description} path="/plans"/><nav className="care-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span> / </span><span>Care plans</span></nav><section className="care-page-intro"><p className="eyebrow">CARE ON YOUR SCHEDULE</p><h1>Flexible care.<br/><em>At your own pace.</em></h1><p>Choose daytime, overnight or recurring monthly support. Every quote depends on your needs and caregiver availability.</p><div className="care-hero-actions"><a className="primary" href="#daily-plans">Daily & overnight</a><a className="secondary-action" href="#monthly-care">Monthly plans</a></div></section><CareStandards/><section id="daily-plans" className="care-section"><div className="care-section-head"><div><p className="eyebrow">SHORT-TERM SUPPORT</p><h2>Daily & overnight care</h2><p>Choose a plan that fits your routine.</p></div></div><div className="care-service-grid care-plan-grid">{carePlans.filter(p=>p.frequency==='daily').map(p=><article key={p.id} className="care-service-card"><CareArt id={p.serviceId}/><div className="care-service-copy"><span className="care-service-kicker">Flexible care</span><h3>{p.title}</h3><p>{p.description}</p><Link className="care-card-link" prefetch={false} href={'/account/plans?plan='+p.id}>Request plan →</Link></div></article>)}</div></section><MonthlyCards/><section className="care-careers"><div><h2>Not sure what to choose?</h2><p>Preview your care preferences before requesting a quote.</p></div><Link className="primary" href="/#request">Find care →</Link></section></main><PublicFooter/></>}
