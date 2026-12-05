'use server';
import {redirect} from 'next/navigation';
import {currentAccount} from '../../../lib/auth/server';
import {monitorTransition} from '../../../lib/monitoring/server';
export async function transitionIncident(f:FormData){
 const a=await currentAccount();if(!a||a.profile.role!=='super_admin')redirect('/account');
 const {data,error}=await a.client.auth.mfa.getAuthenticatorAssuranceLevel();if(error||data?.currentLevel!=='aal2')redirect('/account');
 const id=f.get('id'),action=f.get('action');
 if(typeof id!=='string'||! /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)||typeof action!=='string'||!['acknowledge','investigate','mitigate','resolve','reopen'].includes(action)||f.get('verified')!=='on')redirect('/account/monitoring?status=invalid');
 const ok=await monitorTransition(id,action,a.user.id);
 redirect('/account/monitoring?status='+(ok?'saved':'failed'));
}
