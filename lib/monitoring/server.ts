import 'server-only';
import {createClient} from '@supabase/supabase-js';
import {boundedFetch,safeEvent} from '../resilience.mjs';
import {createBreaker,CircuitOpenError} from '../circuit-breaker.mjs';
const breaker=createBreaker();
const monitorBreaker=createBreaker();
function client(){
 const url=process.env.CARE_MONITOR_URL,key=process.env.CARE_MONITOR_SECRET;
 if(!url||!key)return null;
 try{if(new URL(url).protocol!=='https:'||new URL(url).origin===new URL(process.env.NEXT_PUBLIC_SUPABASE_URL||'https://unconfigured.invalid').origin)return null;}catch{return null;}
 // Only an isolated monitoring project, never the clinical/customer database.
 return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:{fetch:(input,init)=>boundedFetch(input,init??{},2500)}});
}
export async function recordIncident(event:string,category:string){
 const payload=safeEvent(event,category);
 console.error(JSON.stringify(payload));
 try{const c=client();if(!c)return;await monitorBreaker.run(async()=>{const r=await c.rpc('record_ops_event',{p_event:payload.event,p_category:payload.category});if(r.error)throw Error('Monitoring unavailable');});}
 catch{/* Restricted runtime logs above remain available if monitoring storage fails. */}
}
export async function dependencyFetch(input:RequestInfo|URL,init?:RequestInit){
 const method=(init?.method??(input instanceof Request?input.method:'GET')).toUpperCase();
 try{const response=await breaker.run(()=>boundedFetch(input,init??{},8000),(r:Response)=>r.status===429||r.status>=500,method==='GET'||method==='HEAD');if(response.status===429||response.status>=500)await recordIncident('account_lookup_failed','database');return response;}
 catch(e){if(!(e instanceof CircuitOpenError))await recordIncident('account_lookup_failed','database');throw e;}
}
export async function monitorRead(){
 const c=client();if(!c)return {configured:false,incidents:[],error:false};
 const r=await c.from('ops_incidents').select('id,event,category,status,occurrences,first_seen,last_seen,updated_at').order('last_seen',{ascending:false}).limit(100);
 return {configured:true,incidents:r.data??[],error:!!r.error};
}
export async function monitorTransition(id:string,action:string,actor:string){
 const c=client();if(!c)return false;
 const r=await c.rpc('transition_ops_incident',{p_id:id,p_action:action,p_actor:actor});
 return !r.error&&r.data===true;
}
