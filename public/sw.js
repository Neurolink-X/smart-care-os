/* Never cache authenticated content, API responses or form submissions. */
const CACHE='smart-care-offline-v6';
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(['/offline.html','/care-icon.svg','/daykin-logo.svg','/daykin-app-icon-v2.svg'])));});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('smart-care-offline-')&&k!==CACHE).map(k=>caches.delete(k)))));});
self.addEventListener('fetch',event=>{
 const r=event.request;if(r.method!=='GET')return;if([self.location.origin+'/care-icon.svg',self.location.origin+'/daykin-logo.svg',self.location.origin+'/daykin-app-icon-v2.svg'].includes(r.url)){event.respondWith(fetch(r).catch(()=>caches.match(r).then(v=>v||Response.error())));return;}if(r.mode!=='navigate')return;
 const u=new URL(r.url);if(u.origin!==self.location.origin||!(['/','/plans','/plans/daily','/plans/monthly','/services','/find-care','/how-it-works','/caregivers','/safety','/about','/help','/privacy'].includes(u.pathname)||u.pathname.startsWith('/services/')))return;
 event.respondWith(fetch(r).catch(()=>caches.match('/offline.html').then(v=>v||Response.error())));
});
