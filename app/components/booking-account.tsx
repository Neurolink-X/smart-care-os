'use client';
import Link from 'next/link';
import {useRef,useState} from 'react';
import {continuePath,safeCareDestination} from '../../lib/care-continuation.mjs';
import {login} from '../login/actions';
import {register} from '../register/actions';
import GoogleAccount from './google-account';
import PendingSubmit from './pending-submit';
type Props={destination:string|null;valid:boolean;available:boolean;bookingsOpen:boolean;signedIn:boolean;nonCustomer:boolean;registrationAvailable:boolean;googleAvailable?:boolean;recoveryAvailable:boolean};
export default function BookingAccount(p:Props){
 const dialog=useRef<HTMLDialogElement>(null),trigger=useRef<HTMLButtonElement>(null);
 const [mode,setMode]=useState<'login'|'register'|null>(null);
 const next=safeCareDestination(p.destination);
 function open(value:'login'|'register',button:HTMLButtonElement){
  if(!p.available||p.signedIn||!p.valid||!next||(value==='register'&&!p.registrationAvailable))return;
  trigger.current=button;setMode(value);dialog.current?.showModal();
 }
 function close(){setMode(null);trigger.current?.focus();}
 return <div className="booking-account-card" aria-labelledby="booking-account-heading">
 <h3 id="booking-account-heading">Where do you need care?</h3>
 {p.available&&p.valid&&next?<><p>{p.signedIn?'Select a saved address or add your service address and mobile number.':'Sign in or create an account to securely add your service address and contact number.'}</p>
 {!p.bookingsOpen&&<p className="note" role="status">You can prepare your details now. Booking submission will be available after launch.</p>}
 {!p.signedIn&&!p.registrationAvailable&&<p className="note">New customer registration is not open yet. Existing customers can sign in.</p>}
 <p className="booking-retained"><span aria-hidden="true">✓</span> Your selected care and schedule will be retained.</p>
 {p.signedIn?<Link className="primary" href={next} prefetch={false}>Continue to address →</Link>:<>
 <button type="button" className="primary" onClick={e=>open('login',e.currentTarget)}>Sign in &amp; continue</button>
 {p.registrationAvailable&&<button type="button" className="secondary-action" onClick={e=>open('register',e.currentTarget)}>Create an account</button>}
 <dialog ref={dialog} className="booking-auth-dialog" aria-labelledby="booking-auth-title" onClose={close} onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close();}}>
 {mode&&<div className="booking-auth-content">
 <div className="booking-auth-heading"><h2 id="booking-auth-title">{mode==='login'?'Sign in to continue':'Create customer account'}</h2><button className="booking-auth-close" type="button" aria-label="Close account dialog" onClick={()=>dialog.current?.close()}>×</button></div>
 <p className="note">Your care selection is retained. {mode==='register'?'Email verification and account approval are required.':'After sign-in, continue to your service address.'}</p>
 <GoogleAccount next={next} enabled={!!p.googleAvailable}/>
 <form className="form booking-auth-form" key={mode} action={mode==='login'?login:register}>
 <input type="hidden" name="next" value={next}/>
 {mode==='register'&&<label>Full name<input name="full_name" autoComplete="name" minLength={2} maxLength={120} required/></label>}
 <label>Email<input type="email" name="email" autoComplete="email" required maxLength={254} autoFocus/></label>
 <label>Password<input type="password" name="password" autoComplete={mode==='login'?'current-password':'new-password'} minLength={mode==='register'?8:undefined} maxLength={mode==='register'?72:128} required/></label>
 {mode==='register'&&<><p className="note">Minimum 8 characters.</p><label>Confirm password<input type="password" name="confirmation" autoComplete="new-password" minLength={8} maxLength={72} required/></label><label className="check"><input type="checkbox" name="adult" required/>I am at least 18 years old.</label></>}
 <PendingSubmit label={mode==='login'?'Sign in':'Create customer account'} pendingLabel={mode==='login'?'Signing in…':'Creating account…'}/>
 </form>
 <div className="booking-auth-links">{mode==='login'?<>{p.registrationAvailable&&<button type="button" onClick={()=>setMode('register')}>New customer? Create account</button>}{p.recoveryAvailable&&<Link href={continuePath('/forgot-password',next)} prefetch={false}>Forgot password?</Link>}</>:<button type="button" onClick={()=>setMode('login')}>Already registered? Sign in</button>}{p.registrationAvailable&&<Link href={continuePath('/auth/verify',next)} prefetch={false}>Have an email verification code?</Link>}</div>
 </div>}
 </dialog></>}
 <p className="note">No booking is confirmed until you review and accept the quote.</p></>:<><p className="note">{p.nonCustomer?'You are signed in as staff or a professional. Sign out from your account before using a separate customer account.':'Preview only. Address and phone are collected securely when customer account and booking access opens.'}</p>{p.nonCustomer&&<Link className="secondary-action" href="/account">Open my workspace</Link>}<p className="booking-retained">No request has been sent.</p></>}
 </div>;
}
