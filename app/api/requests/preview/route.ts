import { validateRequest } from '../../../../lib/care.mjs';
const headers={'Cache-Control':'no-store'};
export async function POST(request:Request){
  if(!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) return Response.json({error:'JSON required'},{status:415,headers});
  try{
    if(!request.body) return Response.json({error:'Missing request body'},{status:400,headers});
    const reader=request.body.getReader(); const decoder=new TextDecoder(); let total=0; let raw='';
    for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>4096){await reader.cancel();return Response.json({error:'Request too large'},{status:413,headers});}raw+=decoder.decode(value,{stream:true});}
    raw+=decoder.decode();
    const result=validateRequest(JSON.parse(raw));
    if(!result.ok)return Response.json({error:result.error},{status:400,headers});
    return Response.json({status:'preview_only',message:'Your request format is valid. Availability has not been checked and no booking has been created.'},{headers});
  }catch{return Response.json({error:'Invalid request'},{status:400,headers});}
}
