export const carePlans=Object.freeze([
  {id:'baby-day',serviceId:'baby-care',title:'Daytime nanny',frequency:'daily',description:'Parent-approved daytime routines and supervision.'},
  {id:'baby-night',serviceId:'baby-care',title:'Night support',frequency:'daily',description:'Non-clinical support for families, with a guardian-approved care plan.'},
  {id:'baby-month',serviceId:'baby-care',title:'Monthly nanny',frequency:'monthly',description:'Recurring child care, subject to verified staff and agreed working hours.'},
  {id:'elder-day',serviceId:'elder-care',title:'Daily senior assistance',frequency:'daily',description:'Companionship and daily living assistance.'},
  {id:'elder-month',serviceId:'elder-care',title:'Monthly senior support',frequency:'monthly',description:'Recurring non-clinical care, with planned breaks and replacement coverage.'},
  {id:'recovery-month',serviceId:'recovery-care',title:'Monthly recovery assistance',frequency:'monthly',description:'Recurring non-clinical recovery support with an individually reviewed quote.'},
  {id:'elder-night',serviceId:'elder-care',title:'Night senior assistance',frequency:'daily',description:'Non-clinical overnight assistance with agreed scope.'}
].map(plan=>Object.freeze(plan)));
export function availabilityPayload(raw,now=Date.now()){
 if(!raw||typeof raw.startsAt!=='string'||typeof raw.endsAt!=='string')return null;
 if(!/^[1-9][0-9]{5}$/.test(raw.postalCode||''))return null;
 const start=Date.parse(raw.startsAt),end=Date.parse(raw.endsAt);
 if(!Number.isFinite(start)||!Number.isFinite(end)||start<now||end<=start||end-start>12*3600000||start>now+90*86400000)return null;
 return {startsAt:new Date(start).toISOString(),endsAt:new Date(end).toISOString(),postalCode:raw.postalCode};
}
export function planPayload(raw){
 const plan=carePlans.find(p=>p.id===raw?.planId);
 if(!plan||!/^[1-9][0-9]{5}$/.test(raw.postalCode||'')||raw.nonEmergency!==true||(plan.serviceId==='baby-care'&&raw.guardianConsent!==true))return null;
 return {planId:plan.id,postalCode:raw.postalCode,guardianConsent:plan.serviceId==='baby-care'};
}
export function feedbackPayload(raw){
 const id=raw?.requestId;
 if(typeof id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))return null;
 if(raw.kind==='review'&&Number.isInteger(raw.rating)&&raw.rating>=1&&raw.rating<=5)return {requestId:id,kind:'review',rating:raw.rating,category:null};
 if(raw.kind==='complaint'&&['attendance','conduct','billing','safety','other'].includes(raw.category))return {requestId:id,kind:'complaint',rating:null,category:raw.category};
 return null;
}
