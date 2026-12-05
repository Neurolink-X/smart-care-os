import {caregiverEligibility} from './care.mjs';
// Deterministic, advisory ranking only; database reservation must recheck and lock records.
export function rankForShift(request,candidates,now=Date.now()){
 if(!request||!Array.isArray(candidates)||typeof request.postalCode!=='string')return [];
 const start=Date.parse(request.startsAt),end=Date.parse(request.endsAt);
 if(!Number.isFinite(start)||!Number.isFinite(end)||start<now||end<=start||end-start>12*3600000)return [];
 const distinct=new Map();
 for(const c of candidates){
  if(!c||typeof c.id!=='string'||!c.id||distinct.has(c.id)||!caregiverEligibility(request.serviceId,c,now))continue;
  if(!(Date.parse(c.verificationExpiresAt)>end))continue;
  if(['home-nursing','physiotherapy'].includes(request.serviceId)&&!(Date.parse(c.licenseExpiresAt)>end))continue;
  if(!Array.isArray(c.slots)||!c.slots.some(s=>s.postalCode===request.postalCode&&Date.parse(s.startsAt)<=start&&Date.parse(s.endsAt)>=end))continue;
  if(!Array.isArray(c.reservations)||c.reservations.some(s=>{const a=Date.parse(s.startsAt),b=Date.parse(s.endsAt);return !Number.isFinite(a)||!Number.isFinite(b)||b<=a||(a<end&&start<b);}))continue;
  if(!Number.isSafeInteger(c.assignedMinutes)||c.assignedMinutes<0)continue;
  distinct.set(c.id,{id:c.id,assignedMinutes:c.assignedMinutes});
 }
 return [...distinct.values()].sort((a,b)=>a.assignedMinutes-b.assignedMinutes||a.id.localeCompare(b.id)).map(c=>c.id);
}
export function reviewChecklist(input,clinical,now=Date.now()){
 if(!input||!Number.isFinite(now))return false;
 const keys=['identity','background','references','safeguarding','qualification','documentReview'];
 if(!keys.every(k=>input[k]===true)||!(Date.parse(input.expiresAt)>now))return false;
 return !clinical||(input.license===true&&Date.parse(input.licenseExpiresAt)>now);
}
