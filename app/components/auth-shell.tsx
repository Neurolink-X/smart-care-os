import Link from 'next/link';
import Brand from './brand';
import type {ReactNode} from 'react';
export default function AuthShell({title,description,children}:{title:string;description:string;children:ReactNode}){
 return <main className="auth-main"><Brand/><section className="auth-card"><p className="eyebrow">DAYKIN ACCOUNT</p><h1>{title}</h1><p>{description}</p>{children}</section><p className="auth-footer"><Link href="/">Explore care</Link> · <Link href="/login">Sign in</Link> · <Link href="/privacy">Privacy &amp; data use</Link></p></main>;
}
