import Link from 'next/link';
import {brand} from '../../lib/brand.mjs';
export default function Brand(){return <Link className="brand brand-lockup" href="/" aria-label={brand.name+' home'}><img src="/care-icon.svg" width={40} height={40} alt=""/><span className="brand-word">EverNest<span> Care</span></span></Link>;}
