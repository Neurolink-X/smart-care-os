'use client';
import Link from 'next/link';
import {useEffect,useRef,useState} from 'react';
import {usePathname} from 'next/navigation';
export default function MobileMenu({accounts,registration,signedIn=false,customer=false}:{accounts:boolean;registration:boolean;signedIn?:boolean;customer?:boolean}){
 const [open,setOpen]=useState(false),root=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null),path=usePathname();
 useEffect(()=>{setOpen(false)},[path]);
 useEffect(()=>{if(!open)return;
  function key(e:KeyboardEvent){if(e.key==='Escape'){setOpen(false);trigger.current?.focus()}}
  function outside(e:PointerEvent){if(!root.current?.contains(e.target as Node))setOpen(false)}
  document.addEventListener('keydown',key);document.addEventListener('pointerdown',outside);
  return()=>{document.removeEventListener('keydown',key);document.removeEventListener('pointerdown',outside)};
 },[open]);
 const links=[['Home','/'],['Explore services','/services'],['Care plans','/plans'],['Monthly plans','/plans/monthly'],['Find care','/find-care'],['How care works','/how-it-works'],['Caregiver opportunities','/caregivers'],['Safety & verification','/safety'],['About','/about'],['Help centre','/help'],...(signedIn?[['My account','/account'],...(customer?[['My bookings','/account/bookings'],['Saved addresses','/account/addresses']]:[]),['Notifications','/account/notifications']]:registration?[['Create customer account','/register'],['Register as a professional','/register?next=%2Faccount%2Fapply']]:[]),...(accounts&&!signedIn?[['Sign in','/login']]:[])];
 return <div className="care-mobile-menu" ref={root}><button type="button" ref={trigger} className="care-menu-trigger" aria-label={open?'Close menu':'Open menu'} aria-expanded={open} aria-controls="care-mobile-links" onClick={()=>setOpen(v=>!v)}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">{open?<path d="m6 6 12 12M18 6 6 18"/>:<path d="M4 6h16M4 12h16M4 18h16"/>}</svg></button><nav id="care-mobile-links" aria-label="Mobile menu" hidden={!open}>{links.map(([name,href])=><Link key={href} href={href} prefetch={false} onClick={()=>setOpen(false)}>{name}</Link>)}</nav></div>;
}
