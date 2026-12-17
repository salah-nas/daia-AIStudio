// The build supplies paths and integrity hashes from this release only.
const version = "__VERSION__";
const files = "__ASSETS__";
const scope = self.registration.scope;
const prefix = "rack-roll:"+scope+":";
const name = prefix+version;
const urls = new Set(files.map(item=>new URL(item.name,scope).href));
const index = new URL("index.html",scope).href;

self.addEventListener("install",event=>{
  // A partial download or unexpected login redirect must never replace a good cache.
  event.waitUntil(caches.open(name).then(cache=>cache.addAll(files.map(item=>
    new Request(new URL(item.name,scope),{
      integrity:item.integrity, redirect:"error", credentials:"omit", cache:"reload"
    })
  ))));
});

self.addEventListener("activate",event=>{
  event.waitUntil((async()=>{
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key!==name) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener("fetch",event=>{
  const request = event.request;
  if (request.method!=="GET") return;
  const url = request.url===scope ? index : request.url;
  if (!urls.has(url)) return;
  // Match a shell with its own hashed assets. New builds activate after old tabs close.
  event.respondWith(caches.open(name).then(async cache=>(await cache.match(url)) || fetch(request)));
});
