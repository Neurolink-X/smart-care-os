import type {Metadata} from 'next';
import Link from 'next/link';
import {pageSeo} from '../../lib/seo.mjs';
import EditorialPage from '../components/editorial-page';
import ServiceGrid from '../components/service-grid';
import {CareStandards} from '../components/public-shell';
const title='Home care services',description='Explore childcare, senior assistance, nursing, recovery support and physiotherapy.';
export const metadata:Metadata=pageSeo('/services',title+' | EverNest Care',description);
export default function Services(){return <EditorialPage path="/services" title={title} description={description} kicker="OUR SERVICES"><ServiceGrid/><CareStandards/><section className="care-careers"><div><h2>Need help choosing?</h2><p>Review the type of care and your preferred schedule.</p></div><Link className="primary" href="/find-care">Find care →</Link></section></EditorialPage>}
