export const accountRoles=['family','caregiver','dispatcher','reviewer','admin','super_admin'];
export const managedStaffRoles=['dispatcher','reviewer','admin'];
export const approvalStates=['pending','approved','rejected','suspended'];
export const requestStates=['requested','screening','awaiting_confirmation','confirmed','in_progress','incident_review','completed','cancelled'];
export const roleLabels={family:'Family / customer',caregiver:'Care professional',dispatcher:'Booking coordinator',reviewer:'Verification reviewer',admin:'Admin',super_admin:'Super admin'};
export function uuidInput(value){return typeof value==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)?value:null;}
export function filterValue(value,allowed){return typeof value==='string'&&allowed.includes(value)?value:null;}
export function pageOffset(value){if(typeof value!=='string'||!/^[0-9]{1,3}$/.test(value))return 0;return Math.min(200,Number(value))*50;}
export function staffInput(raw){const id=uuidInput(raw?.id);const role=filterValue(raw?.role,managedStaffRoles);return id&&role&&raw.reviewed===true?{id,role}:null;}
export function staffAccessInput(raw){const id=uuidInput(raw?.id);const action=filterValue(raw?.action,['suspend','reinstate']);return id&&action&&raw.reviewed===true?{id,action}:null;}
export function bookingStage(row,now=Date.now()){
 if(row.request_status==='incident_review')return {label:'Incident review',next:'Escalate to responsible staff; confirm safe handover.',urgent:true,release:false};
 if(row.request_status==='completed')return {label:'Completed',next:'Review finance and feedback records.',urgent:false,release:false};
 if(row.request_status==='cancelled')return {label:'Cancelled',next:'Review any payment obligations.',urgent:false,release:false};
 if(row.request_status==='in_progress')return {label:'Care in progress',next:'Review departure confirmations before completion.',urgent:false,release:false};
 if(row.request_status==='confirmed')return {label:'Confirmed',next:'Check arrival confirmations and scheduled time.',urgent:false,release:false};
 if(row.request_status==='awaiting_confirmation'&&row.assignment_id){
  if(!row.offer_id)return {label:'Reserved, offer not sent',next:'Publish a reviewed offer or release the reservation.',urgent:false,release:true};
  if(row.lifecycle_status==='proposal'&&['offered','accepted'].includes(row.offer_status)&&Date.parse(row.expires_at)<=now)return {label:'Offer expired',next:'Release reservation and review a new match.',urgent:true,release:true};
  if(row.family_accepted&&row.caregiver_accepted)return {label:'Both accepted',next:'Review current eligibility and confirm booking.',urgent:false,release:false};
  return {label:'Waiting for acceptance',next:'Both participants must accept the offer.',urgent:false,release:false};
 }
 if(['requested','screening'].includes(row.request_status))return {label:'Matching required',next:'Review PIN, shift, consent and qualified caregiver availability.',urgent:false,release:false};
 return {label:'Review required',next:'Check the operations queue.',urgent:false,release:false};
}
