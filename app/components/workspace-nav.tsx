'use client';
import Link from 'next/link';
import {usePathname,useSearchParams} from 'next/navigation';
import {useState,useEffect} from 'react';
import {logout} from '../login/actions';
import {workspaceLinks,selectedQueue} from '../../lib/workspace.mjs';
export default function WorkspaceNav({role}:{role:string}){
 const path=usePathname(),params=useSearchParams(),[open,setOpen]=useState(false);
 useEffect(()=>{setOpen(false)},[path]);
 useEffect(()=>{if(!open)return;const close=(e:KeyboardEvent)=>{if(e.key==='Escape')setOpen(false)};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close)},[open]);
 const links=workspaceLinks(role),groups=[...new Set(links.map(x=>x.group))];
 return <aside className="workspace-sidebar"><button className="workspace-menu" type="button" aria-expanded={open} aria-controls="workspace-links" onClick={()=>setOpen(!open)}>{role==='family'?'My account menu':'Workspace menu'} <span aria-hidden="true">{open?'−':'+'}</span></button><nav className={'workspace-nav '+(open?'expanded':'')} id="workspace-links" aria-label="Account navigation">{groups.map(group=><div key={group}><p className="workspace-group">{group}</p>{links.filter(x=>x.group===group).map(x=>{const [href,query]=x.href.split('?');const active=path===href&&(!query||selectedQueue(role,params.get('section'))===new URLSearchParams(query).get('section'));return <Link key={x.href} href={x.href} prefetch={['/account','/account/bookings','/account/apply','/account/requests'].includes(x.href)?undefined:false} aria-current={active?'page':undefined} onClick={()=>setOpen(false)}>{x.label}</Link>})}</div>)}<form className="workspace-mobile-signout" action={logout}><button className="workspace-signout">Sign out</button></form></nav></aside>;
}
