import {test,expect} from '@playwright/test';
test('public catalogue stays available with accounts disabled',async({page})=>{
 await page.goto('/');await expect(page.getByRole('heading',{name:'Home care for your family’s every need'})).toBeVisible();
 await page.goto('/services/baby-care');await expect(page.getByRole('heading',{level:1})).toBeVisible();
 await page.goto('/account');await expect(page).toHaveURL(/\/login/);await expect(page.getByRole('heading',{name:'Accounts not open yet'})).toBeVisible();
});
test('closed booking selector never requests PIN or makes a fake booking',async({page})=>{let calls=0;await page.route('**/api/requests/preview',async route=>{calls++;await route.abort();});await page.goto('/find-care');await expect(page.getByLabel('PIN code')).toHaveCount(0);await expect(page.getByRole('heading',{name:'Care requests temporarily unavailable'})).toBeVisible();await expect(page.getByRole('button',{name:'Choose schedule'})).toHaveCount(0);await expect(page.getByRole('link',{name:'Contact care support'})).toHaveAttribute('href','/help');expect(calls).toBe(0);});
test('missing pages have safe navigation',async({page})=>{await page.goto('/unknown-care-page');await expect(page.getByRole('heading',{name:'Page not found'})).toBeVisible();await page.getByRole('link',{name:'Explore care'}).click();await expect(page).toHaveURL(/\/$/);});
test('liveness is explicit and does not expose internal configuration',async({request})=>{const r=await request.get('/api/health/live');expect(r.ok()).toBeTruthy();expect(await r.json()).toEqual({status:'ok',scope:'application'});});
test('public API rejects emergency requests and oversized payloads',async({request})=>{const r=await request.post('/api/requests/preview',{data:{serviceId:'elder-care',postalCode:'208001',shift:'day',emergency:true}});expect(r.status()).toBe(400);const large=await request.post('/api/requests/preview',{data:{x:'x'.repeat(5000)}});expect(large.status()).toBe(413);});
