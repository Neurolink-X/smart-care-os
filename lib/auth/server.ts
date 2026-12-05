import 'server-only';
import {createServerClient} from '@supabase/ssr';
import {cookies} from 'next/headers';
import {careAuthConfig} from './config';
export async function careClient(){
  const config=careAuthConfig();
  if(!config)return null;
  const store=await cookies();
  return createServerClient(config.url,config.key,{cookies:{
    getAll:()=>store.getAll(),
    setAll:(items)=>{try{items.forEach(({name,value,options})=>store.set(name,value,options));}catch{/* Server Components cannot write cookies; proxy refreshes. */}}
  }});
}
export async function currentAccount(){
  const client=await careClient();
  if(!client)return null;
  const {data:{user},error}=await client.auth.getUser();
  if(error||!user||!user.email_confirmed_at||user.is_anonymous)return null;
  const {data:profile,error:profileError}=await client.from('care_accounts').select('id,role,active').eq('id',user.id).maybeSingle();
  if(profileError||!profile?.active)return null;
  return {client,user,profile};
}
