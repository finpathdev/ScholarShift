'use strict';
const cacheName='scholarshift-core-v25';
const files=['./decision.js?v=25','./decision.css?v=25','./','./catalog.js?v=24','./scan-tools.js?v=24','./colleges.json','./planner.js?v=24','./planner.css?v=24','./family.js?v=24','./index.html','./style.css?v=24','./model.js?v=24','./finance.js?v=24','./pages.js?v=24','./labs.js?v=24','./explore.js?v=24','./app.js?v=24','./tour.js?v=24','./learn.js?v=24','./trial.js?v=24','./reader.js?v=25','./install.js?v=24','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png'];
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
