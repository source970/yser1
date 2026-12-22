const SHELL='horizon-shell-v1', IMAGES='horizon-images-v1';
const assets=['./','./index.html','./style.css?v=horizon-offline-v1','./script.js?v=horizon-offline-v1','./banners.js?v=horizon-offline-v1','./firebase.js?v=horizon-offline-v1','./public-cache.js?v=1','./manifest.webmanifest?v=horizon-logo-v2','./assets/horizon-logo-display.webp','./assets/horizon-icon-v2-192.png','./assets/horizon-icon-v2-32.png','./assets/horizon-icon-v2-180.png','./assets/horizon-icon-v2-512.png','./assets/horizon-icon-v2-maskable-512.png','https://www.gstatic.com/firebasejs/12.17.0/firebase-app.js','https://www.gstatic.com/firebasejs/12.17.0/firebase-firestore.js'];
self.addEventListener('install',event=>event.waitUntil(caches.open(SHELL).then(cache=>cache.addAll(assets)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('horizon-')&&key!==SHELL&&key!==IMAGES).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
async function cacheImage(request){const cache=await caches.open(IMAGES);try{const response=await fetch(request);if(response.ok||response.type==='opaque'){try{await cache.put(request,response.clone());const keys=await cache.keys();await Promise.all(keys.slice(0,Math.max(0,keys.length-24)).map(k=>cache.delete(k)));}catch{/* Storage full: return network image. */}}return response;}catch{return (await cache.match(request))||(await caches.open(SHELL).then(c=>c.match(request)))||Response.error();}}
self.addEventListener('fetch',event=>{
  const req=event.request,url=new URL(req.url);if(req.method!=='GET')return;
  if(req.mode==='navigate'&&url.origin===self.location.origin){event.respondWith(fetch(req).catch(()=>caches.open(SHELL).then(c=>c.match('./index.html'))));return;}
  if(req.destination==='image'&&(url.origin===self.location.origin||url.hostname==='hgghh.b-cdn.net')){event.respondWith(cacheImage(req));return;}
  if(url.origin===self.location.origin||url.hostname==='www.gstatic.com'&&url.pathname.startsWith('/firebasejs/12.17.0/')){
    if(assets.some(asset=>new URL(asset,self.location.href).href===url.href))event.respondWith(caches.open(SHELL).then(async cache=>(await cache.match(req))||fetch(req)));
  }
});
