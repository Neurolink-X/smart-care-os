import Link from 'next/link';
import {redirect} from 'next/navigation';
import {professionalOnboardingOpen} from '../../../lib/intake-state';
import {currentAccount} from '../../../lib/auth/server';
import {services} from '../../../lib/care.mjs';
import {professionalCategoryState} from '../../../lib/professional.mjs';
import {submitCareApplication} from '../intake-actions';
export const dynamic='force-dynamic';
export default async function Apply({searchParams}:{searchParams:Promise<{status?:string}>}){
 const account=await currentAccount();if(!account||account.profile.role!=='caregiver')redirect('/account');
 const {status}=await searchParams;
 const {data,error}=await account.client.from('caregiver_applications').select('service_id,status,verification_expires_at,license_expires_at').order('service_id');
 const existing=new Set((data??[]).map(x=>x.service_id));const remaining=services.filter(s=>!existing.has(s.id));
 const enabled=await professionalOnboardingOpen(account);
 return <main className="ops-console"><section className="ops-intro"><p className="eyebrow">PROFESSIONAL ONBOARDING</p><h1>My service categories</h1><p>One account, multiple professional categories. Each is verified independently before any matching or care assignment.</p><div className="account-links"><Link href="/account/evidence">Documents & verification</Link><Link href="/account/availability">Availability</Link><Link href="/account/bookings">My offers</Link></div></section>
 {status&&<p role="status">{status==='saved'?'Service applications recorded. Submit the required documents for each pending category.':status==='invalid'?'Select at least one valid service and confirm the declaration.':status==='disabled'?'New applications are not open yet.':'Applications could not be saved. Retry or contact support.'}</p>}
 <section><h2>Your service status</h2>{error?<p role="alert">Service applications could not be loaded. Please retry.</p>:<div className="services">{services.map(s=>{const row=data?.find(x=>x.service_id===s.id),state=professionalCategoryState(row,s.id);return <article key={s.id}><h3>{s.title}</h3><span className="tag">{state.label}</span><p>{state.detail}</p>{row?.verification_expires_at&&<p>Verification expiry: {new Date(row.verification_expires_at).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata'})}</p>}{row?.license_expires_at&&<p>Clinical registration expiry: {new Date(row.license_expires_at).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata'})}</p>}{state.action==='documents'&&<Link href={'/account/evidence?service='+s.id}>Review documents →</Link>}{state.action==='work'&&<><Link href={'/account/bookings?service='+s.id}>View care offers →</Link><p><Link href="/account/availability">Set availability →</Link></p></>}</article>})}</div>}</section>
 <section><h2>Add services to your profile</h2>{!enabled?<p>New service applications are not open yet.</p>:error?<p>Reload your current application status before adding services.</p>:remaining.length?<form className="form" action={submitCareApplication}><p>Select every new category you are qualified to provide. Existing applications will not be reset.</p>{remaining.map(s=><label className="check" key={s.id}><input type="checkbox" name="serviceId" value={s.id}/><span><strong>{s.title}</strong><br/>{s.description}{s.clinical?' Clinical registration evidence is required.':''}</span></label>)}<label className="check"><input type="checkbox" name="accuracyConfirmed" required/>I confirm my qualifications and understand that each category requires independent approval.</label><button className="primary">Submit selected categories</button></form>:<p>You have an application for every service category. Review your current statuses above.</p>}</section>
 </main>;
}
