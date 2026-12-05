import CareArt from '../components/care-art';
import {carePlans} from '../../lib/plans.mjs';
export default function Plans(){
 return <main><a href="/">← Smart Care</a><section><p className="eyebrow">FLEXIBLE CARE</p><h1>Care plans for your family</h1><p>Choose daily or monthly support. Quotes are prepared only after assessing needs and local caregiver availability. No automatic renewal or upfront charge.</p><div className="services">{carePlans.map(p=><article key={p.id}><CareArt id={p.serviceId}/><span className="tag">{p.frequency}</span><h3>{p.title}</h3><p>{p.description}</p><a href={'/account/plans?plan='+p.id}>Request plan →</a></article>)}</div></section></main>;
}
