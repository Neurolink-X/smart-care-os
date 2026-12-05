import { services } from '../lib/care.mjs';
import CareArt from './components/care-art';
import RequestForm from './request-form';
export default function Home(){
  return <>
    <header><a className="brand" href="/">Smart<span>Care</span></a><nav aria-label="Main"><a href="/plans">Care plans</a><a href="#services">Services</a><a href="/login">Sign in</a><a className="nav-action" href="#request">Find care</a></nav></header>
    <main>
      <section className="hero"><div className="hero-copy"><p className="eyebrow">CARE FOR EVERY GENERATION</p><h1>Care at home.<br/>Peace of mind.</h1><p>Find the right support for your little ones, older loved ones and recovery at home.</p><a className="primary" href="#request">Explore your care needs</a><p className="note">Bookings are not open yet.</p></div><div className="hero-panel home-care-visual image-only"><CareArt id="family" hero/></div></section>
      <section id="services"><h2>Support that fits your family</h2><div className="services">{services.map(s=><article key={s.id}><CareArt id={s.id}/><span className="tag">{s.clinical?'Clinical':'Non-clinical'}</span><h3>{s.title}</h3><p>{s.description}</p><a href={"/services/"+s.id}>View service →</a></article>)}</div></section>
      <section id="safety" className="safety"><h2>How care works</h2><div className="steps"><article><strong>01</strong><h3>Tell us your needs</h3><p>Start with service, shift and area only.</p></article><article><strong>02</strong><h3>Screen and match</h3><p>Caregiver suitability and availability are checked before confirmation.</p></article><article><strong>03</strong><h3>Approve and support</h3><p>Review the care plan before a visit.</p></article></div></section>
      <section id="request" className="request"><div><p className="eyebrow">GET STARTED</p><h2>Find your care option</h2><p>Choose your care needs. No booking or personal medical details are required.</p></div><RequestForm/></section>
    </main>
    <footer><a className="brand" href="/">Smart<span>Care</span></a><p>Not for emergencies. In India, call <a href="tel:112">112</a>.</p><p>Care services are subject to availability.</p></footer>
  </>;
}
