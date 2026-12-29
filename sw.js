/* Einkaufskorb: App startet auch ohne Netz. Seite immer frisch, falls Netz da ist; Daten von GitHub laufen hier nie durch. */
const C = 'ek-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('/v.txt')) return;
  const app = u.pathname.endsWith('/app.bin'), frisch = u.searchParams.has('n');
  const name = u.origin + u.pathname + (app ? '?v=' + u.searchParams.get('v') : '');
  e.respondWith((async () => {
    const c = await caches.open(C), alt = await c.match(name);
    if (app && alt && !frisch) return alt;
    const netz = fetch(q.url, { cache: 'no-cache' }).then(async r => {
      if (r.ok) { if (app) for (const k of await c.keys()) if (k.url.includes('/app.bin') && k.url !== name) await c.delete(k); await c.put(name, r.clone()); }
      return r;
    });
    if (!alt) return netz;
    netz.catch(() => {});
    return Promise.race([netz.catch(() => alt), new Promise(r => setTimeout(() => r(alt), 4000))]);
  })());
});
