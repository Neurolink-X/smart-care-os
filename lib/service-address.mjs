export const addressLabels=['Home','Work','Other'];
export function validAddressId(value){return typeof value==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)?value:null;}
export function addressPayload(raw){
 const str=(v,min,max)=>typeof v==='string'&&v.trim().length>=min&&v.trim().length<=max&&!/[\u0000-\u001f\u007f]/.test(v)?v.trim():null;
 const label=addressLabels.includes(raw?.label)?raw.label:null;
 const phone=typeof raw?.phone==='string'?raw.phone.replace(/[\s-]/g,'').replace(/^\+91/,''):null;
 const name=str(raw?.name,2,80),line1=str(raw?.line1,3,160),locality=str(raw?.locality,2,100),landmark=str(raw?.landmark??'',0,100),city=str(raw?.city,2,80),state=str(raw?.state,2,80),pin=str(raw?.pin,6,6);
 if(!label||!name||!phone||!/^[6-9][0-9]{9}$/.test(phone)||!line1||!locality||landmark===null||!city||!state||!pin||!/^[1-9][0-9]{5}$/.test(pin))return null;
 return {p_label:label,p_name:name,p_phone:phone,p_line1:line1,p_locality:locality,p_landmark:landmark,p_city:city,p_state:state,p_pin:pin};
}
export function selectedAddress(rows,id){return validAddressId(id)&&Array.isArray(rows)?rows.find(x=>x.id===id)??null:null;}
