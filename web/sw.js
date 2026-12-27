// The production build replaces this marker with a hash of all shipped assets.
const RELEASE='__NAINOM_RELEASE__';
const CACHE='nainom-web-release-'+RELEASE;
const ASSETS=['./','./coast.css','./coast.mjs','./reminders.mjs','./week.mjs','./review.mjs','./Manrope_400Regular.woff','./Manrope_700Bold.woff','./Manrope-OFL.txt','./NainomSerif-Bold.woff','./Playfair-OFL.txt','./objects.webp','./bay-dawn.webp','./bay-day.webp','./bay-night.webp','./index.html','./app.html','./entry.js','./landing.js','./landing.css','./landing-atelier.css','./cinema.css','./cinema.js','./cinema-type.css','./cinema-world.css','./cinema-app.css','./icon-192.png','./icon-512.png','./styles.css','./glass.css','./atelier.css','./release.css','./feedback.mjs','./motion.mjs','./app.js','./engine.mjs','./backup.mjs','./vault.mjs','./ascension-data.mjs','./ascension.mjs','./ascension.css','./designcore.css','./calendar.mjs','./DMSans_400Regular.woff','./DMSans_700Bold.woff','./Fraunces_400Regular_Italic.woff','./DM-Sans-OFL.txt','./Fraunces-OFL.txt','./lake.webp','./cloud.mjs','./online.mjs','./guide.mjs','./medicine-intelligence.mjs','./icon.svg','./manifest.webmanifest'];
const urls=new Set(ASSETS.map(a=>new URL(a,self.registration.scope).href));
self.addEventListener('install',e=>e.waitUntil((async()=>{const cache=await caches.open(CACHE);try{await Promise.all(ASSETS.map(async a=>{const request=new Request(new URL(a,self.registration.scope),{cache:'reload'});const response=await fetch(request);if(!response.ok||response.type==='opaque'||new URL(response.url).origin!==self.location.origin)throw new Error('Asset unavailable: '+a);const safe=response.redirected?new Response(await response.arrayBuffer(),{status:response.status,statusText:response.statusText,headers:response.headers}):response;await cache.put(request,safe)}))}catch(err){await caches.delete(CACHE);throw err}})()));
// Normal browser activation when all old tabs close; explicit opt-in otherwise.
self.addEventListener('message',e=>{if(e.data?.type==='NAINOM_ACTIVATE_UPDATE')e.waitUntil(self.skipWaiting());else if(e.data?.type==='NAINOM_GET_RELEASE'&&e.ports?.[0])e.ports[0].postMessage({release:RELEASE})});
self.addEventListener('activate',e=>e.waitUntil((async()=>{await Promise.all((await caches.keys()).filter(k=>k.startsWith('nainom-web-')&&k!==CACHE).map(k=>caches.delete(k)));await self.clients.claim()})()));
// A release's controlled app shell stays coherent even during a new deployment.
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==self.location.origin)return;const normalized=new URL(u.pathname,u.origin).href;if(e.request.mode==='navigate'&&u.href.startsWith(self.registration.scope)){const relative=u.pathname.slice(new URL(self.registration.scope).pathname.length);const page=relative==='app'||relative==='app.html'?'./app.html':relative===''||relative==='index.html'?'./index.html':null;if(page){e.respondWith(caches.open(CACHE).then(async c=>await navigationResponse(c,page,e.request)));return}}if(urls.has(normalized)){e.respondWith(caches.open(CACHE).then(async c=>await c.match(normalized)||fetch(e.request)))}});
// Redirected responses cannot be returned to Chromium navigation requests (redirect mode manual).
async function navigationResponse(cache,page,request){const response=await cache.match(page);if(!response)return fetch(request);if(!response.redirected)return response;return new Response(await response.arrayBuffer(),{status:response.status,statusText:response.statusText,headers:response.headers})}

self.addEventListener('notificationclick',event=>{
 if(event.notification.tag!=='nainom-review')return;
 event.notification.close();
 event.waitUntil((async()=>{
  const url=new URL('./app',self.registration.scope);
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const page=windows.find(w=>w.url.split(/[?#]/)[0].replace(/\.html$/,'')===url.href);
  if(!page)return self.clients.openWindow(url.href+'#today');
  await page.focus();
  page.postMessage({type:'NAINOM_REVIEW'});
 })());
});
