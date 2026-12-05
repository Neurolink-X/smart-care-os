import {moneyPaise} from './booking-input.mjs';
export const refundReasons=['cancelled_care','billing_error','service_issue','other'];
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function feedbackActions(role,status,category){
 if(role==='family')return status==='resolved'?['reopen']:[];
 if(!['dispatcher','admin','super_admin'].includes(role))return [];
 if(status==='submitted')return ['investigate'];
 if(status!=='reviewing'||category==='safety'&&role!=='super_admin'||category==='billing'&&role==='dispatcher')return [];
 return ['resolve'];
}
export function refundActions(role,status){
 if(role==='family'&&['requested','reviewed'].includes(status))return ['withdraw'];
 if(['admin','super_admin'].includes(role)&&status==='requested')return ['review'];
 if(role==='super_admin'&&status==='reviewed')return ['approve','reject'];
 return [];
}
export function decisionInput(raw,allowed){
 return raw&&typeof raw.id==='string'&&uuid.test(raw.id)&&allowed.includes(raw.action)&&raw.reviewed===true?{id:raw.id,action:raw.action}:null;
}
export function refundInput(raw){
 if(!raw||typeof raw.charge!=='string'||!uuid.test(raw.charge)||!refundReasons.includes(raw.reason))return null;
 const amount=moneyPaise(raw.amount);return amount===null?null:{charge:raw.charge,amount,reason:raw.reason};
}
