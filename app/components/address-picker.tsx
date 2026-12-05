import Link from 'next/link';
import type {ServiceAddress} from '../../lib/address-server';
import {continuePath} from '../../lib/care-continuation.mjs';
export default function AddressPicker({addresses,next,error=false}:{addresses:ServiceAddress[];next:string|null;error?:boolean}){
 return <fieldset className="address-picker"><legend>Service address</legend>{error?<p role="alert">Saved addresses could not be loaded. Please retry before submitting.</p>:addresses.length?<><label>Choose saved address<select name="addressId" required defaultValue={addresses.length===1?addresses[0].id:''}>{addresses.length>1&&<option value="" disabled>Select an address</option>}{addresses.map(a=><option key={a.id} value={a.id}>{a.label} · {a.line1}, {a.locality}, {a.city} {a.postal_code}</option>)}</select></label><p className="note">The selected address determines the service PIN. Existing visits keep their original address.</p></>:<p>Add your service address before submitting a request.</p>}<Link href={continuePath('/account/addresses',next)} prefetch={false}>{addresses.length?'Manage or add address':'Add service address'} →</Link></fieldset>;
}
