const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function moneyPaise(value){
 if(typeof value!=='string'||!/^\d{1,7}(\.\d{1,2})?$/.test(value))return null;
 const [whole,fraction='']=value.split('.');
 const n=Number(whole)*100+Number(fraction.padEnd(2,'0'));
 return Number.isSafeInteger(n)&&n>0&&n<=2147483647?n:null;
}
export function offerInput(raw){
 if(!raw||typeof raw.request!=='string'||!uuid.test(raw.request)||typeof raw.name!=='string'||typeof raw.scope!=='string')return null;
 const price=moneyPaise(raw.price),pay=moneyPaise(raw.pay),name=raw.name.trim(),scope=raw.scope.trim();
 if(price===null||pay===null||pay>price||name.length<2||name.length>80||scope.length<10||scope.length>500||raw.reviewed!==true)return null;
 return {request:raw.request,price,pay,name,scope};
}
export function responseInput(raw){
 return raw&&typeof raw.offer==='string'&&uuid.test(raw.offer)&&['accept','decline','cancel'].includes(raw.decision)?{offer:raw.offer,decision:raw.decision}:null;
}
