// GitHub replaces this label on each release so all files update together.
const prefix='exhale-static-';
const version=prefix+'4f9eb959770ac602f5b942d8e1b633ff906e3a40';
const root=self.registration.scope;
const files=['index.html','style.css','app.js','member.js','space.js','care.js','sky.js','config.js','supabase.js',
  'shore-phone.webp','shore-wide.webp','cove.webp','dusk.webp','mark.svg',
  'DMSans.ttf','Lora.ttf','Lora-Italic.ttf','manifest.webmanifest',
  'icon-180.png','icon-192.png','icon-512.png'];
const urls=new Set(files.map(f=>new URL(f,root).href));

self.addEventListener('install',event=>{
  event.waitUntil(caches.open(version).then(cache=>cache.addAll(
    [...urls].map(url=>new Request(url,{cache:'reload'}))
  )));
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys()){
      if(key.startsWith(prefix)&&key!==version)await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin!==self.location.origin)return;
  url.search='';
  const key=url.href===root?new URL('index.html',root).href:url.href;
  // No authentication, user content, API responses or APK downloads.
  if(!urls.has(key))return;
  event.respondWith(caches.open(version).then(async cache=>
    (await cache.match(key))||fetch(req)
  ));
});
