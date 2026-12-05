const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const services=['baby-care','elder-care','home-nursing','recovery-care','physiotherapy'];
export function staffReviewInput(raw,now=Date.now()){
 if(!raw||typeof raw.caregiver!=='string'||!uuid.test(raw.caregiver)||!services.includes(raw.service)||!['approved','rejected'].includes(raw.decision))return null;
 if(raw.decision==='rejected')return {caregiver:raw.caregiver,service:raw.service,decision:raw.decision,checks:false,expiry:null,license:false,licenseExpiry:null};
 const expiry=Date.parse(raw.expiry),clinical=['home-nursing','physiotherapy'].includes(raw.service),licenseExpiry=Date.parse(raw.licenseExpiry);
 if(raw.checks!==true||!Number.isFinite(expiry)||expiry<=now||expiry>now+366*86400000||clinical&&(raw.license!==true||!Number.isFinite(licenseExpiry)||licenseExpiry<=now))return null;
 return {caregiver:raw.caregiver,service:raw.service,decision:raw.decision,checks:true,expiry:new Date(expiry).toISOString(),license:clinical,licenseExpiry:clinical?new Date(licenseExpiry).toISOString():null};
}
export function reservationInput(raw,now=Date.now()){
 if(!raw||typeof raw.request!=='string'||!uuid.test(raw.request))return null;
 const a=Date.parse(raw.start),b=Date.parse(raw.end);
 if(!Number.isFinite(a)||!Number.isFinite(b)||a<now||b<=a||b-a>12*3600000||a>now+90*86400000)return null;
 return {request:raw.request,start:new Date(a).toISOString(),end:new Date(b).toISOString()};
}
