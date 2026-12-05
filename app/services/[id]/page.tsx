import type {Metadata} from 'next';
import Link from 'next/link';
import {pageSeo} from '../../../lib/seo.mjs';
import StructuredData from '../../components/structured-data';
import MonthlyCards from '../../components/monthly-cards';
import CareArt from '../../components/care-art';
import {PublicHeader,PublicFooter,CareStandards} from '../../components/public-shell';
import RequestForm from '../../request-form';
import {notFound} from 'next/navigation';
import {services} from '../../../lib/care.mjs';
const details:Record<string,{scope:string[],limits:string}>={
 'baby-care':{scope:['Routine child supervision','Age-appropriate play and daily routines','Parent-approved care instructions'],limits:'Guardian consent and safeguarding screening required. Clinical newborn care is not included.'},
 'elder-care':{scope:['Companionship','Daily living assistance','Mobility support within agreed scope'],limits:'No diagnosis, prescribing or unsupervised clinical tasks.'},
 'home-nursing':{scope:['Nursing support within professional scope','Care plan coordination','Appropriate clinical follow-up'],limits:'Requires verified professional registration and applicable clinician instructions.'},
 'recovery-care':{scope:['Daily routine support','Companionship during recovery','Assistance with agreed non-clinical activities'],limits:'Not a replacement for clinical rehabilitation or emergency care.'},
 'physiotherapy':{scope:['Professional assessment','Individual rehabilitation planning','Guided exercises within care plan'],limits:'Requires appropriately qualified professional and individual assessment.'}
};
export async function generateMetadata({params}:{params:Promise<{id:string}>}):Promise<Metadata>{const {id}=await params;const s=services.find(x=>x.id===id);if(!s)return {robots:{index:false,follow:false}};return pageSeo('/services/'+s.id,s.title+' | Smart Care',s.description);}
export function generateStaticParams(){return services.map(s=>({id:s.id}));}
export default async function ServicePage({params}:{params:Promise<{id:string}>}){
 const {id}=await params;const s=services.find(x=>x.id===id);if(!s)notFound();const d=details[id];return <><PublicHeader/><main id="care-main" className="care-public"><StructuredData name={s.title} description={s.description} path={"/services/"+s.id}/><nav className="care-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span> / </span><Link href="/#services">Services</Link><span> / </span><span>{s.title}</span></nav><section className="care-hero care-detail-hero"><div className="care-hero-copy"><p className="eyebrow">{s.clinical?'CLINICAL CARE':'EVERYDAY CARE'}</p><h1>{s.title}</h1><p>{s.description}</p><a className="primary" href="#request">Explore this care option →</a><p className="care-launch-note">Care and price require review before confirmation.</p></div><div className="care-hero-art"><CareArt id={s.id} hero/></div></section><CareStandards/><section className="care-detail-grid care-section"><div><p className="eyebrow">WHAT TO EXPECT</p><h2>What care can include</h2><ul className="care-scope">{d.scope.map(item=><li key={item}>{item}</li>)}</ul></div><aside className="care-scope-note"><h3>Important care boundaries</h3><p>{d.limits}</p><p>Not for emergencies. In India call <a href="tel:112">112</a>.</p></aside></section><section id="request" className="care-finder"><div className="care-finder-copy"><p className="eyebrow">YOUR CARE NEEDS</p><h2>Explore {s.title.toLowerCase()}</h2><p>Preview your preferences. Bookings are not open yet; no payment or booking is created.</p><Link href="/plans">Compare care plans →</Link></div><div className="care-finder-form"><h3>Care preferences</h3><RequestForm initialService={s.id}/></div></section><MonthlyCards serviceId={id} images={false}/><section className="care-section"><h2>Other care options</h2><div className="care-related">{services.filter(x=>x.id!==id).map(x=><Link key={x.id} href={'/services/'+x.id}>{x.title} →</Link>)}</div></section></main><PublicFooter/></>
}
