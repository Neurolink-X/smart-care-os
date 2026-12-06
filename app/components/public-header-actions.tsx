'use client';
import Link from 'next/link';
import {useEffect,useState} from 'react';
import {usePathname} from 'next/navigation';
import MobileMenu from './mobile-menu';
type Session={signedIn:boolean;customer:boolean};
export default function PublicHeaderActions({accounts,registration}:{accounts:boolean;registration:boolean}){
 const path=usePathname(),[session,setSession]=useState<Session>({signedIn:false,customer:false});
 useEffect(()=>{
  if(!accounts)return;
  let controller:AbortController|undefined;
  const sync=()=>{
   controller?.abort();const request=new AbortController();controller=request;
   fetch('/api/account/header-session',{cache:'no-store',credentials:'same-origin',signal:request.signal})
    .then(async r=>r.ok?await r.json():null)
    .then(s=>{if(!request.signal.aborted)setSession({signedIn:s?.signedIn===true,customer:s?.customer===true});})
    .catch(()=>{if(!request.signal.aborted)setSession({signedIn:false,customer:false});});
  };
  sync();window.addEventListener('pageshow',sync);window.addEventListener('focus',sync);
  return()=>{controller?.abort();window.removeEventListener('pageshow',sync);window.removeEventListener('focus',sync);};
 },[accounts,path]);
 const label=session.signedIn?(session.customer?'My account':'Workspace'):'Sign in';
 return <><div className="care-header-actions">{accounts&&<Link className="daykin-account-link" href={session.signedIn?'/account':'/login'} prefetch={false} aria-label={label}><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5 20v-2a7 7 0 0 1 14 0v2"/></svg><span className="daykin-account-label">{label}</span></Link>}<Link className="primary" href="/find-care">Find care <span aria-hidden="true">→</span></Link></div><MobileMenu accounts={accounts} registration={registration} signedIn={session.signedIn} customer={session.customer}/></>;
}
