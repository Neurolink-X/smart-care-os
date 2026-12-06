'use server';
import {redirect} from 'next/navigation';
import {careClient} from '../../lib/auth/server';
import {verifiedIdentity,ownProfile} from '../../lib/auth/session';
import {safeCareDestination,continuePath} from '../../lib/care-continuation.mjs';
import {emailInput,newPassword,otpInput,requestedRole,brandedUrl,displayNameInput} from '../../lib/auth/input.mjs';
import {isTransientAuth} from '../../lib/resilience.mjs';
export async function resendConfirmation(f:FormData){
 const next=safeCareDestination(f.get('next'));
 const email=emailInput(f.get('email'));const url=brandedUrl(process.env.CARE_APP_URL,'/auth/verify');
 const c=await careClient();if(!c||!url||process.env.CARE_REGISTRATION_ENABLED!=='true')redirect(continuePath('/auth/verify',next,'disabled'));
 if(!email)redirect(continuePath('/auth/verify',next,'invalid'));
 const {error}=await c.auth.resend({type:'signup',email,options:{emailRedirectTo:url}});
 redirect(continuePath('/auth/verify',next,isTransientAuth(error)?'later':'sent'));
}
export async function verifyEmail(f:FormData){
 const next=safeCareDestination(f.get('next'));
 const email=emailInput(f.get('email')),token=otpInput(f.get('code'));const c=await careClient();
 if(!c||process.env.CARE_REGISTRATION_ENABLED!=='true')redirect(continuePath('/auth/verify',next,'disabled'));
 if(!email||!token)redirect(continuePath('/auth/verify',next,'invalid'));
 const {error}=await c.auth.verifyOtp({email,token,type:'signup'});
 if(error)redirect(continuePath('/auth/verify',next,isTransientAuth(error)?'later':'invalid'));
 redirect(continuePath('/auth/access',next));
}
export async function sendReset(f:FormData){
 const next=safeCareDestination(f.get('next'));
 const email=emailInput(f.get('email')),url=brandedUrl(process.env.CARE_APP_URL,'/auth/reset');const c=await careClient();
 if(!c||!url||process.env.CARE_PASSWORD_RECOVERY_ENABLED!=='true')redirect(continuePath('/forgot-password',next,'disabled'));
 if(!email)redirect(continuePath('/forgot-password',next,'invalid'));
 const {error}=await c.auth.resetPasswordForEmail(email,{redirectTo:url});
 redirect(continuePath('/forgot-password',next,isTransientAuth(error)?'later':'sent'));
}
export async function resetPassword(f:FormData){
 const next=safeCareDestination(f.get('next'));
 const email=emailInput(f.get('email')),token=otpInput(f.get('code')),password=newPassword(f.get('password'),f.get('confirmation'));const c=await careClient();
 if(!c||process.env.CARE_PASSWORD_RECOVERY_ENABLED!=='true')redirect(continuePath('/auth/reset',next,'disabled'));
 if(!email||!token||!password)redirect(continuePath('/auth/reset',next,'invalid'));
 const {error,data}=await c.auth.verifyOtp({email,token,type:'recovery'});
 if(error||!data.session)redirect(continuePath('/auth/reset',next,'invalid'));
 const updated=await c.auth.updateUser({password});
 if(updated.error){await c.auth.signOut({scope:'local'});redirect(continuePath('/forgot-password',next,'restart'));}
 // Global revocation prevents old refresh tokens from being used. Short-lived access tokens may persist until expiry.
 const signedOut=await c.auth.signOut({scope:'global'});
 if(signedOut.error){await c.auth.signOut({scope:'local'});redirect(continuePath('/login',next,'reset_review'));}
 redirect(continuePath('/login',next,'reset'));
}
export async function requestAccess(f:FormData){
 const next=safeCareDestination(f.get('next'));
 const a=await verifiedIdentity();if(!a)redirect(continuePath('/login',next));
 if(process.env.CARE_REGISTRATION_ENABLED!=='true')redirect(continuePath('/auth/access',next,'disabled'));
 const role=requestedRole(f.get('role'));const name=displayNameInput(f.get('full_name'));
 if(!role||!name||f.get('adult')!=='on')redirect(continuePath('/auth/access',next,'invalid'));
 const existing=await ownProfile(a);
 if(existing)redirect(continuePath('/auth/access',next,existing.role===role?'saved':'role_locked'));
 const updated=await a.client.auth.updateUser({data:{full_name:name}});
 if(updated.error)redirect(continuePath('/auth/access',next,'failed'));
 const {error}=await a.client.rpc('care_request_account',{p_role:role});
 if(error)redirect(continuePath('/auth/access',next,'failed'));
 const saved=await ownProfile(a);
 redirect(continuePath('/auth/access',next,saved?.role===role?'saved':saved?'role_locked':'failed'));
}
