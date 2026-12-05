import 'server-only';
import {currentAccount} from './auth/server';
import {visibleProfessionalOffers,offerBucket} from './professional.mjs';
import {metricState} from './workspace-dashboard.mjs';
type Account=NonNullable<Awaited<ReturnType<typeof currentAccount>>>;
type Result={count:number|null;error:unknown};
type Metric={label:string;href:string;detail:string;value:number|null;state:string};
type Recent={key:string;service:string;status:string;created:string};
type ReadResult={data:unknown[]|null;error:unknown};
const on=(key:string)=>process.env[key]==='true';
const openRequests=['requested','screening','awaiting_confirmation','confirmed','in_progress','incident_review'];
const pending=['pending','under_review'];
export async function loadWorkspaceDashboard(a:Account,category:string|null=null){
 const {client,user,profile}=a,role=profile.role;
 type Category={service_id:string;status:string;verification_expires_at:string|null;license_expires_at:string|null;created_at:string};
 const categoryJob=profile.role==='caregiver'?Promise.resolve(client.from('caregiver_applications').select('service_id,status,verification_expires_at,license_expires_at,created_at').eq('caregiver_id',user.id).order('service_id')).catch(()=>null):Promise.resolve(null);
 const jobs:Promise<Metric>[]=[];
 const add=(label:string,href:string,detail:string,enabled:boolean,read:()=>PromiseLike<Result>)=>{
  jobs.push((async()=>{let result:Result|null=null;if(enabled){try{result=await read()}catch{result=null}}return {label,href,detail,...metricState(enabled,result)}})());
 };
 const ownNotice=()=>client.from('care_notifications').select('id',{count:'exact',head:true}).is('read_at',null);
 const staff=on('CARE_STAFF_OPERATIONS_ENABLED');
 const booking=on('CARE_BOOKING_OFFERS_ENABLED');
 const canDispatch=['dispatcher','admin','super_admin'].includes(role);
 const canReview=['reviewer','admin','super_admin'].includes(role);
 const canCommerce=['admin','super_admin'].includes(role);
 const requestCount=(statuses:string[])=>client.from('care_requests').select('id',{count:'exact',head:true}).eq('family_id',user.id).in('status',statuses);
 if(role==='family'){
  add('Open requests','/account/requests','Matching, review and ongoing care',true,()=>requestCount(openRequests));
  add('Confirmed visits','/account/shifts','Confirmed care requests',true,()=>requestCount(['confirmed']));
  add('Completed care','/account/requests?state=completed','Completed requests',true,()=>requestCount(['completed']));
  add('Plan requests','/account/plans','Requested or quoted',true,()=>client.from('care_plan_requests').select('id',{count:'exact',head:true}).eq('family_id',user.id).in('status',['requested','quoted']));
 }
 if(role==='caregiver'){
  const scoped=async()=>{const r=await categoryJob;return r&&!r.error&&Array.isArray(r.data)?(r.data as Category[]).filter(x=>!category||x.service_id===category):null;};
  const tally=async(predicate:(x:Category)=>boolean)=>{const rows=await scoped();return {count:rows?rows.filter(predicate).length:null,error:rows?null:'Unavailable'};};
  type Offer={service_id:string;lifecycle_status:string;status:string;accepted:boolean;expires_at:string};
  const offers=booking?Promise.resolve(client.rpc('care_priced_offers')).catch(()=>null):Promise.resolve(null);
  const offerTally=async(predicate:(x:Offer)=>boolean)=>{const r=await offers;return {count:r&&!r.error&&Array.isArray(r.data)?visibleProfessionalOffers(r.data,category).filter(predicate).length:null,error:r?.error??(!r?'Unavailable':null)};};
  const offerHref=(state:string)=>'/account/bookings?'+new URLSearchParams({state,...(category?{service:category}:{})});
  add('Applications under review','/account/apply','Pending professional verification',true,()=>tally(x=>pending.includes(x.status)));
  add('Currently verified categories','/account/apply','Category credentials and clinical expiry checked; allocation separately verified',true,()=>tally(x=>x.status==='approved'&&Date.parse(x.verification_expires_at??'')>Date.now()&&(!['home-nursing','physiotherapy'].includes(x.service_id)||Date.parse(x.license_expires_at??'')>Date.now())));
  add('Upcoming availability','/account/availability','Account-wide availability windows',true,()=>client.from('care_availability').select('id',{count:'exact',head:true}).eq('caregiver_id',user.id).gte('ends_at',new Date().toISOString()));
  add('New offers',offerHref('new'),'Among latest 50 offers',booking,()=>offerTally(x=>offerBucket(x)==='new'));
  add('Accepted offers',offerHref('accepted'),'Awaiting final confirmation; latest 50',booking,()=>offerTally(x=>offerBucket(x)==='accepted'));
  add('Confirmed shifts',offerHref('confirmed'),'Among latest 50 offers',booking,()=>offerTally(x=>offerBucket(x)==='confirmed'));
  add('Care in progress',offerHref('in_progress'),'Among latest 50 offers',booking,()=>offerTally(x=>offerBucket(x)==='in_progress'));
  add('Expired offers',offerHref('expired'),'Among latest 50 offers',booking,()=>offerTally(x=>offerBucket(x)==='expired'));
  add('Earnings records','/account/finance','Account-wide financial records; not settled earnings',true,()=>client.from('care_finance_entries').select('id',{count:'exact',head:true}).eq('entry_kind','earning'));
  add('Completed care',offerHref('completed'),'Among latest 50 offers',booking,()=>offerTally(x=>offerBucket(x)==='completed'));
  add('Declined offers',offerHref('declined'),'Among latest 50 offers; may include customer declines',booking,()=>offerTally(x=>offerBucket(x)==='declined'));
 }
 if(canReview)add('Verification queue','/account/staff?section=verification','Pending or under review',staff,()=>client.from('caregiver_applications').select('service_id',{count:'exact',head:true}).in('status',pending));
 if(canDispatch){
  add('Matching required','/account/staff?section=bookings','Requested or screening',staff,()=>client.from('care_requests').select('id',{count:'exact',head:true}).in('status',['requested','screening']));
  add('Awaiting confirmation','/account/booking-board?state=awaiting_confirmation','Reservations and offers',staff&&on('CARE_GOVERNANCE_ENABLED'),()=>client.from('care_requests').select('id',{count:'exact',head:true}).eq('status','awaiting_confirmation'));
  add('Active care','/account/shifts','Confirmed and in progress',staff,()=>client.from('care_requests').select('id',{count:'exact',head:true}).in('status',['confirmed','in_progress']));
  add('Incident review','/account/booking-board?state=incident_review','Requires responsible staff review',staff&&on('CARE_GOVERNANCE_ENABLED'),()=>client.from('care_requests').select('id',{count:'exact',head:true}).eq('status','incident_review'));
  add('Support queue','/account/staff?section=support','Submitted or reviewing',staff,()=>client.from('care_feedback').select('id',{count:'exact',head:true}).in('status',['submitted','reviewing']));
 }
 if(canCommerce)add('Monthly quote requests','/account/subscriptions','Requested or quoted monthly plans',on('CARE_SUBSCRIPTIONS_ENABLED')&&staff,()=>client.from('care_plan_requests').select('id',{count:'exact',head:true}).in('plan_id',['baby-month','elder-month','recovery-month']).in('status',['requested','quoted']));
 if(role==='super_admin'){
  const summary=staff&&on('CARE_GOVERNANCE_ENABLED')?client.rpc('care_command_counts'):null;
  const shared=summary?Promise.resolve(summary).catch(()=>null):Promise.resolve(null);
  const total=async(kind:string,category?:string)=>{const r=await shared;if(!r||r.error||!Array.isArray(r.data))return {count:null,error:r?.error??'Unavailable'};const rows=r.data as {kind:string;category:string;total:number|string}[];return {count:rows.filter(x=>x.kind===kind&&(!category||x.category===category)).reduce((n,x)=>n+Number(x.total),0),error:null};};
  const ready=staff&&on('CARE_GOVERNANCE_ENABLED');
  add('All users','/account/governance','Every registered platform account',ready,()=>total('role'));
  add('All care orders','/account/booking-board','All services and lifecycle stages',ready,()=>total('service'));
  for(const [id,label] of [['baby-care','Baby care'],['elder-care','Elder care'],['home-nursing','Home nursing'],['recovery-care','Recovery care'],['physiotherapy','Physiotherapy']])add(label+' orders','/account/booking-board?service='+id,'All order stages',ready,()=>total('service',id));
  for(const [id,label] of [['family','Customers'],['caregiver','Care professionals']])add(label,'/account/governance?role='+id,'All access statuses',ready,()=>total('role',id));
 }
 if(role==='super_admin')add('Pending access approvals','/account/access-review','Up to 100 pending accounts returned by existing RPC',staff,async()=>{const r=await client.rpc('care_pending_accounts');return {count:r.error||!Array.isArray(r.data)?null:r.data.length,error:r.error}});
 add('Unread notifications','/account/notifications','Account updates',true,ownNotice);
 let recent:Recent[]=[];let recentError=false;
 const recentJob=(async()=>{
  try{
   if(role==='family'){const r=await client.from('care_requests').select('id,service_id,status,created_at').eq('family_id',user.id).order('created_at',{ascending:false}).limit(5);recentError=!!r.error;recent=(r.data??[]).map(x=>({key:x.id,service:x.service_id,status:x.status,created:x.created_at}));}
   if(role==='caregiver'){const r=await categoryJob;recentError=!r||!!r.error;recent=((r?.data??[]) as Category[]).filter(x=>!category||x.service_id===category).sort((a,b)=>b.created_at.localeCompare(a.created_at)).slice(0,5).map(x=>({key:x.service_id,service:x.service_id,status:x.status,created:x.created_at}));}
  }catch{recentError=true}
 })();
 const [metrics]=await Promise.all([Promise.all(jobs),recentJob]);
 const categoryResult=await categoryJob;const categories=(categoryResult?.data??[]) as Category[];
 return {metrics,recent,recentError,categories,categoriesError:role==='caregiver'&&(!categoryResult||!!categoryResult.error),operationsOpen:role==='family'||role==='caregiver'?on('CARE_INTAKE_ENABLED'):staff};
}
