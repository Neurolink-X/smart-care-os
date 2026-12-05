import CareBookingForm from '../../components/care-booking-form';
import {nextCareMonths,needLabels} from '../../../lib/booking-preferences.mjs';
import {bookingIntakeOpen} from '../../../lib/intake-state';
import {ownAddresses} from '../../../lib/address-server';
import {statusName} from '../../../lib/display';
import {redirect} from 'next/navigation';
import {currentAccount} from '../../../lib/auth/server';
import Link from 'next/link';
import {careDestination,continuePath} from '../../../lib/care-continuation.mjs';
import {monthlyBudgets,formatMonthlyBudget,monthlyBudgetNote} from '../../../lib/monthly-pricing.mjs';
import {carePlans} from '../../../lib/plans.mjs';
import {requestPlan} from '../operations-actions';
export const dynamic='force-dynamic';
export default async function Plans({searchParams}:{searchParams:Promise<{status?:string,plan?:string,hours?:string;day?:string;hour?:string;visits?:string;address?:string;need?:string}>}){
 const a=await currentAccount();if(!a||a.profile.role!=='family')redirect('/account');
 const {status,plan,hours,day,hour,visits,address,need}=await searchParams;
 const selected=carePlans.find(p=>p.id===plan);if(selected?.frequency==='daily'){const destination=careDestination({plan:selected.id});if(destination)redirect(destination);}
 const initialHours=[2,4,8].includes(Number(hours))?Number(hours):4;
 const [enabled,saved]=await Promise.all([bookingIntakeOpen(a),ownAddresses(a)]);const next=careDestination({plan:selected?.id??'baby-month',hours:initialHours,day,hour,visits,need});
 if(selected?.frequency==='monthly'&&!saved.error&&!saved.addresses.length)redirect(continuePath('/account/addresses',next));
 const {data,error}=await a.client.from('care_plan_requests').select('id,plan_id,status,created_at,requested_month,requested_hour,requested_minutes,requested_days,care_need').order('created_at',{ascending:false}).limit(30);
 return <main><Link href="/account">← Account</Link><section><h1>My care plans</h1><p><Link href="/account/new-request">Request daily or overnight care →</Link></p><Link className="primary" href="/account/subscriptions">Manage monthly care</Link><p>Request a quote. No subscription is active until a separate agreement is approved.</p>{selected?.frequency==='monthly'&&monthlyBudgets(selected.id).length>0&&<div className="monthly-tier-list"><h2>Budget examples for {selected.title}</h2><p className="note">These examples apply only to this service. The review section below updates for your selected service and hours.</p>{monthlyBudgets(selected.id).map(t=><div key={t.id} className="monthly-tier"><div><strong>{t.name}</strong><small>{t.hours} hours/day · {t.days} visits</small></div><div><strong>{formatMonthlyBudget(t.rupees)}</strong><small>/ month estimate</small></div></div>)}<p className="note">{monthlyBudgetNote} These are estimates only. Choose your preferred hours below. Staff reviews the final quote.</p></div>}{status&&<p role="status">{status==='saved'?'Monthly quote request submitted. Review the status below. No care or payment is confirmed.':status==='address'?'Choose an available service address before submitting.':status==='disabled'?'New monthly quote requests are not open yet.':'Unable to submit plan request. Check your details and retry.'}</p>}<CareBookingForm monthly initial={selected?.id??'baby-month'} allMonthly={!selected} initialHours={initialHours} initialDate={day} initialHour={hour} initialVisits={visits} initialNeed={need} initialAddress={address} addresses={saved.addresses} error={saved.error} months={nextCareMonths()} today="" lastDay="" action={requestPlan} bookingsOpen={enabled} status={status&&status!=='saved'?status:undefined}/><h2>Plan requests</h2>{error?<p>Plans could not be loaded.</p>:data?.length?<div className="services">{data.map(p=><article key={p.id}><h3>{carePlans.find(x=>x.id===p.plan_id)?.title||p.plan_id}</h3><p>{statusName(p.status)}</p>{p.requested_month&&<p>Requested: {p.requested_month} · {p.requested_minutes/60} hours × {p.requested_days} visits · {String(p.requested_hour).padStart(2,'0')}:00 IST · {needLabels[p.care_need as keyof typeof needLabels]}</p>}<Link href={'/account/visit-address?plan='+p.id} prefetch={false}>View service address →</Link></article>)}</div>:<p>No plan requests yet.</p>}</section></main>;
}
