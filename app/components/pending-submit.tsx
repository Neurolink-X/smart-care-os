'use client';
import {useFormStatus} from 'react-dom';
export default function PendingSubmit({label,pendingLabel='Saving…',disabled=false}:{label:string;pendingLabel?:string;disabled?:boolean}){
 const {pending}=useFormStatus();
 return <button className="primary" type="submit" disabled={disabled||pending} aria-busy={pending}>{pending?<><span className="daykin-button-spinner" aria-hidden="true"/>{pendingLabel}</>:label}</button>;
}
