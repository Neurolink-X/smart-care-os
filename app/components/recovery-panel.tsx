'use client';
import {useState} from 'react';
export default function RecoveryPanel({account=false}:{account?:boolean}){
 const [busy,setBusy]=useState(false);
 return <section className="recovery-panel" role="status"><h1>We couldn't load this section</h1><p>{account?'Your account may be temporarily unavailable. Check your booking status before repeating any action.':'You can try again or explore other care services.'}</p><div className="account-links"><button type="button" className="primary" disabled={busy} onClick={()=>{setBusy(true);window.location.reload();}}>{busy?'Loading…':'Try again'}</button><a href={account?'/account':'/'}>{account?'My account':'Explore care'}</a>{account&&<a href="/">Home</a>}</div><p>For emergencies in India, call <a href="tel:112">112</a>.</p></section>;
}
