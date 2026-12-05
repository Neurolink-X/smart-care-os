'use server';
import {redirect} from 'next/navigation';
import {verifiedIdentity,ownProfile} from '../../../lib/auth/session';
import {staffRoles,otpInput} from '../../../lib/auth/input.mjs';
async function staff(){
 const a=await verifiedIdentity();if(!a)redirect('/login');
 const p=await ownProfile(a);if(!p?.active||!staffRoles.includes(p.role))redirect('/auth/access');
 return a;
}
export async function verifyFactor(f:FormData){
 const a=await staff(),id=f.get('factorId'),code=otpInput(f.get('code'));
 if(typeof id!=='string'||!code)redirect('/auth/mfa?status=invalid');
 const {data,error}=await a.client.auth.mfa.listFactors();
 if(error||!data.totp.some(x=>x.id===id&&x.status==='verified'))redirect('/auth/mfa?status=invalid');
 const result=await a.client.auth.mfa.challengeAndVerify({factorId:id,code});
 redirect(result.error?'/auth/mfa?status=invalid':'/account');
}
