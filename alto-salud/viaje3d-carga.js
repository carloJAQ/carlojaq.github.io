// Salud Alto · Viaje en 3D: lee el viaje guardado en este teléfono y baja el mapa de esa zona.
// El recorrido nunca sale del teléfono: solo se piden imágenes satelitales y relieve por cuadros del mapa.
let CAMPOS, DATOS, ORIGEN, VIAJE = null, MAPA = {};
const SAT = (z, x, y) => `https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2020_3857/default/g/${z}/${y}/${x}.jpg`;
const DEM = (z, x, y) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;
const tX = (lon, z) => (lon + 180) / 360 * 2 ** z, tY = (lat, z) => (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * 2 ** z;
const lonT = (x, z) => x / 2 ** z * 360 - 180, latT = (y, z) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / 2 ** z))) * 180 / Math.PI;

// Lector mínimo de mapas vectoriales (Mapbox Vector Tile, protobuf): solo las capas pedidas
function leerMVT(buf, capas) {
  const b = new Uint8Array(buf), out = {};
  const varint = s => { let r = 0, m = 1, c; do { c = b[s.p++]; r += (c & 127) * m; m *= 128; } while (c & 128); return r; };
  const saltar = (s, t) => { if (t === 0) varint(s); else if (t === 1) s.p += 8; else if (t === 2) { const n = varint(s); s.p += n; } else if (t === 5) s.p += 4; };
  const texto = (a, z) => new TextDecoder().decode(b.subarray(a, z));
  const empaq = s => { const n = varint(s), fin = s.p + n, r = []; const q = { p: s.p }; while (q.p < fin) r.push(varint(q)); s.p = fin; return r; };
  const valor = (s, fin) => { let v = null; const dv = new DataView(b.buffer, b.byteOffset); while (s.p < fin) { const k = varint(s), f = k >> 3, t = k & 7;
    if (f === 1) { const n = varint(s); v = texto(s.p, s.p + n); s.p += n; } else if (f === 2) { v = dv.getFloat32(s.p, true); s.p += 4; } else if (f === 3) { v = dv.getFloat64(s.p, true); s.p += 8; }
    else if (f === 4 || f === 5) v = varint(s); else if (f === 6) { const z = varint(s); v = z % 2 ? -(z + 1) / 2 : z / 2; } else if (f === 7) v = !!varint(s); else saltar(s, t); } return v; };
  const s = { p: 0 };
  while (s.p < b.length) { const k = varint(s);
    if ((k >> 3) !== 3 || (k & 7) !== 2) { saltar(s, k & 7); continue; }
    const n = varint(s), fin = s.p + n; let nombre = '', ext = 4096; const keys = [], vals = [], feats = [];
    const ini = s.p;
    while (s.p < fin) { const k2 = varint(s), f = k2 >> 3, t = k2 & 7;
      if (f === 1) { const m = varint(s); nombre = texto(s.p, s.p + m); s.p += m; if (!capas.includes(nombre)) { s.p = fin; break; } }
      else if (f === 2) { const m = varint(s); feats.push([s.p, s.p + m]); s.p += m; }
      else if (f === 3) { const m = varint(s); keys.push(texto(s.p, s.p + m)); s.p += m; }
      else if (f === 4) { const m = varint(s); vals.push(valor(s, s.p + m)); }
      else if (f === 5) ext = varint(s); else saltar(s, t); }
    s.p = fin; if (!capas.includes(nombre)) continue;
    out[nombre] = feats.map(([a, z]) => { const q = { p: a }; let tags = [], tipo = 0, geo = [];
      while (q.p < z) { const k3 = varint(q), f = k3 >> 3, t = k3 & 7; if (f === 2) tags = empaq(q); else if (f === 3) tipo = varint(q); else if (f === 4) geo = empaq(q); else saltar(q, t); }
      const props = {}; for (let i = 0; i < tags.length; i += 2) props[keys[tags[i]]] = vals[tags[i + 1]];
      const lineas = []; let x = 0, y = 0, cur = null;
      for (let i = 0; i < geo.length;) { const c = geo[i++], cmd = c & 7, cnt = c >> 3;
        if (cmd === 7) { if (cur && cur.length) cur.push(cur[0]); continue; }
        for (let j = 0; j < cnt; j++) { const dx = geo[i++], dy = geo[i++]; x += dx % 2 ? -(dx + 1) / 2 : dx / 2; y += dy % 2 ? -(dy + 1) / 2 : dy / 2;
          if (cmd === 1) { cur = []; lineas.push(cur); } cur.push([x / ext, y / ext]); } }
      return { tipo, props, lineas }; });
  }
  return out;
}

