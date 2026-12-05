'use client';
import {useState,type FormEvent} from 'react';
import {previewWithRecovery} from '../lib/preview-recovery.mjs';
import {services} from '../lib/care.mjs';
export default function RequestForm({initialService='elder-care',initialShift='day'}:{initialService?:string;initialShift?:'day'|'night'|'live-in'}={}){
  const [serviceId,setService]=useState(services.some(s=>s.id===initialService)?initialService:'elder-care');
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault(); if(busy)return; setBusy(true);setMessage('');
    const f=new FormData(e.currentTarget);
    try{
      const result=await previewWithRecovery({serviceId,postalCode:f.get('postalCode'),shift:f.get('shift'),guardianConsent:f.get('guardianConsent')==='on',emergency:f.get('notEmergency')!=='on'});
      setMessage(result.message);
    }catch{setMessage('Please try again in a moment.');}finally{setBusy(false);}
  }
  return <form onSubmit={submit} className="form"><label>Care service<select value={serviceId} onChange={e=>{setService(e.target.value);setMessage('');}}>{services.map(s=><option key={s.id} value={s.id}>{s.title}</option>)}</select></label><label>PIN code<input name="postalCode" autoComplete="postal-code" inputMode="numeric" pattern="[1-9][0-9]{5}" maxLength={6} required placeholder="Six-digit PIN"/></label><label>Preferred shift<select name="shift" defaultValue={initialShift}><option value="day">Day</option><option value="night">Night</option><option value="live-in">Live-in</option></select></label>{serviceId==='baby-care'&&<label className="check"><input type="checkbox" name="guardianConsent" required/>I am the parent/legal guardian or have their approval.</label>}<label className="check"><input type="checkbox" name="notEmergency" required/>This is not an emergency.</label><button className="primary" disabled={busy}>{busy?'Checking…':'Preview request'}</button><p role="status" aria-live="polite">{message}</p></form>;
}
