'use server';
import {redirect} from 'next/navigation';
import {currentAccount} from '../../../lib/auth/server';
export async function reviewAccess(f:FormData){
 const a=await currentAccount();if(!a||a.profile.role!=='super_admin')redirect('/account');
 if(process.env.CARE_STAFF_OPERATIONS_ENABLED!=='true')redirect('/account');
 const {data,error}=await a.client.auth.mfa.getAuthenticatorAssuranceLevel();if(error||data?.currentLevel!=='aal2')redirect('/auth/mfa');
 const id=f.get('id'),decision=f.get('decision');
 if(typeof id!=='string'||! /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)||typeof decision!=='string'||!['approved','rejected'].includes(decision)||f.get('reviewed')!=='on')redirect('/account/access-review?status=invalid');
 const r=await a.client.rpc('care_review_account',{p_id:id,p_decision:decision});
 redirect('/account/access-review?status='+(r.error?'failed':'saved'));
}
