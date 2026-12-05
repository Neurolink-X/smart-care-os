import {test,expect} from '@playwright/test';
test('unconfigured staging pages default to noindex and empty sitemap',async({page,request})=>{
 await page.goto('/');await expect(page.locator('head meta[name="robots"]')).toHaveAttribute('content',/noindex/);
 const robots=await request.get('/robots.txt');expect(robots.ok()).toBeTruthy();expect(await robots.text()).toContain('Disallow: /');
 const sitemap=await request.get('/sitemap.xml');expect(sitemap.ok()).toBeTruthy();expect(await sitemap.text()).not.toContain('<loc>');
});
test('public service pages have distinct title, private auth stays non-indexable',async({page,request})=>{
 await page.goto('/services/baby-care');await expect(page).toHaveTitle(/EverNest Care/);const title=await page.title();await page.goto('/services/elder-care');expect(await page.title()).not.toBe(title);
 const login=await request.get('/login');expect(login.headers()['x-robots-tag']).toContain('noindex');expect(login.headers()['cache-control']).toContain('no-store');
});
test('monitoring readiness has no anonymous details',async({request})=>{const r=await request.get('/api/health/ready');expect(r.status()).toBe(404);expect(await r.text()).toBe('');});
