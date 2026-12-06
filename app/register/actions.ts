'use server';
import {redirect} from 'next/navigation';
import {careClient} from '../../lib/auth/server';
import {safeCareDestination,continuePath} from '../../lib/care-continuation.mjs';
import {emailInput,newPassword,brandedUrl,displayNameInput} from '../../lib/auth/input.mjs';
import {registrationIntent} from '../../lib/auth/journey.mjs';
import {isTransientAuth} from '../../lib/resilience.mjs';
export async function register(f:FormData){
 const next=safeCareDestination(f.get('next'));
 if(process.env.CARE_REGISTRATION_ENABLED!=='true')redirect(continuePath('/register',next,'disabled'));
 const c=await careClient();const callback=brandedUrl(process.env.CARE_APP_URL,'/auth/verify');
 if(!c||!callback)redirect(continuePath('/register',next,'disabled'));
 const email=emailInput(f.get('email')),password=newPassword(f.get('password'),f.get('confirmation'));
 const fullName=displayNameInput(f.get('full_name'));
 if(!fullName||!email||!password||f.get('adult')!=='on')redirect(continuePath('/register',next,'invalid'));
 const {data,error}=await c.auth.signUp({email,password,options:{emailRedirectTo:callback,data:{full_name:fullName,registration_intent:registrationIntent(next)}}});
 if(data.session){await c.auth.signOut({scope:'local'});redirect(continuePath('/register',next,'unavailable'));}
 if(error?.status===429)redirect(continuePath('/register',next,'rate_limited'));
 if(isTransientAuth(error))redirect(continuePath('/register',next,'unavailable'));
 if(error&&error.code!=='user_already_exists'&&error.code!=='email_exists')redirect(continuePath('/register',next,'invalid'));
 redirect(continuePath('/auth/verify',next,'sent'));
}