// Edificios y puentes de OpenStreetMap (mapas vectoriales de OpenFreeMap, esquema OpenMapTiles)
const VEC_INDICE = 'https://tiles.openfreemap.org/planet';
async function bajarBuf(url) {
  const c = await cacheP; let r = c ? await c.match(url).catch(() => null) : null;
  if (!r) { r = await fetch(url, { mode: 'cors' }); if (!r.ok) throw new Error(r.status); if (c) c.put(url, r.clone()).catch(() => {}); }
  return await r.arrayBuffer();
}
async function plantillaVec() {
  try { const r = await fetch(VEC_INDICE, { mode: 'cors' }); const j = await r.json(); return j.tiles[0]; } catch (e) { return null; }
}
const CALLES = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor'];
function leerVectores(buf, x, y, z, edif, puentes) {
  const d = leerMVT(buf, ['building', 'transportation']), ll = ([u, v]) => [latT(y + v, z), lonT(x + u, z)];
  (d.building || []).forEach(f => { const h = Math.max(3, +f.props.render_height || 5), h0 = +f.props.render_min_height || 0; let actual = null;
    f.lineas.forEach(l => { let A = 0; for (let i = 0; i < l.length - 1; i++) A += l[i][0] * l[i + 1][1] - l[i + 1][0] * l[i][1];
      if (A > 0) { const cx = l.reduce((s, p) => s + p[0], 0) / l.length, cy = l.reduce((s, p) => s + p[1], 0) / l.length;
        actual = cx >= 0 && cx < 1 && cy >= 0 && cy < 1 && h > h0 ? { anillo: l.map(ll), hoyos: [], h, h0 } : null; if (actual) edif.push(actual); }
      else if (actual) actual.hoyos.push(l.map(ll)); }); });
  (d.transportation || []).forEach(f => { if (f.props.brunnel !== 'bridge' || !CALLES.includes(f.props.class)) return;
    f.lineas.forEach(l => { if (l.length > 1) puentes.push({ clase: f.props.class, capa: +f.props.layer || 1, linea: l.map(ll) }); }); });
}
function estado(txt) { const c = document.getElementById('cargando'); if (c) c.textContent = txt; }
function aviso(html) { document.getElementById('pagina').hidden = true; const a = document.getElementById('aviso'); a.hidden = false; a.innerHTML = html; }

function leerViaje(id) {
  return new Promise((res, rej) => {
    const r = indexedDB.open('salud-alto');
    r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('viajes')) d.createObjectStore('viajes', { keyPath: 'id' }); if (!d.objectStoreNames.contains('rutas')) d.createObjectStore('rutas', { keyPath: 'id' }); };
    r.onerror = () => rej(r.error);
    r.onsuccess = () => { const q = r.result.transaction('viajes').objectStore('viajes').get(id); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); };
  });
}

