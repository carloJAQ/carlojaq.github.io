// Permite abrir Salud Alto sin señal (en el auto). Con internet, siempre trae la versión nueva.
const CACHE = 'salud-alto-v54';
const ARCHIVOS = ['./', './index.html', './manifest.json', './icono-192.png', './icono-512.png', './portada.webp', './viaje3d.html', './viaje3d-carga.js', './escena.js', './motores.js', './musica.js', './fuentes/montserrat-800.woff2', './fuentes/montserrat-500.woff2'];
// Voces grabadas (VOICEVOX). Se guardan una por una: si alguna falla, la app igual queda sin señal.
// Pesados y opcionales: el mapa de verdad, el modelo del Alto y las voces. Se guardan uno
// por uno para que, si alguno falla, la app igual quede completa.
const PESADOS = ['./modelos/alto-mapa.webp', './modelos/alto-gl2.glb', './tres/three.min.js', './tres/GLTFLoader.js',
  './mapa/maplibre-gl.mjs', './mapa/maplibre-gl-worker.mjs', './mapa/maplibre-gl.css'];
const VOCES = [].concat(...['zundamon', 'nurse', 'no7'].map(v => ['enc', 'vel', 'apag', 'gps', 'viaje'].map(k => './voces/' + v + '-' + k + '.mp3')));
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c =>
  c.addAll(ARCHIVOS.map(u => new Request(u, { cache: 'reload' })))
   .then(() => Promise.all(PESADOS.concat(VOCES).map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {}))))
)); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('salud-alto') && k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.searchParams.has('state')) return;      // vuelta de Spotify: trae un código de un solo uso, no se guarda
  e.respondWith(fetch(url.href, { cache: 'no-cache', credentials: 'same-origin' })
    .then(r => { if (r.ok) { const copia = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); } return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match('./index.html'))));
});
