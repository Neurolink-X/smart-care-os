import type {Metadata} from 'next';
import Link from 'next/link';
import EditorialPage from '../components/editorial-page';
import {pageSeo} from '../../lib/seo.mjs';
const title='About EverNest Care',description='A home care platform designed around family needs, clear care plans and responsible caregiver verification.';
export const metadata:Metadata=pageSeo('/about',title,description);
export default function About(){return <EditorialPage path="/about" title={title} description={description} kicker="CARE FOR EVERY GENERATION"><section className="care-detail-grid care-section"><div><h2>Care should be easier to understand.</h2><p>EverNest Care brings everyday assistance and professional healthcare options into one place, with distinct service scopes and clear review steps.</p></div><aside className="care-scope-note"><h3>Our priorities</h3><p>Family consent, independently reviewed evidence, transparent quotes and respectful care at home.</p><Link href="/safety">Read about safety →</Link></aside></section></EditorialPage>}
