'use server';
import {redirect} from 'next/navigation';
import {careClient} from '../../lib/auth/server';
import {emailInput} from '../../lib/auth/input.mjs';
import {isTransientAuth} from '../../lib/resilience.mjs';
export async function login(f:FormData){
 const c=await careClient();if(!c)redirect('/login?status=disabled');
 const email=emailInput(f.get('email')),password=f.get('password');
 if(!email||typeof password!=='string'||password.length<1||password.length>128)redirect('/login?status=invalid');
 const {error}=await c.auth.signInWithPassword({email,password});
 if(error)redirect('/login?status='+(isTransientAuth(error)?'later':'invalid'));
 redirect('/auth/access');
}
export async function logout(){
 const c=await careClient();
 if(c){const {error}=await c.auth.signOut({scope:'local'});if(error)redirect('/login?status=logout_failed');}
 redirect('/login');
}
