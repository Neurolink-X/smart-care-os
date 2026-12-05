import type {MetadataRoute} from 'next';
import {sitemapEntries} from '../lib/seo.mjs';
export default function sitemap():MetadataRoute.Sitemap{return sitemapEntries();}
