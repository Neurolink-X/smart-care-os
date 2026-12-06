import type {Metadata} from 'next';
import Link from 'next/link';
import {cookies} from 'next/headers';
import {PublicHeader,PublicFooter} from '../components/public-shell';
import StructuredData from '../components/structured-data';
import RequestForm from '../request-form';
import {bookingIntakeOpen} from '../../lib/intake-state';
import {careAuthConfig} from '../../lib/auth/config';
import {currentAccount} from '../../lib/auth/server';
import {pageSeo} from '../../lib/seo.mjs';
import {brand} from '../../lib/brand.mjs';
import {services} from '../../lib/care.mjs';
import {carePlans} from '../../lib/plans.mjs';
import {dailyDateBounds,nextCareMonths} from '../../lib/booking-preferences.mjs';
const title='Find the right care',description='Choose your care service and preferred schedule. Review your address and request in your customer account.';
export const metadata:Metadata=pageSeo('/find-care',title+' | '+brand.name,description);
export const dynamic='force-dynamic';
export default async function FindCare({searchParams}:{searchParams:Promise<{service?:string|string[];plan?:string|string[];hours?:string}>}){
 const q=await searchParams,plan=carePlans.find(p=>p.id===q.plan),service=services.find(s=>s.id===q.service),selected=plan?.serviceId??service?.id??'elder-care';
 const shift=plan?.id.endsWith('-night')?'night':'day',monthly=plan?.frequency==='monthly'?plan:null;
 const accountsAvailable=!!careAuthConfig(),registrationAvailable=accountsAvailable&&process.env.CARE_REGISTRATION_ENABLED==='true';
 const hasSessionCookie=accountsAvailable&&(await cookies()).getAll().some(c=>/^sb-.*-auth-token(?:\.\d+)?$/.test(c.name));
 const account=hasSessionCookie?await currentAccount().catch(()=>null):null,signedIn=account?.profile.role==='family',nonCustomer=!!account&&!signedIn;
 const bookingOpen=account?await bookingIntakeOpen(account):accountsAvailable&&process.env.CARE_INTAKE_ENABLED==='true';
 const bounds=dailyDateBounds(),months=nextCareMonths();
 return <><PublicHeader/><main id="care-main" className="care-public care-editorial care-finder-page"><StructuredData name={title} description={description} path="/find-care"/><nav className="care-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span><span>Find care</span></nav><div className="finder-title"><div><h1>{title}</h1><p>{monthly?'Choose a recurring monthly schedule.':plan?'Choose the date and time for your care visit.':'Choose daily care or a recurring monthly plan.'}</p></div><Link href="/plans">Compare care plans →</Link></div><section className="care-finder-form finder-single" id="care-preferences"><RequestForm key={selected+':'+shift+':'+(monthly?.id??'general')+':'+(q.hours??'')} initialService={selected} initialShift={shift} monthlyPlan={monthly?.id} initialHours={(monthly?[2,4,8]:[1,2,4,6,8,10,12]).includes(Number(q.hours))?Number(q.hours):undefined} {...bounds} months={months} accountsAvailable={accountsAvailable} registrationAvailable={registrationAvailable} googleAvailable={registrationAvailable&&process.env.CARE_GOOGLE_AUTH_ENABLED==='true'} recoveryAvailable={accountsAvailable&&process.env.CARE_PASSWORD_RECOVERY_ENABLED==='true'} bookingsOpen={bookingOpen} nonCustomer={nonCustomer} signedIn={signedIn}/></section><p className="finder-after">A quote and a verified caregiver are required before any booking is confirmed.</p></main><PublicFooter/></>;
}
