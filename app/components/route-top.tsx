'use client';
import {useEffect,useLayoutEffect,useRef} from 'react';
import {usePathname} from 'next/navigation';
export default function RouteTop(){
 const path=usePathname(),previous=useRef(path),historyMove=useRef(false);
 useEffect(()=>{const back=()=>{historyMove.current=true};window.addEventListener('popstate',back);return()=>window.removeEventListener('popstate',back)},[]);
 useLayoutEffect(()=>{if(previous.current===path){historyMove.current=false;return}previous.current=path;const restore=historyMove.current;historyMove.current=false;if(!restore&&!window.location.hash)window.scrollTo({top:0,left:0,behavior:'instant'})},[path]);
 return null;
}