import {services} from './care.mjs';
export const evidenceKinds=['identity','background','references','safeguarding','qualification','license'];
export const revocationReasons=['expired','verification_failed','safety_concern','professional_restriction'];
export const MAX_EVIDENCE_BYTES=768*1024;
export function validEvidence(service,kind,mime,bytes){
 if(!services.some(s=>s.id===service)||!evidenceKinds.includes(kind)||!bytes||bytes.length<8||bytes.length>MAX_EVIDENCE_BYTES)return false;
 if(kind==='license'&&!['home-nursing','physiotherapy'].includes(service))return false;
 if(mime==='application/pdf')return bytes[0]===37&&bytes[1]===80&&bytes[2]===68&&bytes[3]===70&&bytes[4]===45;
 if(mime==='image/jpeg')return bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
 if(mime==='image/png')return [137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v);
 return false;
}
export function credentialRisk(verification,license,clinical,now=Date.now()){
 const v=Date.parse(verification),l=clinical?Date.parse(license):Infinity;
 const until=Math.min(v,l);if(!Number.isFinite(v)||clinical&&!Number.isFinite(l)||until<=now)return 'Expired';
 return until<=now+30*86400000?'Expiring within 30 days':'Current';
}
