'use client';
import {useEffect,useRef,useTransition} from 'react';
import {usePathname,useRouter} from 'next/navigation';
const livePaths=new Set(['/account','/account/requests','/account/bookings','/account/staff','/account/booking-board','/account/notifications','/account/subscriptions']);
export default function BookingStatusRefresh(){
 const router=useRouter(),pathname=usePathname(),[pending,startTransition]=useTransition(),last=useRef(0);
 const active=livePaths.has(pathname);
 useEffect(()=>{
  if(!active)return;
  const refresh=()=>{
   if(document.visibilityState!=='visible'||document.activeElement?.closest('form')||Date.now()-last.current<10000)return;
   last.current=Date.now();startTransition(()=>router.refresh());
  };
  const interval=window.setInterval(refresh,15000);
  document.addEventListener('visibilitychange',refresh);window.addEventListener('focus',refresh);
  return ()=>{window.clearInterval(interval);document.removeEventListener('visibilitychange',refresh);window.removeEventListener('focus',refresh);};
 },[active,pathname,router]);
 if(!active)return null;
 return <button type="button" className="workspace-notice" disabled={pending} onClick={()=>{last.current=Date.now();startTransition(()=>router.refresh());}} aria-label="Refresh booking status">{pending?'Updating…':'Refresh'}</button>;
}
