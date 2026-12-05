import {timingSafeEqual} from 'node:crypto';
import {monitorRead} from '../../../../lib/monitoring/server';
export const dynamic='force-dynamic';
export const runtime='nodejs';
const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex'};
export async function GET(request:Request){
 const key=process.env.CARE_READINESS_SECRET;
 const got=request.headers.get('authorization')||'';
 const expected='Bearer '+key;
 if(!key||key.length<32||Buffer.byteLength(got)!==Buffer.byteLength(expected)||!timingSafeEqual(Buffer.from(got),Buffer.from(expected)))return new Response(null,{status:404,headers});
 try{const r=await monitorRead();const ok=r.configured&&!r.error;return Response.json({status:ok?'ok':'unavailable',scope:'monitoring'},{status:ok?200:503,headers});}
 catch{return Response.json({status:'unavailable',scope:'monitoring'},{status:503,headers});}
}
