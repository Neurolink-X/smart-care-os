// Presentation configuration only. Authority remains in server checks and RLS/RPCs.
import {workspaceLinks} from './workspace.mjs';
const configs={
 family:{title:'My care',subtitle:'Manage requests, upcoming care and family support.',primary:'/account/new-request',focus:['/account/requests','/account/bookings','/account/shifts','/account/subscriptions'],history:'Recent care requests'},
 caregiver:{title:'My care work',subtitle:'Manage professional verification, availability, offers and shifts.',primary:'/account/apply',focus:['/account/evidence','/account/availability','/account/bookings','/account/shifts'],history:'My verification applications'},
 dispatcher:{title:'Care operations',subtitle:'Coordinate matching, confirmed visits and support.',primary:'/account/staff?section=bookings',focus:['/account/booking-board','/account/shifts','/account/staff?section=support']},
 reviewer:{title:'Verification desk',subtitle:'Review caregiver eligibility, documents and credentials.',primary:'/account/staff?section=verification',focus:['/account/evidence']},
 admin:{title:'Operations management',subtitle:'Manage bookings, quality, rates and commercial operations.',primary:'/account/booking-board',focus:['/account/staff?section=verification','/account/pricing','/account/subscriptions','/account/refunds']},
 super_admin:{title:'Platform command centre',subtitle:'Oversee people, operations, compliance and reliability.',primary:'/account/governance',focus:['/account/access-review','/account/booking-board','/account/monitoring','/account/staff?section=verification']}
};
const descriptions={
 '/account/new-request':'Choose a service, saved address and preferred shift.',
 '/account/requests':'Track requests from matching to completion.',
 '/account/bookings':'Review offers and acceptance status.',
 '/account/shifts':'Attendance, scheduled visits and replacements.',
 '/account/plans':'Request a reviewed plan quote.',
 '/account/subscriptions':'Review recurring care and renewal decisions.',
 '/account/addresses':'Add or remove saved service addresses and adult contact details.',
 '/account/finance':'View recorded payments or earnings, not estimates.',
 '/account/refunds':'Review refund requests and decisions.',
 '/account/feedback':'Raise a concern or review completed care.',
 '/account/apply':'Manage service-specific professional eligibility.',
 '/account/evidence':'Secure documents and credential review.',
 '/account/availability':'Set service area and future working times.',
 '/account/staff?section=verification':'Review eligible applications and evidence.',
 '/account/staff?section=bookings':'Allocate caregivers and manage active bookings.',
 '/account/staff?section=support':'Review support and safety concerns.',
 '/account/booking-board':'Inspect full lifecycle, acceptance and expired offers.',
 '/account/pricing':'Manage approved local rate cards.',
 '/account/access-review':'Approve or reject account access.',
 '/account/governance':'Manage verified staff and role access.',
 '/account/monitoring':'Review independent reliability incidents.',
 '/account/notifications':'Read account and care updates.',
 '/help':'Account access, booking, safety and cancellation guidance.'
};
export const roleName={family:'Family',caregiver:'Care professional',dispatcher:'Booking coordinator',reviewer:'Verification reviewer',admin:'Admin',super_admin:'Super admin'};
export function dashboardConfig(role){
 if(!Object.hasOwn(configs,role))return null;
 const c=configs[role],links=workspaceLinks(role).filter(x=>x.href!=='/account').map(x=>({...x,description:descriptions[x.href]??'Open this workspace.'}));
 return {...c,history:c.history??null,roleLabel:roleName[role],primary:links.find(x=>x.href===c.primary),focus:c.focus.map(h=>links.find(x=>x.href===h)).filter(Boolean),links};
}
export function metricState(enabled,result){
 if(!enabled)return {value:null,state:'disabled'};
 if(!result||result.error||!Number.isSafeInteger(result.count)||result.count<0)return {value:null,state:'unavailable'};
 return {value:result.count,state:'ready'};
}
export function offerActionCount(rows,now=Date.now()){
 return rows.filter(o=>o.lifecycle_status==='proposal'&&o.status==='offered'&&!o.accepted&&Date.parse(o.expires_at)>now).length;
}
