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
