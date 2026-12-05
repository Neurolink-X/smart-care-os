import Brand from './brand';
import type {ReactNode} from 'react';
export default function AuthShell({title,description,children}:{title:string;description:string;children:ReactNode}){
 return <main className="auth-main"><Brand/><section className="auth-card"><p className="eyebrow">SMART CARE ACCOUNT</p><h1>{title}</h1><p>{description}</p>{children}</section><p className="auth-footer"><a href="/">Explore care</a> · <a href="/login">Sign in</a></p></main>;
}
