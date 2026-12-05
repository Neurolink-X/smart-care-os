import { validateRequest } from '../../../../lib/care.mjs';
const headers={'Cache-Control':'no-store'};
export async function POST(request:Request){
  if(!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) return Response.json({error:'Please check your request and try again.'},{status:415,headers});
  try{
    if(!request.body) return Response.json({error:'Please check your request and try again.'},{status:400,headers});
    const reader=request.body.getReader(); const decoder=new TextDecoder(); let total=0; let raw='';
    for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>4096){await reader.cancel();return Response.json({error:'Please check your request and try again.'},{status:413,headers});}raw+=decoder.decode(value,{stream:true});}
    raw+=decoder.decode();
    const result=validateRequest(JSON.parse(raw));
    if(!result.ok)return Response.json({error:result.error},{status:400,headers});
    return Response.json({status:'preview_only',message:'Care preferences checked. Bookings are not open yet.'},{headers});
  }catch{return Response.json({error:'Please check your request and try again.'},{status:400,headers});}
}
