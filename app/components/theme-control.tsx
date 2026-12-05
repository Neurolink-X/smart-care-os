'use client';
import {useEffect,useState} from 'react';
type Theme='system'|'light'|'dark';
export default function ThemeControl(){
 const [theme,setTheme]=useState<Theme>('light');
 useEffect(()=>{document.documentElement.dataset.theme='light';try{const v=localStorage.getItem('smart-care-theme');if(v==='light'||v==='dark'||v==='system'){setTheme(v);document.documentElement.dataset.theme=v;}else document.documentElement.dataset.theme='light';}catch{}},[]);
 function change(v:Theme){setTheme(v);document.documentElement.dataset.theme=v;try{localStorage.setItem('smart-care-theme',v);}catch{}}
 return <div className="theme-control"><label htmlFor="site-theme">Appearance</label><select id="site-theme" value={theme} onChange={e=>change(e.target.value as Theme)}><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select></div>;
}
