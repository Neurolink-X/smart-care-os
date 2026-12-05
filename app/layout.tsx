import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import {seoOrigin} from '../lib/seo.mjs';
const origin=seoOrigin(process.env.CARE_APP_URL);
export const metadata: Metadata = {
  title:'Smart Care | Care for every generation',
  robots:{index:false,follow:false},
  ...(origin?{metadataBase:new URL(origin)}:{}),
  description:'Explore baby care, elderly assistance and home healthcare. Safety-first managed care.',
};
export default function RootLayout({children}:{children:ReactNode}) {
  return <html lang="en"><body>{children}</body></html>;
}
