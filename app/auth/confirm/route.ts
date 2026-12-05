import {NextResponse} from 'next/server';
import {careClient} from '../../../lib/auth/server';
export async function GET(request:Request){
 const url=new URL(request.url),code=url.searchParams.get('code');
 const base=process.env.CARE_APP_URL;
 let target:URL;
 try{const origin=new URL(base||'');if(origin.protocol!=='https:'||origin.username||origin.password)throw Error();target=new URL('/login',origin.origin);}catch{return new Response('Account activation unavailable',{status:503,headers:{'Cache-Control':'no-store'}});}
 const client=await careClient();
 if(client&&code&&code.length<2048){const {error}=await client.auth.exchangeCodeForSession(code);target.searchParams.set('status',error?'invalid':'pending_activation');}
 else target.searchParams.set('status','invalid');
 const response=NextResponse.redirect(target);response.headers.set('Cache-Control','no-store');return response;
}