// Cuadros del mapa: se guardan en el teléfono para abrir más rápido la próxima vez
const cacheP = ('caches' in window) ? caches.open('alto-mapas').catch(() => null) : Promise.resolve(null);
async function bajarImg(url, crudo) {
  const c = await cacheP; let r = c ? await c.match(url).catch(() => null) : null;
  if (!r) { r = await fetch(url, { mode: 'cors' }); if (!r.ok) throw new Error(r.status); if (c) c.put(url, r.clone()).catch(() => {}); }
  const b = await r.blob();
  if ('createImageBitmap' in window) { try { return await createImageBitmap(b, crudo ? { colorSpaceConversion: 'none', premultiplyAlpha: 'none' } : undefined); } catch (e) {} }
  return await new Promise((ok, mal) => { const im = new Image(), u = URL.createObjectURL(b); im.onload = () => { ok(im); setTimeout(() => URL.revokeObjectURL(u), 1000); }; im.onerror = mal; im.src = u; });
}
async function enPaquetes(tareas, n, alAvanzar) {
  let i = 0, hechas = 0; const out = new Array(tareas.length);
  await Promise.all(Array.from({ length: n }, async () => { while (i < tareas.length) { const k = i++; try { out[k] = await tareas[k](); } catch (e) { out[k] = null; } alAvanzar(++hechas); } }));
  return out;
}

// Rango de cuadros que cubre una caja (lat/lon) a un zoom
function rango(caja, z) { return { x0: Math.floor(tX(caja.lonW, z)), x1: Math.floor(tX(caja.lonE, z)), y0: Math.floor(tY(caja.latN, z)), y1: Math.floor(tY(caja.latS, z)) }; }

