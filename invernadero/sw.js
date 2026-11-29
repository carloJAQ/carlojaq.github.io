// Guarda la app en el teléfono para que abra rápido y sin señal (los datos siguen necesitando internet).
const CACHE = 'invernadero-v13';
const SHELL = ['./', 'index.html', 'config.js', 'shim.js', 'vendor/supabase.js', 'vendor/591.supabase.js', 'vendor/three.min.js', 'vendor/OrbitControls.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // Supabase y fuentes van directo a la red
  // Red primero (para recibir actualizaciones); si no hay señal, la copia guardada.
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
