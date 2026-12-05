const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function monthlyQuoteInput(raw){
 if(!raw||typeof raw.request!=='string'||!uuid.test(raw.request)||typeof raw.start!=='string'||!/^\d{4}-\d{2}-01$/.test(raw.start)||!['day','night'].includes(raw.shift)||raw.reviewed!==true)return null;
 const minutes=Number(raw.minutes),days=Number(raw.days),hour=Number(raw.hour);
 if(!Number.isInteger(minutes)||minutes<60||minutes>720||!Number.isInteger(days)||days<1||days>26||!Number.isInteger(hour)||hour<0||hour>23)return null;
 const start=new Date(raw.start+'T00:00:00Z');if(!Number.isFinite(start.getTime())||start.toISOString().slice(0,10)!==raw.start)return null;
 const month=start.getUTCMonth();let possible=0;for(const d=new Date(start);d.getUTCMonth()===month;d.setUTCDate(d.getUTCDate()+1)){if(d.getUTCDay()!==0)possible++;}
 if(days>possible||(raw.shift==='day'&&(hour<6||hour>17))||(raw.shift==='night'&&hour>=6&&hour<=17))return null;
 return {request:raw.request,start:raw.start,shift:raw.shift,minutes,days,hour};
}
export function monthlyActionInput(raw){
 return raw&&typeof raw.id==='string'&&uuid.test(raw.id)&&['accept','decline','renew','activate','end','cancel_future'].includes(raw.action)&&raw.reviewed===true?{id:raw.id,action:raw.action}:null;
}
