import CareArt from '../../components/care-art';
import {notFound} from 'next/navigation';
import {services} from '../../../lib/care.mjs';
const details:Record<string,{scope:string[],limits:string}>={
 'baby-care':{scope:['Routine child supervision','Age-appropriate play and daily routines','Parent-approved care instructions'],limits:'Guardian consent and safeguarding screening required. Clinical newborn care is not included.'},
 'elder-care':{scope:['Companionship','Daily living assistance','Mobility support within agreed scope'],limits:'No diagnosis, prescribing or unsupervised clinical tasks.'},
 'home-nursing':{scope:['Nursing support within professional scope','Care plan coordination','Appropriate clinical follow-up'],limits:'Requires verified professional registration and applicable clinician instructions.'},
 'recovery-care':{scope:['Daily routine support','Companionship during recovery','Assistance with agreed non-clinical activities'],limits:'Not a replacement for clinical rehabilitation or emergency care.'},
 'physiotherapy':{scope:['Professional assessment','Individual rehabilitation planning','Guided exercises within care plan'],limits:'Requires appropriately qualified professional and individual assessment.'}
};
export function generateStaticParams(){return services.map(s=>({id:s.id}));}
export default async function ServicePage({params}:{params:Promise<{id:string}>}){
 const {id}=await params;const s=services.find(x=>x.id===id);if(!s)notFound();
 const d=details[id];return <main><a href="/#services">← All services</a><section className="hero"><div className="hero-copy"><p className="eyebrow">{s.clinical?'CLINICAL CARE':'NON-CLINICAL CARE'}</p><h1>{s.title}</h1><p>{s.description}</p><a className="primary" href="/#request">Preview care request</a></div><div className="hero-panel home-care-visual"><CareArt id={s.id} hero/><div className="hero-panel-copy"><h2>What care can include</h2><ul>{d.scope.map(item=><li key={item}>{item}</li>)}</ul><p>{d.limits}</p></div></div></section><section><h2>Before a visit</h2><p>Care scope, provider credentials, availability and price must be confirmed. Services are not yet available for live booking.</p><a href="/login">Sign in to your account</a></section></main>;
}