async function armarMapa(pts) {
  const lats = pts.map(p => p.la), lons = pts.map(p => p.lo), m = 0.02;
  const caja = { latN: Math.max(...lats) + m, latS: Math.min(...lats) - m, lonW: Math.min(...lons) - m * 1.3, lonE: Math.max(...lons) + m * 1.3 };
  // zoom de la imagen base: el más fino que quepa en 12 × 12 cuadros
  let zb = 12; while (zb > 6) { const r = rango(caja, zb); if (r.x1 - r.x0 < 12 && r.y1 - r.y0 < 12) break; zb--; }
  const R = rango(caja, zb), cols = R.x1 - R.x0 + 1, filas = R.y1 - R.y0 + 1;
  const zd = Math.min(zb, 11), RD = { x0: Math.floor(R.x0 / 2 ** (zb - zd)), x1: Math.floor(R.x1 / 2 ** (zb - zd)), y0: Math.floor(R.y0 / 2 ** (zb - zd)), y1: Math.floor(R.y1 / 2 ** (zb - zd)) };
  const dc = RD.x1 - RD.x0 + 1, df = RD.y1 - RD.y0 + 1;
  // cuadros de detalle a lo largo del camino (zoom 14, o 13 si el viaje es muy largo)
  let zt = 14, det;
  for (; zt >= 12; zt--) {
    const set = new Set();
    for (let i = 0; i < pts.length; i += 2) for (const dla of [-0.0045, 0, 0.0045]) for (const dlo of [-0.006, 0, 0.006]) set.add(Math.floor(tX(pts[i].lo + dlo, zt)) + ',' + Math.floor(tY(pts[i].la + dla, zt)));
    det = [...set].map(k => k.split(',').map(Number)); if (det.length <= 160) break;
  }
  const dCols = Math.ceil(Math.sqrt(det.length)), dFilas = Math.ceil(det.length / dCols);
  const vset = new Set();
  for (let i = 0; i < pts.length; i += 2) for (const dla of [-0.0045, 0, 0.0045]) for (const dlo of [-0.006, 0, 0.006]) vset.add(Math.floor(tX(pts[i].lo + dlo, 14)) + ',' + Math.floor(tY(pts[i].la + dla, 14)));
  const vtiles = [...vset].map(k => k.split(',').map(Number)).slice(0, 260), plantilla = await plantillaVec();
  const tareas = [];
  for (let y = R.y0; y <= R.y1; y++) for (let x = R.x0; x <= R.x1; x++) tareas.push({ t: 'base', x, y, f: () => bajarImg(SAT(zb, x, y)) });
  for (let y = RD.y0; y <= RD.y1; y++) for (let x = RD.x0; x <= RD.x1; x++) tareas.push({ t: 'dem', x, y, f: () => bajarImg(DEM(zd, x, y), true) });
  det.forEach(([x, y], k) => tareas.push({ t: 'det', x, y, k, f: () => bajarImg(SAT(zt, x, y)) }));
  if (plantilla) vtiles.forEach(([x, y]) => tareas.push({ t: 'vec', x, y, f: () => bajarBuf(plantilla.replace('{z}', 14).replace('{x}', x).replace('{y}', y)) }));
  const imgs = await enPaquetes(tareas.map(t => t.f), 6, n => estado(`Bajando el mapa de la zona… ${Math.round(n / tareas.length * 100)} %`));
  const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const suelo = lienzo(cols * 256, filas * 256), sx = suelo.getContext('2d'); sx.fillStyle = '#5b6b45'; sx.fillRect(0, 0, suelo.width, suelo.height);
  const demC = lienzo(dc * 256, df * 256), dx = demC.getContext('2d', { willReadFrequently: true });
  const detC = lienzo(dCols * 256, dFilas * 256), tx = detC.getContext('2d'); tx.fillStyle = '#5b6b45'; tx.fillRect(0, 0, detC.width, detC.height);
  let demOk = 0, faltan = 0; const edif = [], puentes = [];
  tareas.forEach((t, i) => { const im = imgs[i]; if (!im) { faltan++; return; }
    if (t.t === 'base') sx.drawImage(im, (t.x - R.x0) * 256, (t.y - R.y0) * 256, 256, 256);
    else if (t.t === 'dem') { dx.drawImage(im, (t.x - RD.x0) * 256, (t.y - RD.y0) * 256, 256, 256); demOk++; }
    else if (t.t === 'vec') { try { leerVectores(im, t.x, t.y, 14, edif, puentes); } catch (e) {} }
    else tx.drawImage(im, (t.k % dCols) * 256, Math.floor(t.k / dCols) * 256, 256, 256); });
  MAPA.edif = edif; MAPA.puentes = puentes;
  if (faltan > tareas.filter(t => t.t !== 'vec').length * 0.5) throw new Error('sin mapa');
  MAPA.suelo = suelo; MAPA.detCanvas = detC; MAPA.det = { z: zt, cols: dCols, rows: dFilas, tiles: det }; MAPA.faltan = faltan;
  // relieve: alturas del cuadro (R·256 + G + B/256 − 32768 m), muestreadas en una grilla sobre la imagen base
  if (demOk) {
    const px = dx.getImageData(0, 0, demC.width, demC.height).data, W = demC.width, H = demC.height;
    const altPx = (u, v) => { u = Math.max(0, Math.min(W - 1, u)); v = Math.max(0, Math.min(H - 1, v)); const o = (Math.floor(v) * W + Math.floor(u)) * 4; return px[o] * 256 + px[o + 1] + px[o + 2] / 256 - 32768; };
    const altEn = (lat, lon) => { const u = (tX(lon, zd) - RD.x0) * 256 - 0.5, v = (tY(lat, zd) - RD.y0) * 256 - 0.5, u0 = Math.floor(u), v0 = Math.floor(v), fu = u - u0, fv = v - v0;
      return (altPx(u0, v0) * (1 - fu) + altPx(u0 + 1, v0) * fu) * (1 - fv) + (altPx(u0, v0 + 1) * (1 - fu) + altPx(u0 + 1, v0 + 1) * fu) * fv; };
    const latN = latT(R.y0, zb), latS = latT(R.y1 + 1, zb), lonW = lonT(R.x0, zb), lonE = lonT(R.x1 + 1, zb);
    const w = Math.min(320, cols * 48), h = Math.min(640, filas * 48), A = new Float32Array(w * h), mN = Math.asinh(Math.tan(latN * Math.PI / 180)), mS = Math.asinh(Math.tan(latS * Math.PI / 180));
    for (let r = 0; r < h; r++) { const lat = Math.atan(Math.sinh(mN - (mN - mS) * r / (h - 1))) * 180 / Math.PI;
      for (let c = 0; c < w; c++) A[r * w + c] = Math.max(-50, altEn(lat, lonW + (lonE - lonW) * c / (w - 1))); }
    MAPA.ter = { latN, latS, lonW, lonE, w, h, A }; MAPA.altEn = altEn;
  }
}

