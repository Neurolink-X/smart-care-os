'use server';
import {redirect} from 'next/navigation';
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
