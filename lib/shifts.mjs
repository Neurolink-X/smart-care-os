const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const replacementReasons=['caregiver_unavailable','family_request','schedule_conflict','safety_concern'];
export function shiftInput(raw,kind){
 if(!raw||typeof raw.id!=='string'||!uuid.test(raw.id)||raw.reviewed!==true)return null;
 if(kind==='attendance'&&!['arrival','departure'].includes(raw.value))return null;
 if(kind==='replacement'&&!replacementReasons.includes(raw.value))return null;
 if(!['attendance','replacement','release'].includes(kind))return null;
 return {id:raw.id,value:raw.value};
}
export function shiftActions(row,staff,now=Date.now()){
 const start=Date.parse(row.starts_at),end=Date.parse(row.ends_at);
 if(!Number.isFinite(start)||!Number.isFinite(end))return [];
 if(staff)return row.lifecycle_status==='confirmed'&&row.replacement_status==='requested'&&now<start&&Number(row.arrival_count)===0?['release']:[];
 if(row.lifecycle_status==='confirmed'&&row.replacement_status!=='requested'){
  const a=[];if(now>=start-900000&&now<end&&!row.my_arrival)a.push('arrival');
  if(now<start&&Number(row.arrival_count)===0)a.push('replacement');return a;
 }
 if(row.lifecycle_status==='in_progress'&&now>=end&&now<=end+86400000&&!row.my_departure)return ['departure'];
 return [];
}
