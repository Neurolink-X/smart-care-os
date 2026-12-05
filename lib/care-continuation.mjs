import {services} from './care.mjs';
import {carePlans} from './plans.mjs';
// Only known care routes; never accept arbitrary redirect URLs or sensitive details.
/** @param {{service?:unknown,shift?:unknown,plan?:unknown,hours?:unknown}} [selection] */
export function careDestination({service,shift,plan,hours}={}){
 const p=carePlans.find(x=>x.id===plan);
 if(p?.frequency==='monthly'){const params=new URLSearchParams({plan:p.id});if([2,4,8].includes(Number(hours)))params.set('hours',String(Number(hours)));return '/account/plans?'+params;}
 const id=p?.serviceId??services.find(x=>x.id===service)?.id;
 if(!id)return null;
 const preferred=p?(p.id.endsWith('-night')?'night':'day'):typeof shift==='string'&&['day','night','live-in'].includes(shift)?shift:'day';
 return '/account/new-request?'+new URLSearchParams({service:id,shift:preferred});
}
export function safeCareDestination(value){
 if(typeof value!=='string'||value.length>180||!value.startsWith('/account/'))return null;
 try{
  const u=new URL(value,'https://local.invalid');
  if(u.origin!=='https://local.invalid'||u.hash)return null;
  if(u.pathname==='/account/apply')return '/account/apply';
  if(u.pathname==='/account/plans')return careDestination({plan:u.searchParams.get('plan'),hours:u.searchParams.get('hours')});
  if(u.pathname==='/account/new-request')return careDestination({service:u.searchParams.get('service'),shift:u.searchParams.get('shift')});
  return null;
 }catch{return null}
}
/** @param {string} path @param {unknown} next @param {string} [status] */
export function continuePath(path,next,status){
 const p=new URLSearchParams();if(status)p.set('status',status);const safe=safeCareDestination(next);if(safe)p.set('next',safe);
 return path+(p.size?'?'+p:'');
}
