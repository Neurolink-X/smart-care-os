import type {ReactNode} from 'react';
import Link from 'next/link';
import {PublicHeader,PublicFooter} from './public-shell';
import StructuredData from './structured-data';
export default function EditorialPage({path,title,description,kicker,children}:{path:string,title:string,description:string,kicker:string,children:ReactNode}){return <><PublicHeader/><main id="care-main" className="care-public care-editorial"><StructuredData name={title} description={description} path={path}/><nav className="care-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span><span>{title}</span></nav><section className="care-page-intro"><p className="eyebrow">{kicker}</p><h1>{title}</h1><p>{description}</p></section>{children}</main><PublicFooter/></>}
