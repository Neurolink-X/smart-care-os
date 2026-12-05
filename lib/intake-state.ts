import 'server-only';
import type {currentAccount} from './auth/server';
export async function bookingIntakeOpen(a:NonNullable<Awaited<ReturnType<typeof currentAccount>>>){
 if(process.env.CARE_INTAKE_ENABLED!=='true')return false;
 const r=await a.client.from('care_intake_control').select('enabled').maybeSingle();
 return !r.error&&r.data?.enabled===true;
}
