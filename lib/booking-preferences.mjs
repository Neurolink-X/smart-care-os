export const careNeeds=Object.freeze({'baby-care':['routine','supervision','meal-support'],'elder-care':['daily-living','mobility','companionship','meal-support'],'home-nursing':['clinical-assessment'],'recovery-care':['daily-living','mobility'],'physiotherapy':['clinical-assessment']});
export const needLabels=Object.freeze({'routine':'Daily routine','supervision':'Supervision','meal-support':'Meal assistance','daily-living':'Daily living support','mobility':'Mobility assistance','companionship':'Companionship','clinical-assessment':'Professional assessment','general':'Discuss with care team'});
export function bookingNeed(service,value){return value==='general'||careNeeds[service]?.includes(value)?value:null;}
export function dailyPreference(raw,now=Date.now()){
 const need=bookingNeed(raw.service,raw.need);const date=raw.date,time=raw.time,hours=Number(raw.hours);
 if(!need||typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)||typeof time!=='string'||!/^([01]\d|2[0-3]):00$/.test(time)||![1,2,4,6,8,10,12].includes(hours))return null;
 const stamp=Date.parse(date+'T'+time+':00+05:30');
 if(!Number.isFinite(stamp)||new Date(stamp+19800000).toISOString().slice(0,10)!==date||stamp<=now||stamp>now+90*86400000)return null;
 const hour=Number(time.slice(0,2));
 return {start:new Date(stamp).toISOString(),end:new Date(stamp+hours*3600000).toISOString(),shift:hour>=6&&hour<18?'day':'night',need};
}
export function monthlyPreference(raw,now=Date.now()){
 const month=raw.month,hours=Number(raw.hours),hour=Number(raw.hour),days=Number(raw.days),need=bookingNeed(raw.service,raw.need);
 if(!need||typeof month!=='string'||!/^\d{4}-\d{2}-01$/.test(month)||![2,4,8].includes(hours)||!Number.isInteger(hour)||hour<6||hour>17||![12,24].includes(days))return null;
 const start=Date.parse(month+'T00:00:00+05:30');
 if(!Number.isFinite(start)||new Date(start+19800000).toISOString().slice(0,10)!==month||start<=now||start>now+90*86400000)return null;
 const first=new Date(month+'T00:00:00Z');let possible=0;for(const d=new Date(first);d.getUTCMonth()===first.getUTCMonth();d.setUTCDate(d.getUTCDate()+1))if(d.getUTCDay()!==0)possible++;
 if(days>possible)return null;
 return {month,hour,minutes:hours*60,days,need};
}
export function nextCareMonths(now=Date.now()){
 const local=new Date(now+19800000),result=[];
 for(let i=1;i<=3;i++){const date=new Date(Date.UTC(local.getUTCFullYear(),local.getUTCMonth()+i,1)).toISOString().slice(0,10);if(Date.parse(date+'T00:00:00+05:30')<=now+90*86400000)result.push(date);}
 return result;
}

export function dailyDateBounds(now=Date.now()){
 const local=new Date(now+19800000);return {today:local.toISOString().slice(0,10),tomorrow:new Date(local.getTime()+86400000).toISOString().slice(0,10),lastDay:new Date(local.getTime()+90*86400000).toISOString().slice(0,10)};
}