// Convierte el viaje de la app al formato del simulador (x, y en metros desde la partida; y hacia el sur)
function aDatos(v) {
  const pts = v.pts.filter(p => p.la != null && p.lo != null), p0 = pts[0];
  ORIGEN = [p0.la, p0.lo];
  const K = Math.cos(p0.la * Math.PI / 180) * 111320;
  let km = 0, ant = null;
  const alt0 = pts.map(p => MAPA.altEn ? MAPA.altEn(p.la, p.lo) : p.al);
  // alturas suavizadas (±4 puntos ≈ ±100 m); sin relieve ni GPS, plano
  const alt = alt0.map((_, i) => { let s = 0, n = 0; for (let k = Math.max(0, i - 4); k <= Math.min(alt0.length - 1, i + 4); k++) if (alt0[k] != null && isFinite(alt0[k])) { s += alt0[k]; n++; } return n ? s / n : 0; });
  const XY = pts.map(p => [(p.lo - p0.lo) * K, -(p.la - p0.la) * 111320]), pte = new Array(pts.length).fill(0);
  MAPA.cruces = [];
  (MAPA.puentes || []).forEach(b => {
    const L = b.linea.map(([la, lo]) => [(lo - p0.lo) * K, -(la - p0.la) * 111320]);
    for (let s = 0; s < L.length - 1; s++) { const [ax, ay] = L[s], [bx, by] = L[s + 1], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy; if (l2 < 1) continue;
      for (let i = 1; i < XY.length; i++) { const [x, y] = XY[i]; if (Math.abs(x - ax) > 300 || Math.abs(y - ay) > 300) continue;
        const f = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)), d = Math.hypot(x - ax - f * dx, y - ay - f * dy);
        const hx = x - XY[i - 1][0], hy = y - XY[i - 1][1], hl = Math.hypot(hx, hy) || 1, cos = Math.abs((hx * dx + hy * dy) / hl / Math.sqrt(l2));
        if (cos > 0.9 && d < 12) pte[i] = 2;
        else if (cos < 0.7 && !MAPA.cruces.some(c => c.b === b)) {   // ¿el tramo de ruta (i-1 → i) cruza bajo este puente?
          const [px, py] = XY[i - 1], den = hx * dy - hy * dx; if (Math.abs(den) < 1e-6) continue;
          const u = ((ax - px) * dy - (ay - py) * dx) / den, v = ((ax - px) * hy - (ay - py) * hx) / den;
          if (u >= 0 && u <= 1 && v >= 0 && v <= 1) MAPA.cruces.push({ b, i, linea: L }); } } } });
  // tramos sobre puente: altura en línea recta entre los dos extremos (más 2 puntos de acceso a cada lado)
  for (let i = 0; i < pte.length; i++) if (pte[i] === 2) { let j = i; while (j + 1 < pte.length && (pte[j + 1] === 2 || (pte[j + 2] === 2 && j + 2 < pte.length))) j++;
    for (let k = i; k <= j; k++) pte[k] = 2;
    const a = Math.max(0, i - 2), b = Math.min(pte.length - 1, j + 2);
    for (let k = a + 1; k < b; k++) { alt[k] = alt[a] + (alt[b] - alt[a]) * (k - a) / (b - a); if (!pte[k]) pte[k] = 1; }
    i = j; }
  // Los primeros 14 campos van en este orden (el visor usa sus índices). Los del final pueden ser null en viajes viejos:
  // potencia y torque: los viajes de antes no los traen y se calculan con la inyección, igual que fuerzaMotor() de index.html
  pts.forEach(p => { if (p.hp == null && p.pw != null && p.rpm != null) { p.nm = p.rpm > 500 && p.pw > .05 && p.v ? Math.min(p.rpm <= 3500 ? 69 : 69 - (p.rpm - 3500) * .0052, Math.max(0, 11.94 * p.pw - 23.9)) : 0; p.hp = p.nm * p.rpm / 7121; } });
  // tt = s andando en el tramo, lh = L/h promedio, map = kPa, load = carga %, volt = V, adv = avance °, fuel = estanque %
  CAMPOS = ['x', 'y', 'alt', 'km', 'v', 'rpm', 'g', 'acel', 'L', 'corte', 'vopt', 't', 'temp', 'pte', 'tt', 'lh', 'map', 'load', 'volt', 'adv', 'fuel', 'hp', 'nm'];
  const num = x => (x == null || !isFinite(x)) ? null : +x;
  DATOS = pts.map((p, i) => {
    const x = (p.lo - p0.lo) * K, y = -(p.la - p0.la) * 111320;
    if (ant) km += Math.hypot(x - ant[0], y - ant[1]) / 1000; ant = [x, y];
    return [Math.round(x), Math.round(y), +alt[i].toFixed(1), +km.toFixed(3), p.v ?? 0, p.rpm ?? 0, p.g || 0, p.tps ?? 0, p.L || 0, p.cut || 0, 0, (p.t - p0.t) / 1000, p.ect ?? 0, pte[i],
      num(p.tt), num(p.lh), num(p.map), num(p.load), num(p.volt), num(p.adv), num(p.fuel), num(p.hp), num(p.nm)];
  });
}

