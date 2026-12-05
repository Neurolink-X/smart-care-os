import {test,expect,type Page} from '@playwright/test';
async function closedIntake(page:Page){if(process.env.CARE_E2E_OPEN==='true')return false;await expect(page.getByRole('heading',{name:'Care requests temporarily unavailable'})).toBeVisible();await expect(page.getByRole('button',{name:'Choose schedule'})).toHaveCount(0);return true;}
test('monthly cards appear on relevant pages',async({page})=>{await page.goto('/');await expect(page.getByRole('link',{name:'View monthly plan'})).toHaveCount(2);await page.goto('/services/baby-care');await expect(page.getByRole('link',{name:'View monthly plan'})).toHaveCount(1);await page.goto('/services/home-nursing');await expect(page.getByRole('link',{name:'View monthly plan'})).toHaveCount(0);});
test('theme preference persists across reload and navigation',async({page})=>{await page.goto('/');await page.getByLabel('Appearance').selectOption('dark');await expect(page.locator('html')).toHaveAttribute('data-theme','dark');await page.goto('/plans');await expect(page.locator('html')).toHaveAttribute('data-theme','dark');await page.getByLabel('Appearance').selectOption('light');await expect(page.locator('html')).toHaveAttribute('data-theme','light');});
test('public pages avoid horizontal overflow',async({page})=>{for(const path of ['/','/plans','/services/baby-care','/login']){await page.goto(path);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBeTruthy();}});
test('installed standalone display hides app install prompt',async({page})=>{await page.addInitScript(()=>{Object.defineProperty(navigator,'standalone',{value:true,configurable:true});});await page.goto('/');await page.evaluate(()=>window.dispatchEvent(new Event('appinstalled')));await expect(page.getByRole('button',{name:'Download app'})).toHaveCount(0);});

test('service preview preselects correct care and guardian requirement',async({page})=>{await page.goto('/services/baby-care');await page.getByRole('link',{name:'Explore this care option'}).click();if(await closedIntake(page))return;await expect(page.getByRole('combobox',{name:'Care service',exact:true})).toHaveValue('baby-care');await expect(page.getByRole('button',{name:'Choose schedule'})).toBeVisible();await page.getByRole('combobox',{name:'Care service',exact:true}).selectOption('elder-care');await expect(page.getByLabel('I am the parent/legal guardian or have their approval.')).toHaveCount(0);});
test('care discovery has five service cards and FAQ opens',async({page})=>{await page.goto('/');await expect(page.locator('.care-service-grid .care-service-card')).toHaveCount(5);await page.getByText('How much does care cost?',{exact:true}).click();await expect(page.getByText('A quote depends on the service, location, hours and care requirements.',{exact:false})).toBeVisible();await page.locator('.care-service-card').filter({hasText:'Home nursing'}).click();await expect(page).toHaveURL(/services\/home-nursing/);await page.getByRole('link',{name:'Explore this care option'}).click();if(await closedIntake(page))return;await expect(page.getByRole('combobox',{name:'Care service',exact:true})).toHaveValue('home-nursing');});

test('mobile menu closes on selection and Escape',async({page,isMobile})=>{test.skip(!isMobile,'Mobile disclosure test');await page.goto('/');await page.getByRole('button',{name:'Open menu'}).click();await expect(page.getByRole('navigation',{name:'Mobile menu'})).toBeVisible();await page.keyboard.press('Escape');await expect(page.getByRole('button',{name:'Open menu'})).toHaveAttribute('aria-expanded','false');await page.getByRole('button',{name:'Open menu'}).click();await page.getByRole('navigation',{name:'Mobile menu'}).getByRole('link',{name:'Explore services'}).click();await expect(page.getByRole('navigation',{name:'Mobile menu'})).toBeHidden();await expect(page).toHaveURL(/\/services$/);});

test('dedicated public pages render',async({page})=>{for(const path of ['/services','/find-care','/how-it-works','/caregivers','/safety','/about','/help']){await page.goto(path);await expect(page.getByRole('heading',{level:1})).toBeVisible();await expect(page.getByRole('link',{name:'Daykin home'}).first()).toBeVisible();}});
test('daily plans grouped by care type',async({page})=>{await page.goto('/plans');await expect(page.locator('.care-plan-category')).toHaveCount(2);await expect(page.locator('.care-plan-option')).toHaveCount(4);});

test('fresh visitor defaults to light even on a dark system',async({page})=>{
 await page.emulateMedia({colorScheme:'dark'});
 await page.goto('/');
 await expect(page.locator('html')).toHaveAttribute('data-theme','light');
 await expect(page.getByLabel('Appearance')).toHaveValue('light');
});
test('find care opens its own functional route',async({page})=>{
 await page.goto('/');
 await page.getByRole('link',{name:'Find the right care'}).click();
 await expect(page).toHaveURL(/\/find-care$/);
 if(await closedIntake(page))return;await expect(page.getByRole('combobox',{name:'Care service',exact:true})).toBeVisible();
 await expect(page.getByLabel('PIN code')).toHaveCount(0);
});
test('public brand and install identity agree',async({page,request})=>{
 await page.goto('/');
 await expect(page.getByRole('link',{name:'Daykin home'}).first()).toBeVisible();
 const res=await request.get('/manifest.webmanifest');
 expect(res.ok()).toBeTruthy();
 const manifest=await res.json();
 expect(manifest.name).toBe('Daykin');
 expect(manifest.short_name).toBe('Daykin');
 expect(manifest.id).toBe('/');
});

