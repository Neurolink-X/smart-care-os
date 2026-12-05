import type {MetadataRoute} from 'next';
import {seoOrigin,indexAllowed} from '../lib/seo.mjs';
export default function robots():MetadataRoute.Robots{
 const origin=seoOrigin(process.env.CARE_APP_URL);
 // Allow crawlers to read noindex on private entry pages; authorization remains server-side.
 return indexAllowed()?{rules:{userAgent:'*',allow:'/',disallow:'/api/'},...(origin?{sitemap:origin+'/sitemap.xml'}:{})}:{rules:{userAgent:'*',disallow:'/'}};
}
