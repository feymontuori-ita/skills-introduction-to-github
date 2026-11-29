/* TODAY. service worker: the whole app works offline after the first load.
   - Pages: network first, fall back to the cached copy.
   - /_next/static, fonts, icons: cache first (file names are content-hashed).
   - "warm": fetch every screen + the files it needs, so screens you haven't
     opened yet still work offline. Never caches redirects (e.g. to /login). */
const VERSION = "today-v3";
const PAGES = ["/", "/reset", "/library", "/reset-60", "/settings"];
const EXTRA = ["/manifest.webmanifest", "/icons/icon-192.png", "/icons/apple-touch-icon.png"];

async function put(cache, url, res) {
  if (res && res.ok && !res.redirected && res.type === "basic") await cache.put(url, res);
}

async function warm() {
  const cache = await caches.open(VERSION);
  const assets = new Set(EXTRA);
  for (const page of PAGES) {
    try {
      const res = await fetch(page, { credentials: "same-origin", cache: "no-store" });
      if (!res.ok || res.redirected) continue; // signed out: nothing to warm
      const html = await res.clone().text();
      await put(cache, page, res);
      for (const m of html.matchAll(/\/_next\/static\/[^"'\\\s)]+/g)) assets.add(m[0]);
    } catch {}
  }
  for (const a of [...assets]) {
    if (!a.endsWith(".css")) continue;
    try {
      const css = await (await fetch(a)).text();
      for (const m of css.matchAll(/url\((\/_next\/static\/[^)"']+)\)/g)) assets.add(m[1]);
    } catch {}
  }
  await Promise.all(
    [...assets].map(async (a) => {
      if (await cache.match(a)) return;
      try {
        await put(cache, a, await fetch(a));
      } catch {}
    }),
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
      .then(() => warm()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "warm") event.waitUntil(warm());
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // never touch Supabase/AI traffic
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/auth/")) return;

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then(async (res) => {
          if (res.ok && !res.redirected) {
            const cache = await caches.open(VERSION);
            await cache.put(url.pathname, res.clone());
          }
          return res;
        })
        .catch(async () => {
          const cache = await caches.open(VERSION);
          return (await cache.match(url.pathname)) || (await cache.match("/")) || Response.error();
        }),
    );
    return;
  }

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/") || /\.(woff2?|png|svg)$/.test(url.pathname)) {
    event.respondWith(
      caches.open(VERSION).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        await put(cache, req, res.clone());
        return res;
      }),
    );
  }
});
