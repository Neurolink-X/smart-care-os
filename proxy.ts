import {NextResponse,type NextRequest} from 'next/server';
import {createServerClient} from '@supabase/ssr';
import {boundedFetch,isTransientAuth,safeEvent} from './lib/resilience.mjs';
import {careAuthConfig} from './lib/auth/config';
export async function proxy(request:NextRequest){
  const config=careAuthConfig();
  let response=NextResponse.next({request});
  response.headers.set('Cache-Control','private, no-store');
  if(!config)return response;
  if(request.nextUrl.pathname==='/find-care'&&!request.cookies.getAll().some(c=>/^sb-.*-auth-token(?:\.\d+)?$/.test(c.name)))return response;
  const client=createServerClient(config.url,config.key,{global:{fetch:(input,init)=>boundedFetch(input,init??{},8000)},cookies:{
    getAll:()=>request.cookies.getAll(),
    setAll:(items)=>{items.forEach(({name,value})=>request.cookies.set(name,value));response=NextResponse.next({request});items.forEach(({name,value,options})=>response.cookies.set(name,value,options));}
  }});
  try{
    const {error}=await client.auth.getUser();
    if(isTransientAuth(error))throw new Error('Auth unavailable');
  }catch{
    console.error(JSON.stringify(safeEvent('auth_refresh_failed','proxy')));
    // Discard outgoing refresh cookies on failure; account reads still verify auth server-side.
    response=NextResponse.next();
  }
  response.headers.set('Cache-Control','private, no-store');
  return response;
}
export const config={matcher:['/find-care','/account/:path*','/login','/register','/forgot-password','/auth/:path*']};
