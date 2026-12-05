import {NextResponse} from 'next/server';
import {brandedUrl} from '../../../lib/auth/input.mjs';
export function GET(){
 // New branded email templates use manually entered one-time codes. Do not consume tokens on GET.
 const target=brandedUrl(process.env.CARE_APP_URL,'/auth/verify');
 if(!target)return new Response('Email verification is unavailable.',{status:503,headers:{'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
 const r=NextResponse.redirect(target);r.headers.set('Cache-Control','no-store');r.headers.set('Referrer-Policy','no-referrer');return r;
}
