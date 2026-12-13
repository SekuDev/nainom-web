// The production build replaces this marker with a hash of all shipped assets.
const RELEASE='__NAINOM_RELEASE__';
const CACHE='nainom-web-release-'+RELEASE;
const ASSETS=['./','./index.html','./app.html','./entry.js','./landing.js','./landing.css','./icon-192.png','./icon-512.png','./styles.css','./app.js','./engine.mjs','./cloud.mjs','./icon.svg','./manifest.webmanifest'];
const urls=new Set(ASSETS.map(a=>new URL(a,self.registration.scope).href));
self.addEventListener('install',e=>e.waitUntil((async()=>{const cache=await caches.open(CACHE);try{await cache.addAll(ASSETS.map(a=>new Request(new URL(a,self.registration.scope),{cache:'reload'})))}catch(err){await caches.delete(CACHE);throw err}})()));
// Normal browser activation when all old tabs close; explicit opt-in otherwise.
self.addEventListener('message',e=>{if(e.data?.type==='NAINOM_ACTIVATE_UPDATE')e.waitUntil(self.skipWaiting())});
self.addEventListener('activate',e=>e.waitUntil((async()=>{await Promise.all((await caches.keys()).filter(k=>k.startsWith('nainom-web-')&&k!==CACHE).map(k=>caches.delete(k)));await self.clients.claim()})()));
// A release's controlled app shell stays coherent even during a new deployment.
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==self.location.origin)return;const normalized=new URL(u.pathname,u.origin).href;if(e.request.mode==='navigate'&&u.href.startsWith(self.registration.scope)){const relative=u.pathname.slice(new URL(self.registration.scope).pathname.length);const page=relative==='app'||relative==='app.html'?'./app.html':relative===''||relative==='index.html'?'./index.html':null;if(page){e.respondWith(caches.open(CACHE).then(async c=>await c.match(page)||fetch(e.request)));return}}if(urls.has(normalized)){e.respondWith(caches.open(CACHE).then(async c=>await c.match(normalized)||fetch(e.request)))}});