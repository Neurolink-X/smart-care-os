export const services = Object.freeze([
  Object.freeze({id:'baby-care',title:'Baby & child care',description:'Age-appropriate daily assistance from screened caregivers. Guardian approval is required.',clinical:false,child:true,credential:'childcare'}),
  Object.freeze({id:'elder-care',title:'Elderly assistance',description:'Companionship, daily living support and mobility assistance within non-clinical scope.',clinical:false,child:false,credential:'eldercare'}),
  Object.freeze({id:'home-nursing',title:'Home nursing',description:'Clinical care delivered only by appropriately licensed nursing professionals.',clinical:true,child:false,credential:'nursing'}),
  Object.freeze({id:'recovery-care',title:'Recovery assistance',description:'Non-clinical daily support after discharge; clinical tasks require a separate qualified provider.',clinical:false,child:false,credential:'recovery'}),
  Object.freeze({id:'physiotherapy',title:'Physiotherapy',description:'Home rehabilitation with credentialed professionals following an appropriate care plan.',clinical:true,child:false,credential:'physiotherapy'}),
]);
const shifts = new Set(['day','night','live-in']);
export function validateRequest(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return {ok:false,error:'Invalid request'};
  const service = services.find(s=>s.id===input.serviceId);
  if (!service) return {ok:false,error:'Select a valid service'};
  if (typeof input.postalCode !== 'string' || !/^[1-9][0-9]{5}$/.test(input.postalCode)) return {ok:false,error:'Enter a valid six-digit Indian PIN code'};
  if (!shifts.has(input.shift)) return {ok:false,error:'Choose a supported shift'};
  if (input.emergency !== false) return {ok:false,error:'This platform is not for emergencies. In India call 112.'};
  if (service.child && input.guardianConsent !== true) return {ok:false,error:'Parent or legal guardian approval is required'};
  return {ok:true,value:{serviceId:service.id,postalCode:input.postalCode,shift:input.shift,guardianConsent:service.child}};
}
export function caregiverEligibility(serviceId, caregiver, now = Date.now()) {
  const service=services.find(s=>s.id===serviceId);
  if (!service || !caregiver || !Number.isFinite(now)) return false;
  const expiry=Date.parse(caregiver.verificationExpiresAt);
  if (!Number.isFinite(expiry) || expiry<=now) return false;
  if (caregiver.active!==true || caregiver.identityVerified!==true || caregiver.backgroundVerified!==true || caregiver.available!==true || caregiver.safeguardingApproved!==true) return false;
  if (!Array.isArray(caregiver.credentials) || !caregiver.credentials.includes(service.credential)) return false;
  if (service.child && caregiver.childSafeguardingVerified!==true) return false;
  if (service.clinical && (caregiver.licenseVerified!==true || !(Date.parse(caregiver.licenseExpiresAt)>now))) return false;
  return true;
}
const transitions=Object.freeze({
  requested:['screening','cancelled'],
  screening:['awaiting_confirmation','cancelled'],
  awaiting_confirmation:['confirmed','cancelled'],
  confirmed:['in_progress','cancelled'],
  in_progress:['completed','incident_review'],
  incident_review:['completed','cancelled'],
  completed:[],cancelled:[]
});
export function canTransition(from,to,context={}) {
  if (!Object.hasOwn(transitions,from) || !transitions[from].includes(to)) return false;
  if (to==='confirmed') return context.eligibilityVerified===true && context.customerAccepted===true && context.slotReserved===true;
  if (to==='in_progress') return context.eligibilityVerified===true && context.checkInVerified===true;
  if (from==='incident_review') return context.incidentResolved===true && context.supervisorApproved===true;
  return true;
}
