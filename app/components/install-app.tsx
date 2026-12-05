'use client';
import {useEffect,useState} from 'react';
type InstallEvent=Event&{prompt:()=>Promise<void>;userChoice:Promise<{outcome:'accepted'|'dismissed'}>};
export default function InstallApp(){
 const [prompt,setPrompt]=useState<InstallEvent|null>(null),[installed,setInstalled]=useState(false),[busy,setBusy]=useState(false),[ios,setIos]=useState(false),[help,setHelp]=useState(false);
 useEffect(()=>{
  const standalone=matchMedia('(display-mode: standalone)');
  const sync=()=>setInstalled(standalone.matches||(navigator as Navigator&{standalone?:boolean}).standalone===true);
  sync();setIos(/iPhone|iPad|iPod/.test(navigator.userAgent));
  const available=(e:Event)=>{e.preventDefault();setPrompt(e as InstallEvent);};
  const done=()=>{setInstalled(true);setPrompt(null);setHelp(false);};
  window.addEventListener('beforeinstallprompt',available);window.addEventListener('appinstalled',done);standalone.addEventListener('change',sync);
  const register=()=>{if('serviceWorker' in navigator&&window.isSecureContext)navigator.serviceWorker.register('/sw.js').catch(()=>{});};
  if(document.readyState==='complete')register();else window.addEventListener('load',register,{once:true});
  return ()=>{window.removeEventListener('load',register);window.removeEventListener('beforeinstallprompt',available);window.removeEventListener('appinstalled',done);standalone.removeEventListener('change',sync);};
 },[]);
 async function install(){if(!prompt){setHelp(v=>!v);return;}setBusy(true);try{await prompt.prompt();await prompt.userChoice;}catch{}finally{setPrompt(null);setBusy(false);}}
 if(installed||(!prompt&&!ios))return null;
 return <div className="install-control"><button type="button" className="primary" disabled={busy} onClick={install}>{busy?'Opening…':'Download app'}</button>{help&&<p role="status">In Safari, tap Share, then Add to Home Screen.</p>}</div>;
}
