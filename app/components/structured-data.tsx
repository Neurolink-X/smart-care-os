import {brand} from '../../lib/brand.mjs';
import {seoOrigin,indexAllowed} from '../../lib/seo.mjs';
export default function StructuredData({name,description,path}:{name:string;description:string;path:string}){
 const origin=seoOrigin(process.env.CARE_APP_URL);if(!origin||!indexAllowed())return null;
 const data={'@context':'https://schema.org','@type':'WebPage',name,description,url:origin+path,isPartOf:{'@type':'WebSite',name:brand.name,url:origin},inLanguage:'en-IN'};
 return <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(data).replace(/</g,'\\u003c')}}/>;
}
