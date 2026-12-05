import {BrandArtwork} from './components/brand';
import {brand} from '../lib/brand.mjs';
export default function Loading(){return <main className="care-loading-shell" role="status" aria-live="polite"><div className="daykin-loading-brand" aria-label={brand.name}><BrandArtwork/></div><p>Loading your care options…</p><div className="care-loading-progress" aria-hidden="true"/></main>}
