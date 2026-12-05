'use server';
import {redirect} from 'next/navigation';
import {careClient} from '../../lib/auth/server';
export async function register(form:FormData){
 if(process.env.CARE_REGISTRATION_ENABLED!=='true')redirect('/register?status=disabled');
 const client=await careClient();if(!client)redirect('/register?status=disabled');
 const email=form.get('email'),password=form.get('password');
 if(typeof email!=='string'||email.length>254||typeof password!=='string'||password.length<12||password.length>128||form.get('adult')!=='on')redirect('/register?status=invalid');
 const base=process.env.CARE_APP_URL;
 let callback:string;
 try{const origin=new URL(base||'');if(origin.protocol!=='https:'||origin.username||origin.password)throw Error();callback=new URL('/auth/confirm',origin.origin).toString();}catch{redirect('/register?status=disabled');}
 // No client-supplied role or active status. All accounts require trusted provisioning.
 const {error}=await client.auth.signUp({email:email.trim(),password,options:{emailRedirectTo:callback}});
 // Neutral response avoids revealing whether an email is registered.
 if(error&&error.status&&error.status>=500)redirect('/register?status=unavailable');
 redirect('/register?status=sent');
}
