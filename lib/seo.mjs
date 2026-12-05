import {brand} from './brand.mjs';
import {services} from './care.mjs';
export const publicPaths=['/','/plans','/plans/daily','/plans/monthly','/services','/find-care','/how-it-works','/caregivers','/safety','/about','/help','/privacy',...services.map(s=>'/services/'+s.id)];
export function seoOrigin(raw){
 try{const u=new URL(raw);if(u.protocol!=='https:'||u.username||u.password||u.pathname!=='/'||u.search||u.hash||['localhost','127.0.0.1','[::1]'].includes(u.hostname)||!u.hostname.includes('.'))return null;return u.origin;}catch{return null;}
}
export function indexAllowed(env=process.env){return env.CARE_INDEXING_ENABLED==='true'&&!!seoOrigin(env.CARE_APP_URL)&&(!env.VERCEL_ENV||env.VERCEL_ENV==='production');}
export function pageSeo(path,title,description,env=process.env){
 const origin=seoOrigin(env.CARE_APP_URL);const allowed=indexAllowed(env);
 return {title,description,robots:{index:allowed,follow:allowed},...(origin?{alternates:{canonical:origin+path},openGraph:{title,description,url:origin+path,siteName:brand.name,locale:'en_IN',type:'website'},twitter:{card:'summary',title,description}}:{})};
}
export function sitemapEntries(env=process.env){const origin=seoOrigin(env.CARE_APP_URL);return indexAllowed(env)&&origin?publicPaths.map(path=>({url:origin+path})):[];}