test('homepage follows the approved reference section order without inline booking form',async({page})=>{await page.goto('/');await expect(page.getByRole('heading',{level:1})).toHaveText(/Trusted Home Care.*for Every Stage of Life/);await expect(page.getByLabel('PIN code')).toHaveCount(0);const order=await page.locator('main section[id]').evaluateAll(nodes=>nodes.map(n=>n.id));expect(order).toEqual(['services','how-care-works','monthly-care','request']);});

test('local photographic hero and every service image load instead of illustration fallback',async({page})=>{
 await page.goto('/');
 const hero=page.locator('.care-hero img.care-art');
 await expect(hero).toHaveAttribute('src',/\/images\/care\/family-(640|1200)\.webp$/);
 await expect(hero).toHaveAttribute('srcset',/family-640\.webp 640w.*family-1200\.webp 1200w/);
 await expect(hero).toHaveAttribute('fetchpriority','high');
 await expect.poll(()=>hero.evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0)).toBe(true);
 const photos=page.locator('.care-service-grid img.care-art');
 await expect(photos).toHaveCount(5);
 for(const img of await photos.all()){
  await img.scrollIntoViewIfNeeded();
  await expect(img).toHaveAttribute('src',/\/images\/care\/[a-z-]+-480\.webp$/);
  await expect(img).toHaveAttribute('loading','lazy');
  await expect.poll(()=>img.evaluate((el:HTMLImageElement)=>el.complete&&el.naturalWidth>0)).toBe(true);
 }
 await page.goto('/plans');
 await expect(page.locator('.care-plan-category img.care-art')).toHaveCount(2);
 await expect(page.locator('.monthly-card img.care-art')).toHaveCount(2);
 for(const img of await page.locator('.care-plan-category img.care-art,.monthly-card img.care-art').all()){
  await img.scrollIntoViewIfNeeded();
  await expect(img).toHaveAttribute('src',/\/images\/care\/(baby-care|elder-care)-(480|960)\.webp$/);
  await expect.poll(()=>img.evaluate((el:HTMLImageElement)=>el.complete&&el.naturalWidth>0)).toBe(true);
 }
});

test('daily and monthly tabs navigate to a new page from the top',async({page})=>{
 await page.goto('/plans');
 await page.getByRole('link',{name:'Daily & overnight',exact:true}).click();
 await expect(page).toHaveURL(/\/plans\/daily$/);
 await expect(page.getByRole('heading',{level:1})).toHaveText('Daily and overnight care');
 await expect.poll(()=>page.evaluate(()=>window.scrollY)).toBeLessThanOrEqual(2);
 await page.getByRole('link',{name:'Monthly',exact:true}).click();
 await expect(page).toHaveURL(/\/plans\/monthly$/);
 await expect(page.getByRole('link',{name:'View monthly plan'})).toHaveCount(2);
 await expect.poll(()=>page.evaluate(()=>window.scrollY)).toBeLessThanOrEqual(2);
 await page.getByRole('link',{name:'View monthly plan'}).first().click();
 await expect(page).toHaveURL(/\/find-care\?plan=baby-month$/);
 if(await closedIntake(page))return;await expect(page.getByRole('combobox',{name:'Care service',exact:true})).toHaveValue('baby-care');
});
test('night plan preserves its correct service and shift',async({page})=>{
 await page.goto('/plans/daily');
 await page.locator('.care-plan-option').filter({hasText:'Night senior assistance'}).getByRole('link',{name:'Explore plan'}).click();
 await expect(page).toHaveURL(/\/find-care\?plan=elder-night$/);
 if(await closedIntake(page))return;await expect(page.getByRole('combobox',{name:'Care service',exact:true})).toHaveValue('elder-care');
 await expect.poll(()=>page.evaluate(()=>window.scrollY)).toBeLessThanOrEqual(2);
 await page.getByRole('button',{name:'Choose schedule'}).click();await expect(page.getByLabel('Preferred shift')).toHaveValue('night');
 await expect(page.getByRole('heading',{name:'Daily visit schedule'})).toBeFocused();
 await expect(page.locator('.care-stepper [aria-current="step"]')).toContainText('Schedule');
});
test('invalid public selection safely defaults to general care preview',async({page})=>{
 await page.goto('/find-care?service=invalid&plan=unknown');
 if(await closedIntake(page))return;await expect(page.getByRole('combobox',{name:'Care service',exact:true})).toHaveValue('elder-care');
 await page.getByRole('button',{name:'Choose schedule'}).click();await expect(page.getByLabel('Preferred shift')).toHaveValue('day');
});

