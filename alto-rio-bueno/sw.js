// Permite jugar sin señal. Con internet, siempre trae la versión nueva.
const CACHE = 'alto-rio-bueno-v2';
const ARCHIVOS = ['./', './index.html', './juego.js', './ciudad.js', './auto3d.js', './sonido.js', './fx.js', './relojes.js', './riobueno.json', './terreno.webp', './modelos/alto-gl2.glb', './tres/three.min.js', './tres/GLTFLoader.js',
  './manifest.json', './icono-192.png', './icono-512.png', './fuentes/montserrat-800.woff2', './fuentes/montserrat-500.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS.map(u => new Request(u, { cache: 'reload' }))))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('alto-rio-bueno') && k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(fetch(url.href, { cache: 'no-cache', credentials: 'same-origin' })
    .then(r => { if (r.ok) { const copia = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('./index.html') : Response.error()))));
});
