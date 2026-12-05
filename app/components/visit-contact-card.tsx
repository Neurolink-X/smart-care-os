import Link from 'next/link';
import type {ContactFields} from '../../lib/address-server';
export default function VisitContactCard({contact,offerId,detailHref,canViewFull,areaPin,error=false}:{contact?:ContactFields;offerId?:string;detailHref?:string;canViewFull:boolean;areaPin?:string;error?:boolean}){
 const pin=contact?.postal_code??areaPin;
 const area=[contact?.locality,contact?.city,contact?.state,pin].filter(Boolean).join(', ');
 const complete=canViewFull&&!!contact?.line1&&!!contact?.phone;
 return <div className="visit-contact-card" aria-label="Service location and contact">
 <strong>{complete?'Service address':'Service location'}</strong>
 {complete?<><address>{[contact.line1,contact.locality,contact.city,contact.state,contact.postal_code].filter(Boolean).join(', ')}</address>{contact.landmark&&<p>Landmark: {contact.landmark}</p>}<p>Adult contact: <strong>{contact.contact_name}</strong></p><a className="primary visit-call" href={'tel:+91'+contact.phone}>Call customer · +91 {contact.phone}</a></>:<><p>{area||'Service location unavailable'}</p>{canViewFull?<><p className="note">{error?'Contact details could not be loaded.':'Full address is not available for this order.'}</p><Link href={detailHref??('/account/visit-address?offer='+offerId)} prefetch={false}>Open address &amp; contact →</Link></>:<p className="note">Exact address and phone are available after booking confirmation.</p>}</>}
 </div>;
}
