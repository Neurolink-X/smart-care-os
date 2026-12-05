import {test,expect} from '@playwright/test';
test('public HTTP contracts: valid preview cannot create a booking; invalid requests fail',async({request})=>{
 const data={serviceId:'elder-care',postalCode:'208001',shift:'day',emergency:false};
 const ok=await request.post('/api/requests/preview',{data});expect(ok.status()).toBe(200);expect(await ok.json()).toMatchObject({status:'preview_only'});expect(ok.headers()['cache-control']).toContain('no-store');
 for(const invalid of [{...data,postalCode:'123'},{...data,serviceId:'baby-care',guardianConsent:false},{...data,emergency:true},{...data,serviceId:'not-a-service'}])expect((await request.post('/api/requests/preview',{data:invalid})).status()).toBe(400);
 expect((await request.post('/api/requests/preview',{data:'{',headers:{'content-type':'application/json'}})).status()).toBe(400);
 expect((await request.post('/api/requests/preview',{data:'test',headers:{'content-type':'text/plain'}})).status()).toBe(415);
 expect((await request.post('/api/requests/preview',{data:{x:'x'.repeat(5000)}})).status()).toBe(413);
});
test('liveness, readiness and evidence HTTP access boundaries',async({request})=>{
 const live=await request.get('/api/health/live');expect(live.status()).toBe(200);expect(await live.json()).toEqual({status:'ok',scope:'application'});
 expect((await request.post('/api/health/live')).status()).toBe(405);
 for(const path of ['/api/health/ready','/api/evidence/11111111-1111-4111-8111-111111111111/22222222-2222-4222-8222-222222222222']){const r=await request.get(path);expect(r.status()).toBe(404);expect(r.headers()['cache-control']).toContain('no-store');}
 const confirm=await request.get('/auth/confirm?token=synthetic-test',{maxRedirects:0});expect(confirm.status()).toBe(503);expect(confirm.headers()['cache-control']).toContain('no-store');
});
