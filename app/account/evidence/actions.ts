'use server';
import {redirect} from 'next/navigation';
import {currentAccount} from '../../../lib/auth/server';
import {validEvidence,MAX_EVIDENCE_BYTES,revocationReasons} from '../../../lib/evidence.mjs';
import {services} from '../../../lib/care.mjs';
const root='/account/evidence?status=';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
async function access(roles:string[]){
 const a=await currentAccount();if(!a||!roles.includes(a.profile.role))redirect('/account');
 if(process.env.CARE_EVIDENCE_ENABLED!=='true')redirect(root+'disabled');
 if(a.profile.role!=='caregiver'){const {data,error}=await a.client.auth.mfa.getAuthenticatorAssuranceLevel();if(error||data?.currentLevel!=='aal2')redirect('/auth/mfa');}
 return a;
}
export async function uploadEvidence(f:FormData){
 const a=await access(['caregiver']);const file=f.get('document'),service=f.get('service'),kind=f.get('kind');
 if(!(file instanceof File)||file.size>MAX_EVIDENCE_BYTES||typeof service!=='string'||typeof kind!=='string'||f.get('consent')!=='on')redirect(root+'invalid');
 const bytes=new Uint8Array(await file.arrayBuffer());
 if(!validEvidence(service,kind,file.type,bytes))redirect(root+'invalid');
 const reserved=await a.client.rpc('care_reserve_evidence',{p_service:service,p_kind:kind,p_mime:file.type});
 if(reserved.error||typeof reserved.data!=='string'||!uuid.test(reserved.data))redirect(root+'failed');
 const path=a.user.id+'/'+reserved.data;
 const uploaded=await a.client.storage.from('care-evidence').upload(path,bytes,{contentType:file.type,upsert:false});
 if(uploaded.error)redirect(root+'upload_pending');
 const result=await a.client.rpc('care_submit_evidence',{p_id:reserved.data});
 redirect(root+(result.error?'upload_pending':'saved'));
}
export async function reviewEvidence(f:FormData){
 const a=await access(['reviewer','admin','super_admin']);const id=f.get('id'),decision=f.get('decision');
 if(typeof id!=='string'||!uuid.test(id)||typeof decision!=='string'||!['accepted','rejected'].includes(decision)||f.get('reviewed')!=='on')redirect(root+'invalid');
 const r=await a.client.rpc('care_review_evidence',{p_id:id,p_decision:decision});redirect(root+(r.error?'failed':'saved'));
}
export async function revokeCredential(f:FormData){
 const a=await access(['super_admin']);const caregiver=f.get('caregiver'),service=f.get('service'),reason=f.get('reason');
 if(typeof caregiver!=='string'||!uuid.test(caregiver)||!services.some(s=>s.id===service)||typeof reason!=='string'||!revocationReasons.includes(reason)||f.get('reviewed')!=='on')redirect(root+'invalid');
 const r=await a.client.rpc('care_revoke_credential',{p_caregiver:caregiver,p_service:service,p_reason:reason});redirect(root+(r.error?'failed':'saved'));
}
export async function requeueReservation(f:FormData){
 const a=await access(['dispatcher','admin','super_admin']);const id=f.get('request');
 if(typeof id!=='string'||!uuid.test(id)||f.get('reviewed')!=='on')redirect('/account/staff?section=bookings&status=invalid');
 const r=await a.client.rpc('care_requeue_invalid_reservation',{p_request:id});redirect('/account/staff?section=bookings&status='+(r.error?'failed':'saved'));
}

export async function beginRenewal(f:FormData){
 const a=await access(['caregiver']);const service=f.get('service');if(typeof service!=='string'||!services.some(s=>s.id===service)||f.get('reviewed')!=='on')redirect(root+'invalid');
 const r=await a.client.rpc('care_begin_credential_renewal',{p_service:service});redirect(root+(r.error?'renewal_blocked':'saved'));
}
