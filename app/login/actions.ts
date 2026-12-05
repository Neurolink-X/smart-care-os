'use server';
import {redirect} from 'next/navigation';
import {careClient} from '../../lib/auth/server';
export async function login(form:FormData){
  const client=await careClient();
  if(!client)redirect('/login?status=disabled');
  const email=form.get('email'),password=form.get('password');
  if(typeof email!=='string'||typeof password!=='string'||email.length>254||password.length<8||password.length>128)redirect('/login?status=invalid');
  const {error}=await client.auth.signInWithPassword({email:email.trim(),password});
  if(error)redirect('/login?status=invalid');
  redirect('/account');
}
export async function logout(){
  const client=await careClient();
  if(client){const {error}=await client.auth.signOut();if(error)redirect('/account?status=logout_failed');}
  redirect('/login');
}
