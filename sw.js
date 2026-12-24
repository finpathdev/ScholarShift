'use strict';
const cacheName='scholarshift-core-v22';
const files=['./','./planner.js?v=22','./planner.css?v=22','./family.js?v=22','./index.html','./style.css?v=22','./model.js?v=22','./finance.js?v=22','./pages.js?v=22','./labs.js?v=22','./explore.js?v=22','./app.js?v=22','./tour.js?v=22','./learn.js?v=22','./trial.js?v=22','./reader.js?v=22','./install.js?v=22','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png'];
const allowed = new Set(files.map(path=>new URL(path,self.registration.scope).href));
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(files.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})))));
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys()) if(key.startsWith('scholarshift-core-') && key!==cacheName) await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||!allowed.has(request.url)) return;
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName);
    if(request.mode==='navigate'){
      try {
        const response=await fetch(request);
        if(response.ok) return response;
      } catch {}
    }
    return await cache.match(request) || fetch(request);
  })());
});