test('integrated Daykin wordmark and bright palette stay visible across public pages',async({page,request})=>{
 for(const path of ['/','/services','/plans/monthly','/find-care','/login']){
  await page.goto(path);
  const logo=page.getByRole('link',{name:'Daykin home'}).first().locator('.daykin-logo-light');
  await expect(logo).toBeVisible();
  await expect.poll(()=>logo.evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0)).toBe(true);
  expect(await logo.evaluate(el=>el.getBoundingClientRect().width)).toBeGreaterThan(100);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBeTruthy();
 }
 await page.goto('/');
 await expect(page.locator('.care-header')).toHaveCSS('background-color','rgb(255, 255, 255)');
 await expect(page.locator('.care-header .primary')).toHaveCSS('background-color','rgb(21, 87, 214)');
 await page.getByLabel('Appearance').selectOption('dark');
 await expect(page.locator('.care-header .daykin-logo-dark')).toBeVisible();
 await expect(page.locator('.care-header .daykin-logo-light')).toBeHidden();
 const manifest=await (await request.get('/manifest.webmanifest')).json();
 expect(manifest.theme_color).toBe('#1557D6');expect(manifest.name).toBe('Daykin');
});

test('public navigation stays in the same document and worker photos resolve',async({page})=>{await page.goto('/');await page.evaluate(()=>{document.documentElement.dataset.navigationProbe='same-document'});await page.locator('footer').getByRole('link',{name:'Caregiver opportunities'}).click();await expect(page).toHaveURL(/\/caregivers$/);await expect(page.locator('html')).toHaveAttribute('data-navigation-probe','same-document');const images=page.locator('main img.care-photo');await expect(images).toHaveCount(6);for(const img of await images.all()){await img.scrollIntoViewIfNeeded();await expect.poll(()=>img.evaluate((x:HTMLImageElement)=>x.complete&&x.naturalWidth>0)).toBeTruthy();}});

test('affordable monthly budgets and care continuation remain consistent',async({page})=>{await page.goto('/plans/monthly');await expect(page.getByRole('heading',{level:1})).toHaveText('Monthly care plans');await expect(page.getByText('₹5,999',{exact:true})).toBeVisible();await expect(page.getByText('₹6,999',{exact:true})).toBeVisible();await expect(page.getByText('2 hours/day · 24 visits')).toHaveCount(2);await expect(page.getByText('Indicative daytime budget',{exact:false})).toBeVisible();await page.getByRole('link',{name:'View monthly plan'}).first().click();await expect(page).toHaveURL(/plan=baby-month/);if(await closedIntake(page))return;await page.getByRole('button',{name:'Choose schedule'}).click();await expect(page.getByLabel('Hours per visit')).toBeVisible();});
test('icon-only menu and branded manifest keep accessible identity',async({page,request,isMobile})=>{await page.goto('/');if(isMobile){const button=page.getByRole('button',{name:'Open menu'});await expect(button).toBeVisible();await expect(button).toHaveText('');await expect(button.locator('svg')).toBeVisible();}const manifest=await (await request.get('/manifest.webmanifest')).json();expect(manifest.icons.every((x:{src:string})=>x.src==='/daykin-app-icon-v2.svg')).toBe(true);const icon=await request.get('/daykin-app-icon-v2.svg');expect(icon.ok()).toBe(true);expect(await icon.text()).toContain('<title>Daykin</title>');await expect(page.locator('.care-hero-integrated .care-hero-art img')).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBeTruthy();});

// The mobile hero should preserve the entire photo, not crop people to a narrow column.
test('homepage hero keeps full photograph below content on narrow screens',async({page})=>{
 for(const width of [320,393,760,1024,1440]){
  await page.setViewportSize({width,height:850});await page.goto('/');
  const hero=page.locator('.care-hero-integrated'),photo=hero.locator('img.care-photo');
  await expect.poll(()=>photo.evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0)).toBeTruthy();
  await expect(photo).toHaveCSS('object-fit','contain');
  await expect(hero).toBeVisible();await expect(photo).toBeVisible();await expect(hero.locator('.care-launch-note')).toBeVisible();
  const {rect,picture,note}=await hero.evaluate(el=>{const read=(node:Element)=>{const r=node.getBoundingClientRect();return {width:r.width,height:r.height,y:r.y};};return {rect:read(el),picture:read(el.querySelector('img.care-photo')!),note:read(el.querySelector('.care-launch-note')!)};});
  expect(rect.width).toBeGreaterThan(0);expect(picture.width).toBeGreaterThan(0);expect(picture.height).toBeGreaterThan(0);expect(note.height).toBeGreaterThan(0);
  const ratio=await photo.evaluate((img:HTMLImageElement)=>img.naturalWidth/img.naturalHeight);
  expect(Math.abs(picture.width/picture.height-ratio)).toBeLessThan(0.08);
  if(width<=760){expect(picture.width/rect.width).toBeGreaterThan(.97);expect(picture.y).toBeGreaterThanOrEqual(note.y+note.height-1);}
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBeTruthy();
 }
});
