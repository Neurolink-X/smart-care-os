import {moneyPaise} from './booking-input.mjs';
const services=['baby-care','elder-care','home-nursing','recovery-care','physiotherapy'];
function bps(v,max){if(typeof v!=='string'||!/^\d{1,3}(\.\d{1,2})?$/.test(v))return null;const [w,f='']=v.split('.');const n=Number(w)*100+Number(f.padEnd(2,'0'));return n<=max?n:null;}
export function rateInput(raw){
 if(!raw||typeof raw.pin!=='string'||!/^[1-9][0-9]{5}$/.test(raw.pin)||!services.includes(raw.service)||!['day','night'].includes(raw.shift)||raw.approved!==true)return null;
 const hourly=moneyPaise(raw.hourly),minimum=moneyPaise(raw.minimum),overhead=bps(raw.overhead,10000),margin=bps(raw.margin,5000),tax=bps(raw.tax,3000);
 if(hourly===null||minimum===null||hourly>1000000||minimum>10000000||overhead===null||margin===null||tax===null)return null;
 return {pin:raw.pin,service:raw.service,shift:raw.shift,hourly,minimum,overhead,margin,tax};
}
// Reference calculation for UI preview and tests; database trigger is authoritative.
export function calculateQuote(rate,minutes){
 if(!rate||!Number.isInteger(minutes)||minutes<1||minutes>720)return null;
 const {hourly,minimum,overhead,margin,tax}=rate;
 if(![hourly,minimum,overhead,margin,tax].every(Number.isSafeInteger)||hourly<=0||hourly>1000000||minimum<=0||minimum>10000000||overhead<0||overhead>10000||margin<0||margin>5000||tax<0||tax>3000)return null;
 const pay=Math.max(minimum,Math.ceil(hourly*minutes/60));
 const cost=pay+Math.ceil(pay*overhead/10000);
 const subtotal=Math.ceil(cost*10000/(10000-margin));
 const taxAmount=Math.ceil(subtotal*tax/10000);
 return {pay,subtotal,tax:taxAmount,total:subtotal+taxAmount};
}
export function lifecycleInput(raw){
 return raw&&typeof raw.request==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(raw.request)&&['confirm','check_in','complete','cancel','incident'].includes(raw.action)&&raw.attested===true?{request:raw.request,action:raw.action}:null;
}
