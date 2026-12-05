import {requestedRole,staffRoles} from './input.mjs';
import {safeCareDestination} from '../care-continuation.mjs';
// Registration intent is a UX hint, never an authorization claim.
export function registrationIntent(next){return safeCareDestination(next)==='/account/apply'?'caregiver':'family';}
export function preferredSelfRole(intent,next){return requestedRole(intent)??registrationIntent(next);}
export function verifiedDestination(profile,aal,next,hasServices){
 if(!profile||profile.active!==true||profile.approval_status!=='approved')return '/auth/access';
 if(staffRoles.includes(profile.role))return aal==='aal2'?'/account':'/auth/mfa';
 const target=safeCareDestination(next);
 if(profile.role==='family')return target&&target!=='/account/apply'?target:'/account';
 if(profile.role==='caregiver')return hasServices===false||target==='/account/apply'?'/account/apply':'/account';
 return '/auth/access';
}
export function accessStatus(profile){
 if(!profile)return 'Choose your account type';
 const role=profile.role==='family'?'Customer':profile.role==='caregiver'?'Care professional':'Staff';
 return role+' account';
}
