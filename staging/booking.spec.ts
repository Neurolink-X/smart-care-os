import {test,expect,type Browser,type Page} from '@playwright/test';
const required=(key:string)=>{const v=process.env[key];if(!v)throw Error('Missing staging configuration: '+key);return v;};
async function login(browser:Browser,role:string){const context=await browser.newContext({baseURL:required('STAGING_BASE_URL')});const page=await context.newPage();page.setDefaultTimeout(20000);page.setDefaultNavigationTimeout(30000);console.log('Authenticating synthetic role: '+role);await page.goto('/login');await page.getByLabel('Email',{exact:true}).fill(required('STAGING_'+role+'_EMAIL'));await page.getByLabel('Password',{exact:true}).fill(required('STAGING_'+role+'_PASSWORD'));await page.getByRole('button',{name:'Sign in',exact:true}).click();await expect(page).toHaveURL(/\/account(?:\?|$)/);return {context,page};}
const localDay=(offset:number)=>new Date(Date.now()+19800000+offset*86400000).toISOString().slice(0,10);
async function notify(page:Page,message:string){await page.goto('/account/notifications');await expect(page.getByRole('heading',{name:message,exact:true}).first()).toBeVisible();}
test('real authenticated customer -> admin -> caregiver -> super admin -> confirmation',async({browser})=>{
 test.setTimeout(300000);
 const sessions=[];try{
 const customerContext=await browser.newContext({baseURL:required('STAGING_BASE_URL')});sessions.push(customerContext);const customer={context:customerContext,page:await customerContext.newPage()};customer.page.setDefaultTimeout(20000);customer.page.setDefaultNavigationTimeout(30000);
 const worker=await login(browser,'CAREGIVER');sessions.push(worker.context);
 const admin=await login(browser,'ADMIN');sessions.push(admin.context);
 const superAdmin=await login(browser,'SUPER_ADMIN');sessions.push(superAdmin.context);
 const other=await login(browser,'OTHER_FAMILY');sessions.push(other.context);
 const dispatcher=await login(browser,'DISPATCHER');sessions.push(dispatcher.context);
 const reviewer=await login(browser,'REVIEWER');sessions.push(reviewer.context);
 console.log('All synthetic roles authenticated');
 const day=localDay(2),pin=required('STAGING_TEST_PIN'),suffix=Date.now().toString(36),street='Synthetic QA Street '+suffix,phone='9876543210';
 await worker.page.goto('/account/availability');await worker.page.getByLabel('Start',{exact:true}).fill(day+'T09:00');await worker.page.getByLabel('End',{exact:true}).fill(day+'T11:00');await worker.page.getByLabel('Service PIN').fill(pin);await worker.page.getByRole('button',{name:'Add shift'}).click();await expect(worker.page.getByText('Availability saved.',{exact:true})).toBeVisible();
 console.log('Worker availability saved');
 await customer.page.goto('/find-care?service=elder-care');await customer.page.getByRole('button',{name:'Choose schedule'}).click();await customer.page.getByLabel('Preferred date').fill(day);await customer.page.getByRole('button',{name:'Review selection'}).click();await customer.page.getByRole('button',{name:'Sign in & continue'}).click();const dialog=customer.page.getByRole('dialog',{name:'Sign in to continue'});await dialog.getByLabel('Email',{exact:true}).fill(required('STAGING_FAMILY_EMAIL'));await dialog.getByLabel('Password',{exact:true}).fill(required('STAGING_FAMILY_PASSWORD'));await dialog.getByRole('button',{name:'Sign in',exact:true}).click();
 await expect(customer.page).toHaveURL(/\/account\/new-request/);
 await expect(customer.page.getByRole('heading',{name:'Request care',exact:true})).toBeVisible();await expect(customer.page.getByText('Saved addresses could not be loaded. Please retry.',{exact:true})).toHaveCount(0);await customer.page.locator('select[name="addressId"]').selectOption('new');
 await customer.page.getByLabel('Adult contact name').fill('Synthetic QA Adult');await customer.page.getByLabel('Mobile number').fill(phone);await customer.page.getByLabel('House / flat and street').fill(street);await customer.page.getByLabel('Locality',{exact:true}).fill('QA locality');await customer.page.getByLabel('City / district').fill('Kanpur');await customer.page.getByLabel('State',{exact:true}).fill('UP');await customer.page.getByLabel('PIN code').fill(pin);
 await expect(customer.page).toHaveURL(/\/account\/new-request/);await expect(customer.page.getByLabel('Preferred date')).toHaveValue(day);await expect(customer.page.getByRole('combobox',{name:'Start time (IST)'})).toHaveValue('09:00');await expect(customer.page.getByRole('combobox',{name:'Hours',exact:true})).toHaveValue('2');await expect(customer.page.getByLabel('House / flat and street')).toHaveValue(street);await customer.page.getByLabel('This is not an emergency.').check();await customer.page.getByRole('button',{name:'Submit care request'}).click();await expect(customer.page.getByText('Care request received.',{exact:false})).toBeVisible();
 console.log('Customer request submitted');
 const link=await customer.page.getByRole('link',{name:'View service address'}).first().getAttribute('href');const id=new URL(link!,'https://local.invalid').searchParams.get('request');expect(id).toMatch(/^[0-9a-f-]{36}$/);
 await other.page.goto('/account/requests');await expect(other.page.locator('a[href*="'+id+'"]')).toHaveCount(0);
 const route='/account/staff?section=bookings&request='+id;
 await admin.page.goto(route);await expect(admin.page.getByText(street,{exact:false}).first()).toBeVisible();await expect(admin.page.getByText(phone,{exact:false}).first()).toBeVisible();
 await dispatcher.page.goto(route);await expect(dispatcher.page.getByText(street,{exact:false}).first()).toBeVisible();
 await reviewer.page.goto(route);await expect(reviewer.page.getByText(street,{exact:false})).toHaveCount(0);
 await superAdmin.page.goto(route);await expect(superAdmin.page.getByText(street,{exact:false}).first()).toBeVisible();await expect(superAdmin.page.getByText(phone,{exact:false}).first()).toBeVisible();await expect(superAdmin.page.getByRole('button',{name:'Find and reserve caregiver'})).toHaveCount(0);await expect(superAdmin.page.getByRole('button',{name:'Send booking offer'})).toHaveCount(0);
 await worker.page.goto('/account/bookings');const offer=worker.page.locator('article').filter({hasText:'Provisional offer; scope subject to care-team review.'}).filter({hasText:'QA locality'});await expect(offer).toHaveCount(1);await expect(offer.getByText(street,{exact:false})).toHaveCount(0);await expect(offer.getByText(phone,{exact:false})).toHaveCount(0);await offer.getByRole('button',{name:'Accept offer'}).click();
 await superAdmin.page.goto(route);await expect(superAdmin.page.getByRole('button',{name:'Confirm booking',exact:true})).toHaveCount(0);
 await customer.page.goto('/account/bookings');await customer.page.locator('article').filter({hasText:street}).getByRole('button',{name:'Accept offer'}).click();
 await superAdmin.page.goto(route);await superAdmin.page.getByLabel('I have verified the required consent, safety checks and evidence for this action.').check();await superAdmin.page.getByRole('button',{name:'Confirm booking',exact:true}).click();await expect(superAdmin.page.getByText('Booking confirmed. Customer and caregiver have been notified.',{exact:true})).toBeVisible();
 await worker.page.goto('/account/bookings');await expect(worker.page.locator('article').filter({hasText:'Provisional offer; scope subject to care-team review.'}).getByText(street,{exact:false})).toBeVisible();await expect(worker.page.locator('article').filter({hasText:'Provisional offer; scope subject to care-team review.'}).locator('a[href="tel:+91'+phone+'"]')).toBeVisible();
 await customer.page.goto('/account/bookings');await expect(customer.page.locator('article').filter({hasText:suffix}).getByText('Booking confirmed. Your care visit is scheduled.',{exact:true})).toBeVisible();
 for(const p of [customer.page,worker.page])await notify(p,'Your care visit is confirmed. View the booking details.');
 await admin.page.goto(route);await admin.page.getByLabel('I have verified the required consent, safety checks and evidence for this action.').check();await admin.page.getByRole('button',{name:'Cancel booking',exact:true}).click();await expect(admin.page.getByText('Booking cancelled.',{exact:true})).toBeVisible();
 await worker.page.goto('/account/bookings');await expect(worker.page.locator('article').filter({hasText:'Provisional offer; scope subject to care-team review.'}).getByText(street,{exact:false})).toHaveCount(0);
 await customer.page.goto('/account/plans?plan=elder-month&hours=8');await customer.page.getByRole('combobox',{name:'Care service',exact:true}).selectOption('recovery-month');await expect(customer.page.getByLabel('Hours per visit')).toHaveValue('8');await expect(customer.page.getByText('Recovery care requires an individual quote.',{exact:true})).toBeVisible();await expect(customer.page.getByRole('button',{name:'Request monthly quote'})).toBeVisible();
 }finally{await Promise.allSettled(sessions.map(session=>session.close()));}
});
test('staging finder responds within budget and does not cache authenticated pages',async({request,page})=>{const start=Date.now();const r=await request.get('/find-care');expect(r.ok()).toBeTruthy();expect(Date.now()-start).toBeLessThan(5000);const a=await request.get('/account',{maxRedirects:0});expect(a.headers()['cache-control']??'').not.toMatch(/(?:^|,)\s*public/);await page.goto('/account');await expect(page).toHaveURL(/\/login(?:\?|$)/);});

