'use client';
import Link from 'next/link';
import {useRef,useState} from 'react';
import {careDestination,continuePath} from '../lib/care-continuation.mjs';
import {services} from '../lib/care.mjs';
import {carePlans} from '../lib/plans.mjs';
import {careNeeds,needLabels,dailyPreference,monthlyPreference} from '../lib/booking-preferences.mjs';
import {monthlyBudgets,formatMonthlyBudget} from '../lib/monthly-pricing.mjs';
import MonthPicker from './components/month-picker';
type Props={initialService:string;initialShift:'day'|'night';monthlyPlan?:string;initialHours?:number;today:string;tomorrow:string;lastDay:string;months:string[];accountsAvailable:boolean;registrationAvailable:boolean;bookingsOpen:boolean;nonCustomer:boolean;signedIn:boolean};
const monthlyServices=['baby-care','elder-care','recovery-care'];
export default function RequestForm(p:Props){
 const [step,setStep]=useState(1),[monthly,setMonthly]=useState(!!p.monthlyPlan),[service,setService]=useState(p.initialService),[shift,setShift]=useState(p.initialShift),[hours,setHours]=useState(String(p.initialHours??(p.monthlyPlan?4:2))),[day,setDay]=useState(p.tomorrow),[month,setMonth]=useState(p.months[0]??''),[hour,setHour]=useState(p.initialShift==='night'&&!p.monthlyPlan?'20':'9'),[visits,setVisits]=useState('24'),[need,setNeed]=useState('general');
 const heading=useRef<HTMLHeadingElement>(null);
 const available=p.accountsAvailable&&p.bookingsOpen&&!p.nonCustomer;
 const plan=monthly?carePlans.find(x=>x.frequency==='monthly'&&x.serviceId===service):null,chosen=services.find(s=>s.id===service);
 const destination=careDestination({service,shift,plan:plan?.id,hours,day:monthly?month:day,hour,visits,need});
 const budget=plan&&visits==='24'?monthlyBudgets(plan.id).find(t=>t.hours===Number(hours)):null;
 const time=String(hour).padStart(2,'0')+':00';
 const valid=monthly?!!plan&&!!monthlyPreference({service,month,hour,hours,days:visits,need}):!!dailyPreference({service,date:day,time,hours,need});
 const mode=monthly?'Monthly care':'Daily / overnight care';
 const changeStep=(n:number)=>{setStep(n);requestAnimationFrame(()=>{heading.current?.focus({preventScroll:true});heading.current?.scrollIntoView({block:'start',behavior:'instant'});});};
 function changeFrequency(value:boolean){if(value===monthly)return;setMonthly(value);setHours(value?'4':'2');if(value){setShift('day');setHour('9');if(!monthlyServices.includes(service)){setService('elder-care');setNeed('general');}}}
 function changeService(value:string){setService(value);setNeed('general');if(monthly&&!monthlyServices.includes(value))changeFrequency(false);}
 function changeShift(value:'day'|'night'){setShift(value);setHour(value==='night'?'20':'9');}
 if(!available)return <div className="care-wizard"><h2>{p.nonCustomer?'Customer account required':'Care requests temporarily unavailable'}</h2><p role="status">{p.nonCustomer?'Sign in with a customer account to request care.':'Online care requests are currently closed. You cannot submit a booking yet.'}</p><Link className="primary" href="/help">Contact care support →</Link></div>;
 return <div className="care-wizard">
 <ol className="care-stepper" aria-label="Care request progress">{['Care','Schedule',available?'Review & continue':'Review'].map((label,i)=><li key={label} aria-current={step===i+1?'step':undefined} data-complete={step>i+1}><span>{step>i+1?'✓':i+1}</span><strong>{label}</strong></li>)}</ol>
 {!available&&<p className="care-preview-status" role="status">{p.nonCustomer?'Your current workspace is for professionals or staff. Customer requests require a customer account.':'Bookings are not open yet. You can preview your care preferences; no request or payment will be sent.'}</p>}
 <div className="form public-care-form wizard-panel" aria-label={'Step '+step+' of 3'}>
 <h2 ref={heading} tabIndex={-1} className="wizard-heading">{step===1?'Choose your care':step===2?monthly?'Monthly schedule':'Daily visit schedule':'Review your selection'}</h2>
 {step===1?<><label>Care service<select value={service} onChange={e=>changeService(e.target.value)}>{services.map(s=><option key={s.id} value={s.id}>{s.title}</option>)}</select></label>{chosen&&<p className="note">{chosen.description}</p>}
 {monthlyServices.includes(service)?<div className="care-mode-grid" role="group" aria-label="Care frequency"><button type="button" aria-pressed={!monthly} onClick={()=>changeFrequency(false)}><strong>Daily / overnight</strong><small>One visit on your chosen date</small></button><button type="button" aria-pressed={monthly} onClick={()=>changeFrequency(true)}><strong>Monthly care</strong><small>Recurring 12 or 24 visits</small></button></div>:<p className="note">Choose a daily visit for this service. Clinical care requires professional assessment before confirmation.</p>}
 <button type="button" className="primary" onClick={()=>changeStep(2)}>Choose schedule →</button></>:step===2?<><p className="wizard-selection">{chosen?.title} · {mode}</p>
 {monthly?<MonthPicker months={p.months} value={month} onChange={setMonth}/>:<><label>Preferred date<input type="date" min={p.today} max={p.lastDay} value={day} onChange={e=>setDay(e.target.value)}/></label><label>Preferred shift<select value={shift} onChange={e=>changeShift(e.target.value as 'day'|'night')}><option value="day">Day</option><option value="night">Night</option></select></label></>}
 <div className="booking-fields"><label>Start time (IST)<select value={hour} onChange={e=>setHour(e.target.value)}>{(monthly||shift==='day'?Array.from({length:12},(_,i)=>i+6):[18,19,20,21,22,23,0,1,2,3,4,5]).map(h=><option key={h} value={String(h)}>{String(h).padStart(2,'0')}:00</option>)}</select></label><label>Hours per visit<select value={hours} onChange={e=>setHours(e.target.value)}>{(monthly?[2,4,8]:[1,2,4,6,8,10,12]).map(h=><option key={h} value={h}>{h} {h===1?'hour':'hours'}</option>)}</select></label></div>
 {monthly&&<label>Visits per month<select value={visits} onChange={e=>setVisits(e.target.value)}><option value="12">12 visits</option><option value="24">24 visits</option></select></label>}
 {budget?<p className="care-price-preview">Estimated monthly budget: <strong>{formatMonthlyBudget(budget.rupees)}</strong> for 24 visits. Final quote depends on location and availability.</p>:monthly&&service==='recovery-care'?<p className="note">Recovery assistance: individual quote after review.</p>:<p className="note">Final price will be quoted after availability and care requirements are reviewed.</p>}
 {!valid&&<p role="alert">Choose a valid future schedule.</p>}
 <div className="wizard-actions"><button type="button" className="secondary-action" onClick={()=>changeStep(1)}>Back</button><button type="button" className="primary" disabled={!valid} onClick={()=>changeStep(3)}>Review selection →</button></div></>:<>
 <dl className="wizard-review"><div><dt>Care</dt><dd>{chosen?.title}</dd></div><div><dt>Plan</dt><dd>{mode}</dd></div><div><dt>{monthly?'Start month':'Visit date'}</dt><dd>{new Date((monthly?month:day)+'T00:00:00Z').toLocaleDateString('en-IN',monthly?{month:'long',year:'numeric',timeZone:'UTC'}:{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})}</dd></div><div><dt>Schedule</dt><dd>{time} IST · {hours} hours{monthly?' × '+visits+' visits':''}</dd></div>{budget&&<div><dt>Estimated budget</dt><dd>{formatMonthlyBudget(budget.rupees)}</dd></div>}</dl>
 {available?<><label>What help is needed? (optional)<select value={need} onChange={e=>setNeed(e.target.value)}><option value="general">Discuss with care team</option>{(careNeeds[service as keyof typeof careNeeds]??[]).map(n=><option key={n} value={n}>{needLabels[n as keyof typeof needLabels]}</option>)}</select></label><p className="note">{p.signedIn?'Next, select or add your service address and adult contact number.':'Sign in to securely add your address and phone. Your care and schedule choices will carry forward.'} This is not a confirmed booking.</p>{valid&&destination&&<Link className="primary" href={p.signedIn?destination:continuePath('/login',destination)} prefetch={false}>{p.signedIn?'Continue to address':'Sign in & continue'} →</Link>}{!p.signedIn&&p.registrationAvailable&&valid&&destination&&<Link className="wizard-register" href={continuePath('/register',destination)} prefetch={false}>New customer? Create account</Link>}</>:<p className="note">Preview only. Address and phone are collected securely after account and request access opens. No request has been sent.</p>}
 <button type="button" className="secondary-action" onClick={()=>changeStep(2)}>Edit schedule</button></>}
 </div></div>;
}
