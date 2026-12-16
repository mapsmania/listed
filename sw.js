const V='listed-v11',TILES='listed-tiles',IMG='listed-img';
const SHELL=['./','index.html','manifest.json','icon-192.png','icon-512.png','icon-maskable-512.png','apple-touch-icon.png'];
const EXTRA=['https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js','https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css','https://mapsmania.github.io/listed/listed.json'];
self.addEventListener('install',e=>{e.waitUntil((async()=>{
  const c=await caches.open(V);await c.addAll(SHELL);
  await Promise.all(EXTRA.map(u=>c.add(u).catch(()=>{})));   /* one failure must not break install */
  self.skipWaiting()})())});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>![V,TILES,IMG].includes(x)).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});

async function trim(c,max){const k=await c.keys();for(let i=0;i<k.length-max;i++)await c.delete(k[i])}
async function cacheFirst(r,name,max){
  const c=await caches.open(name),hit=await c.match(r);if(hit)return hit;
  try{const res=await fetch(r);if(res.ok||res.type==='opaque'){await c.put(r,res.clone());trim(c,max)}return res}catch(e){return Response.error()}}
async function networkFirst(r,name){
  const c=await caches.open(name);
  try{const res=await fetch(r);if(res.ok)c.put(r,res.clone());return res}catch(e){return (await c.match(r))||Response.error()}}
async function swr(r){
  const c=await caches.open(V),hit=await c.match(r);
  const net=fetch(r).then(res=>{if(res.ok||res.type==='opaque')c.put(r,res.clone());return res}).catch(()=>null);
  if(hit){net;return hit}
  const res=await net;if(res)return res;
  return (r.mode==='navigate'&&(await c.match('./')))||Response.error()}

self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET')return;
  if(u.hostname.endsWith('openfreemap.org')){            /* basemap: tiles/glyphs/sprites cached on first view, style JSON kept fresh */
    return e.respondWith(/\.(pbf|png|webp|jpg|avif)$/.test(u.pathname)?cacheFirst(r,TILES,2500):networkFirst(r,TILES))}
  if(r.destination==='image'&&u.origin!==location.origin)return e.respondWith(cacheFirst(r,IMG,40));
  e.respondWith(swr(r));
});
