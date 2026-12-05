import 'server-only';
import {createServerClient} from '@supabase/ssr';
import {cookies} from 'next/headers';
import {boundedFetch,isTransientAuth,safeEvent} from '../resilience.mjs';
import {careAuthConfig} from './config';
export async function careClient(){
  const config=careAuthConfig();
  if(!config)return null;
  const store=await cookies();
  return createServerClient(config.url,config.key,{global:{fetch:(input,init)=>boundedFetch(input,init??{},8000)},cookies:{
    getAll:()=>store.getAll(),
    setAll:(items)=>{try{items.forEach(({name,value,options})=>store.set(name,value,options));}catch{/* Server Components cannot write cookies; proxy refreshes. */}}
  }});
}
export async function currentAccount(){
  const client=await careClient();
  if(!client)return null;
  const {data:{user},error}=await client.auth.getUser();
  if(isTransientAuth(error)){console.error(JSON.stringify(safeEvent('account_lookup_failed','auth')));throw new Error('Account temporarily unavailable');}
  if(error||!user||!user.email_confirmed_at||user.is_anonymous)return null;
  const {data:profile,error:profileError}=await client.from('care_accounts').select('id,role,active').eq('id',user.id).maybeSingle();
  if(profileError){console.error(JSON.stringify(safeEvent('account_lookup_failed','database')));throw new Error('Account temporarily unavailable');}
  if(!profile?.active)return null;
  return {client,user,profile};
}
