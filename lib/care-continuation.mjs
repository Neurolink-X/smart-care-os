import {bookingNeed} from './booking-preferences.mjs';
import {services} from './care.mjs';
import {validAddressId} from './service-address.mjs';
import {carePlans} from './plans.mjs';
// Only known care routes; never accept arbitrary redirect URLs or sensitive details.
/** @param {{service?:unknown,shift?:unknown,plan?:unknown,hours?:unknown,address?:unknown,day?:unknown,hour?:unknown,visits?:unknown,need?:unknown}} [selection] */
export function careDestination({service,shift,plan,hours,address,day,hour,visits,need}={}){
 const append=(params,monthly,serviceId)=>{const id=validAddressId(address);if(id)params.set('address',id);if(typeof day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(day)&&(!monthly||day.endsWith('-01'))&&Number.isFinite(Date.parse(day+'T00:00:00Z'))&&new Date(day+'T00:00:00Z').toISOString().slice(0,10)===day)params.set('day',day);if(typeof hour==='string'&&/^(?:[0-9]|1[0-9]|2[0-3])$/.test(hour)&&(!monthly||Number(hour)>=6&&Number(hour)<=17))params.set('hour',hour);if(monthly&&[12,24].includes(Number(visits)))params.set('visits',String(Number(visits)));if(typeof need==='string'&&bookingNeed(serviceId,need)&&need!=='general')params.set('need',need);return params;};
 const p=carePlans.find(x=>x.id===plan);
 if(p?.frequency==='monthly'){const params=new URLSearchParams({plan:p.id});if([2,4,8].includes(Number(hours)))params.set('hours',String(Number(hours)));return '/account/plans?'+append(params,true,p.serviceId);}
 const id=p?.serviceId??services.find(x=>x.id===service)?.id;
 if(!id)return null;
 const preferred=p?(p.id.endsWith('-night')?'night':'day'):typeof shift==='string'&&['day','night','live-in'].includes(shift)?shift:'day';
 const params=new URLSearchParams({service:id,shift:preferred});if([1,2,4,6,8,10,12].includes(Number(hours)))params.set('hours',String(Number(hours)));return '/account/new-request?'+append(params,false,id);
}
export function safeCareDestination(value){
 if(typeof value!=='string'||value.length>300||!value.startsWith('/account/'))return null;
 try{
  const u=new URL(value,'https://local.invalid');
  if(u.origin!=='https://local.invalid'||u.hash)return null;
  if(u.pathname==='/account/apply')return '/account/apply';
  const extras={hours:u.searchParams.get('hours'),address:u.searchParams.get('address'),day:u.searchParams.get('day'),hour:u.searchParams.get('hour'),visits:u.searchParams.get('visits'),need:u.searchParams.get('need')};
  if(u.pathname==='/account/plans')return careDestination({plan:u.searchParams.get('plan'),...extras});
  if(u.pathname==='/account/new-request')return careDestination({service:u.searchParams.get('service'),shift:u.searchParams.get('shift'),...extras});
  return null;
 }catch{return null}
}
/** @param {string} path @param {unknown} next @param {string} [status] */
export function continuePath(path,next,status){
 const p=new URLSearchParams();if(status)p.set('status',status);const safe=safeCareDestination(next);if(safe)p.set('next',safe);
 return path+(p.size?'?'+p:'');
}
