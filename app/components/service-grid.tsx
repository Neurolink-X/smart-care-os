import Link from 'next/link';
import CareArt from './care-art';
import {services} from '../../lib/care.mjs';
const labels:Record<string,string>={'baby-care':'For little ones','elder-care':'For ageing loved ones','home-nursing':'Clinical care','recovery-care':'After discharge','physiotherapy':'Movement & rehabilitation'};
const short:Record<string,string>={'baby-care':'Parent-approved daily care and routines.','elder-care':'Companionship and everyday assistance.','home-nursing':'Care by qualified nursing professionals.','recovery-care':'Non-clinical support during recovery.','physiotherapy':'Individual rehabilitation support.'};
export default function ServiceGrid(){return <div className="care-service-grid">{services.map(s=><Link key={s.id} className="care-service-card" href={'/services/'+s.id}><CareArt id={s.id}/><div className="care-service-copy"><span className="care-service-kicker">{labels[s.id]}</span><h3>{s.title}</h3><p>{short[s.id]}</p><span className="care-card-link">Explore care <span aria-hidden="true">→</span></span></div></Link>)}</div>}
