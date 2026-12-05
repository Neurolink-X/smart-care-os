import type {Metadata} from 'next';
import Link from 'next/link';
import EditorialPage from '../components/editorial-page';
import {CareStandards} from '../components/public-shell';
import {pageSeo} from '../../lib/seo.mjs';
const title='Safety and verification',description='Understand the safeguards required before a caregiver can be allocated to a family.';
export const metadata:Metadata=pageSeo('/safety',title+' | EverNest Care',description);
export default function Safety(){return <EditorialPage path="/safety" title={title} description={description} kicker="CARE WITH RESPONSIBILITY"><CareStandards/><section className="care-section"><h2>Our planned safeguards</h2><ul className="care-scope"><li>Independent identity, background and qualification checks</li><li>Guardian consent for childcare</li><li>Clinical tasks restricted to qualified professionals</li><li>Review of care scope and pricing before confirmation</li><li>Two-party attendance confirmation and staff review</li></ul><p>Operational verification and bookings remain closed until launch requirements are met. No safeguard is a guarantee against every risk.</p><Link href="/help">Explore help options →</Link></section></EditorialPage>}
