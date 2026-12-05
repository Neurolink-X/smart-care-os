import {NextResponse,type NextRequest} from 'next/server';
import {createServerClient} from '@supabase/ssr';
import {careAuthConfig} from './lib/auth/config';
export async function proxy(request:NextRequest){
  const config=careAuthConfig();
  let response=NextResponse.next({request});
  if(!config)return response;
  const client=createServerClient(config.url,config.key,{cookies:{
    getAll:()=>request.cookies.getAll(),
    setAll:(items)=>{items.forEach(({name,value})=>request.cookies.set(name,value));response=NextResponse.next({request});items.forEach(({name,value,options})=>response.cookies.set(name,value,options));}
  }});
  await client.auth.getUser();
  response.headers.set('Cache-Control','private, no-store');
  return response;
}
export const config={matcher:['/account/:path*','/login','/register','/auth/:path*']};
