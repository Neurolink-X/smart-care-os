'use client';
import Link from 'next/link';
import {usePathname,useSearchParams} from 'next/navigation';
import {useState} from 'react';
import {workspaceLinks,selectedQueue} from '../../lib/workspace.mjs';
export default function WorkspaceNav({role}:{role:string}){
 const path=usePathname(),params=useSearchParams(),[open,setOpen]=useState(false);
 const links=workspaceLinks(role),groups=[...new Set(links.map(x=>x.group))];
 return <aside className="workspace-sidebar"><button className="workspace-menu" type="button" aria-expanded={open} aria-controls="workspace-links" onClick={()=>setOpen(!open)}>Account menu {open?'−':'+'}</button><nav className={'workspace-nav '+(open?'expanded':'')} id="workspace-links" aria-label="Account navigation">{groups.map(group=><div key={group}><p className="workspace-group">{group}</p>{links.filter(x=>x.group===group).map(x=>{const [href,query]=x.href.split('?');const active=path===href&&(!query||selectedQueue(role,params.get('section'))===new URLSearchParams(query).get('section'));return <Link key={x.href} href={x.href} prefetch={false} aria-current={active?'page':undefined} onClick={()=>setOpen(false)}>{x.label}</Link>})}</div>)}</nav></aside>;
}
