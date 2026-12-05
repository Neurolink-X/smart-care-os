'use server';
import {redirect} from 'next/navigation';
import {currentAccount} from '../../../lib/auth/server';
import {revalidatePath} from 'next/cache';
export async function markRead(f:FormData){
 const a=await currentAccount();if(!a)redirect('/login');
 if(process.env.CARE_NOTIFICATIONS_ENABLED!=='true')redirect('/account/notifications?status=disabled');
 const id=f.get('id');if(typeof id!=='string'||! /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))redirect('/account/notifications?status=invalid');
 const r=await a.client.rpc('care_mark_notice_read',{p_id:id});
 if(r.error)redirect('/account/notifications?status=failed');
 revalidatePath('/account/notifications');
}
