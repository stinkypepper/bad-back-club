// Offline. deploy.sh fills in the two stamps: one for the app, one for the pictures.
const APP='bbc-app-20879792',PICS='bbc-pics-f095a85d';
const SHELL=['./','index.html','style.css','app.js','engine.js','program.js','manifest.webmanifest','fonts/hanken.woff2','icon-192.png','icon-180.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(APP).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('bbc-')&&n!=APP&&n!=PICS).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!='GET'||u.origin!=location.origin)return;
  const pic=u.pathname.includes('/moves/');
  e.respondWith(caches.open(pic?PICS:APP).then(async c=>{
    const hit=await c.match(e.request,{ignoreSearch:true})||(e.request.mode=='navigate'&&await c.match('index.html'));if(hit)return hit;
    const r=await fetch(e.request);if(pic&&r.ok)c.put(e.request,r.clone());return r;
  }));
});
