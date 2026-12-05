import type {Metadata} from 'next';
import Link from 'next/link';
import {pageSeo} from '../lib/seo.mjs';
import StructuredData from './components/structured-data';
import {services} from '../lib/care.mjs';
import CareArt from './components/care-art';
import {PublicHeader,PublicFooter,CareStandards} from './components/public-shell';
import MonthlyCards from './components/monthly-cards';
import RequestForm from './request-form';
const title='Baby Care, Elderly Care & Home Healthcare | Smart Care';
const description='Explore nanny support, elderly assistance, home nursing, recovery care and physiotherapy. Discover care options for your family.';
export const metadata:Metadata=pageSeo('/',title,description);
const labels:Record<string,string>={'baby-care':'For your little ones','elder-care':'For ageing loved ones','home-nursing':'Qualified clinical care','recovery-care':'After a hospital stay','physiotherapy':'Movement & rehabilitation'};
export default function Home(){return <>
 <StructuredData name={title} description={description} path="/"/>
 <PublicHeader/>
 <main className="care-public care-home">
  <section className="care-hero"><div className="care-hero-copy"><p className="eyebrow">CARE FOR EVERY GENERATION</p><h1>Better days.<br/> <em>Closer to home.</em></h1><p>Find the right support for your children, ageing loved ones and recovery — all in one place.</p><div className="care-hero-actions"><a className="primary" href="#request">Explore your care needs <span aria-hidden="true">→</span></a><Link className="secondary-action" href="/plans">See care plans</Link></div><p className="care-launch-note">Explore care options now. Bookings are not open yet.</p></div><div className="care-hero-art"><CareArt id="family" hero/></div></section>
  <CareStandards/>
  <section id="services" className="care-section"><div className="care-section-head"><div><p className="eyebrow">WHAT WE DO</p><h2>Support that fits your family</h2><p>Choose the type of help you need.</p></div><Link href="/plans">Explore all care plans →</Link></div><div className="care-service-grid">{services.map(s=><Link key={s.id} className="care-service-card" href={'/services/'+s.id}><CareArt id={s.id}/><div className="care-service-copy"><span className="care-service-kicker">{labels[s.id]}</span><h3>{s.title}</h3><p>{s.description}</p><span className="care-card-link">View service <span aria-hidden="true">→</span></span></div></Link>)}</div></section>
  <section id="request" className="care-finder"><div className="care-finder-copy"><p className="eyebrow">FIND THE RIGHT CARE</p><h2>Start with what you need.</h2><p>Tell us the service, area and preferred shift. No personal medical details or payment needed for a preview.</p><div className="care-finder-info"><strong>What happens next?</strong><p>When booking opens, suitability, local availability and the care quote must be reviewed before any visit is confirmed.</p></div><p className="care-finder-emergency">Not for emergencies. In India, call <a href="tel:112">112</a>.</p></div><div className="care-finder-form"><h3>Your care preferences</h3><RequestForm/></div></section>
  <MonthlyCards/>
  <section id="how-care-works" className="care-section"><div className="care-section-head"><div><p className="eyebrow">SIMPLE & TRANSPARENT</p><h2>How care works</h2><p>From your needs to a reviewed care plan.</p></div></div><div className="care-process">{[{n:'01',t:'Share your needs',d:'Choose a service, PIN code and preferred shift.'},{n:'02',t:'Review the right match',d:'Caregiver credentials, availability and suitability must be checked.'},{n:'03',t:'Agree on care',d:'Review the scope and price before accepting any booking.'}].map(x=><article key={x.n}><span>{x.n}</span><h3>{x.t}</h3><p>{x.d}</p></article>)}</div></section>
  <section className="care-faq care-section"><p className="eyebrow">GOOD TO KNOW</p><h2>Frequently asked questions</h2>{[{q:'Can I book care right now?',a:'You can explore services and preview your needs. Bookings remain closed until local service and caregiver verification is ready.'},{q:'How much does care cost?',a:'A quote depends on the service, location, hours and care requirements. No price is confirmed before review.'},{q:'Is nursing different from everyday assistance?',a:'Yes. Clinical services require appropriately qualified professionals. Everyday assistance does not include medical diagnosis or treatment.'},{q:'How do monthly plans work?',a:'Monthly plans cover agreed shifts, with separate visit confirmation and renewal approval. There is no automatic charge.'}].map(x=><details key={x.q}><summary>{x.q}</summary><p>{x.a}</p></details>)}</section>
  <section className="care-careers"><div><p className="eyebrow">CARE PROFESSIONALS</p><h2>Make a difference through care.</h2><p>Explore caregiver registration and independent verification requirements.</p></div><Link className="primary" href="/register" prefetch={false}>Explore registration →</Link></section>
 </main><PublicFooter/>
</>}
