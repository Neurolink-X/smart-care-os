'use server';
import {redirect} from 'next/navigation';
import {careClient} from '../../lib/auth/server';
import {verifiedIdentity} from '../../lib/auth/session';
import {emailInput,newPassword,otpInput,requestedRole,brandedUrl} from '../../lib/auth/input.mjs';
import {isTransientAuth} from '../../lib/resilience.mjs';
export async function resendConfirmation(f:FormData){
 const email=emailInput(f.get('email'));const url=brandedUrl(process.env.CARE_APP_URL,'/auth/verify');
 const c=await careClient();if(!c||!url||process.env.CARE_REGISTRATION_ENABLED!=='true')redirect('/auth/verify?status=disabled');
 if(!email)redirect('/auth/verify?status=invalid');
 const {error}=await c.auth.resend({type:'signup',email,options:{emailRedirectTo:url}});
 redirect('/auth/verify?status='+(isTransientAuth(error)?'later':'sent'));
}
export async function verifyEmail(f:FormData){
 const email=emailInput(f.get('email')),token=otpInput(f.get('code'));const c=await careClient();
 if(!c||process.env.CARE_REGISTRATION_ENABLED!=='true')redirect('/auth/verify?status=disabled');
 if(!email||!token)redirect('/auth/verify?status=invalid');
 const {error}=await c.auth.verifyOtp({email,token,type:'signup'});
 if(error)redirect('/auth/verify?status='+(isTransientAuth(error)?'later':'invalid'));
 redirect('/auth/access');
}
export async function sendReset(f:FormData){
 const email=emailInput(f.get('email')),url=brandedUrl(process.env.CARE_APP_URL,'/auth/reset');const c=await careClient();
 if(!c||!url||process.env.CARE_PASSWORD_RECOVERY_ENABLED!=='true')redirect('/forgot-password?status=disabled');
 if(!email)redirect('/forgot-password?status=invalid');
 const {error}=await c.auth.resetPasswordForEmail(email,{redirectTo:url});
 redirect('/forgot-password?status='+(isTransientAuth(error)?'later':'sent'));
}
export async function resetPassword(f:FormData){
 const email=emailInput(f.get('email')),token=otpInput(f.get('code')),password=newPassword(f.get('password'),f.get('confirmation'));const c=await careClient();
 if(!c||process.env.CARE_PASSWORD_RECOVERY_ENABLED!=='true')redirect('/auth/reset?status=disabled');
 if(!email||!token||!password)redirect('/auth/reset?status=invalid');
 const {error,data}=await c.auth.verifyOtp({email,token,type:'recovery'});
 if(error||!data.session)redirect('/auth/reset?status=invalid');
 const updated=await c.auth.updateUser({password});
 if(updated.error){await c.auth.signOut({scope:'local'});redirect('/forgot-password?status=restart');}
 // Global revocation prevents old refresh tokens from being used. Short-lived access tokens may persist until expiry.
 const signedOut=await c.auth.signOut({scope:'global'});
 if(signedOut.error){await c.auth.signOut({scope:'local'});redirect('/login?status=reset_review');}
 redirect('/login?status=reset');
}
export async function requestAccess(f:FormData){
 const a=await verifiedIdentity();if(!a)redirect('/login');
 if(process.env.CARE_REGISTRATION_ENABLED!=='true')redirect('/auth/access?status=disabled');
 const role=requestedRole(f.get('role'));
 if(!role||f.get('adult')!=='on')redirect('/auth/access?status=invalid');
 const {error}=await a.client.rpc('care_request_account',{p_role:role});
 redirect('/auth/access?status='+(error?'failed':'saved'));
}
