'use client';
import Link from 'next/link';
import {careDestination,continuePath} from '../lib/care-continuation.mjs';
import {useState,type FormEvent} from 'react';
import {previewWithRecovery} from '../lib/preview-recovery.mjs';
import {services} from '../lib/care.mjs';
import {carePlans} from '../lib/plans.mjs';
export default function RequestForm({initialService='elder-care',initialShift='day',allowContinue=false,monthlyPlan,initialHours,signedIn=false}:{initialService?:string;initialShift?:'day'|'night'|'live-in';allowContinue?:boolean;monthlyPlan?:string;initialHours?:number;signedIn?:boolean}={}){
  const monthly=carePlans.find(p=>p.id===monthlyPlan&&p.frequency==='monthly'&&p.serviceId===initialService);
  const [serviceId,setService]=useState(services.some(s=>s.id===initialService)?initialService:'elder-care');
  const [shift,setShift]=useState(monthly?'day':initialShift);
  const [hours,setHours]=useState(String(initialHours??4));
  const [checked,setChecked]=useState(false);
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const destination=careDestination({service:serviceId,shift,plan:monthly?.id,hours});
  // When intake is open, address and consent are collected once in the protected request.
  if(allowContinue)return <div className="form"><label>Care service<select value={serviceId} onChange={e=>setService(e.target.value)}>{services.filter(s=>!monthly||s.id===monthly.serviceId).map(s=><option key={s.id} value={s.id}>{s.title}</option>)}</select></label><label>Preferred shift<select value={shift} onChange={e=>setShift(e.target.value as typeof shift)}><option value="day">Day</option>{!monthly&&<><option value="night">Night</option></>}</select></label>{monthly&&<label>Hours per visit<select value={hours} onChange={e=>setHours(e.target.value)}>{[2,4,8].map(h=><option key={h} value={h}>{h} hours</option>)}</select></label>}<p className="note">{signedIn?'Choose a saved address or add one in your account.':'Sign in or create a customer account to enter your full service address once.'} Your final price and availability require review.</p><Link className="primary" href={continuePath('/auth/access',destination)} prefetch={false}>{signedIn?(monthly?'Continue to monthly quote':'Continue to care request'):'Continue with account'} →</Link></div>;
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault(); if(busy)return; setBusy(true);setMessage('');setChecked(false);
    const f=new FormData(e.currentTarget);
    try{
      const result=await previewWithRecovery({serviceId,postalCode:f.get('postalCode'),shift:f.get('shift'),guardianConsent:f.get('guardianConsent')==='on',emergency:f.get('notEmergency')!=='on'});
      const valid=['preview','fallback'].includes(result.kind);setMessage(allowContinue&&valid?(signedIn?'Preferences checked. Choose your service address and confirm your request.':'Preferences checked. Sign in or register to choose your service address. No booking is confirmed.'):result.message);setChecked(valid);
    }catch{setMessage('Please try again in a moment.');}finally{setBusy(false);}
  }
  return <form onSubmit={submit} className="form" onChange={()=>{setChecked(false);setMessage('')}}><label>Care service<select disabled={busy} value={serviceId} onChange={e=>{setService(e.target.value);setMessage('');}}>{services.filter(s=>!monthly||s.id===monthly.serviceId).map(s=><option key={s.id} value={s.id}>{s.title}</option>)}</select></label><label>PIN code<input disabled={busy} name="postalCode" autoComplete="postal-code" inputMode="numeric" pattern="[1-9][0-9]{5}" maxLength={6} required placeholder="Six-digit PIN"/></label><label>Preferred shift<select disabled={busy} name="shift" value={shift} onChange={e=>setShift(e.target.value as typeof shift)}><option value="day">Day</option>{!monthly&&<><option value="night">Night</option><option value="live-in">Live-in</option></>}</select></label>{serviceId==='baby-care'&&<label className="check"><input disabled={busy} type="checkbox" name="guardianConsent" required/>I am the parent/legal guardian or have their approval.</label>}<label className="check"><input type="checkbox" name="notEmergency" required/>This is not an emergency.</label><button className="primary" disabled={busy}>{busy?'Checking…':'Preview request'}</button><p role="status" aria-live="polite">{message}</p></form>;
}
