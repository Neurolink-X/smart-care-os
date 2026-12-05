export function renewalEligible(status,verification,license,now=Date.now()){
 if(status!=='approved')return false;
 const a=Date.parse(verification),b=license?Date.parse(license):Infinity;
 return Number.isFinite(a)&&!Number.isNaN(b)&&Math.min(a,b)<=now+30*86400000;
}
export function reminderStage(days,monthly=false){
 if(!Number.isFinite(days))return null;
 if(monthly){if(days<0||days>7)return null;return days<=1?'1':'7';}
 if(days<=0)return 'expired';if(days<=1)return '1';if(days<=7)return '7';if(days<=30)return '30';return null;
}
export function enrollmentAllowed(factors){
 return Array.isArray(factors)&&!factors.some(f=>f.status==='verified')&&factors.length===0;
}
