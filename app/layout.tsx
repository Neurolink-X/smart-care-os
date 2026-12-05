import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
export const metadata: Metadata = {
  title:'Smart Care | Care for every generation',
  description:'Explore baby care, elderly assistance and home healthcare. Safety-first managed care.',
};
export default function RootLayout({children}:{children:ReactNode}) {
  return <html lang="en"><body>{children}</body></html>;
}
