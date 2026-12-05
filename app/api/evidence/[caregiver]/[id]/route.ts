import {currentAccount} from '../../../../../lib/auth/server';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex','Content-Security-Policy':"default-src 'none'; sandbox"};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function GET(_request:Request,{params}:{params:Promise<{caregiver:string,id:string}>}){
 const missing=()=>new Response(null,{status:404,headers});
 if(process.env.CARE_EVIDENCE_ENABLED!=='true')return missing();
 const a=await currentAccount();if(!a||!['reviewer','admin','super_admin'].includes(a.profile.role))return missing();
 const {data:mfa,error}=await a.client.auth.mfa.getAuthenticatorAssuranceLevel();if(error||mfa?.currentLevel!=='aal2')return missing();
 const {caregiver,id}=await params;if(!uuid.test(caregiver)||!uuid.test(id))return missing();
 const result=await a.client.storage.from('care-evidence').download(caregiver+'/'+id);if(result.error||!result.data)return missing();
 return new Response(result.data,{headers:{...headers,'Content-Type':'application/octet-stream','Content-Disposition':'attachment; filename="verification-document"'}});
}
