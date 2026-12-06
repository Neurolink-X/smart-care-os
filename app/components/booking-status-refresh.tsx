'use client';
import {useEffect,useRef,useTransition} from 'react';
import {usePathname,useRouter} from 'next/navigation';
import {refreshDelay,canRefresh} from '../../lib/refresh-policy.mjs';
const livePaths=new Set(['/account','/account/requests','/account/bookings','/account/staff','/account/booking-board','/account/notifications','/account/subscriptions']);
export default function BookingStatusRefresh(){
 const router=useRouter(),pathname=usePathname(),[pending,startTransition]=useTransition(),last=useRef(0),busy=useRef(false);
 const active=livePaths.has(pathname);
 useEffect(()=>{busy.current=pending},[pending]);
 useEffect(()=>{
  if(!active)return;
  const refresh=()=>{
   if(!canRefresh({visible:document.visibilityState==='visible',editing:!!document.activeElement?.closest('form'),pending:busy.current,elapsed:Date.now()-last.current}))return;
   last.current=Date.now();busy.current=true;startTransition(()=>router.refresh());
  };
  let timer:ReturnType<typeof setTimeout>;const schedule=()=>{timer=setTimeout(()=>{refresh();schedule()},refreshDelay(pathname));};schedule();
  document.addEventListener('visibilitychange',refresh);window.addEventListener('focus',refresh);
  return ()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',refresh);window.removeEventListener('focus',refresh);};
 },[active,pathname,router]);
 if(!active)return null;
 return <button type="button" className="workspace-notice" disabled={pending} onClick={()=>{if(busy.current)return;last.current=Date.now();busy.current=true;startTransition(()=>router.refresh());}} aria-label="Refresh booking status">{pending?'Updating…':'Refresh'}</button>;
}
