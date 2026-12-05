import type {MetadataRoute} from 'next';
import {brand} from '../lib/brand.mjs';
export default function manifest():MetadataRoute.Manifest{
 return {id:'/',name:brand.name,short_name:brand.shortName,description:brand.tagline,start_url:'/',scope:'/',display:'standalone',background_color:brand.background,theme_color:brand.theme,icons:[{src:'/care-icon.svg',sizes:'any',type:'image/svg+xml',purpose:'any'},{src:'/care-icon.svg',sizes:'any',type:'image/svg+xml',purpose:'maskable'}]};
}
