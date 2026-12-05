import type {Metadata} from 'next';
import Link from 'next/link';
import {brand} from '../lib/brand.mjs';
import {pageSeo} from '../lib/seo.mjs';
import StructuredData from './components/structured-data';
import ServiceGrid from './components/service-grid';
import CareArt from './components/care-art';
import {PublicHeader,PublicFooter,CareStandards} from './components/public-shell';
import MonthlyCards from './components/monthly-cards';
import {services} from '../lib/care.mjs';
const title='Baby Care, Elderly Care & Home Healthcare | '+brand.name;
const description='Explore nanny support, elderly assistance, home nursing, recovery care and physiotherapy. Discover care options for your family.';
export const metadata:Metadata=pageSeo('/',title,description);
const steps=[['Tell us your needs','Choose your care service, location and preferred schedule.'],['Review your tailored plan','Caregiver eligibility, availability, scope and pricing require review.'],['Agree on care at home','Both parties must accept before a visit can be confirmed.']];
const faqs=[['How do I choose the right care service?','Explore our service categories and use the care preferences preview. Everyday assistance and professional healthcare have different scopes.'],['How are caregivers verified?','Identity, background, references and relevant qualifications must be independently reviewed before allocation. Operational verification is not open yet.'],['How much does care cost?','A quote depends on the service, location, hours and care requirements. No price is confirmed before review.'],['Can I request the same caregiver regularly?','Recurring care can be requested, but a specific caregiver or uninterrupted availability cannot be guaranteed.'],['How do monthly plans work?','Monthly plans cover agreed shifts, with separate visit confirmation and renewal approval. There is no automatic charge.']];
export default function Home(){return <>
 <StructuredData name={title} description={description} path="/"/>
 <PublicHeader/>
 <main id="care-main" className="care-public care-home">
  <section className="care-hero care-hero-integrated"><div className="care-hero-copy"><div className="care-hero-intro"><p className="eyebrow">CARE FOR EVERY GENERATION</p><h1>Trusted Home Care<br/><em>for Every Stage of Life</em></h1><p>Compassionate care for your baby, your elders and recovery, in the comfort of home.</p></div><div className="care-hero-services">{services.map(s=><Link key={s.id} href={'/services/'+s.id} prefetch={false}><span aria-hidden="true">✓</span>{s.title}</Link>)}</div><div className="care-hero-actions"><Link className="primary" href="/find-care">Find the right care <span aria-hidden="true">→</span></Link><Link className="secondary-action" href="/services">Explore services</Link></div><p className="care-launch-note">Choose your care needs and schedule. Availability and quotes are reviewed before confirmation.</p><div className="care-hero-art"><CareArt id="family" hero side/></div></div></section>
  <section id="services" className="care-section"><div className="care-section-head"><div><p className="eyebrow">OUR SERVICES</p><h2>Home care for your family’s every need</h2><p>Flexible support for different stages of life.</p></div><Link href="/services">View all services →</Link></div><ServiceGrid/></section>
  <CareStandards/>
  <section id="how-care-works" className="care-reference-process care-section"><div><p className="eyebrow">HOW IT WORKS</p><h2>A simple, reliable care experience</h2><p>Understand the steps before confirming care.</p><Link href="/how-it-works">How care works →</Link></div><div className="care-process">{steps.map(([t,d],i)=><article key={t}><span>0{i+1}</span><h3>{t}</h3><p>{d}</p></article>)}</div></section>
  <MonthlyCards/>
  <section className="care-quality care-section"><div><p className="eyebrow">OUR QUALITY STANDARDS</p><h2>Caregiver verification and quality</h2><p>Independent review is required before caregivers can be allocated.</p><Link className="secondary-action" href="/safety">Explore our safeguards →</Link></div><ul className="care-scope"><li>Identity and background verification</li><li>Experience and reference checks</li><li>Role-specific qualifications</li><li>Attendance and performance review</li><li>Family-approved care plans</li></ul><CareArt id="home-nursing"/></section>
  <section className="care-reference-faq care-section"><div><p className="eyebrow">FREQUENTLY ASKED QUESTIONS</p><h2>Have questions? We’re here to help.</h2><p>Quick answers to common home care questions.</p><Link href="/help">Visit help centre →</Link></div><div className="care-faq">{faqs.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></section>
  <section id="request" className="care-final-cta"><div><p className="eyebrow">CARE AT HOME</p><h2>Bring trusted care home</h2><p>Explore the support your loved ones need. Availability, caregiver eligibility and pricing must be reviewed before confirmation.</p><Link className="primary" href="/find-care">Find care now →</Link><Link className="care-final-secondary" href="/caregivers">Explore caregiver opportunities →</Link></div><CareArt id="family" wide/></section>
 </main><PublicFooter/>
</>}
