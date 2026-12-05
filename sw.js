// Uygulama dosyalarını önbelleğe alır: atölyede internet yokken de açılır.
const CACHE = "mdf-v12";
const PAYLASIM = "paylasim-mdf"; // galeriden "Paylaş → MDF Stok" ile gelen fotoğraf
const SHELL = ["./", "index.html", "manifest.json", "icon-192.png", "icon-512.png", "icon-180.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("mdf-") && k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  // Galeriden paylaşılan fotoğrafı al, sayfaya bırak
  if (e.request.method === "POST" && url.pathname.endsWith("/paylas")) {
    e.respondWith((async () => {
      try {
        const f = (await e.request.formData()).get("foto");
        if (f) await (await caches.open(PAYLASIM)).put(new URL("paylasilan-foto", self.registration.scope).href,
          new Response(f, { headers: { "content-type": f.type || "image/jpeg" } }));
      } catch {}
      return Response.redirect(new URL("./?paylasim=1", self.registration.scope).href, 303);
    })());
    return;
  }
  if (e.request.method !== "GET") return;
  // Firebase kütüphaneleri (sürümlü, değişmez): önce önbellek
  if (url.hostname === "www.gstatic.com" && url.pathname.startsWith("/firebasejs/")) {
    e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((res) => {
      const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return res;
    })));
    return;
  }
  if (url.origin !== location.origin) return;
  // no-cache: tarayıcının kendi önbelleği yerine her seferinde sunucuya sor (yeni sürüm hemen gelsin)
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then((res) => {
    const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
