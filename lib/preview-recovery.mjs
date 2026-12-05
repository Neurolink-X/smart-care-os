import {validateRequest} from './care.mjs';
import {boundedFetch} from './resilience.mjs';
export const previewFallback='You can review your care preferences. Bookings are not open yet.';
export async function previewWithRecovery(input,fetcher=fetch,wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))){
 const checked=validateRequest(input);
 if(!checked.ok)return {kind:'invalid',message:checked.error||'Please check your preferences and try again.'};
 // This endpoint validates only; never use this helper for real bookings or payments.
 for(let attempt=0;attempt<2;attempt++){
  try{
   const response=await boundedFetch('/api/requests/preview',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)},3000,fetcher);
   if(response.ok){
    const data=await response.json();
    if(data.status==='preview_only')return {kind:'preview',message:'Care preferences checked. Bookings are not open yet.'};
    return {kind:'fallback',message:previewFallback};
   }
   if(![502,503,504].includes(response.status)){
    return {kind:'unavailable',message:response.status===429?'Please try again in a moment.':'Please check your preferences and try again.'};
   }
  }catch{/* Transient network or invalid response: preview has no side effects. */}
  if(attempt===0)await wait(200);
 }
 return {kind:'fallback',message:previewFallback};
}
