'use client';
import {useActionState} from 'react';
import {beginEnrollment,completeEnrollment} from './enrollment-actions';
export default function Enrollment({restart=false}:{restart?:boolean}){
 const [setup,start,busy]=useActionState(beginEnrollment,{});
 const [finish,verify,checking]=useActionState(completeEnrollment,{});
 if(!setup.factorId||!setup.secret)return <form className="form" action={start}><h2>{restart?'Restart authenticator setup':'Set up your authenticator'}</h2><p>{restart?'Your previous setup was incomplete. Re-enter your password to start a new setup. Any old unverified key will stop working.':'Use a free authenticator app. Re-enter your password before setup.'}</p><label>Current password<input type="password" name="password" autoComplete="current-password" required maxLength={128}/></label>{setup.error&&<p role="alert">{setup.error}</p>}<button className="primary" disabled={busy}>{busy?'Verifying…':restart?'Restart setup':'Start setup'}</button></form>;
 return <form className="form" action={verify}><h2>Add Daykin to your authenticator</h2><p>Choose manual time-based setup in your authenticator app and enter this key. Keep it private. Do not screenshot or share it.</p><code style={{overflowWrap:'anywhere'}}>{setup.secret}</code><input type="hidden" name="factorId" value={setup.factorId}/><label>Authenticator code<input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required/></label>{finish.error&&<p role="alert">{finish.error}</p>}<button className="primary" disabled={checking}>{checking?'Verifying…':'Enable authenticator'}</button></form>;
}
