import 'server-only';
import {careClient} from './server';
import {isTransientAuth} from '../resilience.mjs';
export async function verifiedIdentity(){
 const client=await careClient();if(!client)return null;
 const {data:{user},error}=await client.auth.getUser();
 if(isTransientAuth(error))throw Error('Account temporarily unavailable');
 if(error||!user||!user.email_confirmed_at||user.is_anonymous)return null;
 return {client,user};
}
export async function ownProfile(identity:NonNullable<Awaited<ReturnType<typeof verifiedIdentity>>>){
 const {data,error}=await identity.client.from('care_accounts').select('id,role,active,approval_status').eq('id',identity.user.id).maybeSingle();
 if(error)throw Error('Account temporarily unavailable');
 return data;
}
