import {services} from './care.mjs';
export function professionalCategoryState(row,serviceId,now=Date.now()){
 const service=services.find(s=>s.id===serviceId);
 if(!service)return {label:'Unavailable',detail:'Unknown service.',action:null};
 if(!row)return {label:'Not applied',detail:'Submit a separate application for this category.',action:null};
 if(['pending','under_review'].includes(row.status))return {label:row.status==='pending'?'Pending verification':'Under review',detail:'Submit the required evidence and await independent review.',action:'documents'};
 if(row.status==='rejected'||row.status==='revoked')return {label:row.status==='rejected'?'Not approved':'Revoked',detail:'Contact authorized support for review. No new assignments are permitted.',action:null};
 if(row.status!=='approved')return {label:'Unavailable',detail:'Contact support to verify your status.',action:null};
 const expiry=Math.min(Date.parse(row.verification_expires_at),service.clinical?Date.parse(row.license_expires_at):Infinity);
 if(!Number.isFinite(expiry)||expiry<=now)return {label:'Credential expired',detail:'Renew credentials before new care assignments.',action:'documents'};
 if(expiry<=now+30*86400000)return {label:'Renewal due soon',detail:'Review renewal and existing care obligations before new assignments.',action:'documents'};
 return {label:'Verified category',detail:'Matching still requires current credentials, availability, location and consent.',action:'work'};
}
export function visibleProfessionalOffers(rows,serviceId){
 return Array.isArray(rows)?rows.filter(r=>!serviceId||r.service_id===serviceId):[];
}

export const offerFilterStates=['new','accepted','confirmed','in_progress','completed','declined','expired','cancelled','incident_review'];
export function offerBucket(o,now=Date.now()){
 if(!o)return null;
 if(['confirmed','in_progress','completed','cancelled','incident_review'].includes(o.lifecycle_status))return o.lifecycle_status;
 if(o.status==='declined'||o.status==='cancelled'||o.status==='expired')return o.status;
 if(o.lifecycle_status!=='proposal'||!['offered','accepted'].includes(o.status))return null;
 const expiry=Date.parse(o.expires_at);if(!Number.isFinite(expiry))return null;
 if(expiry<=now)return 'expired';return o.accepted?'accepted':'new';
}
