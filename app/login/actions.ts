'use server';
import {redirect} from 'next/navigation';
import {cookies} from 'next/headers';
import {careClient} from '../../lib/auth/server';
import {safeCareDestination,continuePath} from '../../lib/care-continuation.mjs';
import {emailInput} from '../../lib/auth/input.mjs';
import {isTransientAuth} from '../../lib/resilience.mjs';
export async function login(f:FormData){
 const next=safeCareDestination(f.get('next'));const c=await careClient();if(!c)redirect(continuePath('/login',next,'disabled'));
 const email=emailInput(f.get('email')),password=f.get('password');
 if(!email||typeof password!=='string'||password.length<1||password.length>128)redirect(continuePath('/login',next,'invalid'));
 const {error}=await c.auth.signInWithPassword({email,password});
 if(error)redirect(continuePath('/login',next,error.code==='email_not_confirmed'?'verify_email':error.status===429?'rate_limited':isTransientAuth(error)?'later':'invalid'));
 redirect(continuePath('/auth/access',next));
}
export async function logout(){
 const c=await careClient();
 if(c){const {error}=await c.auth.signOut({scope:'local'});if(error)redirect('/login?status=logout_failed');}
 redirect('/login');
}

export async function googleLogin(f:FormData){
 const next=safeCareDestination(f.get('next'));
 if(process.env.CARE_GOOGLE_AUTH_ENABLED!=='true'||process.env.CARE_REGISTRATION_ENABLED!=='true')redirect(continuePath('/login',next,'google_unavailable'));
 const c=await careClient();if(!c)redirect(continuePath('/login',next,'google_unavailable'));
 const callback=new URL('/auth/google/callback','https://smart-care-os.vercel.app');
 const jar=await cookies();
 jar.set('daykin-google-next',next??'',{httpOnly:true,secure:true,sameSite:'lax',path:'/',maxAge:600});
 const {data,error}=await c.auth.signInWithOAuth({provider:'google',options:{redirectTo:callback.href,skipBrowserRedirect:true}});
 if(error||!data.url){jar.delete('daykin-google-next');redirect(continuePath('/login',next,'google_unavailable'));}
 redirect(data.url);
}
