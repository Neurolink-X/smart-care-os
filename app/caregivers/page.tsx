import type {Metadata} from 'next';
import Link from 'next/link';
import EditorialPage from '../components/editorial-page';
import CareArt from '../components/care-art';
import {pageSeo} from '../../lib/seo.mjs';
const title='Caregiver opportunities',description='Learn about the eligibility and verification requirements for professional home care.';
export const metadata:Metadata=pageSeo('/caregivers',title+' | EverNest Care',description);
export default function Caregivers(){return <EditorialPage path="/caregivers" title={title} description={description} kicker="FOR CARE PROFESSIONALS"><section className="care-detail-grid care-section"><div><h2>Build a professional care profile</h2><ul className="care-scope"><li>Identity and background evidence</li><li>Relevant experience and references</li><li>Safeguarding and professional qualifications</li><li>Applicable clinical registration</li><li>Independent approval before allocation</li></ul><Link className="primary" href="/register" prefetch={false}>Explore registration →</Link></div><CareArt id="home-nursing"/></section><p className="note">Registration and document intake are subject to activation. Applying does not guarantee work.</p></EditorialPage>}
