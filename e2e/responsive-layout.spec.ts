import {test,expect} from '@playwright/test';
const routes=['/','/plans','/plans/daily','/plans/monthly','/services','/services/baby-care','/services/elder-care','/services/home-nursing','/services/recovery-care','/services/physiotherapy','/find-care','/how-it-works','/caregivers','/safety','/about','/help','/privacy','/login','/register','/forgot-password'];
test('public pages fit mobile, tablet and desktop without horizontal scrolling',async({page,isMobile})=>{
 test.setTimeout(120000);
 const widths=isMobile?[320,393]:[768,1440];
 for(const width of widths){
  await page.setViewportSize({width,height:850});
  for(const route of routes){
   await page.goto(route);await expect(page.getByRole('heading',{level:1})).toBeVisible();
   const fits=await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1);
   expect(fits,route+' at '+width+'px').toBeTruthy();
  }
 }
});
test('monthly cards retain inner padding, visible navigation and readable text',async({page,isMobile})=>{
 for(const width of (isMobile?[320,393]:[768,1440])){
  await page.setViewportSize({width,height:850});await page.goto('/plans/monthly');
  const tabs=page.getByRole('navigation',{name:'Plan categories'});
  for(const name of ['All plans','Daily & night','Monthly'])await expect(tabs.getByRole('link',{name,exact:true})).toBeVisible();
  await expect(tabs.getByRole('link',{name:'Monthly',exact:true})).toHaveAttribute('aria-current','page');
  for(const selector of ['.monthly-overview-banner','.monthly-clinical-note']){
   const card=page.locator(selector);await expect(card).toBeVisible();
   const geometry=await card.evaluate(el=>{const style=getComputedStyle(el),r=el.getBoundingClientRect();const text=[...el.querySelectorAll('h2,p,a')].map(node=>node.getBoundingClientRect());return {padding:parseFloat(style.paddingLeft),right:parseFloat(style.paddingRight),contained:text.every(x=>x.left>=r.left+10&&x.right<=r.right-10),fits:el.scrollWidth<=el.clientWidth+1};});
   expect(geometry.padding).toBeGreaterThanOrEqual(16);expect(geometry.right).toBeGreaterThanOrEqual(16);expect(geometry.contained).toBeTruthy();expect(geometry.fits).toBeTruthy();
  }
  const footer=page.locator('footer');for(const name of ['Care services','Explore Daykin','Help & safety','Account']){const group=footer.getByRole('group',{name,exact:true});await expect(group.getByRole('heading',{name,exact:true})).toBeVisible();for(const link of await group.getByRole('link').all())await expect(link).toBeVisible();}
  await expect(footer.getByRole('link',{name:'Privacy & data use'})).toBeVisible();
 }
});

test('monthly cards and care preference form use the available width',async({page,isMobile})=>{test.skip(!isMobile,'Mobile width regression');for(const width of [320,393,430]){await page.setViewportSize({width,height:850});for(const route of ['/','/plans','/plans/monthly','/services/baby-care','/find-care?plan=baby-month','/find-care']){await page.goto(route);const card=page.locator(route.startsWith('/find-care')?'.care-finder-form':'.monthly-card').first();await expect(card).toBeVisible();const dimensions=await card.evaluate(el=>({width:el.getBoundingClientRect().width,main:el.closest('main')!.clientWidth,viewport:window.innerWidth}));expect(dimensions.width/dimensions.viewport,route+' '+width).toBeGreaterThan(.9);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBeTruthy();}}});
test('monthly preview retains selected service and daytime scope without falsely booking',async({page})=>{await page.goto('/find-care?plan=baby-month');const service=page.getByRole('combobox',{name:'Care service',exact:true}),shift=page.getByRole('combobox',{name:'Preferred shift',exact:true});await expect(service).toHaveValue('baby-care');await expect(service.locator('option')).toHaveCount(1);await expect(shift).toHaveValue('day');await expect(shift.locator('option')).toHaveCount(1);await page.getByLabel('PIN code').fill('208001');await page.getByLabel('I am the parent/legal guardian or have their approval.').check();await page.getByLabel('This is not an emergency.').check();await page.getByRole('button',{name:'Preview request'}).click();await expect(page.getByRole('status')).toContainText('Bookings are not open yet');await expect(page.getByRole('link',{name:'Continue to monthly quote'})).toHaveCount(0);await page.getByRole('link',{name:'Change monthly plan'}).click();await expect(page).toHaveURL(/\/plans\/monthly$/);});
