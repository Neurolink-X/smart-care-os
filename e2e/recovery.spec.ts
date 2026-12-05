import {test,expect,type Page} from '@playwright/test';
async function fillPreview(page:Page){
 await page.getByLabel('PIN code').fill('208001');
 await page.getByLabel('This is not an emergency.').check();
 await page.getByRole('button',{name:'Preview request'}).click();
}
test('public catalogue stays available with accounts disabled',async({page})=>{
 await page.goto('/');await expect(page.getByRole('heading',{name:'Home care for your family’s every need'})).toBeVisible();
 await page.goto('/services/baby-care');await expect(page.getByRole('heading',{level:1})).toBeVisible();
 await page.goto('/account');await expect(page).toHaveURL(/\/login/);await expect(page.getByRole('heading',{name:'Accounts not open yet'})).toBeVisible();
});
test('public preview retries once and recovers',async({page})=>{
 let calls=0;await page.route('**/api/requests/preview',async route=>{calls++;if(calls===1)await route.fulfill({status:503,body:'private failure'});else await route.continue();});
 await page.goto('/find-care');await fillPreview(page);await expect(page.getByRole('status')).toContainText('Care preferences checked');expect(calls).toBe(2);
});
test('persistent outage keeps preview local without false success',async({page})=>{
 let calls=0;await page.route('**/api/requests/preview',async route=>{calls++;await route.fulfill({status:503,body:'private failure'});});
 await page.goto('/find-care');await fillPreview(page);await expect(page.getByRole('status')).toContainText('You can review your care preferences');await expect(page.getByRole('status')).not.toContainText('private failure');expect(calls).toBe(2);
});
test('missing pages have safe navigation',async({page})=>{await page.goto('/unknown-care-page');await expect(page.getByRole('heading',{name:'Page not found'})).toBeVisible();await page.getByRole('link',{name:'Explore care'}).click();await expect(page).toHaveURL(/\/$/);});
test('liveness is explicit and does not expose internal configuration',async({request})=>{const r=await request.get('/api/health/live');expect(r.ok()).toBeTruthy();expect(await r.json()).toEqual({status:'ok',scope:'application'});});
test('public API rejects emergency requests and oversized payloads',async({request})=>{const r=await request.post('/api/requests/preview',{data:{serviceId:'elder-care',postalCode:'208001',shift:'day',emergency:true}});expect(r.status()).toBe(400);const large=await request.post('/api/requests/preview',{data:{x:'x'.repeat(5000)}});expect(large.status()).toBe(413);});
