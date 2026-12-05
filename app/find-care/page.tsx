import type {Metadata} from 'next';
import Link from 'next/link';
import EditorialPage from '../components/editorial-page';
import RequestForm from '../request-form';
import {pageSeo} from '../../lib/seo.mjs';
const title='Find the right care',description='Review your service, PIN code and preferred shift before requesting a care plan.';
export const metadata:Metadata=pageSeo('/find-care',title+' | EverNest Care',description);
export default function FindCare(){return <EditorialPage path="/find-care" title={title} description={description} kicker="YOUR CARE NEEDS"><section className="care-finder"><div className="care-finder-copy"><h2>Tell us what you need</h2><p>This preview does not create a booking, confirm availability or collect payment. Care requires a reviewed quote and verified provider.</p><p>Not an emergency service. Call <a href="tel:112">112</a> in India for emergencies.</p><Link href="/plans">Compare care plans →</Link></div><div className="care-finder-form"><h3>Care preferences</h3><RequestForm/></div></section></EditorialPage>}
