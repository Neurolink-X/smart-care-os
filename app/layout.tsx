import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import './responsive.css';
import ThemeControl from './components/theme-control';
import RouteTop from './components/route-top';
import InstallApp from './components/install-app';
import {brand} from '../lib/brand.mjs';
import {seoOrigin} from '../lib/seo.mjs';
export const viewport:Viewport={themeColor:brand.theme};
const origin=seoOrigin(process.env.CARE_APP_URL);
export const metadata: Metadata = {
  title:brand.name+' | '+brand.tagline,
  robots:{index:false,follow:false},
  icons:{icon:'/care-icon.svg',apple:'/daykin-app-icon-v2.svg'},
  ...(origin?{metadataBase:new URL(origin)}:{}),
  description:'Explore baby care, elderly assistance and home healthcare. Safety-first managed care.',
};
export default function RootLayout({children}:{children:ReactNode}) {
  return <html lang="en"><body><RouteTop/>{children}<div className="site-preferences"><ThemeControl/><InstallApp/></div></body></html>;
}
