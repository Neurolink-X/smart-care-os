'use server';
import {redirect} from 'next/navigation';
import {verifiedIdentity,ownProfile} from '../../../lib/auth/session';
import {staffRoles,otpInput} from '../../../lib/auth/input.mjs';
import {enrollmentAllowed} from '../../../lib/renewals.mjs';
type State={factorId?:string;secret?:string;error?:string};
async function staff(){
 const a=await verifiedIdentity();if(!a)redirect('/login');
 const p=await ownProfile(a);if(!p?.active||!staffRoles.includes(p.role))redirect('/auth/access');
 return a;
}
export async function beginEnrollment(_prev:State,f:FormData):Promise<State>{
 const a=await staff();
 if(process.env.CARE_MFA_ENROLLMENT_ENABLED!=='true')return {error:'Contact your authorized administrator for setup.'};
 const password=f.get('password');if(typeof password!=='string'||password.length<1||password.length>128||!a.user.email)return {error:'Enter your current password.'};
 const {data,error}=await a.client.auth.mfa.listFactors();if(error||!enrollmentAllowed(data?.all))return {error:'An authenticator already exists or setup is incomplete. Contact your administrator.'};
 const reauth=await a.client.auth.signInWithPassword({email:a.user.email,password});if(reauth.error||reauth.data.user?.id!==a.user.id)return {error:'Unable to verify your password.'};
 const factors=await a.client.auth.mfa.listFactors();if(factors.error||!enrollmentAllowed(factors.data?.all))return {error:'Authenticator setup unavailable.'};
 const r=await a.client.auth.mfa.enroll({factorType:'totp',friendlyName:'Smart Care staff'});
 if(r.error||!r.data?.totp?.secret)return {error:'Unable to start authenticator setup.'};
 return {factorId:r.data.id,secret:r.data.totp.secret};
}
export async function completeEnrollment(_prev:State,f:FormData):Promise<State>{
 const a=await staff();if(process.env.CARE_MFA_ENROLLMENT_ENABLED!=='true')return {error:'Setup is not open.'};
 const id=f.get('factorId'),code=otpInput(f.get('code'));
 if(typeof id!=='string'||!code)return {error:'Enter the current six-digit authenticator code.'};
 const {data,error}=await a.client.auth.mfa.listFactors();
 if(error||data.all.some(x=>x.status==='verified')||!data.all.some(x=>x.id===id&&x.factor_type==='totp'&&x.status==='unverified'))return {error:'Setup unavailable. Contact your administrator.'};
 const r=await a.client.auth.mfa.challengeAndVerify({factorId:id,code});
 if(r.error)return {error:'Code could not be verified. Try the next code.'};
 redirect('/account');
}
