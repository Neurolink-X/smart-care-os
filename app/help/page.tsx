import type {Metadata} from 'next';
import Link from 'next/link';
import EditorialPage from '../components/editorial-page';
import {pageSeo} from '../../lib/seo.mjs';
const title='Help centre',description='Find information about care options, quotes, account access and safety.';
export const metadata:Metadata=pageSeo('/help',title+' | EverNest Care',description);
export default function Help(){return <EditorialPage path="/help" title={title} description={description} kicker="HERE TO HELP"><section className="care-faq care-section">{[['Can I book now?','Explore services and preview your preferences. Bookings remain closed pending operational verification.'],['How is pricing decided?','Quotes depend on the service, schedule, location and reviewed care scope.'],['How do monthly plans renew?','A new period requires review and explicit approval. There is no automatic charge.'],['What if I have a safety concern?','For an emergency in India call 112. Account support is available only when the relevant service is activated.']].map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section><section className="care-careers"><div><h2>Account help</h2><p>Use your existing account when access opens.</p></div><Link className="primary" href="/login" prefetch={false}>Account access →</Link></section></EditorialPage>}