test('local signup identity and role request appear in super admin directory',async({browser})=>{
 test.skip(process.env.DAYKIN_DISPOSABLE_LOCAL!=='true','Disposable local auth fixture only');
 const context=await browser.newContext({baseURL:required('STAGING_BASE_URL')});const page=await context.newPage();const admin=await login(browser,'SUPER_ADMIN');
 try{
 const email=required('STAGING_NEW_ACCOUNT_EMAIL');
 await admin.page.goto('/account/access-review?filter=unassigned');
 const pre=admin.page.locator('article').filter({hasText:email});
 await expect(pre).toContainText('Synthetic Directory User');await expect(pre).toContainText('Account type not selected');
 await page.goto('/login');await page.getByLabel('Email',{exact:true}).fill(email);await page.getByLabel('Password',{exact:true}).fill(required('STAGING_NEW_ACCOUNT_PASSWORD'));await page.getByRole('button',{name:'Sign in',exact:true}).click();
 await expect(page).toHaveURL(/\/auth\/access/);await expect(page.getByLabel('Full name')).toHaveValue('Synthetic Directory User');await page.getByLabel('Full name').fill('Synthetic Updated Name');await page.getByLabel('I am at least 18 years old.').check();await page.getByRole('button',{name:'Request account access'}).click();await expect(page.getByText('Your account is awaiting approval.',{exact:false})).toBeVisible();
 await admin.page.goto('/account/access-review?filter=pending');
 const pending=admin.page.locator('article').filter({hasText:email});await expect(pending).toContainText('Synthetic Updated Name');await expect(pending).toContainText('family');await expect(pending).toContainText('Verified');
 await pending.getByLabel('I reviewed this account request against the onboarding record.').check();await pending.getByRole('button',{name:'Approve access'}).click();await expect(admin.page.getByText('Decision recorded.',{exact:true})).toBeVisible();
 await page.goto('/auth/access');await expect(page).toHaveURL(/\/account(?:\?|$)/);
 await page.goto('/account/access-review');await expect(page).toHaveURL(/\/account$/);
 }finally{await Promise.allSettled([context.close(),admin.context.close()]);}
});
