'use strict';
const cacheName='scholarshift-core-v21';
const files=['./','./family.js?v=21','./index.html','./style.css?v=21','./model.js?v=21','./finance.js?v=21','./pages.js?v=21','./labs.js?v=21','./explore.js?v=21','./app.js?v=21','./tour.js?v=21','./learn.js?v=21','./trial.js?v=21','./reader.js?v=21','./install.js?v=21','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png'];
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
