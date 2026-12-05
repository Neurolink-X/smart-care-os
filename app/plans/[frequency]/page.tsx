import type {Metadata} from 'next';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {brand} from '../../../lib/brand.mjs';
import {pageSeo} from '../../../lib/seo.mjs';
import {carePlans} from '../../../lib/plans.mjs';
import EditorialPage from '../../components/editorial-page';
import MonthlyCards from '../../components/monthly-cards';
import CareArt from '../../components/care-art';
const variants={daily:{title:'Daily and overnight care',description:'Choose daytime or overnight assistance according to your family’s routine.'},monthly:{title:'Monthly care plans',description:'Explore recurring childcare and elderly assistance with agreed schedules and reviewed quotes.'}};
export function generateStaticParams(){return [{frequency:'daily'},{frequency:'monthly'}]}
export async function generateMetadata({params}:{params:Promise<{frequency:string}>}):Promise<Metadata>{const {frequency}=await params;if(frequency!=='daily'&&frequency!=='monthly')return {robots:{index:false,follow:false}};const v=variants[frequency];return pageSeo('/plans/'+frequency,v.title+' | '+brand.name,v.description)}
export default async function PlanFrequency({params}:{params:Promise<{frequency:string}>}){const {frequency}=await params;if(frequency!=='daily'&&frequency!=='monthly')notFound();const v=variants[frequency];return <EditorialPage path={'/plans/'+frequency} title={v.title} description={v.description} kicker="CARE ON YOUR SCHEDULE"><nav className="care-plan-nav" aria-label="Plan categories"><Link href="/plans">All plans</Link><Link href="/plans/daily" aria-current={frequency==='daily'?'page':undefined}>Daily & night</Link><Link href="/plans/monthly" aria-current={frequency==='monthly'?'page':undefined}>Monthly</Link></nav>{frequency==='monthly'?<MonthlyCards/>:<section className="care-section"><div className="care-plan-groups">{['baby-care','elder-care'].map(id=><article key={id} className="care-plan-category"><CareArt id={id} wide/><div className="care-plan-category-copy"><h2>{id==='baby-care'?'Childcare':'Senior assistance'}</h2>{carePlans.filter(p=>p.frequency==='daily'&&p.serviceId===id).map(p=><div key={p.id} className="care-plan-option"><div><h3>{p.title}</h3><p>{p.description}</p></div><Link className="secondary-action" href={'/find-care?plan='+p.id}>Explore plan →</Link></div>)}</div></article>)}</div></section>}<section className="care-careers"><div><h2>Need help choosing?</h2><p>Compare service options before selecting a schedule.</p></div><Link className="primary" href="/find-care">Find care →</Link></section></EditorialPage>}
