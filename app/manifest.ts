import type {MetadataRoute} from 'next';
export default function manifest():MetadataRoute.Manifest{
 return {name:'Nesvo',short_name:'Nesvo',description:'Care for every generation',start_url:'/',scope:'/',display:'standalone',background_color:'#FAF7F0',theme_color:'#153E50',icons:[{src:'/care-icon.svg',sizes:'any',type:'image/svg+xml',purpose:'any'},{src:'/care-icon.svg',sizes:'any',type:'image/svg+xml',purpose:'maskable'}]};
}
