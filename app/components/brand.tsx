import Link from 'next/link';
import {brand} from '../../lib/brand.mjs';
export function BrandArtwork(){return <span className="daykin-artwork"><img className="daykin-logo-light" src="/daykin-logo.svg" width={190} height={48} alt=""/><img className="daykin-logo-dark" src="/daykin-logo-dark.svg" width={190} height={48} alt=""/></span>}
export default function Brand(){return <Link className="brand brand-lockup" href="/" aria-label={brand.name+' home'}><BrandArtwork/></Link>;}
