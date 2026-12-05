import Link from 'next/link';
import CareArt from './care-art';
import {carePlans} from '../../lib/plans.mjs';
export default function MonthlyCards({serviceId,images=true}:{serviceId?:string;images?:boolean}){
 const plans=carePlans.filter(p=>p.frequency==='monthly'&&(!serviceId||p.serviceId===serviceId));
 if(!plans.length)return null;
 return <section id="monthly-care" className="monthly-section"><p className="eyebrow">RECURRING CARE</p><h2>Monthly care plans</h2><p>Consistent support with agreed shifts and a clear monthly quote.</p><div className="monthly-grid">{plans.map(p=><article className="monthly-card" key={p.id}>{images&&<CareArt id={p.serviceId} wide/>}<div className="monthly-copy"><span className="tag">Monthly</span><h3>{p.title}</h3><p>{p.description}</p><ul><li>Agreed working days and hours</li><li>Caregiver checks before confirmed visits</li><li>Renewal only after approval</li></ul><p className="monthly-price">Price based on your location and schedule</p><Link className="primary" href={'/account/plans?plan='+p.id} prefetch={false}>Request monthly quote</Link></div></article>)}</div><p className="note">Subject to caregiver availability. No automatic payment.</p></section>;
}
