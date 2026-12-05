import 'server-only';
import {currentAccount} from './auth/server';
import {selectedAddress} from './service-address.mjs';
export type ServiceAddress={id:string;label:string;contact_name:string;phone:string;line1:string;locality:string;landmark:string;city:string;state:string;postal_code:string};
type Account=NonNullable<Awaited<ReturnType<typeof currentAccount>>>;
export async function ownAddresses(a:Account){
 const r=await a.client.rpc('care_my_addresses');
 return {addresses:(r.data??[]) as ServiceAddress[],error:!!r.error};
}
export async function bookingAddress(a:Account,id:unknown){
 const r=await ownAddresses(a);return r.error?null:selectedAddress(r.addresses,id) as ServiceAddress|null;
}

export type OfferContact={offer_id:string;postal_code:string;locality:string|null;city:string|null;state:string|null;line1:string|null;landmark:string|null;contact_name:string|null;phone:string|null;label:string|null};
export async function offerContacts(a:Account,ids:string[]){
 if(!ids.length)return {byOffer:new Map<string,OfferContact>(),error:false};
 const r=await a.client.rpc('care_offer_contacts',{p_offers:[...new Set(ids)].slice(0,100)});
 return {byOffer:new Map<string,OfferContact>(((r.data??[]) as OfferContact[]).map(x=>[x.offer_id,x])),error:!!r.error};
}
