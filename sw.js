/* Opens without internet, and picks up a new version of the app whenever there is internet. Never touches your products. */
const C='cosmetics-app-1',FILES=['./',...[1,2,3,4,5].flatMap(n=>[`manifest-${n}.webmanifest`,`icon-${n}-180.png`,`icon-${n}-192.png`])];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==C&&n.startsWith('cosmetics-app-')).map(n=>caches.delete(n)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!=='GET')return;
  if(/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))return e.respondWith(caches.open(C).then(async c=>{const h=await c.match(q);if(h)return h;const r=await fetch(q);if(r.ok||r.type==='opaque')c.put(q,r.clone());return r}));
  if(u.origin!==location.origin||!q.url.startsWith(registration.scope))return;
  /* the background remover is big and never changes under this name, so it is fetched once */
  if(u.pathname.includes('/cut-1/'))return e.respondWith(caches.open(C).then(async c=>{const h=await c.match(q.url);if(h)return h;const r=await fetch(q);if(r.ok)await c.put(q.url,r.clone());return r}));
  const page=q.mode==='navigate',key=page?'./':q;
  e.respondWith(caches.open(C).then(async c=>{const old=await c.match(key);const net=fetch(page?new Request('./',{cache:'no-cache'}):q).then(r=>{if(r.ok)c.put(key,r.clone());return r});if(!old)return net;net.catch(()=>{});
    return Promise.race([net.then(r=>r.ok?r:old,()=>old),new Promise(k=>setTimeout(k,4000,old))])}))});
