'use client';
import Link from 'next/link';
import {useState} from 'react';
import {careDestination,continuePath} from '../lib/care-continuation.mjs';
import {services} from '../lib/care.mjs';
import {carePlans} from '../lib/plans.mjs';
import {monthlyBudgets,formatMonthlyBudget} from '../lib/monthly-pricing.mjs';
export default function RequestForm({initialService='elder-care',initialShift='day',monthlyPlan,initialHours,signedIn=false,accountsAvailable=false,bookingsOpen=false,nonCustomer=false,seniorPlan=false}:{initialService?:string;initialShift?:'day'|'night'|'live-in';monthlyPlan?:string;initialHours?:number;signedIn?:boolean;accountsAvailable?:boolean;bookingsOpen?:boolean;nonCustomer?:boolean;seniorPlan?:boolean}={}){
 const monthly=!!monthlyPlan;
 const [service,setService]=useState(initialService),[shift,setShift]=useState(initialShift==='night'&&!monthly?'night':'day'),[hours,setHours]=useState(String(initialHours??4));
 const options=services.filter(s=>monthly?(monthlyPlan==='baby-month'?s.id==='baby-care':['elder-care','recovery-care'].includes(s.id)):seniorPlan?['elder-care','recovery-care'].includes(s.id):true);
 const plan=monthly?carePlans.find(p=>p.frequency==='monthly'&&p.serviceId===service):null;
 const destination=careDestination({service,shift,plan:plan?.id,hours});
 const budget=plan?monthlyBudgets(plan.id).find(t=>t.hours===Number(hours)):null;
 return <div className="form"><label>Care service<select value={service} onChange={e=>setService(e.target.value)}>{options.map(s=><option key={s.id} value={s.id}>{s.title}</option>)}</select></label>
 {monthly?<><p className="note">Daytime care</p><label>Hours per visit<select value={hours} onChange={e=>setHours(e.target.value)}>{[2,4,8].map(h=><option key={h} value={h}>{h} hours</option>)}</select></label>{budget?<p>Indicative budget: <strong>{formatMonthlyBudget(budget.rupees)}</strong> for 24 visits.</p>:<p>Recovery assistance: individual quote after review.</p>}</>:<label>Preferred shift<select value={shift} onChange={e=>setShift(e.target.value as 'day'|'night')}><option value="day">Day</option><option value="night">Night</option></select></label>}
 <p><strong>Next: when &amp; where</strong><br/>Choose date and hours, then save or select your complete address with adult contact name and phone. No separate PIN entry.</p>
 {nonCustomer?<p role="status">Use your customer account to request care.</p>:accountsAvailable?<><Link className="primary" href={signedIn?(destination??'/account'):continuePath('/auth/access',destination)} prefetch={false}>{signedIn?'Continue to booking':'Continue with customer account'} →</Link>{!bookingsOpen&&<p role="status">You can prepare your request. New bookings are not open yet.</p>}</>:<p role="status">Bookings are not open yet. You can explore services and hours; no request is submitted.</p>}
 </div>;
}
