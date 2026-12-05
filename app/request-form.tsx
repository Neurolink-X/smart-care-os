'use client';
import Link from 'next/link';
import {useState} from 'react';
import {careDestination,continuePath} from '../lib/care-continuation.mjs';
import {services} from '../lib/care.mjs';
import {carePlans} from '../lib/plans.mjs';
import {careNeeds,needLabels,dailyPreference,monthlyPreference} from '../lib/booking-preferences.mjs';
import {monthlyBudgets,formatMonthlyBudget} from '../lib/monthly-pricing.mjs';
type Props={initialService:string;initialShift:'day'|'night';monthlyPlan?:string;initialHours?:number;today:string;tomorrow:string;lastDay:string;months:string[];accountsAvailable:boolean;registrationAvailable:boolean;bookingsOpen:boolean;nonCustomer:boolean;signedIn:boolean};
export default function RequestForm(p:Props){
 const [monthly,setMonthly]=useState(!!p.monthlyPlan),[service,setService]=useState(p.initialService),[shift,setShift]=useState(p.initialShift),[hours,setHours]=useState(String(p.initialHours??(p.monthlyPlan?4:2))),[day,setDay]=useState(p.tomorrow),[month,setMonth]=useState(p.months[0]??''),[hour,setHour]=useState(p.initialShift==='night'&&!p.monthlyPlan?'20':'9'),[visits,setVisits]=useState('24'),[need,setNeed]=useState('general');
 const options=services.filter(s=>!monthly||['baby-care','elder-care','recovery-care'].includes(s.id));
 const plan=monthly?carePlans.find(x=>x.frequency==='monthly'&&x.serviceId===service):null;
 const chosen=services.find(s=>s.id===service);
 const destination=careDestination({service,shift,plan:plan?.id,hours,day:monthly?month:day,hour,visits,need});
 const budget=plan&&visits==='24'?monthlyBudgets(plan.id).find(t=>t.hours===Number(hours)):null;
 const time=String(hour).padStart(2,'0')+':00';
 const valid=monthly?!!plan&&!!monthlyPreference({service,month,hour,hours,days:visits,need}):!!dailyPreference({service,date:day,time,hours,need});
 function changeFrequency(value:boolean){setMonthly(value);setHours(value?'4':'2');if(value){setShift('day');setHour('9');if(!['baby-care','elder-care','recovery-care'].includes(service)){setService('elder-care');setNeed('general');}}}
 function changeShift(value:'day'|'night'){setShift(value);setHour(value==='night'?'20':'9');}
 return <div className="form public-care-form">
 <fieldset><legend>1. Choose care</legend><label>Care service<select value={service} onChange={e=>{setService(e.target.value);setNeed('general')}}>{options.map(s=><option key={s.id} value={s.id}>{s.title}</option>)}</select></label>
 {chosen&&<p className="note">{chosen.description}</p>}
 <label>Care frequency<select value={monthly?'monthly':'daily'} onChange={e=>changeFrequency(e.target.value==='monthly')}><option value="daily">Daily / overnight</option>{(['baby-care','elder-care','recovery-care'].includes(service)||monthly)&&<option value="monthly">Monthly care</option>}</select></label>
 <label>What help is needed? (optional)<select value={need} onChange={e=>setNeed(e.target.value)}><option value="general">Discuss with care team</option>{(careNeeds[service as keyof typeof careNeeds]??[]).map(n=><option key={n} value={n}>{needLabels[n as keyof typeof needLabels]}</option>)}</select></label></fieldset>
 <fieldset><legend>2. Choose schedule</legend>{monthly?<label>Start month<select value={month} onChange={e=>setMonth(e.target.value)}>{p.months.map(m=><option key={m} value={m}>{new Date(m+'T00:00:00Z').toLocaleDateString('en-IN',{month:'long',year:'numeric',timeZone:'UTC'})}</option>)}</select></label>:<><label>Preferred date<input type="date" min={p.today} max={p.lastDay} value={day} onChange={e=>setDay(e.target.value)}/></label><label>Preferred shift<select value={shift} onChange={e=>changeShift(e.target.value as 'day'|'night')}><option value="day">Day</option><option value="night">Night</option></select></label></>}
 <div className="booking-fields"><label>Start time (IST)<select value={hour} onChange={e=>setHour(e.target.value)}>{(monthly||shift==='day'?Array.from({length:12},(_,i)=>i+6):[18,19,20,21,22,23,0,1,2,3,4,5]).map(h=><option key={h} value={String(h)}>{String(h).padStart(2,'0')}:00</option>)}</select></label><label>Hours per visit<select value={hours} onChange={e=>setHours(e.target.value)}>{(monthly?[2,4,8]:[1,2,4,6,8,10,12]).map(h=><option key={h} value={h}>{h} {h===1?'hour':'hours'}</option>)}</select></label></div>
 {monthly&&<label>Visits per month<select value={visits} onChange={e=>setVisits(e.target.value)}><option value="12">12 visits</option><option value="24">24 visits</option></select></label>}
 {budget?<p className="care-price-preview">Indicative budget: <strong>{formatMonthlyBudget(budget.rupees)}</strong> for 24 visits. Final quote depends on location and availability.</p>:monthly&&service==='recovery-care'?<p className="note">Recovery assistance: individual quote after review.</p>:<p className="note">Your final quote depends on location, schedule and care requirements.</p>}
 {!valid&&<p role="alert">Choose a valid future schedule.</p>}</fieldset>
 <fieldset><legend>3. Address &amp; request</legend><p className="care-form-intro"><strong>Next: when &amp; where</strong><br/>Sign in to save or select your full service address and contact number. Your selections above will be carried forward.</p>
 {p.nonCustomer?<><p role="status">You are signed in as a professional or staff member. Use a customer account to request care.</p><Link href="/account">Go to your workspace →</Link></>:p.accountsAvailable?<>{valid&&destination?<Link className="primary" href={p.signedIn?destination:continuePath('/auth/access',destination)} prefetch={false}>{p.signedIn?'Continue to booking':'Sign in to continue'} →</Link>:<p className="note">Complete your schedule to continue.</p>}{!p.signedIn&&p.registrationAvailable&&valid&&destination&&<Link href={continuePath('/register',destination)} prefetch={false}>New to Daykin? Create customer account</Link>}{!p.bookingsOpen&&<p role="status">Bookings are not open yet. You can prepare your details, but requests cannot be submitted.</p>}</>:<><p role="status"><strong>Bookings are not open yet.</strong> You can explore care and plan your schedule. No request has been sent and no payment is required.</p><div className="care-closed-links"><Link className="secondary-action" href="/services">Explore services</Link><Link href="/help#booking-help">Booking help →</Link></div></>}
 </fieldset></div>;
}
