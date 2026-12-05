import type {Metadata} from 'next';
import Link from 'next/link';
import {pageSeo} from '../lib/seo.mjs';
import StructuredData from './components/structured-data';
import { services } from '../lib/care.mjs';
import CareArt from './components/care-art';
import Brand from './components/brand';
import MonthlyCards from './components/monthly-cards';
import RequestForm from './request-form';
const title='Baby Care, Elderly Care & Home Healthcare | Smart Care';
const description='Explore nanny support, elderly assistance, home nursing, recovery care and physiotherapy. Discover care options for your family.';
export const metadata:Metadata=pageSeo('/',title,description);
export default function Home(){
  return <>
    <StructuredData name={title} description={description} path="/"/>
    <header><Brand/><nav aria-label="Main"><Link href="/plans">Care plans</Link><a href="#services">Services</a><Link href="/login" prefetch={false}>Sign in</Link><a className="nav-action" href="#request">Find care</a></nav></header>
    <main>
      <section className="hero"><div className="hero-copy"><p className="eyebrow">CARE FOR EVERY GENERATION</p><h1>Care at home.<br/>Peace of mind.</h1><p>Find the right support for your little ones, older loved ones and recovery at home.</p><a className="primary" href="#request">Explore your care needs</a><p className="note">Bookings are not open yet.</p></div><div className="hero-panel home-care-visual image-only"><CareArt id="family" hero/></div></section>
      <section id="services"><h2>Support that fits your family</h2><div className="services">{services.map(s=><article key={s.id}><CareArt id={s.id}/><span className="tag">{s.clinical?'Clinical':'Non-clinical'}</span><h3>{s.title}</h3><p>{s.description}</p><Link href={"/services/"+s.id}>View service →</Link></article>)}</div></section>
      <MonthlyCards/><section id="safety" className="safety"><h2>How care works</h2><div className="steps"><article><strong>01</strong><h3>Tell us your needs</h3><p>Start with service, shift and area only.</p></article><article><strong>02</strong><h3>Screen and match</h3><p>Caregiver suitability and availability are checked before confirmation.</p></article><article><strong>03</strong><h3>Approve and support</h3><p>Review the care plan before a visit.</p></article></div></section>
      <section id="request" className="request"><div><p className="eyebrow">GET STARTED</p><h2>Find your care option</h2><p>Choose your care needs. No booking or personal medical details are required.</p></div><RequestForm/></section>
    </main>
    <footer><Brand/><p>Not for emergencies. In India, call <a href="tel:112">112</a>.</p><p>Care services are subject to availability.</p></footer>
  </>;
}
