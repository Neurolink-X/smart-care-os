'use server';
import {redirect} from 'next/navigation';
import {careClient} from '../../lib/auth/server';
import {emailInput,newPassword,brandedUrl} from '../../lib/auth/input.mjs';
import {isTransientAuth} from '../../lib/resilience.mjs';
export async function register(f:FormData){
 if(process.env.CARE_REGISTRATION_ENABLED!=='true')redirect('/register?status=disabled');
 const c=await careClient();const callback=brandedUrl(process.env.CARE_APP_URL,'/auth/verify');
 if(!c||!callback)redirect('/register?status=disabled');
 const email=emailInput(f.get('email')),password=newPassword(f.get('password'),f.get('confirmation'));
 if(!email||!password||f.get('adult')!=='on')redirect('/register?status=invalid');
 const {data,error}=await c.auth.signUp({email,password,options:{emailRedirectTo:callback}});
 if(data.session){await c.auth.signOut({scope:'local'});redirect('/register?status=unavailable');}
 if(isTransientAuth(error))redirect('/register?status=unavailable');
 redirect('/auth/verify?status=sent');
}
