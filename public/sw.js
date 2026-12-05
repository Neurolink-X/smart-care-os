/* Never cache authenticated content, API responses or form submissions. */
const CACHE='smart-care-offline-v2';
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.add('/offline.html')));});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('smart-care-offline-')&&k!==CACHE).map(k=>caches.delete(k)))));});
self.addEventListener('fetch',event=>{
 const r=event.request;if(r.method!=='GET'||r.mode!=='navigate')return;
 const u=new URL(r.url);if(u.origin!==self.location.origin||!(['/','/plans','/services','/find-care','/how-it-works','/caregivers','/safety','/about','/help'].includes(u.pathname)||u.pathname.startsWith('/services/')))return;
 event.respondWith(fetch(r).catch(()=>caches.match('/offline.html').then(v=>v||Response.error())));
});
