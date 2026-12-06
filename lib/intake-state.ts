import 'server-only';
import type {currentAccount} from './auth/server';
export async function bookingIntakeOpen(a:NonNullable<Awaited<ReturnType<typeof currentAccount>>>){
 if(process.env.CARE_INTAKE_ENABLED!=='true')return false;
 const r=await a.client.from('care_intake_control').select('enabled').maybeSingle();
 return !r.error&&r.data?.enabled===true;
}

// Professionals must be able to prepare before customer booking is opened.
export async function professionalOnboardingOpen(a:NonNullable<Awaited<ReturnType<typeof currentAccount>>>){
 if(a.profile.role!=='caregiver')return false;
 if(await bookingIntakeOpen(a))return true;
 if(process.env.CARE_PROFESSIONAL_ONBOARDING_ENABLED!=='true')return false;
 const r=await a.client.from('care_intake_control').select('onboarding_enabled').maybeSingle();
 return !r.error&&r.data?.onboarding_enabled===true;
}
