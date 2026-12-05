import type {MetadataRoute} from 'next';
export default function manifest():MetadataRoute.Manifest{
 return {name:'Smart Care OS',short_name:'Smart Care',description:'Care for every generation',start_url:'/',scope:'/',display:'standalone',background_color:'#f8faf9',theme_color:'#126454',icons:[{src:'/care-icon.svg',sizes:'any',type:'image/svg+xml',purpose:'any'},{src:'/care-icon.svg',sizes:'any',type:'image/svg+xml',purpose:'maskable'}]};
}
