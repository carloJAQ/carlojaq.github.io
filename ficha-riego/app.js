/* Ficha de Visita Riego PRI – app offline (IndexedDB) */
(function () {
'use strict';
const C = window.CFG;
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const num = v => { if (v === '' || v == null) return NaN; return parseFloat(String(v).replace(/\./g, (m, i, s) => (s.match(/,/) ? '' : m)).replace(',', '.')); };
const fmtN = (v, d = 0) => isNaN(v) ? '—' : v.toLocaleString('es-CL', { minimumFractionDigits: d, maximumFractionDigits: d });
const fmtFecha = iso => { if (!iso) return '—'; const [y, m, d] = iso.split('-'); return `${d}-${m}-${y}`; };
const hoyISO = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const getP = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
const setP = (o, p, v) => { const ks = p.split('.'); let a = o; ks.slice(0, -1).forEach(k => { if (a[k] == null || typeof a[k] !== 'object') a[k] = {}; a = a[k]; }); a[ks[ks.length - 1]] = v; };

/* ======================= IndexedDB ======================= */
let db;
function openDB() {
  return new Promise((res, rej) => {
    if (!window.indexedDB) return rej(new Error('sin IndexedDB'));
    const r = indexedDB.open('fichaRiegoPRI', 1);
    r.onupgradeneeded = () => {
      const d = r.result;
      d.createObjectStore('fichas', { keyPath: 'id' });
      const f = d.createObjectStore('fotos', { keyPath: 'id' });
      f.createIndex('recId', 'recId');
      d.createObjectStore('kv');
    };
    r.onsuccess = () => { db = r.result; res(db); };
    r.onerror = () => rej(r.error);
  });
}
const tx = (store, mode = 'readonly') => db.transaction(store, mode).objectStore(store);
const P = req => new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
let DB = {
  all: s => P(tx(s).getAll()),
  get: (s, k) => P(tx(s).get(k)),
  put: (s, v, k) => P(k === undefined ? tx(s, 'readwrite').put(v) : tx(s, 'readwrite').put(v, k)),
  del: (s, k) => P(tx(s, 'readwrite').delete(k)),
  fotosDe: recId => P(tx('fotos').index('recId').getAll(recId))
};

/* Respaldo en memoria cuando el navegador bloquea IndexedDB (vista previa) */
let modoPrueba = false;
const mem = { fichas: new Map(), fotos: new Map(), kv: new Map() };
const MemDB = {
  all: s => Promise.resolve([...mem[s].values()]),
  get: (s, k) => Promise.resolve(mem[s].get(k)),
  put: (s, v, k) => { mem[s].set(k === undefined ? v.id : k, v); return Promise.resolve(); },
  del: (s, k) => { mem[s].delete(k); return Promise.resolve(); },
  fotosDe: recId => Promise.resolve([...mem.fotos.values()].filter(f => f.recId === recId))
};

/* ======================= UTM WGS84 ======================= */
const A = 6378137, F = 1 / 298.257223563, K0 = 0.9996, E2 = F * (2 - F), EP2 = E2 / (1 - E2);
function zonaDe(lon) { return Math.floor((lon + 180) / 6) + 1; }
function toUTM(lat, lon, zona) {
  zona = zona || zonaDe(lon);
  const lon0 = ((zona - 1) * 6 - 180 + 3) * Math.PI / 180, phi = lat * Math.PI / 180, lam = lon * Math.PI / 180;
  const s = Math.sin(phi), c = Math.cos(phi), t = Math.tan(phi);
  const N = A / Math.sqrt(1 - E2 * s * s), T = t * t, Cc = EP2 * c * c, Aa = c * (lam - lon0);
  const e4 = E2 * E2, e6 = e4 * E2;
  const M = A * ((1 - E2 / 4 - 3 * e4 / 64 - 5 * e6 / 256) * phi - (3 * E2 / 8 + 3 * e4 / 32 + 45 * e6 / 1024) * Math.sin(2 * phi)
    + (15 * e4 / 256 + 45 * e6 / 1024) * Math.sin(4 * phi) - (35 * e6 / 3072) * Math.sin(6 * phi));
  const E = K0 * N * (Aa + (1 - T + Cc) * Aa ** 3 / 6 + (5 - 18 * T + T * T + 72 * Cc - 58 * EP2) * Aa ** 5 / 120) + 500000;
  let Nn = K0 * (M + N * t * (Aa * Aa / 2 + (5 - T + 9 * Cc + 4 * Cc * Cc) * Aa ** 4 / 24 + (61 - 58 * T + T * T + 600 * Cc - 330 * EP2) * Aa ** 6 / 720));
  if (lat < 0) Nn += 10000000;
  return { zona, hemi: lat < 0 ? 'S' : 'N', E, N: Nn };
}
function fromUTM(E, N, zona, sur = true) {
  const e4 = E2 * E2, e6 = e4 * E2, e1 = (1 - Math.sqrt(1 - E2)) / (1 + Math.sqrt(1 - E2));
  const x = E - 500000, y = sur ? N - 10000000 : N;
  const M = y / K0, mu = M / (A * (1 - E2 / 4 - 3 * e4 / 64 - 5 * e6 / 256));
  const p1 = mu + (3 * e1 / 2 - 27 * e1 ** 3 / 32) * Math.sin(2 * mu) + (21 * e1 ** 2 / 16 - 55 * e1 ** 4 / 32) * Math.sin(4 * mu)
    + (151 * e1 ** 3 / 96) * Math.sin(6 * mu) + (1097 * e1 ** 4 / 512) * Math.sin(8 * mu);
  const s = Math.sin(p1), c = Math.cos(p1), t = Math.tan(p1);
  const N1 = A / Math.sqrt(1 - E2 * s * s), T1 = t * t, C1 = EP2 * c * c, R1 = A * (1 - E2) / Math.pow(1 - E2 * s * s, 1.5), D = x / (N1 * K0);
  const lat = p1 - (N1 * t / R1) * (D * D / 2 - (5 + 3 * T1 + 10 * C1 - 4 * C1 * C1 - 9 * EP2) * D ** 4 / 24
    + (61 + 90 * T1 + 298 * C1 + 45 * T1 * T1 - 252 * EP2 - 3 * C1 * C1) * D ** 6 / 720);
  const lon0 = ((zona - 1) * 6 - 180 + 3);
  const lon = lon0 * Math.PI / 180 + (D - (1 + 2 * T1 + C1) * D ** 3 / 6 + (5 - 2 * C1 + 28 * T1 - 3 * C1 * C1 + 8 * EP2 + 24 * T1 * T1) * D ** 5 / 120) / c;
  return { lat: lat * 180 / Math.PI, lon: lon * 180 / Math.PI };
}
function utmDe(p) {
  const h = ajustes.huso === 'auto' ? null : parseInt(ajustes.huso, 10);
  return toUTM(p.lat, p.lon, h);
}
function distM(a, b) {
  const R = 6371008.8, r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/* ======================= Utilidades de dominio ======================= */
function rutLimpio(r) { return String(r || '').replace(/[^0-9kK]/g, '').toUpperCase(); }
function rutValido(r) {
  r = rutLimpio(r); if (r.length < 2) return false;
  const dv = r.slice(-1); let s = 0, m = 2;
  for (let i = r.length - 2; i >= 0; i--) { s += parseInt(r[i], 10) * m; m = m === 7 ? 2 : m + 1; }
  const res = 11 - (s % 11); return (res === 11 ? '0' : res === 10 ? 'K' : String(res)) === dv;
}
function rutFormato(r) {
  r = rutLimpio(r); if (r.length < 2) return r;
  const cuerpo = r.slice(0, -1).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return cuerpo + '-' + r.slice(-1);
}
function edadAl(fechaNac, fechaRef) {
  if (!fechaNac) return null;
  const n = new Date(fechaNac + 'T12:00'), r = new Date(fechaRef + 'T12:00');
  let e = r.getFullYear() - n.getFullYear();
  if (r.getMonth() < n.getMonth() || (r.getMonth() === n.getMonth() && r.getDate() < n.getDate())) e--;
  return e;
}
const esSubterranea = f => /subterr|Art\. 56/.test(f.agua.legal || '') || /Pozo|Noria/.test(f.agua.fuente || '') || (f.proy.tiposObra || []).some(t => /Pozo|pozo/.test(t));
const usaRed = f => /Red|Generador/.test(f.proy.energia || '');
const usaFV = f => /Fotovoltaica/.test(f.proy.energia || '') || (f.proy.tiposObra || []).includes('Sistema fotovoltaico');

/* ======================= Puntaje ======================= */
function opcionCriterio(f, id) {
  const pu = f.punt || {};
  switch (id) {
    case 'asesoria': return !f.agr.asesoria ? null : (f.agr.asesoria === 'Sin asesoría técnica' ? 'no' : 'si');
    case 'genero': return f.agr.sexo || null;
    case 'joven': { const e = edadAl(f.agr.fechaNac, C.cierre); return e == null ? null : (e <= 40 ? 'si' : 'no'); }
    case 'cofin': {
      const v = Math.floor(num(f.proy.aporte)); if (isNaN(v) || v < 5) return null;
      return v > 10 ? 'mas10' : v > 5 ? '5a10' : '5';
    }
    default: return pu[id] || null;
  }
}
function puntaje(f) {
  const det = C.criterios.map(cr => {
    const v = opcionCriterio(f, cr.id), op = cr.opciones.find(o => o.v === v);
    const max = Math.max(...cr.opciones.map(o => o.p));
    return { cr, v, op, pts: op ? cr.pond * op.p / 100 : 0, max: cr.pond * max / 100, falta: !op };
  });
  const total = det.reduce((s, d) => s + d.pts, 0), max = det.reduce((s, d) => s + d.max, 0);
  return { det, total, max, completo: det.every(d => !d.falta) };
}

/* ======================= Alertas ======================= */
const CLAVE_FUENTE = ['fuente', 'pozo', 'perforacion', 'nace', 'techo'];
const OBRAS = ['pozo', 'perforacion', 'fuente', 'caseta', 'estanque', 'invproy', 'solar'];
function distEmpalme(f, emp) {
  let best = null;
  f.puntos.filter(p => OBRAS.includes(p.tipo)).forEach(o => { const d = distM(emp, o); if (!best || d < best.d) best = { d, o }; });
  return best;
}
function alertas(f) {
  const out = [], add = (n, t, ref) => out.push({ n, t, ref });
  const tipos = new Set(f.puntos.map(p => p.tipo));
  const ap = num(f.proy.aporte), costo = num(f.proy.costo), caudal = num(f.agua.caudal);
  const legal = f.agua.legal || '', obras = f.proy.tiposObra || [];
  if (!f.predio.tenencia) add('err', 'Falta definir la tenencia del predio. Sin tenencia acreditada el proyecto es inadmisible.', 'Bases §2.1 N°2');
  if (!legal) add('err', 'Falta la situación legal del agua. Sin tenencia de aguas acreditada el proyecto es inadmisible.', 'Bases §2.1 N°3');
  if (/APR/.test(legal)) add('err', 'El agua de APR no respalda un proyecto de riego: definir una fuente con respaldo legal.', 'Bases §2.1 N°3');
  if (/Art\. 56/.test(legal) && caudal > 0.5) add('err', `Caudal ${fmtN(caudal, 2)} L/s supera el máximo de 0,5 L/s del Art. 56.`, 'Bases §5.1; TdR §3.2.1');
  if (/trámite – superficial/.test(legal) && obras.includes('Captación superficial')) add('warn', 'Con un derecho superficial en trámite solo se aceptan captaciones móviles.', 'TdR §3.3');
  if (![...tipos].some(t => CLAVE_FUENTE.includes(t))) add('err', 'Falta georreferenciar la fuente de agua o punto de captación (obligatorio).', 'TdR §4.1');
  if (!tipos.has('riego')) add('warn', 'Falta georreferenciar la zona de riego (obligatorio).', 'TdR §4.1');
  if (usaRed(f) && !tipos.has('empalme')) add('warn', 'El proyecto usa red eléctrica o generador: falta el punto de empalme/medidor.', 'TdR §4.1, §9.1');
  f.puntos.filter(p => p.tipo === 'empalme').forEach(e => {
    const d = distEmpalme(f, e);
    if (d && d.d > 50) add('warn', `Empalme a ${fmtN(d.d)} m de ${C.puntos[d.o.tipo].n.toLowerCase()}: más de 50 m, requiere cálculo de sección de conductores y caída de tensión.`, 'TdR §9');
  });
  if (/Art\. 20/.test(legal) && !(tipos.has('nace') && tipos.has('muere'))) add('warn', 'Art. 20: registrar los puntos donde nace y muere el curso de agua (para KMZ/KML).', 'TdR §3.2.2');
  if (esSubterranea(f)) add('info', 'Fuente subterránea: las pruebas de bombeo son requisito de admisibilidad (tope $1.900.000 IVA incluido).', 'Bases §2.1 N°10, §6');
  if (legal && !/Art\. 10|APR/.test(legal)) add('info', 'Incluir el Monitoreo de Extracciones Efectivas (caudalímetro con QR) en el diseño, el presupuesto y la capacitación.', 'Bases §7');
  if (usaFV(f)) add('info', 'Fotovoltaico: los cálculos y el diseño FV son requisito de admisibilidad.', 'Bases §2.1 N°9; TdR §9.2');
  if (usaRed(f)) add('info', 'Red eléctrica o generador: declaración TE1 SEC terminada antes de la recepción.', 'Bases §8; TdR §9.1');
  if (obras.includes('Invernadero (SCALL)') || tipos.has('invproy')) {
    if (!/Art\. 10/.test(legal)) add('warn', 'El invernadero solo se financia junto a un sistema de aguas lluvias (Art. 10).', 'TdR §3.2.4');
    add('info', 'Invernadero: máximo 35% del costo total' + (costo > 0 ? ` (≈ $${fmtN(costo * 0.35)} con el costo estimado).` : '.'), 'TdR §3.2.4');
  }
  if (obras.some(o => /Acumul|estanque/i.test(o)) || tipos.has('estanque')) add('info', 'Acumulador: cierre perimetral con puerta y candado obligatorio, además de rebalse.', 'TdR §8.4');
  if (!isNaN(ap)) {
    if (ap < 5) add('err', `Aporte propio de ${ap}%: el mínimo es 5%.`, 'Bases §4, §14');
    else if (Math.floor(ap) === 5) add('info', 'Con un aporte del 6% el puntaje sube +6,6 (cofinanciamiento).', 'REX mod.');
    else if (Math.floor(ap) === 10) add('info', 'Con un aporte del 11% el puntaje sube +6,8 (cofinanciamiento).', 'REX mod.');
  }
  if (costo > 0 && !isNaN(ap)) {
    const inc = costo * (1 - ap / 100);
    if (inc > C.topeIncentivo) add('err', `Incentivo INDAP estimado $${fmtN(inc)}: supera el tope de $12.000.000.`, 'Bases §4');
  }
  if (!f.agr.fechaNac) add('warn', 'Falta la fecha de nacimiento (criterio jóvenes, 10%).', 'REX mod.');
  if (!f.agr.sexo) add('warn', 'Falta indicar usuaria/usuario (criterio género, 10%).', 'REX mod.');
  if (f.agr.rut && !rutValido(f.agr.rut)) add('warn', 'El RUT del agricultor no es válido (dígito verificador).', '');
  if (f.punt.ernc !== 'si' && usaFV(f)) add('warn', 'El proyecto contempla fotovoltaico, pero sustentabilidad no está marcada (20% de ponderación).', 'REX mod.');
  f.puntos.filter(p => p.acc > 15).forEach(p => add('warn', `${C.puntos[p.tipo].n}: precisión GPS ±${fmtN(p.acc)} m. Conviene repetir la lectura.`, ''));
  return out;
}

/* ======================= Completitud ======================= */
function completitud(f) {
  const req = ['agr.nombre', 'agr.rut', 'agr.fechaNac', 'agr.sexo', 'agr.asesoria', 'agr.comuna', 'agr.sector', 'agr.agencia',
    'predio.rol', 'predio.tenencia', 'predio.supTotal', 'agua.fuente', 'agua.legal', 'agua.caudal',
    'proy.energia', 'proy.aporte', 'punt.nuevo', 'punt.ernc', 'punt.regional', 'visita.descripcion'];
  let ok = req.filter(k => { const v = getP(f, k); return v != null && v !== ''; }).length;
  const tipos = new Set(f.puntos.map(p => p.tipo));
  ok += [...tipos].some(t => CLAVE_FUENTE.includes(t)) ? 1 : 0;
  ok += tipos.has('riego') ? 1 : 0;
  return Math.round(ok / (req.length + 2) * 100);
}

/* ======================= Estado ======================= */
let ajustes = { huso: 'auto', consultor: {} };
let cur = null;               // ficha abierta
let fotos = [];               // fotos de la ficha abierta
const urlCache = new Map();
let saveT = null;
function fotoURL(ft) { if (!urlCache.has(ft.id)) urlCache.set(ft.id, URL.createObjectURL(ft.blob)); return urlCache.get(ft.id); }
function limpiarURLs() { urlCache.forEach(u => URL.revokeObjectURL(u)); urlCache.clear(); }
function guardar(inmediato) {
  if (!cur) return;
  clearTimeout(saveT);
  const go = () => { cur.actualizado = Date.now(); DB.put('fichas', cur); flash(); nube.pronto(); };
  inmediato ? go() : (saveT = setTimeout(go, 400));
}
function flash() { const s = $('#saved'); if (!s) return; s.classList.add('on'); setTimeout(() => s.classList.remove('on'), 900); }
function nuevaFicha() {
  return { id: uid(), creado: Date.now(), actualizado: Date.now(),
    agr: { region: C.region, fechaVisita: hoyISO() }, predio: {}, agua: {}, proy: { tiposObra: [] },
    visita: {}, punt: {}, check: {}, docs: {}, puntos: [] };
}
function normalizar(f) {
  ['agr', 'predio', 'agua', 'proy', 'visita', 'punt', 'check', 'docs'].forEach(k => f[k] = f[k] || {});
  f.puntos = f.puntos || []; f.proy.tiposObra = f.proy.tiposObra || [];
  return f;
}

/* ======================= Router ======================= */
const app = () => $('#app');
function ruta() {
  const h = location.hash.replace(/^#\/?/, '').split('/');
  return { v: h[0] || 'lista', id: h[1], tab: h[2] || 'datos' };
}
async function render() {
  const r = ruta();
  window.scrollTo(0, 0);
  if (r.v === 'f') {
    if (!cur || cur.id !== r.id) {
      limpiarURLs();
      const f = await DB.get('fichas', r.id);
      if (!f) { location.hash = '#/'; return; }
      cur = normalizar(f); fotos = await DB.fotosDe(cur.id);
    }
    renderFicha(r.tab);
  } else if (r.v === 'ajustes') { cur = null; renderAjustes(); }
  else { cur = null; limpiarURLs(); renderLista(); }
}
window.addEventListener('hashchange', render);

/* ======================= Vista: lista ======================= */
let filtro = '';
async function renderLista() {
  const fichas = (await DB.all('fichas')).map(normalizar).sort((a, b) => b.actualizado - a.actualizado);
  const q = filtro.toLowerCase();
  const lista = fichas.filter(f => !q || [f.agr.nombre, f.agr.rut, f.agr.comuna, f.agr.sector].join(' ').toLowerCase().includes(q));
  app().innerHTML = `
  <header class="top"><div class="top-in">
    <img src="logo.png" class="logo" alt="ASAGRIN">
    <div><div class="eyebrow">OT 2027 · PRI</div><h1 class="h-sm">Fichas de riego</h1></div>
    <a class="icon-btn" href="#/ajustes" aria-label="Ajustes">⚙︎</a>
  </div></header>
  <main class="wrap">
    ${modoPrueba ? `<div class="card tip">🧪 <b>Modo prueba:</b> este visor no permite guardar datos. Puedes probar todo, pero lo que ingreses se pierde al cerrar. Instalada en el iPhone sí guarda.</div>` : ''}
    <div class="nube-slot">${nube.texto()}</div>
    <input class="search" type="search" placeholder="Buscar por nombre, RUT, comuna…" value="${esc(filtro)}" id="buscar">
    ${!ajustes.consultor.nombre ? `<a class="card tip" href="#/ajustes">👤 <b>Configura tus datos de consultor</b> una sola vez y se completarán en todos los informes.</a>` : ''}
    ${lista.length ? lista.map(f => {
      const s = puntaje(f), c = completitud(f);
      return `<a class="card ficha-item" href="#/f/${f.id}/datos">
        <div class="fi-main"><div class="fi-name">${esc(f.agr.nombre || 'Sin nombre')}</div>
        <div class="fi-sub">${esc([f.agr.comuna, f.agr.sector].filter(Boolean).join(' · ') || 'Sin ubicación')} · ${fmtFecha(f.agr.fechaVisita)}</div>
        <div class="bar"><span style="width:${c}%"></span></div><div class="fi-meta">${c}% completo · ${f.puntos.length} puntos</div></div>
        <div class="score-pill ${s.completo ? '' : 'parcial'}">${fmtN(s.total, 1)}<small>pts</small></div></a>`;
    }).join('') : `<div class="empty"><div class="empty-ico">💧</div><p>Aún no hay fichas.<br>Crea la primera para empezar la visita.</p></div>`}
  </main>
  <button class="fab" id="nueva">＋ Nueva ficha</button>`;
  $('#buscar').addEventListener('input', e => { filtro = e.target.value; const pos = e.target.selectionStart; renderLista().then(() => { const b = $('#buscar'); b.focus(); b.setSelectionRange(pos, pos); }); });
  nube.contarPend().then(() => nube.pintar());
  $('#nueva').onclick = async () => { const f = nuevaFicha(); await DB.put('fichas', f); nube.pronto(); cur = f; fotos = []; location.hash = `#/f/${f.id}/datos`; };
}

/* ======================= Componentes de formulario ======================= */
function fld(k, l, o = {}) {
  const v = getP(cur, k) ?? '';
  const t = o.t || 'text', cls = o.full ? 'f full' : 'f';
  let inp;
  if (t === 'select') {
    const opts = Array.isArray(o.opts) ? o.opts : Object.keys(o.opts);
    inp = `<select data-k="${k}" ${o.rr ? 'data-rr="1"' : ''}><option value="">Seleccionar…</option>${opts.map(x => {
      const [val, txt] = Array.isArray(x) ? x : [x, x];
      return `<option value="${esc(val)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(txt)}</option>`;
    }).join('')}</select>`;
  } else if (t === 'textarea') {
    inp = `<textarea data-k="${k}" rows="${o.rows || 4}" placeholder="${esc(o.ph || '')}">${esc(v)}</textarea>`;
  } else {
    const im = t === 'num' ? 'inputmode="decimal"' : t === 'tel' ? 'inputmode="tel"' : '';
    const ty = t === 'num' ? 'text' : t;
    inp = `<input type="${ty}" ${im} data-k="${k}" value="${esc(v)}" placeholder="${esc(o.ph || '')}" ${o.rr ? 'data-rr="1"' : ''} autocomplete="off">`;
  }
  return `<label class="${cls}"><span class="lbl">${esc(l)}${o.unit ? ` <em>${esc(o.unit)}</em>` : ''}</span>
    <div class="inp-wrap">${inp}</div>${o.hint ? `<span class="hint" id="${o.hintId || ''}">${o.hint}</span>` : ''}</label>`;
}
function reqBox(titulo, data, docsKey) {
  if (!data) return '';
  return `<div class="req">
    <div class="req-h">📋 ${esc(titulo)}${data.verificar ? ' <span class="tag">Verificar en Guía Legal</span>' : ''}</div>
    <ul>${data.docs.map((d, i) => {
      const id = docsKey + '_' + i, on = cur.docs[id];
      return `<li><button type="button" class="chk ${on ? 'on' : ''}" data-doc="${id}" aria-label="Marcar">${on ? '✓' : ''}</button><span>${esc(d)}</span></li>`;
    }).join('')}</ul>
    <div class="req-ref">Fuente: ${esc(data.ref)}</div></div>`;
}
function seccion(id, ico, titulo, body, abierto = true) {
  return `<details class="card sec" ${abierto ? 'open' : ''} id="sec-${id}"><summary><span>${ico}</span>${esc(titulo)}</summary><div class="sec-b">${body}</div></details>`;
}

/* ======================= Vista: ficha ======================= */
const TABS = [['datos', '📝', 'Datos'], ['puntos', '📍', 'Puntos'], ['puntaje', '🏆', 'Puntaje'], ['check', '✅', 'Checklist'], ['informe', '📄', 'Informe']];
function renderFicha(tab) {
  const s = puntaje(cur);
  const body = { datos: vDatos, puntos: vPuntos, puntaje: vPuntaje, check: vCheck, informe: vInforme }[tab] || vDatos;
  app().innerHTML = `
  <header class="top"><div class="top-in">
    <a class="icon-btn" href="#/" aria-label="Volver">‹</a>
    <img src="logo.png" class="logo-sm" alt="ASAGRIN">
    <div class="top-t"><div class="eyebrow">Ficha de visita PRI <span id="saved">· guardado ✓</span></div><h1 class="h-sm">${esc(cur.agr.nombre || 'Nueva ficha')}</h1></div>
    <a class="score-mini" href="#/f/${cur.id}/puntaje" id="score-mini">${fmtN(s.total, 1)}</a>
  </div></header>
  <main class="wrap pb">${body()}</main>
  <nav class="tabs">${TABS.map(([k, i, t]) => `<a href="#/f/${cur.id}/${k}" class="${k === tab ? 'on' : ''}"><span>${i}</span>${t}</a>`).join('')}</nav>`;
  postRender(tab);
}

function vDatos() {
  const f = cur, edad = edadAl(f.agr.fechaNac, C.cierre);
  const ten = C.tenencia[f.predio.tenencia], ag = C.agua[f.agua.legal];
  return [
    seccion('agr', '👤', 'Antecedentes del agricultor(a)', `<div class="grid">
      ${fld('agr.nombre', 'Nombre completo', { full: true, ph: 'Nombre y apellidos' })}
      ${fld('agr.rut', 'RUT', { ph: '12.345.678-9', hint: rutHint(), hintId: 'rut-hint' })}
      ${fld('agr.telefono', 'Teléfono', { t: 'tel', ph: '+56 9 …' })}
      ${fld('agr.email', 'Correo electrónico', { t: 'email' })}
      ${fld('agr.fechaNac', 'Fecha de nacimiento', { t: 'date', rr: 1, hint: edad != null ? `<b>${edad} años</b> al cierre (11-01-2027): ${edad <= 40 ? 'joven, suma 10 pts' : 'no suma por juventud'}` : 'Se usa para el criterio jóvenes (40 años o menos al cierre)' })}
      ${fld('agr.sexo', 'Usuaria / usuario', { t: 'select', rr: 1, opts: [['F', 'Usuaria (mujer)'], ['M', 'Usuario (hombre)']] })}
      ${fld('agr.asesoria', 'Asesoría técnica INDAP', { t: 'select', rr: 1, opts: C.asesorias })}
      ${fld('agr.demanda', 'N° demanda de admisibilidad', { ph: 'Código de la Plataforma de Riego' })}
      ${fld('agr.fechaVisita', 'Fecha de visita', { t: 'date' })}
    </div>`),
    seccion('ubi', '🗺️', 'Ubicación', `<div class="grid">
      ${fld('agr.region', 'Región')}
      ${fld('agr.comuna', 'Comuna', { t: 'select', rr: 1, opts: Object.keys(C.comunas) })}
      ${fld('agr.provincia', 'Provincia', { ph: 'Se completa con la comuna' })}
      ${fld('agr.sector', 'Sector / localidad')}
      ${fld('agr.agencia', 'Agencia de Área INDAP', { t: 'select', opts: C.agencias })}
    </div>`),
    seccion('predio', '🌾', 'Antecedentes del predio', `<div class="grid">
      ${fld('predio.rol', 'Rol de avalúo (SII)', { ph: '534-35' })}
      ${fld('predio.tenencia', 'Tenencia de la tierra', { t: 'select', rr: 1, opts: C.tenencia })}
      ${fld('predio.supTotal', 'Superficie total', { t: 'num', unit: 'ha' })}
      ${fld('predio.supActual', 'Superficie regada actual', { t: 'num', unit: 'ha' })}
      ${fld('predio.supFutura', 'Superficie bajo riego con proyecto', { t: 'num', unit: 'ha' })}
      ${fld('predio.rubro', 'Rubro', { ph: 'Hortalizas, frutales, flores…' })}
      ${fld('predio.cultivos', 'Cultivos a regar', { full: true })}
    </div>${ten ? reqBox('Documentos de tenencia: ' + f.predio.tenencia, ten, 'ten') : '<p class="muted small">Al elegir la tenencia aparecen los documentos que pide INDAP.</p>'}`),
    seccion('agua', '💧', 'Recursos hídricos', `<div class="grid">
      ${fld('agua.fuente', 'Fuente de abastecimiento', { t: 'select', rr: 1, opts: C.fuentes })}
      ${fld('agua.legal', 'Situación legal del agua', { t: 'select', rr: 1, opts: C.agua })}
      ${fld('agua.caudal', 'Caudal disponible', { t: 'num', unit: 'L/s', hint: caudalHint(), hintId: 'caudal-hint' })}
      ${fld('agua.volumen', 'Volumen por temporada', { t: 'num', unit: 'm³' })}
      ${fld('agua.sistema', 'Sistema de riego actual', { t: 'select', opts: C.sistemasRiego })}
      ${/trámite/.test(f.agua.legal || '') ? fld('agua.expediente', 'Código expediente DGA') : ''}
      ${fld('agua.calidad', 'Observación calidad del agua', { full: true, ph: 'Turbidez, sedimentos, análisis NCh 1333…' })}
    </div>${ag ? reqBox('Acreditación del agua: ' + f.agua.legal, ag, 'agua') : ''}`),
    seccion('proy', '🛠️', 'Antecedentes del proyecto', `<div class="grid">
      ${fld('proy.nombre', 'Nombre corto del proyecto', { full: true, ph: 'Ej: Acumulación de aguas lluvias e invernadero' })}
      <div class="f full"><span class="lbl">Tipo de obra (marcar todas)</span><div class="chips">${C.tiposObra.map(t => `<button type="button" class="chip ${f.proy.tiposObra.includes(t) ? 'on' : ''}" data-obra="${esc(t)}">${esc(t)}</button>`).join('')}</div></div>
      ${fld('proy.oportunidad', 'Carácter del proyecto', { t: 'select', opts: ['Proyecto nuevo', 'Mejoramiento / ampliación', 'Continuidad (etapas)', 'Reposición de equipos'] })}
      ${fld('proy.energia', 'Fuente de energía', { t: 'select', rr: 1, opts: C.energias })}
      ${fld('proy.costo', 'Costo total estimado', { t: 'num', unit: '$', ph: 'Opcional' })}
      ${fld('proy.aporte', 'Aporte propio', { t: 'num', unit: '%', ph: 'Mínimo 5', hint: '', hintId: 'inc-hint' })}
    </div>`),
    seccion('visita', '📝', 'Descripción de la visita en terreno', `<div class="grid">
      ${fld('visita.descripcion', 'Situación actual observada', { t: 'textarea', full: true, ph: 'Propietaria de un predio destinado a… cuenta con 2 invernaderos de 27 × 6 m…' })}
      ${fld('visita.propuesta', 'Propuesta de proyecto', { t: 'textarea', full: true, ph: 'Sistema de captación y acumulación de aguas lluvias…' })}
      ${fld('visita.confirmar', 'Pendientes / por confirmar', { t: 'textarea', rows: 3, full: true, ph: 'Ubicación definitiva de estanques, dimensiones de caseta…' })}
      ${fld('visita.obs', 'Otras observaciones', { t: 'textarea', rows: 3, full: true })}
    </div>
    <div class="f full"><span class="lbl">Fotos generales</span>${galeria('general')}</div>`)
  ].join('');
}
function rutHint() { const r = cur.agr.rut; if (!r) return ''; return rutValido(r) ? '<span class="ok">✓ RUT válido</span>' : '<span class="bad">✗ Dígito verificador no coincide</span>'; }
function caudalHint() {
  const q = num(cur.agua.caudal);
  if (/Art\. 56/.test(cur.agua.legal || '')) return q > 0.5 ? '<span class="bad">✗ Supera 0,5 L/s (Art. 56)</span>' : 'Art. 56: máximo 0,5 L/s y 650 m³/mes';
  return '';
}
function incHint() {
  const ap = num(cur.proy.aporte), c = num(cur.proy.costo);
  if (isNaN(ap)) return 'Mínimo 5%. Se cuenta como número entero: más de 10% da 67 pts y más de 5% hasta 10% da 33 pts.';
  let s = ap < 5 ? '<span class="bad">✗ Mínimo 5%</span>' : `Tramo: <b>${Math.floor(ap) > 10 ? 'más de 10% → 67 pts' : Math.floor(ap) > 5 ? 'más de 5% hasta 10% → 33 pts' : '5% → 0 pts'}</b>`;
  if (c > 0) { const inc = c * (1 - ap / 100); s += ` · Incentivo INDAP ≈ <b>$${fmtN(inc)}</b>${inc > C.topeIncentivo ? ' <span class="bad">supera el tope de $12 MM</span>' : ''} · Aporte ≈ $${fmtN(c * ap / 100)}`; }
  return s;
}
function galeria(puntoId) {
  const fs = fotos.filter(x => x.puntoId === puntoId);
  return `<div class="gal">${fs.map(ft => `<div class="th" data-foto="${ft.id}"><img src="${fotoURL(ft)}" alt=""></div>`).join('')}
    <label class="th add">📷<span>Agregar</span><input type="file" accept="image/*" multiple data-addfoto="${puntoId}" hidden></label></div>`;
}

/* ---------- Puntos ---------- */
function vPuntos() {
  const tipos = new Set(cur.puntos.map(p => p.tipo));
  const faltan = Object.entries(C.puntos).filter(([k, v]) => v.clave && !tipos.has(k)).map(([k, v]) => v.n);
  return `
  <button class="btn primary big" id="marcar">📍 Marcar punto aquí</button>
  ${cur.puntos.length ? `<div class="card croquis">${croquisSVG()}<div class="muted small center">Croquis sin escala de fondo. La imagen satelital se ve al abrir el KML en Google Earth.</div></div>` : ''}
  ${faltan.length ? `<div class="card soft"><b>Puntos sugeridos según TdR:</b><div class="chips mt">${faltan.map(n => `<span class="chip ghost">${esc(n)}</span>`).join('')}</div></div>` : ''}
  ${cur.puntos.map((p, i) => cardPunto(p, i)).join('') || '<div class="empty"><div class="empty-ico">🛰️</div><p>Párate sobre el lugar y toca <b>Marcar punto aquí</b>.<br>Se guarda el GPS en UTM WGS84 con el huso.</p></div>'}`;
}
function cardPunto(p, i) {
  const t = C.puntos[p.tipo] || C.puntos.otro, u = utmDe(p);
  let extra = '';
  if (p.tipo === 'empalme') { const d = distEmpalme(cur, p); if (d) extra = `<div class="pill ${d.d > 50 ? 'warn' : ''}">⚡ ${fmtN(d.d)} m a ${esc(C.puntos[d.o.tipo].n.toLowerCase())}${d.d > 50 ? ' · más de 50 m: calcular caída de tensión' : ''}</div>`; }
  if (t.dims && num(p.largo) > 0 && num(p.ancho) > 0) extra += `<div class="pill">📐 ${p.largo} × ${p.ancho} m = ${fmtN(num(p.largo) * num(p.ancho), 1)} m²</div>`;
  const nf = fotos.filter(x => x.puntoId === p.id).length;
  return `<div class="card punto" style="--pc:${t.c}">
    <div class="p-head" data-edit="${p.id}"><div class="p-num">${i + 1}</div><div class="p-ico">${t.i}</div>
      <div class="p-t"><b>${esc(t.n)}</b><div class="mono">E ${fmtN(u.E)} · N ${fmtN(u.N)}</div>
      <div class="muted small">Huso ${u.zona}${u.hemi} · ${p.manual ? 'Ingreso manual' : `±${fmtN(p.acc)} m`} · ${new Date(p.ts).toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' })}${nf ? ` · ${nf} foto${nf > 1 ? 's' : ''}` : ''}</div></div>
      <span class="chev">›</span></div>
    ${extra}${p.nota ? `<div class="p-nota">${esc(p.nota)}</div>` : ''}
    ${galeria(p.id)}
    ${t.tdr.length ? `<details class="tdr"><summary>📘 Requisitos TdR / Bases para este punto</summary><ul>${t.tdr.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>` : ''}
  </div>`;
}
function proyLocal(pts) {
  const lat0 = pts.reduce((s, p) => s + p.lat, 0) / pts.length, lon0 = pts.reduce((s, p) => s + p.lon, 0) / pts.length;
  const kx = 111320 * Math.cos(lat0 * Math.PI / 180), ky = 110574;
  return pts.map(p => ({ p, x: (p.lon - lon0) * kx, y: (p.lat - lat0) * ky }));
}
function croquisSVG() {
  const W = 340, H = 220, pad = 26, xy = proyLocal(cur.puntos);
  const xs = xy.map(a => a.x), ys = xy.map(a => a.y);
  let minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const span = Math.max(maxX - minX, maxY - minY, 20);
  const s = Math.min((W - 2 * pad) / Math.max(maxX - minX, span * 0.3), (H - 2 * pad) / Math.max(maxY - minY, span * 0.3));
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  const X = x => W / 2 + (x - cx) * s, Y = y => H / 2 - (y - cy) * s;
  const bar = escalaBarra(W * 0.3 / s);
  let lines = '';
  cur.puntos.forEach((p, i) => { if (p.tipo === 'empalme') { const d = distEmpalme(cur, p); if (d) { const a = xy[i], b = xy[cur.puntos.indexOf(d.o)]; lines += `<line x1="${X(a.x)}" y1="${Y(a.y)}" x2="${X(b.x)}" y2="${Y(b.y)}" stroke="#ca8a04" stroke-dasharray="4 3" stroke-width="1.5"/><text x="${(X(a.x) + X(b.x)) / 2 + 4}" y="${(Y(a.y) + Y(b.y)) / 2 - 4}" class="sv-d">${fmtN(d.d)} m</text>`; } } });
  return `<svg viewBox="0 0 ${W} ${H}" class="svg-croq" role="img" aria-label="Croquis de puntos">
    <rect x="0" y="0" width="${W}" height="${H}" rx="12" class="sv-bg"/>
    ${lines}
    ${xy.map((a, i) => { const t = C.puntos[a.p.tipo] || C.puntos.otro; return `<g><circle cx="${X(a.x)}" cy="${Y(a.y)}" r="9" fill="${t.c}" stroke="#fff" stroke-width="2"/><text x="${X(a.x)}" y="${Y(a.y) + 3.5}" class="sv-n">${i + 1}</text></g>`; }).join('')}
    <g transform="translate(${W - 22},22)"><path d="M0,-12 L6,6 L0,2 L-6,6 Z" class="sv-arrow"/><text y="18" class="sv-l" text-anchor="middle">N</text></g>
    <g transform="translate(14,${H - 14})"><rect width="${bar.m * s}" height="4" class="sv-arrow"/><text y="-4" class="sv-l">${bar.m} m</text></g>
  </svg>`;
}
function escalaBarra(maxM) { const n = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000]; let m = n[0]; n.forEach(v => { if (v <= maxM) m = v; }); return { m }; }

/* ---------- Puntaje ---------- */
function vPuntaje() {
  const s = puntaje(cur), pct = s.total / 100;
  const auto = { asesoria: 'Datos → Asesoría técnica', genero: 'Datos → Usuaria/usuario', joven: 'Datos → Fecha de nacimiento', cofin: 'Datos → Aporte propio %' };
  const sugErnc = usaFV(cur) || /gravitacional/.test(cur.proy.energia || '');
  const al = alertas(cur);
  return `<div class="card score-card">
    <div class="ring" style="--p:${pct}"><div><b>${fmtN(s.total, 1)}</b><span>de ${fmtN(s.max, 1)} posibles</span></div></div>
    <div class="score-side"><div class="eyebrow">Puntaje PRI · REX 1400-048806/2026</div>
    <p class="small">Puntaje = Σ (ponderación × puntaje de la opción). ${s.completo ? '<span class="ok">Todos los criterios definidos.</span>' : '<span class="bad">Faltan criterios por definir.</span>'}</p>
    <p class="muted small">Máximo alcanzable 90,1: según la tabla, el tope de cofinanciamiento es 67 y el de género 67.</p></div></div>
  ${s.det.map(d => `<div class="card crit ${d.falta ? 'pend' : ''}">
    <div class="crit-h"><div><b>${esc(d.cr.nombre)}</b><div class="muted small">Ponderación ${d.cr.pond}% · ${d.cr.caracter}</div></div>
    <div class="crit-pts">${fmtN(d.pts, 1)}<small>/${fmtN(d.max, 1)}</small></div></div>
    ${auto[d.cr.id] ? `<div class="crit-auto">${d.op ? `✓ ${esc(d.op.t)} · ${d.op.p} pts` : '— sin dato'}<span class="muted small"> (automático desde ${auto[d.cr.id]})</span></div>`
      : `<div class="opts">${d.cr.opciones.map(o => `<button type="button" class="opt ${d.v === o.v ? 'on' : ''}" data-crit="${d.cr.id}" data-v="${o.v}"><span>${esc(o.t)}</span><b>${o.p}</b></button>`).join('')}</div>
        ${d.cr.id === 'ernc' && sugErnc && cur.punt.ernc !== 'si' ? '<div class="pill warn">Sugerido: SÍ (la energía del proyecto es ERNC)</div>' : ''}`}
    ${d.cr.nota ? `<div class="muted small mt">ℹ︎ ${esc(d.cr.nota)}</div>` : ''}
  </div>`).join('')}
  <h3 class="h3">Alertas y recomendaciones</h3>${alertasHTML(al)}`;
}
function alertasHTML(al) {
  if (!al.length) return '<div class="card soft">Sin alertas 🎉</div>';
  const ic = { err: '⛔', warn: '⚠️', info: 'ℹ️' };
  return al.map(a => `<div class="alert ${a.n}"><span>${ic[a.n]}</span><div>${esc(a.t)}${a.ref ? `<div class="muted small">${esc(a.ref)}</div>` : ''}</div></div>`).join('');
}

/* ---------- Checklist ---------- */
function vCheck() {
  const cond = { fv: usaFV(cur), sub: esSubterranea(cur), red: usaRed(cur) };
  const ten = C.tenencia[cur.predio.tenencia], ag = C.agua[cur.agua.legal];
  return C.checklist.map(g => `<div class="card"><div class="req-h">${esc(g.g)}</div><ul class="cl">${g.items.map(it => {
    const na = it.cond && !cond[it.cond], on = cur.check[it.id];
    return `<li class="${na ? 'na' : ''}"><button type="button" class="chk ${on ? 'on' : ''}" data-check="${it.id}" ${na ? 'disabled' : ''}>${on ? '✓' : ''}</button><span>${esc(it.t)}${na ? ' <em>(no aplica)</em>' : ''}</span></li>`;
  }).join('')}</ul></div>`).join('')
  + (ten ? `<div class="card">${reqBox('Tenencia: ' + cur.predio.tenencia, ten, 'ten')}</div>` : '')
  + (ag ? `<div class="card">${reqBox('Agua: ' + cur.agua.legal, ag, 'agua')}</div>` : '')
  + `<div class="card soft small"><b>Recordatorios de las Bases</b><ul class="dots">
      <li>Cierre de postulaciones: lunes 11-01-2027.</li>
      <li>Diseño + utilidades + gastos generales + imprevistos: máximo 20% del costo directo (Bases §6).</li>
      <li>Letrero PRI 1,5 × 1 m, máximo $200.000 neto (Bases §12).</li>
      <li>Firmas de puño y letra escaneadas: las firmas insertadas son causal de inadmisibilidad (Bases §2).</li></ul></div>`;
}

/* ---------- Informe ---------- */
function vInforme() {
  const c = completitud(cur), al = alertas(cur), nErr = al.filter(a => a.n === 'err').length;
  return `<div class="card">
    <div class="eyebrow">Informe PDF</div><h2 class="h2">Ficha de visita completa</h2>
    <div class="bar big"><span style="width:${c}%"></span></div><p class="small">${c}% completo · ${cur.puntos.length} puntos · ${fotos.length} fotos${nErr ? ` · <span class="bad">${nErr} alertas críticas</span>` : ''}</p>
    <label class="switch"><input type="checkbox" id="opt-fotos" checked> Incluir fotos</label>
    <label class="switch"><input type="checkbox" id="opt-req" checked> Incluir requisitos TdR por punto</label>
    <button class="btn primary big" id="gen-pdf">📄 Generar PDF</button>
    <div id="pdf-out"></div>
  </div>
  <div class="card"><div class="eyebrow">Google Earth</div><h2 class="h2">Exportar puntos KML</h2>
    <p class="small muted">Abre los puntos sobre imagen satelital para el plano de ubicación. Obligatorio para Art. 20.</p>
    <button class="btn" id="gen-kml">🌎 Generar KML</button><div id="kml-out"></div></div>
  <div class="card danger-zone"><button class="btn ghost-danger" id="borrar-ficha">🗑 Eliminar esta ficha</button></div>`;
}

/* ======================= Post render / eventos ======================= */
function postRender(tab) {
  const inc = $('#inc-hint'); if (inc) inc.innerHTML = incHint();
}
function liveUpdate(k) {
  const s = puntaje(cur), m = $('#score-mini'); if (m) m.textContent = fmtN(s.total, 1);
  if (k === 'agr.rut') { const h = $('#rut-hint'); if (h) h.innerHTML = rutHint(); }
  if (k === 'agua.caudal') { const h = $('#caudal-hint'); if (h) h.innerHTML = caudalHint(); }
  if (k === 'proy.aporte' || k === 'proy.costo') { const h = $('#inc-hint'); if (h) h.innerHTML = incHint(); }
  if (k === 'agr.nombre') { const h = $('.h-sm'); if (h) h.textContent = cur.agr.nombre || 'Nueva ficha'; }
}
function rerender() {
  const y = window.scrollY, open = [...document.querySelectorAll('details[open]')].map(d => d.id).filter(Boolean);
  renderFicha(ruta().tab);
  document.querySelectorAll('details.sec').forEach(d => { d.open = open.includes(d.id); });
  window.scrollTo(0, y);
}

document.addEventListener('input', e => {
  const k = e.target.dataset && e.target.dataset.k; if (!k || !cur) return;
  setP(cur, k, e.target.value); guardar();
  if (e.target.tagName !== 'SELECT' && e.target.type !== 'date') liveUpdate(k);
});
document.addEventListener('change', e => {
  const k = e.target.dataset && e.target.dataset.k; if (!k || !cur) return;
  setP(cur, k, e.target.value);
  if (k === 'agr.comuna' && C.comunas[e.target.value]) cur.agr.provincia = C.comunas[e.target.value];
  if (k === 'agr.rut' && rutValido(e.target.value)) { cur.agr.rut = rutFormato(e.target.value); e.target.value = cur.agr.rut; }
  guardar();
  if (e.target.dataset.rr || e.target.tagName === 'SELECT' || e.target.type === 'date') rerender(); else liveUpdate(k);
});
document.addEventListener('click', async e => {
  const t = e.target.closest('[data-obra],[data-doc],[data-check],[data-crit],[data-edit],[data-foto],#marcar,#gen-pdf,#gen-kml,#borrar-ficha');
  if (!t || !cur) return;
  if (t.dataset.obra) { const a = cur.proy.tiposObra, o = t.dataset.obra; a.includes(o) ? a.splice(a.indexOf(o), 1) : a.push(o); guardar(); rerender(); }
  else if (t.dataset.doc) { cur.docs[t.dataset.doc] = !cur.docs[t.dataset.doc]; guardar(); rerender(); }
  else if (t.dataset.check) { cur.check[t.dataset.check] = !cur.check[t.dataset.check]; guardar(); rerender(); }
  else if (t.dataset.crit) { const id = t.dataset.crit; cur.punt[id] = cur.punt[id] === t.dataset.v ? '' : t.dataset.v; guardar(); rerender(); }
  else if (t.dataset.edit) editarPunto(cur.puntos.find(p => p.id === t.dataset.edit));
  else if (t.dataset.foto) verFoto(fotos.find(f => f.id === t.dataset.foto));
  else if (t.id === 'marcar') elegirTipo();
  else if (t.id === 'gen-pdf') generarPDF();
  else if (t.id === 'gen-kml') generarKML();
  else if (t.id === 'borrar-ficha') {
    if (!(await confirmar('¿Eliminar definitivamente esta ficha con sus puntos y fotos?'))) return;
    for (const ft of fotos) await DB.del('fotos', ft.id);
    await DB.del('fichas', cur.id); await nube.borrarFicha(cur.id, fotos); cur = null; location.hash = '#/';
  }
});
document.addEventListener('change', async e => {
  const pid = e.target.dataset && e.target.dataset.addfoto; if (!pid || !cur) return;
  const files = [...e.target.files]; e.target.value = '';
  toast(`Procesando ${files.length} foto(s)…`);
  for (const file of files) {
    try { const r = await comprimir(file, 1600, 0.8); const ft = { id: uid(), recId: cur.id, puntoId: pid, blob: r.blob, w: r.w, h: r.h, ts: Date.now(), nota: '' }; await DB.put('fotos', ft); fotos.push(ft); }
    catch (err) { toast('No se pudo leer una foto'); }
  }
  guardar(true);
  const sheet = $('#sheet'); if (sheet && sheet.dataset.pid === pid) { editarPunto(cur.puntos.find(p => p.id === pid)); }
  rerender();
});

/* ======================= Fotos ======================= */
function cargarImg(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
async function comprimir(blob, max, q) {
  const url = URL.createObjectURL(blob);
  try {
    const img = await cargarImg(url);
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    cv.getContext('2d').drawImage(img, 0, 0, w, h);
    const out = await new Promise(r => cv.toBlob(r, 'image/jpeg', q));
    return { blob: out, w, h, dataURL: max < 1600 ? cv.toDataURL('image/jpeg', q) : null };
  } finally { URL.revokeObjectURL(url); }
}
function verFoto(ft) {
  if (!ft) return;
  const p = cur.puntos.find(x => x.id === ft.puntoId);
  modal(`<div class="viewer"><img src="${fotoURL(ft)}" alt="">
    <label class="f"><span class="lbl">Descripción de la foto</span><input type="text" id="foto-nota" value="${esc(ft.nota || '')}" placeholder="Ej: vista del pozo desde el norte"></label>
    <div class="row"><button class="btn ghost-danger" id="foto-del">Eliminar</button><button class="btn primary" id="foto-ok">Listo</button></div>
    <div class="muted small">${p ? esc(C.puntos[p.tipo].n) : 'Foto general'}</div></div>`);
  $('#foto-ok').onclick = async () => { const n = $('#foto-nota').value; if (n !== (ft.nota || '')) { ft.nota = n; ft._sub = false; await DB.put('fotos', ft); nube.pronto(); } cerrarModal(); };
  $('#foto-del').onclick = async () => { if (!(await confirmar('¿Eliminar esta foto?'))) return; await DB.del('fotos', ft.id); nube.borrarFoto(ft); fotos = fotos.filter(x => x !== ft); cerrarModal(); rerender(); };
}

/* ======================= Modales ======================= */
function modal(html, pid) {
  cerrarModal();
  const d = document.createElement('div'); d.id = 'sheet-bg';
  d.innerHTML = `<div id="sheet" class="sheet" ${pid ? `data-pid="${pid}"` : ''}><div class="grab"></div>${html}</div>`;
  d.addEventListener('click', e => { if (e.target === d) cerrarModal(); });
  document.body.appendChild(d); document.body.classList.add('noscroll');
}
let watchId = null;
function cerrarModal() {
  if (watchId != null) { navigator.geolocation.clearWatch(watchId); watchId = null; }
  const d = $('#sheet-bg'); if (d) d.remove(); document.body.classList.remove('noscroll');
}
function confirmar(msg, si = 'Eliminar') {
  return new Promise(res => {
    const d = document.createElement('div'); d.id = 'confirm-bg';
    d.innerHTML = `<div class="confirm"><p>${esc(msg)}</p><div class="row"><button class="btn" data-r="0">Cancelar</button><button class="btn danger" data-r="1">${esc(si)}</button></div></div>`;
    d.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (!b && e.target !== d) return; d.remove(); res(!!b && b.dataset.r === '1'); });
    document.body.appendChild(d);
  });
}
function toast(t) {
  let el = $('#toast'); if (!el) { el = document.createElement('div'); el.id = 'toast'; document.body.appendChild(el); }
  el.textContent = t; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 2200);
}

/* ======================= Captura de puntos ======================= */
function elegirTipo(cb) {
  modal(`<h3 class="h3">¿Qué estás marcando?</h3><div class="tipos">${Object.entries(C.puntos).map(([k, v]) =>
    `<button class="tipo" data-tipo="${k}" style="--pc:${v.c}"><span>${v.i}</span>${esc(v.n)}</button>`).join('')}</div>`);
  $('#sheet').addEventListener('click', e => { const b = e.target.closest('[data-tipo]'); if (!b) return; cb ? cb(b.dataset.tipo) : capturar(b.dataset.tipo); });
}
function capturar(tipo, existente) {
  const t = C.puntos[tipo];
  let samples = [], best = null;
  modal(`<div class="cap"><div class="cap-ico" style="--pc:${t.c}">${t.i}</div><h3 class="h3">${esc(t.n)}</h3>
    <div class="gps" id="gps"><div class="pulse"></div><div id="gps-t">Buscando señal GPS…</div></div>
    <div class="row"><button class="btn" id="cap-man">✍️ Ingresar manual</button><button class="btn primary" id="cap-ok" disabled>Guardar punto</button></div>
    <p class="muted small center">Espera a que la precisión baje de 5–10 m. Se promedian las mejores lecturas.</p></div>`);
  const upd = () => {
    if (!best) return;
    const good = samples.filter(s => s.accuracy <= Math.max(best.accuracy * 1.5, 5)).slice(-15);
    const lat = good.reduce((a, s) => a + s.latitude, 0) / good.length, lon = good.reduce((a, s) => a + s.longitude, 0) / good.length;
    const u = toUTM(lat, lon, ajustes.huso === 'auto' ? null : +ajustes.huso);
    const cls = best.accuracy <= 6 ? 'g' : best.accuracy <= 15 ? 'y' : 'r';
    $('#gps-t').innerHTML = `<div class="acc ${cls}">±${fmtN(best.accuracy)} m</div><div class="mono">H${u.zona}${u.hemi} E ${fmtN(u.E)} · N ${fmtN(u.N)}</div><div class="muted small">${samples.length} lecturas · ${good.length} promediadas${best.altitude != null ? ` · alt ${fmtN(best.altitude)} m` : ''}</div>`;
    $('#cap-ok').disabled = false;
    $('#cap-ok').dataset.v = JSON.stringify({ lat, lon, acc: best.accuracy, alt: best.altitude });
  };
  if (!('geolocation' in navigator)) $('#gps-t').textContent = 'Este dispositivo no tiene GPS disponible. Usa el ingreso manual.';
  else iniciarGPS();
  function okPos(pos) { samples.push(pos.coords); if (!best || pos.coords.accuracy <= best.accuracy) best = pos.coords; upd(); }
  async function errPos(err) {
    if (watchId != null) { navigator.geolocation.clearWatch(watchId); watchId = null; }
    const pl = $('.pulse'); if (pl) pl.remove();
    let perm = '¿?';
    try { if (navigator.permissions) perm = (await navigator.permissions.query({ name: 'geolocation' })).state; } catch (e) {}
    const ios = (navigator.userAgent.match(/OS (\d+)_(\d+)/) || []).slice(1).join('.') || '—';
    const modo = navigator.standalone ? 'app instalada' : (/CriOS|FxiOS|WhatsApp|FBAN|Instagram/.test(navigator.userAgent) ? 'navegador dentro de otra app' : 'navegador');
    const tit = err.code === 1 ? 'Ubicación bloqueada por el iPhone' : err.code === 3 ? 'El GPS no respondió a tiempo' : 'El GPS no está disponible';
    const el = $('#gps-t'); if (!el) return;
    el.innerHTML = `<span class="bad">${tit}.</span>
      ${err.code === 1 ? '<ol class="gps-pasos"><li>Configuración › Privacidad y seguridad › Localización: <b>activado</b>.</li><li>Ahí mismo › Sitios web de Safari: <b>Al usar la app</b> + <b>Ubicación exacta</b>.</li><li>Configuración › Apps › Safari › Ubicación: <b>Preguntar</b> o <b>Permitir</b>.</li><li>Configuración › Tiempo en pantalla › Restricciones: Localización <b>Permitir cambios</b>.</li><li>Cierra la app por completo (desliza hacia arriba) y ábrela de nuevo.</li></ol>' : '<div class="small">Sal a cielo abierto y toca Reintentar.</div>'}
      <button class="btn primary mt" id="gps-retry" type="button">🔄 Reintentar</button>
      <div class="diag">Diagnóstico: código ${err.code} · permiso ${esc(perm)} · iOS ${esc(ios)} · ${modo} · ${esc(location.protocol)}<br>${esc(err.message || '')}</div>
      <div class="muted small">Mientras tanto puedes usar ✍️ Ingresar manual.</div>`;
    $('#gps-retry').onclick = () => {
      el.innerHTML = 'Pidiendo ubicación…';
      navigator.geolocation.getCurrentPosition(p => { okPos(p); iniciarGPS(); }, errPos, { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 });
    };
  }
  function iniciarGPS() { watchId = navigator.geolocation.watchPosition(okPos, errPos, { enableHighAccuracy: true, maximumAge: 0, timeout: 60000 }); }
  $('#cap-ok').onclick = () => {
    const v = JSON.parse($('#cap-ok').dataset.v);
    guardarPunto(tipo, { ...v, manual: false }, existente);
  };
  $('#cap-man').onclick = () => manual(tipo, existente);
}
function manual(tipo, existente) {
  const z = ajustes.huso === 'auto' ? 18 : +ajustes.huso;
  modal(`<h3 class="h3">Ingreso manual · ${esc(C.puntos[tipo].n)}</h3>
    <div class="grid"><label class="f"><span class="lbl">Huso</span><select id="m-z"><option ${z === 18 ? 'selected' : ''}>18</option><option ${z === 19 ? 'selected' : ''}>19</option></select></label>
    <label class="f"><span class="lbl">Este (m)</span><input id="m-e" inputmode="decimal" placeholder="650000"></label>
    <label class="f"><span class="lbl">Norte (m)</span><input id="m-n" inputmode="decimal" placeholder="5560000"></label></div>
    <p class="muted small">…o pega latitud, longitud (Google Maps):</p>
    <label class="f full"><input id="m-ll" placeholder="-40.2931, -73.0812"></label>
    <div class="row"><button class="btn" id="m-cancel">Cancelar</button><button class="btn primary" id="m-ok">Guardar</button></div>`);
  $('#m-cancel').onclick = cerrarModal;
  $('#m-ok').onclick = () => {
    let lat, lon; const ll = $('#m-ll').value.trim();
    if (ll) { const m = ll.match(/(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)/); if (m) { lat = +m[1]; lon = +m[2]; } }
    else { const E = num($('#m-e').value), N = num($('#m-n').value); if (E > 100000 && N > 1000000) ({ lat, lon } = fromUTM(E, N, +$('#m-z').value, true)); }
    if (lat == null || isNaN(lat) || Math.abs(lat) > 90) { toast('Coordenadas no válidas'); return; }
    guardarPunto(tipo, { lat, lon, acc: 0, alt: null, manual: true }, existente);
  };
}
function guardarPunto(tipo, v, existente) {
  let p = existente;
  if (p) Object.assign(p, v, { tipo, ts: Date.now() });
  else { p = { id: uid(), tipo, ts: Date.now(), nota: '', ...v }; cur.puntos.push(p); }
  guardar(true); cerrarModal(); rerender(); editarPunto(p);
}
function editarPunto(p) {
  if (!p) return;
  const t = C.puntos[p.tipo] || C.puntos.otro, u = utmDe(p);
  modal(`<div class="ed-h"><span class="p-ico" style="--pc:${t.c}">${t.i}</span><div><b>${esc(t.n)}</b><div class="mono small">H${u.zona}${u.hemi} E ${fmtN(u.E, 1)} · N ${fmtN(u.N, 1)}</div>
    <div class="muted small">${p.lat.toFixed(6)}, ${p.lon.toFixed(6)} ${p.manual ? '· manual' : `· ±${fmtN(p.acc)} m`}</div></div></div>
    <label class="f full"><span class="lbl">Nota / descripción del punto</span><textarea id="ed-nota" rows="3" placeholder="Ej: empalme existente en poste frente a vivienda, monofásico">${esc(p.nota || '')}</textarea></label>
    ${t.dims ? `<div class="grid"><label class="f"><span class="lbl">Largo <em>m</em></span><input id="ed-l" inputmode="decimal" value="${esc(p.largo || '')}"></label><label class="f"><span class="lbl">Ancho <em>m</em></span><input id="ed-a" inputmode="decimal" value="${esc(p.ancho || '')}"></label></div>` : ''}
    ${p.tipo === 'estanque' ? `<label class="f"><span class="lbl">Volumen <em>m³ / litros</em></span><input id="ed-vol" value="${esc(p.vol || '')}" placeholder="2 × 10.000 L"></label>` : ''}
    <span class="lbl">Fotos de este punto</span>${galeria(p.id)}
    ${t.tdr.length ? `<div class="req mt"><div class="req-h">📘 Requisitos TdR / Bases</div><ul class="dots">${t.tdr.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
    <div class="row wrap-row"><button class="btn" id="ed-gps">🛰 Volver a medir</button><button class="btn" id="ed-tipo">Cambiar tipo</button><a class="btn" target="_blank" rel="noopener" href="https://maps.google.com/?q=${p.lat},${p.lon}">Google Maps</a></div>
    <div class="row"><button class="btn ghost-danger" id="ed-del">Eliminar</button><button class="btn primary" id="ed-ok">Listo</button></div>`, p.id);
  const save = () => { p.nota = $('#ed-nota').value; if ($('#ed-l')) { p.largo = $('#ed-l').value; p.ancho = $('#ed-a').value; } if ($('#ed-vol')) p.vol = $('#ed-vol').value; guardar(true); };
  $('#ed-ok').onclick = () => { save(); cerrarModal(); rerender(); };
  $('#ed-gps').onclick = () => { save(); capturar(p.tipo, p); };
  $('#ed-tipo').onclick = () => { save(); elegirTipo(tp => { p.tipo = tp; guardar(true); cerrarModal(); rerender(); editarPunto(p); }); };
  $('#ed-del').onclick = async () => {
    if (!(await confirmar('¿Eliminar este punto y sus fotos?'))) return;
    for (const ft of fotos.filter(f => f.puntoId === p.id)) { await DB.del('fotos', ft.id); nube.borrarFoto(ft); }
    fotos = fotos.filter(f => f.puntoId !== p.id); cur.puntos = cur.puntos.filter(x => x !== p); guardar(true); cerrarModal(); rerender();
  };
}

/* ======================= Exportar ======================= */
let ultimo = {};
function ofrecer(cont, blob, nombre, etiqueta) {
  ultimo[nombre] = blob;
  const el = $(cont); if (!el) return;
  el.innerHTML = `<div class="ready"><div>✅ ${esc(nombre)} · ${fmtN(blob.size / 1024)} KB</div>
    <div class="row"><button class="btn primary" data-share="${esc(nombre)}">📤 Compartir / Guardar</button><button class="btn" data-ver="${esc(nombre)}">👁 Ver</button></div></div>`;
  el.querySelector('[data-share]').onclick = () => compartir(blob, nombre);
  el.querySelector('[data-ver]').onclick = () => { const u = URL.createObjectURL(blob); let w = null; try { w = window.open(u, '_blank'); } catch (e) {} if (!w) toast('Usa Compartir / Guardar para abrir el archivo'); };
}
let dlNS;
async function descargasClaude() {
  if (dlNS !== undefined) return dlNS;
  try { dlNS = (window.claude && window.claude.use) ? await window.claude.use('downloads') : null; } catch (e) { dlNS = null; }
  return dlNS;
}
async function compartir(blob, nombre) {
  const d = await descargasClaude();
  if (d) {
    try { await d.save({ filename: nombre, data: blob }); toast('Archivo guardado'); }
    catch (e) { if (e && e.code === 'rejected_extension') toast('Este formato no se puede descargar desde esta página'); else if (!e || e.code !== 'declined') toast('No se pudo guardar' + (e && e.code ? ': ' + e.code : '')); }
    return;
  }
  const file = new File([blob], nombre, { type: blob.type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: nombre }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
}
const nombreArchivo = (ext) => `Ficha_PRI_${(cur.agr.nombre || 'sin_nombre').trim().replace(/\s+/g, '_').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w-]/g, '')}_${cur.agr.fechaVisita || hoyISO()}.${ext}`;

async function generarPDF() {
  const btn = $('#gen-pdf'); btn.disabled = true; btn.textContent = '⏳ Generando…';
  try {
    const blob = await window.PDFGen.crear({ f: cur, fotos, ajustes, incluirFotos: $('#opt-fotos').checked, incluirReq: $('#opt-req').checked,
      util: { puntaje, alertas, utmDe, distEmpalme, proyLocal, escalaBarra, edadAl, completitud, fmtN, fmtFecha, comprimir, rutValido, usaFV, esSubterranea, usaRed } });
    ofrecer('#pdf-out', blob, nombreArchivo('pdf'));
  } catch (e) { console.error(e); toast('Error al generar el PDF: ' + e.message); }
  btn.disabled = false; btn.textContent = '📄 Generar PDF';
}
function generarKML() {
  const xmlE = s => esc(s);
  const estilos = Object.entries(C.puntos).map(([k, v]) => {
    const h = v.c.replace('#', ''); const abgr = 'ff' + h.slice(4, 6) + h.slice(2, 4) + h.slice(0, 2);
    return `<Style id="s_${k}"><IconStyle><color>${abgr}</color><scale>1.1</scale><Icon><href>http://maps.google.com/mapfiles/kml/paddle/wht-blank.png</href></Icon></IconStyle></Style>`;
  }).join('');
  const pm = cur.puntos.map((p, i) => { const u = utmDe(p), t = C.puntos[p.tipo];
    return `<Placemark><name>${i + 1}. ${xmlE(t.n)}</name><styleUrl>#s_${p.tipo}</styleUrl><description>${xmlE(`UTM WGS84 Huso ${u.zona}${u.hemi} · E ${Math.round(u.E)} · N ${Math.round(u.N)}${p.nota ? '\n' + p.nota : ''}`)}</description><Point><coordinates>${p.lon.toFixed(7)},${p.lat.toFixed(7)},0</coordinates></Point></Placemark>`; }).join('');
  const kml = `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>${xmlE((cur.agr.nombre || 'Ficha') + ' – Rol ' + (cur.predio.rol || ''))}</name>${estilos}${pm}</Document></kml>`;
  ofrecer('#kml-out', new Blob([kml], { type: 'application/vnd.google-earth.kml+xml' }), nombreArchivo('kml'));
}

/* ======================= Nube (Supabase) ======================= */
const NUBE_URL = 'https://gdrnstimuliiyxsmvujq.supabase.co/rest/v1/';
const NUBE_KEY = 'sb_publishable_3Ox4PASAN0vgxZdWrUWz9Q_Yt0akP5X';
const nube = {
  st: { pase: null, lastF: null, lastP: null, ultimo: null },
  borr: { fichas: [], fotos: [] },
  corriendo: false, pend: 0, error: '', t: null,
  async cargar() {
    const s = await DB.get('kv', 'nube'); if (s) this.st = { ...this.st, ...s };
    const b = await DB.get('kv', 'borrados'); if (b) this.borr = { fichas: b.fichas || [], fotos: b.fotos || [] };
  },
  guardarSt() { return DB.put('kv', this.st, 'nube'); },
  guardarBorr() { return DB.put('kv', this.borr, 'borrados'); },
  activa() { return !!this.st.pase && !modoPrueba; },
  async req(path, opt = {}) {
    const h = { apikey: NUBE_KEY, 'Content-Type': 'application/json', ...(opt.headers || {}) };
    if (this.st.pase) h['x-rg-pase'] = this.st.pase;
    const r = await fetch(NUBE_URL + path, { method: opt.method || 'GET', headers: h, body: opt.body ? JSON.stringify(opt.body) : undefined, cache: 'no-store' });
    const txt = await r.text(); let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) {}
    if (!r.ok) { const err = new Error((j && (j.message || j.hint)) || ('HTTP ' + r.status)); err.status = r.status; throw err; }
    return j;
  },
  async entrar(clave) {
    const pase = await this.req('rpc/rg_entrar', { method: 'POST', body: { clave: String(clave).trim() } });
    if (!pase) return false;
    this.st = { pase, lastF: null, lastP: null, ultimo: null }; await this.guardarSt();
    return true;
  },
  async salir() { this.st = { pase: null, lastF: null, lastP: null, ultimo: null }; await this.guardarSt(); this.pintar(); },
  pronto(ms = 4000) { if (!this.activa()) return; clearTimeout(this.t); this.t = setTimeout(() => this.sync(), ms); },
  async contarPend() {
    const fs = await DB.all('fichas'), ft = await DB.all('fotos');
    this.pend = fs.filter(f => f._sub !== f.actualizado).length + ft.filter(f => !f._sub).length + this.borr.fichas.length + this.borr.fotos.length;
    return this.pend;
  },
  async sync() {
    if (!this.activa() || this.corriendo) return;
    if (navigator.onLine === false) { this.error = 'Sin conexión'; this.pintar(); return; }
    this.corriendo = true; this.error = ''; this.pintar();
    let cambios = false;
    try {
      cambios = await this.bajar();
      await this.subir();
      this.st.ultimo = Date.now(); await this.guardarSt();
    } catch (e) {
      if (e.status === 401 || e.status === 403 || /pase|permission|row-level/i.test(e.message)) this.error = 'Clave del equipo no válida, vuelve a ingresarla en Ajustes';
      else this.error = navigator.onLine === false ? 'Sin conexión' : 'No se pudo sincronizar (' + e.message + ')';
      console.warn('sync', e);
    }
    this.corriendo = false; await this.contarPend(); this.pintar();
    if (cambios) refrescarTrasSync();
  },
  /* ---- bajar cambios de otros equipos ---- */
  async bajar() {
    let cambios = false;
    const desde = ts => ts ? new Date(new Date(ts).getTime() - 60000).toISOString() : '1970-01-01T00:00:00Z';
    // fichas
    for (let pag = 0; pag < 50; pag++) {
      const rows = await this.req(`rg_fichas?select=id,data,actualizado,borrado,server_ts&server_ts=gt.${encodeURIComponent(desde(this.st.lastF))}&order=server_ts.asc&limit=200` + (pag ? `&offset=${pag * 200}` : ''));
      for (const r of rows) {
        const loc = await DB.get('fichas', r.id);
        if (r.borrado) {
          if (loc && loc._sub !== loc.actualizado) continue; // cambios sin subir en este equipo: no se borra, se vuelve a subir
          if (loc) { for (const ft of await DB.fotosDe(r.id)) await DB.del('fotos', ft.id); await DB.del('fichas', r.id); cambios = true; if (cur && cur.id === r.id) cur = null; }
        } else if (!loc || r.actualizado > (loc.actualizado || 0)) {
          const f = { ...r.data, id: r.id, actualizado: r.actualizado, _sub: r.actualizado };
          await DB.put('fichas', f); cambios = true;
          if (cur && cur.id === r.id) cur = normalizar(f);
        } else if (loc && r.actualizado === loc.actualizado && loc._sub !== r.actualizado) { loc._sub = r.actualizado; await DB.put('fichas', loc); }
      }
      if (rows.length) this.st.lastF = rows[rows.length - 1].server_ts;
      if (rows.length < 200) break;
    }
    // fotos (primero solo metadatos, luego la imagen de las que faltan)
    let nuevas = [];
    for (let pag = 0; pag < 100; pag++) {
      const rows = await this.req(`rg_fotos?select=id,ficha_id,punto_id,nota,w,h,ts,borrado,server_ts&server_ts=gt.${encodeURIComponent(desde(this.st.lastP))}&order=server_ts.asc&limit=500` + (pag ? `&offset=${pag * 500}` : ''));
      for (const r of rows) {
        const loc = await DB.get('fotos', r.id);
        if (r.borrado) { if (loc) { await DB.del('fotos', r.id); cambios = true; } }
        else if (!loc) nuevas.push(r);
        else if ((loc.nota || '') !== (r.nota || '') && loc._sub) { loc.nota = r.nota || ''; loc.puntoId = r.punto_id; await DB.put('fotos', loc); cambios = true; }
      }
      if (rows.length) this.st.lastP = rows[rows.length - 1].server_ts;
      if (rows.length < 500) break;
    }
    for (const r of nuevas) {
      const d = await this.req(`rg_fotos?select=data&id=eq.${encodeURIComponent(r.id)}`);
      if (!d[0] || !d[0].data) continue;
      const blob = await (await fetch(d[0].data)).blob();
      await DB.put('fotos', { id: r.id, recId: r.ficha_id, puntoId: r.punto_id, nota: r.nota || '', w: r.w, h: r.h, ts: r.ts, blob, _sub: true });
      cambios = true; this.pintar(`Descargando fotos… ${nuevas.indexOf(r) + 1}/${nuevas.length}`);
    }
    await this.guardarSt();
    return cambios;
  },
  /* ---- subir lo hecho en este equipo ---- */
  async subir() {
    const up = (tabla, filas) => this.req(tabla + '?on_conflict=id', { method: 'POST', body: filas, headers: { Prefer: 'resolution=merge-duplicates,return=minimal' } });
    // borrados
    if (this.borr.fichas.length) {
      await up('rg_fichas', this.borr.fichas.map(id => ({ id, data: {}, actualizado: Date.now(), borrado: true })));
      this.borr.fichas = []; await this.guardarBorr();
    }
    if (this.borr.fotos.length) {
      await up('rg_fotos', this.borr.fotos.map(x => ({ id: x.id, ficha_id: x.f, borrado: true, data: null })));
      this.borr.fotos = []; await this.guardarBorr();
    }
    // fichas
    const pf = (await DB.all('fichas')).filter(f => f._sub !== f.actualizado);
    for (let i = 0; i < pf.length; i += 20) {
      const lote = pf.slice(i, i + 20);
      await up('rg_fichas', lote.map(f => { const { _sub, ...data } = f; return { id: f.id, data, actualizado: f.actualizado, borrado: false }; }));
      for (const f of lote) {
        const fr = await DB.get('fichas', f.id);
        if (fr && fr.actualizado === f.actualizado) { fr._sub = f.actualizado; await DB.put('fichas', fr); }
        if (cur && cur.id === f.id && cur.actualizado === f.actualizado) cur._sub = f.actualizado;
      }
    }
    // fotos, de a una (pesan)
    const pft = (await DB.all('fotos')).filter(f => !f._sub);
    let n = 0;
    for (const ft of pft) {
      this.pintar(`Subiendo fotos… ${++n}/${pft.length}`);
      const r = await comprimir(ft.blob, 1280, 0.72);
      await up('rg_fotos', [{ id: ft.id, ficha_id: ft.recId, punto_id: ft.puntoId || null, nota: ft.nota || '', w: ft.w, h: ft.h, ts: ft.ts, data: r.dataURL, borrado: false }]);
      const fr = await DB.get('fotos', ft.id);
      if (fr && (fr.nota || '') === (ft.nota || '')) { fr._sub = true; await DB.put('fotos', fr); }
      const enMem = fotos.find(x => x.id === ft.id); if (enMem && (enMem.nota || '') === (ft.nota || '')) enMem._sub = true;
    }
  },
  async borrarFicha(id, fts) {
    if (!this.st.pase) return;
    this.borr.fichas.push(id); fts.forEach(ft => this.borr.fotos.push({ id: ft.id, f: id }));
    await this.guardarBorr(); this.pronto(1500);
  },
  async borrarFoto(ft) {
    if (!this.st.pase) return;
    this.borr.fotos.push({ id: ft.id, f: ft.recId }); await this.guardarBorr(); this.pronto();
  },
  texto(msg) {
    if (modoPrueba) return '';
    if (!this.st.pase) return `<a href="#/ajustes" class="nube off">☁️ Nube desactivada · <u>activar</u></a>`;
    if (msg) return `<span class="nube run">⏳ ${esc(msg)}</span>`;
    if (this.corriendo) return `<span class="nube run">⏳ Sincronizando…</span>`;
    if (this.error) return `<button class="nube err" data-sync>⚠️ ${esc(this.error)} · <u>reintentar</u></button>`;
    const h = this.st.ultimo ? new Date(this.st.ultimo).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' }) : '';
    if (this.pend) return `<button class="nube pend" data-sync>↑ ${this.pend} cambio(s) por subir · <u>sincronizar</u></button>`;
    return `<button class="nube ok" data-sync>✓ Sincronizado ${h} · <u>actualizar</u></button>`;
  },
  pintar(msg) { document.querySelectorAll('.nube-slot').forEach(el => { el.innerHTML = this.texto(msg); }); }
};
document.addEventListener('click', e => { if (e.target.closest('[data-sync]')) nube.sync(); });
window.addEventListener('online', () => nube.pronto(500));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') nube.pronto(500); });
setInterval(() => { if (document.visibilityState === 'visible') nube.sync(); }, 60000);
function refrescarTrasSync() {
  if ($('#sheet-bg')) return; // no interrumpir un formulario abierto
  const r = ruta();
  if (r.v === 'lista') renderLista();
  else if (r.v === 'f') { if (!cur) { location.hash = '#/'; return; } DB.fotosDe(cur.id).then(fs => { limpiarURLs(); fotos = fs; if (!document.activeElement || !document.activeElement.dataset || !document.activeElement.dataset.k) renderFicha(r.tab); }); }
}

/* ======================= Ajustes / respaldo ======================= */
function renderAjustes() {
  const c = ajustes.consultor;
  app().innerHTML = `
  <header class="top"><div class="top-in"><a class="icon-btn" href="#/">‹</a><img src="logo.png" class="logo" alt="ASAGRIN"><div class="top-t"><div class="eyebrow">Configuración</div><h1 class="h-sm">Ajustes</h1></div><span></span></div></header>
  <main class="wrap">
    <div class="card"><div class="req-h">👤 Datos del consultor (van en todos los informes)</div><div class="grid">
      ${aj('consultor.nombre', 'Nombre', c.nombre)}${aj('consultor.rut', 'RUT consultor', c.rut)}${aj('consultor.email', 'Correo', c.email)}
      ${aj('consultor.tel', 'Teléfono', c.tel)}${aj('consultor.profesion', 'Profesión', c.profesion)}${aj('consultor.codigo', 'Código Directorio INDAP', c.codigo)}</div></div>
    <div class="card"><div class="req-h">🛰 Coordenadas UTM</div>
      <label class="f"><span class="lbl">Huso</span><select id="aj-huso">
        <option value="auto" ${ajustes.huso === 'auto' ? 'selected' : ''}>Automático según longitud (recomendado)</option>
        <option value="18" ${ajustes.huso === '18' ? 'selected' : ''}>Forzar huso 18 S</option>
        <option value="19" ${ajustes.huso === '19' ? 'selected' : ''}>Forzar huso 19 S</option></select></label>
      <p class="muted small">Los Ríos está casi entero en el huso 18 S. El sector cordillerano al este de 72° O cae en el 19 S.</p></div>
    <div class="card" id="nube-card"><div class="req-h">☁️ Sincronización en la nube</div>
      ${nube.st.pase ? `<p class="small">Este equipo está conectado. Todas las fichas y fotos se suben solas y se ven en cualquier teléfono o computador donde se abra la app con la clave del equipo. Sin señal sigue funcionando y sube todo al volver la conexión.</p>
        <div class="nube-slot">${nube.texto()}</div>
        <div class="row"><button class="btn primary" data-sync>🔄 Sincronizar ahora</button><button class="btn" id="nube-salir">Desconectar este equipo</button></div>`
      : `<p class="small">Ingresa la <b>clave del equipo</b> para subir las fichas de este teléfono (incluidas las que ya tienes guardadas) y ver las de todo el equipo desde cualquier dispositivo.</p>
        <label class="f"><span class="lbl">Clave del equipo</span><input id="nube-clave" type="password" inputmode="numeric" autocomplete="off" placeholder="••••"></label>
        <div class="row"><button class="btn primary" id="nube-entrar">Conectar</button></div>`}
      ${modoPrueba ? '<p class="small muted">No disponible en modo prueba.</p>' : ''}<div id="nube-msg" class="small"></div></div>
    <div class="card"><div class="req-h">💾 Respaldo</div>
      <p class="small muted">${nube.st.pase ? 'Además de la nube, puedes descargar una copia completa en un archivo.' : 'Sin nube, los datos se guardan solo en este iPhone. Haz un respaldo seguido (iCloud Drive, correo o WhatsApp).'}</p>
      <div class="row"><button class="btn primary" id="bk-exp">Crear respaldo</button><label class="btn">Restaurar<input type="file" id="bk-imp" accept=".json,application/json" hidden></label></div>
      <div id="bk-out"></div><p class="small muted" id="storage"></p></div>
    <div class="card soft small"><b>Fuentes</b><ul class="dots"><li>REX 1400-048613/2026: Bases Operación Temprana 2027, Los Ríos.</li><li>REX 1400-048806/2026: modifica los criterios de priorización (puntaje en uso).</li><li>Términos de Referencia OT2027.</li></ul>
    <p class="muted">Los requisitos marcados "Verificar en Guía Legal" no aparecen en los documentos del concurso; revísalos contra la Res. Ex. 0070-049484/2023.</p></div>
  </main>`;
  document.querySelectorAll('[data-aj]').forEach(i => i.addEventListener('input', () => { setP(ajustes, i.dataset.aj, i.value); DB.put('kv', ajustes, 'ajustes'); }));
  $('#aj-huso').onchange = e => { ajustes.huso = e.target.value; DB.put('kv', ajustes, 'ajustes'); toast('Huso actualizado'); };
  if ($('#nube-entrar')) $('#nube-entrar').onclick = async () => {
    const b = $('#nube-entrar'), m = $('#nube-msg'), clave = $('#nube-clave').value;
    if (modoPrueba) { m.textContent = 'No disponible en modo prueba.'; return; }
    if (!clave.trim()) { m.textContent = 'Escribe la clave.'; return; }
    b.disabled = true; b.textContent = 'Conectando…'; m.textContent = '';
    try {
      if (await nube.entrar(clave)) { toast('Conectado a la nube'); renderAjustes(); nube.sync(); return; }
      m.textContent = '❌ Clave incorrecta.';
    } catch (e) { m.textContent = /demasiados/.test(e.message) ? '⛔ Demasiados intentos fallidos. Espera una hora e inténtalo de nuevo.' : '⚠️ Sin conexión con el servidor. Revisa internet e inténtalo de nuevo.'; }
    b.disabled = false; b.textContent = 'Conectar';
  };
  if ($('#nube-salir')) $('#nube-salir').onclick = async () => {
    if (!(await confirmar('¿Desconectar este equipo de la nube? Las fichas siguen guardadas en el teléfono, pero dejarán de sincronizarse hasta que vuelvas a ingresar la clave.', 'Desconectar'))) return;
    await nube.salir(); renderAjustes();
  };
  nube.contarPend().then(() => nube.pintar());
  $('#bk-exp').onclick = respaldo;
  $('#bk-imp').onchange = restaurar;
  if (navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then(s => { $("#storage").textContent = `Espacio usado: ${fmtN(s.usage / 1048576, 1)} MB`; }).catch(() => {});
}
const aj = (k, l, v) => `<label class="f"><span class="lbl">${l}</span><input data-aj="${k}" value="${esc(v || '')}"></label>`;
const b64 = blob => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); });
async function respaldo() {
  const fichas = await DB.all('fichas'), fs = await DB.all('fotos');
  const out = { app: 'ficha-riego-pri', v: 1, fecha: new Date().toISOString(), ajustes, fichas, fotos: [] };
  for (const f of fs) out.fotos.push({ ...f, blob: undefined, data: await b64(f.blob) });
  const blob = new Blob([JSON.stringify(out)], { type: 'application/json' });
  ofrecer('#bk-out', blob, `respaldo_fichas_riego_${hoyISO()}.json`);
}
async function restaurar(e) {
  const file = e.target.files[0]; if (!file) return;
  try {
    const d = JSON.parse(await file.text()); if (d.app !== 'ficha-riego-pri') throw new Error('Archivo no reconocido');
    if (!(await confirmar(`Restaurar ${d.fichas.length} fichas y ${d.fotos.length} fotos? Las fichas con el mismo ID se reemplazan.`))) return;
    for (const f of d.fichas) { delete f._sub; await DB.put('fichas', f); }
    for (const f of d.fotos) { const blob = await (await fetch(f.data)).blob(); const { data, _sub, ...rest } = f; await DB.put('fotos', { ...rest, blob }); }
    nube.pronto(1000);
    if (d.ajustes) { ajustes = { ...ajustes, ...d.ajustes }; await DB.put('kv', ajustes, 'ajustes'); }
    toast('Respaldo restaurado'); location.hash = '#/';
  } catch (err) { toast('Error: ' + err.message); }
}

/* ======================= Inicio ======================= */
(async function init() {
  try {
    await openDB();
    const a = await DB.get('kv', 'ajustes'); if (a) ajustes = { ...ajustes, ...a, consultor: { ...(a.consultor || {}) } };
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) {}
  } catch (e) { DB = MemDB; modoPrueba = true; }
  try { if (!modoPrueba) await nube.cargar(); } catch (e) {}
  render();
  if (nube.activa()) nube.sync();
  try { if ('serviceWorker' in navigator && location.protocol === 'https:') { const habia = !!navigator.serviceWorker.controller; let ya = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (habia && !ya) { ya = true; location.reload(); } }); navigator.serviceWorker.register('sw.js').then(r => r.update()).catch(() => {}); } } catch (e) {}
})();
window.__T = { toUTM, fromUTM, puntaje, rutValido, edadAl, nube };
})();
