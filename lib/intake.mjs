import {services,validateRequest,caregiverEligibility} from './care.mjs';
export function requestPayload(raw){
  const parsed=validateRequest(raw);
  if(!parsed.ok||!parsed.value)return {ok:false,error:parsed.error||'Invalid request'};
  if(typeof raw.idempotencyKey!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(raw.idempotencyKey))return {ok:false,error:'Invalid request token'};
  return {ok:true,value:{...parsed.value,idempotencyKey:raw.idempotencyKey}};
}
export function applicationPayload(raw){
  if(!raw||!services.some(s=>s.id===raw.serviceId)||raw.accuracyConfirmed!==true)return {ok:false,error:'Choose a service and confirm your application'};
  return {ok:true,value:{serviceId:raw.serviceId}};
}
// Internal shortlist only. Never confirm, assign or expose personal details from this function.
export function shortlist(serviceId,postalCode,candidates,now=Date.now()){
  if(!/^[1-9][0-9]{5}$/.test(postalCode)||!Array.isArray(candidates))return [];
  const eligible=candidates.filter(c=>c&&typeof c.id==='string'&&c.id.length>0&&Array.isArray(c.servicePostalCodes)&&c.servicePostalCodes.includes(postalCode)&&caregiverEligibility(serviceId,c,now));
  const unique=new Map();
  for(const c of eligible){if(!unique.has(c.id))unique.set(c.id,c);}
  return [...unique.keys()].sort();
}

export function multiApplicationPayload(raw){
 if(!raw||raw.accuracyConfirmed!==true||!Array.isArray(raw.serviceIds)||raw.serviceIds.length<1||raw.serviceIds.length>services.length||raw.serviceIds.some(id=>typeof id!=='string'||!services.some(s=>s.id===id)))return {ok:false,error:'Choose valid service categories and confirm'};
 return {ok:true,value:{serviceIds:[...new Set(raw.serviceIds)]}};
}