function resumenDatos(v) {
  const P = v.pts, n = P.length; if (!n) return;
  const f = x => x.toLocaleString('es-CL', { maximumFractionDigits: 1 });
  let tMov = 0, tRpm = 0, vMax = 0;
  P.forEach(p => { const tt = p.tt || 0; tMov += tt; if (p.rpm >= 2000 && p.rpm <= 3000) tRpm += tt; vMax = Math.max(vMax, p.v || 0); });
  const li = [];
  if (tMov > 60) li.push(`<li><b>${Math.round(tRpm / tMov * 100)} % del tiempo entre 2.000 y 3.000 rpm</b>, la zona donde el Alto gasta menos. Velocidad máxima: ${Math.round(vMax)} km/h.</li>`);
  if (v.ralT > 30) li.push(`<li><b>Detenido en ralentí: ${Math.round(v.ralT / 60)} min</b>${v.ralL > 0.005 ? ` (${v.ralL.toLocaleString('es-CL', { maximumFractionDigits: 2 })} L)` : ''}.</li>`);
  if (v.bruscas != null) li.push(`<li><b>Acelerones / frenazos: ${v.bruscas} / ${v.frenadas}</b> · paradas: ${v.paradas}.</li>`);
  document.getElementById('datosLista').innerHTML = li.join('');
}

async function cargarViaje3D() {
  try {
    const id = Number(new URLSearchParams(location.search).get('id'));
    estado('Leyendo el viaje guardado…');
    const v = id ? await leerViaje(id) : null;
    if (!v || !v.pts || v.pts.length < 20) return aviso('<h2>No encontré ese viaje</h2><p>Ábrelo desde Salud Alto → Ruta → Viajes guardados → Ver → «Ver en 3D», en este mismo teléfono.</p>');
    if (!(v.L > 0.02)) return aviso('<h2>Este viaje no tiene datos del escáner</h2><p>El 3D compara tu consumo con el plan óptimo, así que necesita un viaje hecho con el Ediag conectado.</p>');
    document.getElementById('fechaV').textContent = new Date(v.f).toLocaleString('es-CL', { dateStyle: 'medium', timeStyle: 'short' });
    try { await armarMapa(v.pts.filter(p => p.la != null)); }
    catch (e) { estado('No pude bajar el mapa (¿sin internet?). Muestro el viaje sobre fondo liso.'); MAPA = { suelo: document.createElement('canvas'), detCanvas: document.createElement('canvas'), det: null, ter: null }; await new Promise(r => setTimeout(r, 1500)); }
    VIAJE = v; aDatos(v); resumenDatos(v);
    if (typeof THREE === 'undefined') return aviso('<h2>No se pudo cargar el motor 3D</h2><p>Necesita internet la primera vez. Revisa la conexión y vuelve a intentar.</p>');
    iniciar();
  } catch (e) { aviso('<h2>No pude abrir el 3D</h2><p>' + String(e && e.message || e).replace(/[<&>]/g, '') + '</p>'); }
}
