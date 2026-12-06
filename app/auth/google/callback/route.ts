import {NextRequest,NextResponse} from 'next/server';
import {careClient} from '../../../../lib/auth/server';
import {safeCareDestination,continuePath} from '../../../../lib/care-continuation.mjs';
export const dynamic='force-dynamic';
export async function GET(request:NextRequest){
 const origin=!process.env.VERCEL&&['localhost','127.0.0.1'].includes(request.nextUrl.hostname)?request.nextUrl.origin:'https://smart-care-os.vercel.app';
 const next=safeCareDestination(request.nextUrl.searchParams.get('next'));
 const fail=()=>NextResponse.redirect(new URL(continuePath('/login',next,'google_unavailable'),origin));
 const code=request.nextUrl.searchParams.get('code');
 if(!code||code.length>2048||request.nextUrl.searchParams.has('error')||process.env.CARE_GOOGLE_AUTH_ENABLED!=='true'||process.env.CARE_REGISTRATION_ENABLED!=='true')return fail();
 const client=await careClient();if(!client)return fail();
 const result=await client.auth.exchangeCodeForSession(code);if(result.error)return fail();
 const {data:{user},error}=await client.auth.getUser();
 if(error||!user?.email_confirmed_at||user.is_anonymous){await client.auth.signOut({scope:'local'});return fail();}
 // The existing approved-role access page is authoritative. New users must request access; Google does not assign staff roles.
 return NextResponse.redirect(new URL(continuePath('/auth/access',next),origin));
}
