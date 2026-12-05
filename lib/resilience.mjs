// No retries for state-changing requests. Preview is explicitly non-persistent.
export async function boundedFetch(input,init={},timeoutMs=6000,fetcher=fetch){
 const deadline=AbortSignal.timeout(timeoutMs);
 const inherited=init.signal??(input instanceof Request?input.signal:null);
 const signal=inherited?AbortSignal.any([inherited,deadline]):deadline;
 return fetcher(input,{...init,signal});
}
export function isTransientAuth(error){
 if(!error)return false;
 return error.name==='AuthRetryableFetchError'||error.name==='AbortError'||error.name==='TimeoutError'||error.status===0||error.status===408||error.status===429||Number(error.status)>=500;
}
export function safeEvent(event,category){
 const events=['auth_refresh_failed','account_lookup_failed','request_error'];
 const categories=['auth','database','server','route','action','proxy'];
 return {level:'error',event:events.includes(event)?event:'request_error',category:categories.includes(category)?category:'server',at:new Date().toISOString()};
}
