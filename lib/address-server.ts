import 'server-only';
import {currentAccount} from './auth/server';
import {selectedAddress,addressPayload,validAddressId} from './service-address.mjs';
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

export type ContactFields=Omit<OfferContact,'offer_id'>;
export type StaffOrderDetail=ContactFields&{request_id:string;family_id:string;caregiver_id:string|null;assignment_status:string|null;provider_display_name:string|null;starts_at:string|null;ends_at:string|null;offer_status:string|null;quote_paise:number|null;worker_pay_paise:number|null;family_accepted:boolean;caregiver_accepted:boolean;monthly_cycle_id:string|null;guardian_consent:boolean};
export async function staffOrderDetails(a:Account,ids:string[]){
 if(!ids.length)return {byId:new Map<string,StaffOrderDetail>(),error:false};
 const r=await a.client.rpc('care_staff_order_details',{p_requests:[...new Set(ids)].slice(0,100)});
 return {byId:new Map<string,StaffOrderDetail>(((r.data??[]) as StaffOrderDetail[]).map(x=>[x.request_id,x])),error:!!r.error};
}
export async function staffPlanContacts(a:Account,ids:string[]){
 const byId=new Map<string,ContactFields>();let error=false;
 const unique=[...new Set(ids)];
 for(let i=0;i<unique.length;i+=100){
 const r=await a.client.rpc('care_staff_plan_contacts',{p_plans:unique.slice(i,i+100)});
 if(r.error)error=true;else for(const x of (r.data??[]) as (ContactFields&{plan_id:string})[])byId.set(x.plan_id,x);
 }
 return {byId,error};
}

// Resolve an existing owned address or save the inline contact fields via the existing private RPC.
export async function bookingFormAddress(a:Account,form:FormData){
 const id=form.get('addressId');
 if(id!=='new')return bookingAddress(a,id);
 const p=addressPayload(Object.fromEntries(form));
 if(!p)return null;
 const r=await ownAddresses(a);if(r.error)return null;
 const match=r.addresses.find(x=>x.label===p.p_label&&x.contact_name===p.p_name&&x.phone===p.p_phone&&x.line1===p.p_line1&&x.locality===p.p_locality&&(x.landmark??'')===p.p_landmark&&x.city===p.p_city&&x.state===p.p_state&&x.postal_code===p.p_pin);
 if(match)return match;
 const saved=await a.client.rpc('care_save_address',p);
 if(saved.error||!validAddressId(saved.data))return null;
 return bookingAddress(a,saved.data);
}
