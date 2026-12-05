const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function monthlyQuoteInput(raw){
 if(!raw||typeof raw.request!=='string'||!uuid.test(raw.request)||typeof raw.start!=='string'||!/^\d{4}-\d{2}-01$/.test(raw.start)||!['day','night'].includes(raw.shift)||raw.reviewed!==true)return null;
 const minutes=Number(raw.minutes),days=Number(raw.days),hour=Number(raw.hour);
 if(!Number.isInteger(minutes)||minutes<60||minutes>720||!Number.isInteger(days)||days<1||days>26||!Number.isInteger(hour)||hour<0||hour>23)return null;
 return {request:raw.request,start:raw.start,shift:raw.shift,minutes,days,hour};
}
export function monthlyActionInput(raw){
 return raw&&typeof raw.id==='string'&&uuid.test(raw.id)&&['accept','decline','renew','activate','end','cancel_future'].includes(raw.action)&&raw.reviewed===true?{id:raw.id,action:raw.action}:null;
}
