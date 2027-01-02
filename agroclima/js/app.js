// ================= APP AgroClima LP =================
const SB_URL_DEF = 'https://gdrnstimuliiyxsmvujq.supabase.co';
// Clave pública (publishable) del mismo proyecto que usa Registro LP: así la APK se conecta sola en cualquier teléfono.
const SB_KEY_DEF = 'sb_publishable_3Ox4PASAN0vgxZdWrUWz9Q_Yt0akP5X';
const $ = s => document.querySelector(s);
const pad = n => String(n).padStart(2, '0');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hoyStr = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const ahoraStr = () => { const d = new Date(); return `${hoyStr()}T${pad(d.getHours())}:00`; };
const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const fFecha = s => { if (!s) return '—'; const [y, m, d] = s.slice(0, 10).split('-').map(Number); const w = new Date(y, m - 1, d).getDay(); return `${DIAS[w]} ${d}/${m}`; };
const fFechaL = s => { if (!s) return '—'; const [y, m, d] = s.slice(0, 10).split('-'); return `${d}-${m}-${y}`; };
const fHora = s => s.slice(11, 16);
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }));
const n1 = x => x == null || isNaN(x) ? '—' : (Math.round(x * 10) / 10).toLocaleString('es-CL');
const n0 = x => x == null || isNaN(x) ? '—' : Math.round(x).toLocaleString('es-CL');
const CULTIVOS = { papa: 'Papa', trigo: 'Trigo', avena: 'Avena', cebada: 'Cebada' };
const ENF = { tizon: 'Tizón tardío', alternaria: 'Tizón temprano (Alternaria)', botritis: 'Botritis', pulgones: 'Pulgones', malezas: 'Malezas', otro: 'Otro' };
const ENF_FICHA = { tizon: 'tizon', alternaria: 'alternaria', botritis: 'botritis', pulgones: 'pulgones-cereales' };
const CLASES = { fungicida: 'Fungicida', insecticida: 'Insecticida', herbicida: 'Herbicida', fertilizante: 'Fertilizante', foliar: 'Foliar o bioestimulante', desecante: 'Desecante', otro: 'Otro' };
const TIPOS = { contacto: 'Contacto', translaminar: 'Translaminar', sistemico: 'Sistémico' };

// ---------- Almacenamiento local ----------
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { } }
};
let DB = Object.assign({ lotes: [], apps: [], obs: [], prods: [], muestreos: [], visitas: [] }, LS.get('ac_db', {}));
let BORRADOS = LS.get('ac_del', []);
let SB = LS.get('ac_sb', { url: SB_URL_DEF, key: '' });
if (!SB.key || !SB.url) SB = { url: SB_URL_DEF, key: SB_KEY_DEF };
const clon = o => JSON.parse(JSON.stringify(o));
function mezclar(base, extra) { const o = clon(base); for (const k in extra || {}) { if (extra[k] && typeof extra[k] === 'object' && !Array.isArray(extra[k]) && o[k] && typeof o[k] === 'object') o[k] = mezclar(o[k], extra[k]); else o[k] = extra[k]; } return o; }
function cargarCfg(guardada) {
  const g = guardada || {};
  if (g.version !== M.CONFIG.version) { for (const k of ['papa', 'trigo', 'avena', 'cebada']) delete g[k]; g.version = M.CONFIG.version; }
  return mezclar(M.CONFIG, g);
}
let CFG = cargarCfg(LS.get('ac_cfg', {}));
const guardarDB = () => LS.set('ac_db', DB);
const guardarCfg = () => LS.set('ac_cfg', CFG);

function toast(t, ms) { const e = $('#toast'); e.textContent = t; e.style.display = 'block'; clearTimeout(toast._t); toast._t = setTimeout(() => e.style.display = 'none', ms || 2600); }

// ---------- Supabase (REST) ----------
const nubeLista = () => !!(SB.url && SB.key);
function estadoNube(estado, txt) {
  const c = { ok: '#5ed37a', pend: '#f0c24b', err: '#ff7b6b', off: '#aaa' }[estado] || '#aaa';
  $('#estadoNube i').style.background = c; $('#estadoNube span').textContent = txt;
}
async function sb(method, path, body, prefer) {
  if (!nubeLista()) throw new Error('Falta configurar la nube (Ajustes).');
  const cab = LPClave.cabecera();
  const r = await fetch(SB.url.replace(/\/$/, '') + '/rest/v1/' + path, {
    method, headers: Object.assign({ apikey: SB.key, 'Content-Type': 'application/json', Prefer: prefer || '' }, cab, SB.key.startsWith('sb_') ? {} : { Authorization: 'Bearer ' + SB.key }),
    body: body ? JSON.stringify(body) : undefined
  });
  if (!r.ok) { const t = await r.text(); if (LPClave.rechazada(t, cab)) throw new Error('Falta la clave de equipo'); throw new Error(`Nube ${r.status}: ${t.slice(0, 200)}`); }
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
const limpio = o => { const x = {}; for (const k in o) if (k[0] !== '_') x[k] = o[k] === '' ? null : o[k]; return x; };
const TABLAS = { lotes: 'ac_lotes', apps: 'ac_aplicaciones', obs: 'ac_obs', prods: 'ac_productos', muestreos: 'ac_muestreos', visitas: 'ac_visitas' };
let sincronizando = false;
// La nube exige que todas las filas de un envío tengan los mismos campos: se completan los que falten con null
function mismasClaves(filas) { const ks = new Set(); filas.forEach(f => Object.keys(f).forEach(k => ks.add(k))); return filas.map(f => { const o = {}; ks.forEach(k => o[k] = f[k] === undefined ? null : f[k]); return o; }); }
async function sincronizar(silencio) {
  if (!nubeLista()) { estadoNube('off', 'Solo local'); return; }
  if (sincronizando) return; sincronizando = true; estadoNube('pend', 'Sincronizando');
  try {
    const fallas = [];
    for (const col in TABLAS) {
      const pend = (DB[col] = DB[col] || []).filter(x => x._pend);
      if (pend.length) { try { await sb('POST', TABLAS[col] + '?on_conflict=id', mismasClaves(pend.map(limpio)), 'resolution=merge-duplicates,return=minimal'); pend.forEach(x => delete x._pend); } catch (e) { if (/Failed to fetch|NetworkError/i.test(e.message)) throw e; fallas.push(TABLAS[col]); console.warn(e); } }
    }
    for (const b of BORRADOS.slice()) { await sb('DELETE', `${b.t}?id=eq.${b.id}`, null, 'return=minimal'); BORRADOS = BORRADOS.filter(x => x !== b); }
    LS.set('ac_del', BORRADOS);
    if (CFG._pend) { await sb('POST', 'ac_config?on_conflict=id', [{ id: 'general', datos: cfgParaGuardar() }], 'resolution=merge-duplicates,return=minimal'); delete CFG._pend; guardarCfg(); }
    // bajar
    for (const col in TABLAS) {
      if (fallas.includes(TABLAS[col])) continue;
      let rem; try { rem = await sb('GET', TABLAS[col] + '?select=*&order=created_at.asc'); } catch (e) { if (/Failed to fetch|NetworkError/i.test(e.message)) throw e; fallas.push(TABLAS[col]); continue; }
      const pend = DB[col].filter(x => x._pend);
      const ids = new Set(pend.map(x => x.id));
      DB[col] = rem.filter(x => !ids.has(x.id)).map(x => { for (const k of ['fecha_plantacion', 'fecha_emergencia', 'fecha']) if (x[k]) x[k] = String(x[k]).slice(0, 10); return x; }).concat(pend);
    }
    const cf = await sb('GET', 'ac_config?id=eq.general&select=datos');
    if (cf && cf[0] && cf[0].datos) { CFG = cargarCfg(cf[0].datos); guardarCfg(); }
    guardarDB();
    if (fallas.length) { estadoNube('pend', 'Nube parcial'); if (!silencio) toast('No se pudo sincronizar ' + fallas.join(', ') + ': falta correr el SQL nuevo en Supabase.', 5000); }
    else { estadoNube('ok', 'En la nube'); if (!silencio) toast('Sincronizado con la nube'); }
  } catch (e) {
    guardarDB(); estadoNube('err', /clave de equipo/.test(e.message) ? 'Falta la clave' : 'Sin conexión'); if (!silencio) toast(e.message, 4000);
  } finally { sincronizando = false; }
}
function guardarRegistro(col, obj) {
  obj._pend = true;
  const i = DB[col].findIndex(x => x.id === obj.id);
  if (i >= 0) DB[col][i] = obj; else DB[col].push(obj);
  guardarDB(); sincronizar(true);
}
function borrarRegistro(col, id) {
  DB[col] = DB[col].filter(x => x.id !== id);
  BORRADOS.push({ t: TABLAS[col], id }); LS.set('ac_del', BORRADOS);
  guardarDB(); sincronizar(true);
}
function cfgParaGuardar() { const c = clon(CFG); delete c._pend; return c; }

// ---------- Clima (Open-Meteo) ----------
const VARS = 'temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,wind_gusts_10m,et0_fao_evapotranspiration';
const CLAVES = { temperature_2m: 't', relative_humidity_2m: 'rh', precipitation: 'pp', wind_speed_10m: 'ws', wind_gusts_10m: 'wg', et0_fao_evapotranspiration: 'et0' };
function aSerie(j) { const h = { time: j.hourly.time }; for (const k in CLAVES) h[CLAVES[k]] = j.hourly[k] || []; return h; }
async function getJSON(u) { const r = await fetch(u); if (!r.ok) throw new Error('Clima: ' + r.status + ' ' + (await r.text()).slice(0, 150)); return r.json(); }
async function traerClima(lat, lon, desde, diasPron) {
  const hoy = hoyStr();
  const atras = Math.max(1, M.difDias(desde, hoy) + 1);
  const pasados = Math.min(92, atras);
  const base = `latitude=${lat}&longitude=${lon}&hourly=${VARS}&timezone=America%2FSantiago&wind_speed_unit=kmh`;
  const fc = getJSON(`https://api.open-meteo.com/v1/forecast?${base}&past_days=${pasados}&forecast_days=${diasPron || 7}`);
  let ar = null;
  if (atras > 92) ar = getJSON(`https://archive-api.open-meteo.com/v1/archive?${base}&start_date=${desde}&end_date=${M.sumarDias(hoy, -91)}`);
  const F = aSerie(await fc);
  if (!ar) return F;
  const A = aSerie(await ar);
  const mapa = new Map();
  A.time.forEach((t, i) => mapa.set(t, { t: A.t[i], rh: A.rh[i], pp: A.pp[i], ws: A.ws[i], wg: A.wg[i], et0: A.et0[i] }));
  F.time.forEach((t, i) => { if (F.t[i] != null) mapa.set(t, { t: F.t[i], rh: F.rh[i], pp: F.pp[i], ws: F.ws[i], wg: F.wg[i], et0: F.et0[i] }); });
  const times = [...mapa.keys()].sort();
  const h = { time: times, t: [], rh: [], pp: [], ws: [], wg: [], et0: [] };
  times.forEach(t => { const v = mapa.get(t); for (const k of ['t', 'rh', 'pp', 'ws', 'wg', 'et0']) h[k].push(v[k]); });
  return h;
}
const memClima = {};
async function climaLote(l, forzar) {
  const k = 'ac_cache_' + l.id;
  const firma = `v2,${l.lat},${l.lon},${l.fecha_plantacion}`;
  const c = memClima[l.id] || LS.get(k, null);
  if (!forzar && c && c.firma === firma && Date.now() - c.ts < 3600e3) return { h: c.h, ts: c.ts, cache: false };
  try {
    if (!climaLote._v) climaLote._v = {};
    const clave = l.id + firma;
    if (!climaLote._v[clave]) climaLote._v[clave] = traerClima(l.lat, l.lon, l.fecha_plantacion).finally(() => setTimeout(() => delete climaLote._v[clave], 0));
    const h = await climaLote._v[clave];
    const o = { firma, ts: Date.now(), h };
    memClima[l.id] = o; LS.set(k, o);
    return { h, ts: o.ts, cache: false };
  } catch (e) {
    if (c && c.firma === firma) return { h: c.h, ts: c.ts, cache: true, error: e.message };
    throw e;
  }
}
function analizarLote(l, h) {
  let dias = M.diario(h, CFG);
  const obs = DB.obs.filter(o => o.lote_id === l.id);
  if (obs.length) {
    dias = dias.map(d => { const o = obs.find(x => x.fecha === d.fecha); if (!o) return d; const x = Object.assign({}, d); if (o.pp != null && o.pp !== '') { x.pp = +o.pp; x.ppManual = true; } if (o.tmax != null && o.tmax !== '') { x.tmax = +o.tmax; x.manualT = true; } if (o.tmin != null && o.tmin !== '') { x.tmin = +o.tmin; x.manualT = true; } return x; });
  }
  const hoy = hoyStr();
  const S = M.serie(dias, l, CFG);
  const apps = DB.apps.filter(a => a.lote_id === l.id);
  const dec = M.decidir(S.dias, l, apps, hoy, CFG);
  const pas = S.dias.filter(d => d.fecha <= hoy), fut = S.dias.filter(d => d.fecha > hoy);
  const hd = pas[pas.length - 1];
  const prom = arr => arr.length ? arr.reduce((t, d) => t + d.gd, 0) / arr.length : 0;
  const gdProm = prom(pas.slice(-7).concat(fut.slice(0, 7)));
  const aj = ajusteLote(l);
  const et = hd ? M.etapa(hd.gdAc, l, CFG, gdProm, hoy, aj.gd) : null;
  const ven = M.ventanas(h, ahoraStr(), CFG, 72);
  return { S, dec, pas, fut, hd, et, ven, gdProm, apps };
}
async function subirClimaDiario(l, A) {
  if (!nubeLista()) return;
  const k = 'ac_clsync_' + l.id, hoy = hoyStr();
  if (LS.get(k, '') === hoy) return;
  const filas = A.pas.filter(d => d.fecha < hoy && d.horas >= 20).map(d => ({
    lote_id: l.id, fecha: d.fecha, tmax: d.tmax, tmin: d.tmin, tmed: d.tmed, pp: d.pp, hr_med: d.hr, viento_max: d.viento, rafaga_max: d.rafaga,
    horas_hr90: d.h90, gd: d.gd, gd_acum: d.gdAc, pp_acum: d.ppAc, pdias_acum: d.pdAc, vs_tizon: d.vs, fast_alternaria: d.fast, horas_botritis: d.hbot,
    fuente: d.ppManual ? 'open-meteo + pluviometro' : 'open-meteo'
  }));
  if (!filas.length) return;
  try {
    for (let i = 0; i < filas.length; i += 200) await sb('POST', 'ac_clima_diario?on_conflict=lote_id,fecha', filas.slice(i, i + 200), 'resolution=merge-duplicates,return=minimal');
    LS.set(k, hoy);
  } catch (e) { console.warn(e); }
}

// ---------- GPS ----------
function pedirGPS() {
  return new Promise((ok, mal) => {
    if (!navigator.geolocation) return mal(new Error('Este equipo no tiene GPS disponible.'));
    navigator.geolocation.getCurrentPosition(p => ok({ lat: +p.coords.latitude.toFixed(5), lon: +p.coords.longitude.toFixed(5), prec: Math.round(p.coords.accuracy) }),
      e => mal(new Error(e.code === 1 ? 'Permiso de ubicación denegado. Actívalo en los ajustes del teléfono.' : 'No se pudo obtener la ubicación. Sal a campo abierto e intenta de nuevo.')),
      { enableHighAccuracy: true, timeout: 25000, maximumAge: 0 });
  });
}

// ---------- Gráficos SVG simples ----------
function grafico(datos, op) {
  // datos: [{x:'2026-11-01', y:3.2, fut:bool}], op: {tipo:'barra'|'linea', unidad, marcas:[{y, n}]}
  const W = 340, H = 150, L = 34, R = 8, T = 10, B = 22;
  if (!datos.length) return '<div class="tiny">Sin datos</div>';
  const ys = datos.map(d => d.y).concat(datos.filter(d => d.y2 != null).map(d => d.y2)).filter(v => v != null && isFinite(v));
  let ymax = Math.max(...ys, ...(op.marcas || []).filter(m => m.y <= Math.max(...ys) * 1.4).map(m => m.y), op.tipo === 'barra' ? 1 : -Infinity);
  let ymin0 = op.ymin != null ? op.ymin : Math.min(0, ...ys);
  if (ymax <= ymin0) ymax = ymin0 + 1;
  const pasos = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000];
  const paso = pasos[pasos.findIndex(s => (ymax - ymin0) / s <= 4)] || 1000;
  ymax = Math.ceil(ymax / paso) * paso; const ymin = Math.floor(ymin0 / paso) * paso;
  const n = datos.length, bw = (W - L - R) / n;
  const X = i => L + bw * i + bw / 2, Y = v => T + (H - T - B) * (1 - (v - ymin) / (ymax - ymin));
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(op.titulo || '')}">`;
  for (let v = ymin; v <= ymax + 1e-9; v += paso) s += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#e8e9e3" stroke-width="1"/><text x="${L - 5}" y="${Y(v) + 4}" font-size="10" text-anchor="end" fill="#8a8c83">${v}</text>`;
  const hoyI = datos.findIndex(d => d.fut);
  if (hoyI > 0) s += `<rect x="${L + bw * hoyI}" y="${T}" width="${W - R - (L + bw * hoyI)}" height="${H - T - B}" fill="#f3f4f0"/><text x="${W - R}" y="${H - B - 4}" font-size="9.5" text-anchor="end" fill="#8a8c83">pronóstico</text>`;
  let yUlt = -99;
  (op.marcas || []).filter(m => m.y <= ymax).sort((a, b) => a.y - b.y).forEach(m => {
    s += `<line x1="${L}" x2="${W - R}" y1="${Y(m.y)}" y2="${Y(m.y)}" stroke="#b9bbb2" stroke-dasharray="3 3" stroke-width="1"/>`;
    if (Math.abs(Y(m.y) - yUlt) >= 12) { s += `<text x="${L + 4}" y="${Y(m.y) - 3}" font-size="9.5" fill="#55574f">${esc(m.n)}</text>`; yUlt = Y(m.y); }
  });
  if (op.tipo === 'barra') {
    datos.forEach((d, i) => { if (d.y > 0) { const w = Math.max(1.5, bw - 2), y = Y(d.y), h = Y(Math.max(0, ymin)) - y; s += `<rect x="${X(i) - w / 2}" y="${y}" width="${w}" height="${h}" rx="${Math.min(3, w / 2)}" fill="${d.col || (d.fut ? '#9dc0eb' : (op.color || '#2a78d6'))}"/>`; } });
  } else {
    const iFut = hoyI > 0 ? hoyI : n;
    if (ymin < 0) s += `<line x1="${L}" x2="${W - R}" y1="${Y(0)}" y2="${Y(0)}" stroke="#8a8c83" stroke-width="1"/>`;
    const serie = (k, col) => { const pts = datos.map((d, i) => `${X(i)},${Y(d[k])}`); s += `<polyline points="${pts.slice(0, iFut).join(' ')}" fill="none" stroke="${col}" stroke-width="2" stroke-linejoin="round"/>`; if (iFut < n) s += `<polyline points="${pts.slice(iFut - 1).join(' ')}" fill="none" stroke="${col}" stroke-width="2" stroke-dasharray="4 3"/>`; };
    serie('y', op.color || '#2f6b3f');
    if (datos.some(d => d.y2 != null)) serie('y2', op.color2 || '#2a78d6');
    if (op.leyenda) s += `<text x="${W - R}" y="${T + 9}" font-size="9.5" text-anchor="end"><tspan fill="${op.color || '#2f6b3f'}">━ ${esc(op.leyenda[0])}</tspan><tspan fill="${op.color2 || '#2a78d6'}" dx="8">━ ${esc(op.leyenda[1])}</tspan></text>`;
  }
  s += `<line x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}" stroke="#cfd2c8"/>`;
  const cada = Math.ceil(n / 6);
  datos.forEach((d, i) => { if (i % cada === 0) s += `<text x="${X(i)}" y="${H - 6}" font-size="9.5" text-anchor="middle" fill="#8a8c83">${+d.x.slice(8, 10)}/${+d.x.slice(5, 7)}</text>`; });
  s += `<line class="cur" x1="0" x2="0" y1="${T}" y2="${H - B}" stroke="#1b1c1a" stroke-width="1" style="display:none"/>`;
  s += `<rect class="hit" x="${L}" y="0" width="${W - L - R}" height="${H}" fill="transparent"/></svg>`;
  const id = 'g' + Math.random().toString(36).slice(2);
  setTimeout(() => {
    const box = document.getElementById(id); if (!box) return;
    const svg = box.querySelector('svg'), tip = box.querySelector('.tip'), cur = svg.querySelector('.cur');
    const mover = ev => {
      const r = svg.getBoundingClientRect(); const px = (ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left;
      const vx = px * W / r.width; const i = Math.max(0, Math.min(n - 1, Math.floor((vx - L) / bw)));
      const d = datos[i]; cur.setAttribute('x1', X(i)); cur.setAttribute('x2', X(i)); cur.style.display = '';
      tip.innerHTML = `${fFecha(d.x)}${d.fut ? ' (pron.)' : ''}: <b>${n1(d.y)} ${op.unidad || ''}</b>${d.y2 != null ? ` · ${op.leyenda ? esc(op.leyenda[1]) + ' ' : ''}<b>${n1(d.y2)} ${op.unidad || ''}</b>` : ''}`; tip.style.display = 'block';
      tip.style.left = Math.max(60, Math.min(r.width - 60, X(i) * r.width / W)) + 'px'; tip.style.top = (Y(d.y) * r.height / H) + 'px';
    };
    const salir = () => { tip.style.display = 'none'; cur.style.display = 'none'; };
    svg.addEventListener('pointermove', mover); svg.addEventListener('pointerdown', mover); svg.addEventListener('pointerleave', salir);
  }, 0);
  return `<div class="chart" id="${id}">${s}<div class="tip"></div></div>`;
}

// ---------- PDF de la pantalla actual ----------
// Usa la impresión del navegador ("Guardar como PDF"): queda en blanco y negro, sin menú ni botones,
// con todos los "¿Por qué?" abiertos, y el archivo toma el nombre de la pantalla y la fecha.
function elegirPDF() {
  const ov = document.createElement('div'); ov.className = 'ovl';
  ov.innerHTML = `<div class="card" style="max-width:340px;margin:30vh auto 0"><h2>Descargar PDF</h2>
    <button class="btn blk" data-m="res">Resumido</button><div class="tiny" style="margin:4px 0 10px">Lo principal, los gráficos y el estado de la planta, sin el paso a paso.</div>
    <button class="btn sec blk" data-m="comp">Completo</button><div class="tiny" style="margin:4px 0 10px">Con todos los "¿Por qué?" abiertos, para estudiar.</div>
    <button class="btn sec blk" data-m="x">Cancelar</button></div>`;
  document.body.appendChild(ov);
  ov.onclick = e => { const b = e.target.closest('[data-m]'); if (!b && e.target !== ov) return; ov.remove(); if (b && b.dataset.m !== 'x') exportarPDF(b.dataset.m === 'res'); };
}
function exportarPDF(resumido) {
  const v = V(), tit = (ir._act && ir._act.titulo) || 'AgroClima LP';
  const cerrados = resumido ? [] : [...v.querySelectorAll('details:not([open])')];
  cerrados.forEach(d => d.open = true);
  document.body.classList.toggle('pdf-res', !!resumido);
  const hoy = new Date(), f2 = n => String(n).padStart(2, '0');
  const fecha = `${f2(hoy.getDate())}-${f2(hoy.getMonth() + 1)}-${hoy.getFullYear()}`;
  const cab = document.createElement('div'); cab.id = 'printHead';
  cab.innerHTML = `<b>AgroClima LP · ${esc(tit)}</b><div>${resumido ? 'Resumen · ' : ''}Generado el ${fecha} a las ${f2(hoy.getHours())}:${f2(hoy.getMinutes())}</div>`;
  v.prepend(cab);
  const ancho = [...v.querySelectorAll('table')].some(t => (t.rows[0] ? t.rows[0].cells.length : 0) > 7);
  document.body.classList.toggle('pdf-ancho', ancho);
  // los valores escritos en los campos quedan visibles en el PDF
  v.querySelectorAll('input:not([type=checkbox]):not([type=radio]),textarea').forEach(i => i.setAttribute('value', i.value));
  const tOrig = document.title;
  document.title = `AgroClima - ${tit} - ${fecha}`.replace(/[\\/:*?"<>|]/g, '');
  const fin = () => { cab.remove(); document.body.classList.remove('pdf-ancho', 'pdf-res'); cerrados.forEach(d => d.open = false); document.title = tOrig; window.removeEventListener('afterprint', fin); };
  window.addEventListener('afterprint', fin);
  setTimeout(() => { try { window.print(); } catch (e) { toast('Este equipo no permite imprimir a PDF'); fin(); } }, 60);
}
$('#btnPdf').onclick = elegirPDF;

// ---------- Navegación ----------
let pila = [];
function ir(fn, titulo, apilar) {
  if (apilar) pila.push(ir._act); else pila = [];
  ir._act = { fn, titulo };
  $('#titulo').textContent = titulo || 'AgroClima LP';
  $('#btnAtras').style.display = pila.length ? '' : 'none';
  window.scrollTo(0, 0);
  fn();
}
$('#btnAtras').onclick = () => { const p = pila.pop(); if (p) { ir._act = p; $('#titulo').textContent = p.titulo; $('#btnAtras').style.display = pila.length ? '' : 'none'; p.fn(); } };
document.querySelectorAll('nav button').forEach(b => b.onclick = () => {
  document.querySelectorAll('nav button').forEach(x => x.classList.toggle('on', x === b));
  const t = b.dataset.tab;
  if (t === 'inicio') ir(vInicio, 'AgroClima LP');
  if (t === 'agro') ir(vAgroclima, 'Agroclima · resumen');
  if (t === 'aqui') ir(vAqui, 'Clima aquí');
  if (t === 'guia') ir(vGuia, 'Guía de estudio');
  if (t === 'calc') ir(vCalcular, 'Calcular');
  if (t === 'mas') ir(vMas, 'Más');
});
const V = () => $('#vista');
const badge = (d, A) => { const c = d === 'NO APLICAR' ? 'NO' : d === 'SOLO CLIMA' ? 'SOLO' : d; const ic = { APLICAR: '▲', VIGILAR: '●', PROTEGIDO: '■', 'NO APLICAR': '✓', 'SOLO CLIMA': '–' }[d] || ''; const k = d === 'APLICAR' && A ? condAplicar(A) : null; return `<span class="badge b-${c}">${ic} ${esc(d)}${k ? ` <span style="font-weight:500">(${k.hay ? 'hay condiciones' : 'no hay condiciones'})</span>` : ''}</span>`; };
// ¿Se puede aplicar hoy? Viento, lluvia y temperatura del pronóstico horario (ventanas de aplicación)
function condAplicar(A) {
  const ven = A && A.ven; if (!ven) return null;
  const hoy = hoyStr(), hh = v => `${v.ini.slice(11, 13)}–${pad(+v.fin.slice(11, 13) + 1)} h`;
  if (ven.ahora && ven.ahora.ok) { const v = ven.lista[0]; return { hay: true, txt: `Hay condiciones para aplicar ahora${v && v.ini.slice(0, 10) === hoy ? ` (${hh(v)})` : ''}.` }; }
  const vh = ven.lista.find(v => v.ini.slice(0, 10) === hoy); if (vh) return { hay: true, txt: `Hay condiciones para aplicar hoy de ${hh(vh)}.` };
  const sig = ven.lista[0], mot = ven.ahora ? ven.ahora.motivos.filter(m => m !== 'fuera de horario') : [];
  return { hay: false, txt: `No hay condiciones para aplicar hoy${mot.length ? ' (' + mot.join(', ') + ')' : ' (lluvia o viento en las horas de trabajo)'}.${sig ? ` Próxima ventana: ${fFecha(sig.ini)} ${hh(sig)}.` : ' Sin ventana en las próximas 72 h.'}` };
}

// ---------- Vista: Inicio (lotes) ----------
function vInicio() {
  const grp = vInicio._g || LS.get('ac_inicio_grupo', 'papa') || 'papa';
  const enGrupo = l => grp === 'papa' ? l.cultivo === 'papa' : l.cultivo !== 'papa';
  const todos = DB.lotes.filter(l => l.activo !== false && loteCompleto(l));
  const lotes = todos.filter(enGrupo).sort((a, b) => String(a.numero_control || a.nombre).localeCompare(String(b.numero_control || b.nombre)) || a.nombre.localeCompare(b.nombre));
  const pend = DB.lotes.filter(l => l.activo !== false && !loteCompleto(l));
  const nP = todos.filter(l => l.cultivo === 'papa').length, nC = todos.length - nP;
  const inact = DB.lotes.filter(l => l.activo === false);
  let h = `<div id="msjBox"></div><button class="btn sec blk" id="hoyB" style="margin-bottom:8px">📋 Hoy: qué aplicar, inspecciones y semana</button><div class="row" style="margin-bottom:8px"><button class="btn grow" id="nuevo">+ Nuevo lote</button><button class="btn sec" id="imp">Importar Excel</button><button class="btn sec" id="refr">Actualizar</button></div>`;
  h += `<div class="fichaTabs" id="grpTabs" style="margin-bottom:10px"><button class="ftab${grp === 'papa' ? ' on' : ''}" data-g="papa">Papa (${nP})</button><button class="ftab${grp !== 'papa' ? ' on' : ''}" data-g="cer">Cereales (${nC})</button></div>`;
  if (grp === 'papa' && lotes.length) h += htmlTiraInicio(lotes);
  if (lotes.length) h += `<div class="row" style="margin-bottom:12px"><button class="btn sec grow" id="resu">Resumen en tabla</button><button class="btn sec grow" id="mapaL">Mapa de lotes</button></div>`;
  if (!lotes.length) h += `<div class="card vacio">${todos.length ? `No hay solicitudes de ${grp === 'papa' ? 'papa' : 'cereales'}.` : 'Aún no tienes lotes.<br>Crea uno con su punto GPS y fecha de plantación o siembra.'}</div>`;
  const abiertos = new Set(LS.get('ac_pot_abiertos', []));
  const potDe = l => String(l.nombre || '').split(' · ')[0].trim().toUpperCase(); const grupos = {}; lotes.forEach(l => { const k = potDe(l); (grupos[k] = grupos[k] || []).push(l); });
  const tarjeta = l => `<div class="card lote enPot" data-id="${l.id}"><div class="row"><div class="grow"><div class="tit">${esc(l.nombre)}</div><div class="small muted">${l.numero_control ? `N° <b>${esc(l.numero_control)}</b> · ` : ''}${l.categoria ? esc(l.categoria) + ' · ' : ''}${CULTIVOS[l.cultivo] || l.cultivo}${l.variedad ? ' · ' + esc(l.variedad) : ''}${+l.superficie_ha ? ' · ' + n1(l.superficie_ha) + ' ha' : ''} · ${l.cultivo === 'papa' ? 'plantado' : 'sembrado'} ${fFechaL(l.fecha_plantacion)}</div></div><div class="est"><span class="spin"></span></div></div><div class="res small muted" style="margin-top:8px">Cargando clima…</div>${l.cultivo === 'papa' ? `<button class="btn sec blk noRes" data-asol="${l.id}" style="margin-top:8px;padding:8px">+ Aplicar en este semillero</button>` : ''}</div>`;
  const orden = LS.get('ac_orden_pot', 'az');
  const nCtl = l => { const m = String(l.numero_control || '').match(/\d+/); return m ? +m[0] : Infinity; };
  const fPl = l => String(l.fecha_plantacion || '9999');
  const cmpL = { az: (a, b) => a.nombre.localeCompare(b.nombre, 'es'), za: (a, b) => b.nombre.localeCompare(a.nombre, 'es'), fa: (a, b) => fPl(a).localeCompare(fPl(b)) || nCtl(a) - nCtl(b), fd: (a, b) => fPl(b).localeCompare(fPl(a)) || nCtl(a) - nCtl(b), ca: (a, b) => nCtl(a) - nCtl(b), cd: (a, b) => nCtl(b) - nCtl(a) }[orden] || ((a, b) => 0);
  Object.values(grupos).forEach(ls => ls.sort(orden === 'az' || orden === 'za' ? (a, b) => nCtl(a) - nCtl(b) : cmpL));
  const clavePot = { az: k => k, za: k => k, fa: k => grupos[k].map(fPl).sort()[0], fd: k => grupos[k].map(fPl).sort().pop(), ca: k => Math.min(...grupos[k].map(nCtl)), cd: k => Math.max(...grupos[k].map(nCtl)) }[orden] || (k => k);
  const llaves = Object.keys(grupos).sort((a, b) => { const x = clavePot(a), y = clavePot(b); const r = typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'es'); return (orden === 'za' || orden === 'fd' || orden === 'cd' ? -r : r) || a.localeCompare(b, 'es'); });
  if (lotes.length) h += `<div class="row" style="margin-bottom:10px;align-items:center;gap:8px"><span class="small muted">Ordenar</span><select id="ordPot" class="grow">${[['az', 'Potrero A → Z'], ['za', 'Potrero Z → A'], ['fa', 'Plantación: más antigua primero'], ['fd', 'Plantación: más reciente primero'], ['ca', 'N° de control ascendente'], ['cd', 'N° de control descendente']].map(([v, t]) => `<option value="${v}"${v === orden ? ' selected' : ''}>${t}</option>`).join('')}</select></div>`;
  llaves.forEach(k => {
    const ls = grupos[k], ab = abiertos.has(k) || ls.length === 1, ha = ls.reduce((t, l) => t + (+l.superficie_ha || 0), 0);
    let res = '';
    if (grp === 'papa') { const S = ls.map(l => estadoApps(l)), at = S.reduce((t, x) => t + x.atras.length, 0), sig = S.flatMap(x => x.futuras).sort((a, b) => a.fecha < b.fecha ? -1 : 1)[0]; res = htmlProgreso(ls); }
    h += `<div class="card potrero" data-pot="${esc(k)}"><div class="row potHead" style="cursor:pointer;align-items:flex-start"><div class="grow"><div class="tit">${esc(String(ls[0].nombre).split(' · ')[0])}</div><div class="small muted">${ls.length} solicitud${ls.length > 1 ? 'es' : ''} · ${n1(ha)} ha · N° ${ls.map(l => esc(l.numero_control || '—')).join(', ')}</div>${res ? `<div style="margin-top:6px">${res}</div>` : ''}</div><span class="small" style="padding:2px 4px">${ab ? '▲' : '▼'}</span></div>
      ${grp === 'papa' ? `<button class="btn blk noRes" data-rpot="${esc(k)}" style="margin-top:8px">🔍 ¿Qué le falta a este potrero?</button><button class="btn sec blk noRes" data-apot="${esc(k)}" style="margin-top:6px">+ Aplicar en todo el potrero</button><div class="row noRes" style="gap:6px;margin-top:6px"><button class="btn sec grow" data-cpot="${esc(k)}" style="padding:8px">Copiar aplicaciones</button>${PORTA.get() ? `<button class="btn sec grow" data-ppot="${esc(k)}" style="padding:8px;border:2px solid var(--brand)">Pegar (${PORTA.get().items.length})</button>` : ''}</div>` : ''}
      <div class="potBody" style="${ab ? '' : 'display:none;'}margin-top:8px">${ls.map(tarjeta).join('')}</div></div>`;
  });

  if (pend.length) h += `<div class="card"><h2>Pendientes por completar (${pend.length})</h2><div class="tiny">Vinieron de la planilla sin cultivo, fecha o punto GPS. Toca uno para completarlo; mientras tanto no entran en los cálculos.</div>${pend.map(l => `<div class="vent" data-pend="${l.id}" style="cursor:pointer"><span>${esc(l.nombre)}</span><span class="tiny" style="color:var(--bad)">${[!CULTIVOS[l.cultivo] ? 'cultivo' : '', !l.fecha_plantacion ? 'fecha' : '', l.lat == null ? 'GPS' : ''].filter(Boolean).join(', ')}</span></div>`).join('')}</div>`;
  if (lotes.length) h += `<div class="tiny" style="text-align:center;margin:-4px 0 10px">Mantén apretado un lote para editarlo o borrarlo.</div>`;
  if (inact.length) h += `<details class="card"><summary>Lotes inactivos (${inact.length})</summary>${inact.map(l => `<div class="vent lote" data-id="${l.id}"><span>${esc(l.nombre)}</span><span class="tiny">${CULTIVOS[l.cultivo]}</span></div>`).join('')}</details>`;
  V().innerHTML = h;
  if ($('#ordPot')) $('#ordPot').onchange = e => { LS.set('ac_orden_pot', e.target.value); vInicio(); };
  V().querySelectorAll('#grpTabs [data-g]').forEach(b => b.onclick = () => { vInicio._g = b.dataset.g; LS.set('ac_inicio_grupo', b.dataset.g); vInicio(); });
  $('#nuevo').onclick = () => ir(() => vLoteForm(null), 'Nuevo lote', true);
  $('#imp').onclick = () => ir(vImportar, 'Importar planilla', true);
  $('#hoyB').onclick = () => ir(vHoy, 'Hoy', true);
  V().querySelectorAll('[data-pend]').forEach(e => { e.onclick = () => { if (e._largo) { e._largo = false; return; } ir(() => vLoteForm(e.dataset.pend), 'Completar lote', true); }; mantener(e, () => menuLote(e.dataset.pend)); });
  if ($('#resu')) $('#resu').onclick = () => ir(vResumen, 'Resumen de lotes', true);
  if ($('#mapaL')) $('#mapaL').onclick = () => ir(vMapa, 'Mapa de lotes', true);
  $('#refr').onclick = () => { sincronizar(); cargarResumenes(lotes, true); };
  V().querySelectorAll('.potHead').forEach(e => e.onclick = () => { const c = e.closest('.potrero'), k = c.dataset.pot, b = c.querySelector('.potBody'), ab = b.style.display === 'none'; b.style.display = ab ? '' : 'none'; e.querySelector('span').textContent = ab ? '▲' : '▼'; const set = new Set(LS.get('ac_pot_abiertos', [])); ab ? set.add(k) : set.delete(k); LS.set('ac_pot_abiertos', [...set]); });
  V().querySelectorAll('[data-asol]').forEach(b => { b.onclick = e => { e.stopPropagation(); const l = DB.lotes.find(x => x.id === b.dataset.asol); registrarGrupo([l.id], 'Semillero ' + (l.numero_control ? 'N° ' + l.numero_control + ' · ' : '') + l.nombre); }; ['pointerdown', 'touchstart', 'mousedown'].forEach(ev => b.addEventListener(ev, e => e.stopPropagation())); });
  const lsPot = k => lotes.filter(l => String(l.nombre || '').split(' · ')[0].trim().toUpperCase() === k);
  V().querySelectorAll('[data-cpot]').forEach(b => b.onclick = e => { e.stopPropagation(); copiarApps(lsPot(b.dataset.cpot), 'Potrero ' + b.dataset.cpot); });
  V().querySelectorAll('[data-ppot]').forEach(b => b.onclick = e => { e.stopPropagation(); pegarApps(lsPot(b.dataset.ppot), 'Potrero ' + b.dataset.ppot); });
  V().querySelectorAll('[data-rpot]').forEach(b => b.onclick = e => { e.stopPropagation(); const ls = lsPot(b.dataset.rpot); revisarPotrero(ls, 'Potrero ' + String(ls[0].nombre).split(' · ')[0]); });
  V().querySelectorAll('[data-apot]').forEach(b => b.onclick = () => { const ls = lotes.filter(l => String(l.nombre || '').split(' · ')[0].trim().toUpperCase() === b.dataset.apot); registrarGrupo(ls.map(l => l.id), 'Potrero ' + String(ls[0].nombre).split(' · ')[0]); });
  V().querySelectorAll('.lote').forEach(e => { e.onclick = () => { if (e._largo) { e._largo = false; return; } const l = DB.lotes.find(x => x.id === e.dataset.id); ir(() => vLote(l.id), l.nombre, true); }; mantener(e, () => menuLote(e.dataset.id)); });
  cargarResumenes(lotes, false);
  pintarMensajesInicio();
}
function cargarResumenes(lotes, forzar) {
  lotes.forEach(async l => {
    const card = V().querySelector(`.card[data-id="${l.id}"]`); if (!card) return;
    const est = card.querySelector('.est'), res = card.querySelector('.res');
    if (forzar) { est.innerHTML = '<span class="spin"></span>'; }
    try {
      const c = await climaLote(l, forzar);
      const A = analizarLote(l, c.h);
      subirClimaDiario(l, A);
      est.innerHTML = badge(A.dec.global, A);
      const v = A.ven.lista[0];
      let ext = '';
      if (l.cultivo === 'papa') { const S = estadoApps(l); ext += S.atras.length ? `<b style="color:var(--bad)">Le faltan ${S.atras.length} aplicaciones</b>` : '✓ Al día con el calendario'; if (S.futuras[0]) ext += ` · próxima: ${esc(S.futuras[0].prod.split(/ \(| o /)[0])} ${fFecha(S.futuras[0].fecha)}`; ext += '<br>'; }
      const ins = inspeccionesLote(l, A).find(x => x.estado !== 'pasó'); if (ins) ext += `SAG: ${ins.estado === 'ahora' ? '<b>inspección ahora</b>' : 'inspección desde ' + fFecha(ins.fa.f)}<br>`;
      res.innerHTML = `${A.et ? `<b>${esc(A.et.actual)}</b> · ` : ''}${n0(A.hd ? A.hd.gdAc : 0)} GD · ${n1(A.hd ? A.hd.ppAc : 0)} mm acumulados<br>` + ext +
        (A.dec.por.length && A.dec.global !== 'NO APLICAR' ? `${A.dec.por.map(k => ENF[k]).join(', ')}<br>` : '') +
        (v ? `Próxima ventana: ${fFecha(v.ini)} ${fHora(v.ini)}–${pad(+fHora(v.fin).slice(0, 2) + 1)}:00` : `<span style="color:var(--bad)">Sin ventana de aplicación en 72 h</span>`) +
        (c.cache ? `<br><span class="tiny">Sin conexión: datos guardados de ${new Date(c.ts).toLocaleString('es-CL')}</span>` : '');
    } catch (e) { est.innerHTML = ''; res.innerHTML = `<span style="color:var(--bad)">${esc(e.message)}</span>`; }
  });
}

// ---------- Borrar lote y menú al mantener apretado ----------
function borrarLote(id) {
  const l = DB.lotes.find(x => x.id === id); if (!l) return;
  const n = DB.apps.filter(a => a.lote_id === id).length + (DB.visitas || []).filter(a => a.lote_id === id).length + DB.muestreos.filter(a => a.lote_id === id).length;
  if (!confirm(`¿Eliminar el lote "${l.nombre}"${n ? ` y sus ${n} registros (aplicaciones, visitas y muestreos)` : ''}? No se puede deshacer.`)) return;
  DB.apps.filter(a => a.lote_id === id).forEach(a => borrarRegistro('apps', a.id));
  DB.obs.filter(a => a.lote_id === id).forEach(a => borrarRegistro('obs', a.id));
  DB.muestreos.filter(a => a.lote_id === id).forEach(a => borrarRegistro('muestreos', a.id));
  (DB.visitas || []).filter(a => a.lote_id === id).forEach(a => borrarRegistro('visitas', a.id));
  borrarRegistro('lotes', id); LS.del('ac_cache_' + id);
  toast('Lote eliminado'); pila = []; ir(vInicio, 'AgroClima LP');
}
// Mantener apretado ~0,6 s (o clic derecho) abre el menú del elemento
function mantener(el, fn) {
  let t = null, x0 = 0, y0 = 0;
  const cancelar = () => { clearTimeout(t); t = null; el.classList.remove('apretando'); };
  el.addEventListener('pointerdown', e => { if (e.button > 0) return; x0 = e.clientX; y0 = e.clientY; el.classList.add('apretando'); t = setTimeout(() => { t = null; el.classList.remove('apretando'); el._largo = true; if (navigator.vibrate) try { navigator.vibrate(30); } catch (er) { } fn(); }, 600); });
  el.addEventListener('pointermove', e => { if (t && (Math.abs(e.clientX - x0) > 10 || Math.abs(e.clientY - y0) > 10)) cancelar(); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => el.addEventListener(ev, cancelar));
  el.addEventListener('contextmenu', e => { e.preventDefault(); cancelar(); el._largo = true; fn(); setTimeout(() => el._largo = false, 400); });
}
function menuLote(id) {
  const l = DB.lotes.find(x => x.id === id); if (!l) return;
  const ov = document.createElement('div'); ov.className = 'ovl';
  ov.innerHTML = `<div class="card" style="max-width:340px;margin:28vh auto 0"><h2 style="margin-bottom:2px">${esc(l.nombre)}</h2><div class="tiny" style="margin-bottom:10px">${l.numero_control ? 'N° ' + esc(l.numero_control) + ' · ' : ''}${CULTIVOS[l.cultivo] || 'cultivo pendiente'}${l.variedad ? ' · ' + esc(l.variedad) : ''}</div>
    <button class="btn blk" data-m="ver">Abrir</button><button class="btn sec blk" data-m="edit" style="margin-top:8px">Editar</button>
    <button class="btn sec blk" data-m="act" style="margin-top:8px">${l.activo === false ? 'Marcar como activo' : 'Pasar a inactivo (fin de temporada)'}</button>
    <button class="btn peligro blk" data-m="del" style="margin-top:8px">Borrar</button><button class="btn sec blk" data-m="x" style="margin-top:8px">Cancelar</button></div>`;
  document.body.appendChild(ov);
  ov.onclick = e => {
    const b = e.target.closest('[data-m]'); if (!b && e.target !== ov) return; ov.remove(); if (!b) return;
    const m = b.dataset.m;
    if (m === 'ver') ir(() => vLote(id), l.nombre, true);
    if (m === 'edit') ir(() => vLoteForm(id), 'Editar lote', true);
    if (m === 'act') { const lo = clon(l); lo.activo = l.activo === false; lo.updated_at = new Date().toISOString(); guardarRegistro('lotes', lo); toast(lo.activo ? 'Lote activo' : 'Lote inactivo'); vInicio(); }
    if (m === 'del') borrarLote(id);
  };
}

// ---------- Vista: Formulario de lote ----------
function vLoteForm(id) {
  const l = id ? clon(DB.lotes.find(x => x.id === id)) : { id: uid(), nombre: '', cultivo: 'papa', variedad: '', susceptibilidad: 'susceptible', fecha_plantacion: hoyStr(), fecha_emergencia: '', superficie_ha: '', lat: '', lon: '', notas: '', activo: true };
  const incomp = id && !loteCompleto(l); if (!CULTIVOS[l.cultivo]) l.cultivo = l.cultivo || '';
  V().innerHTML = `${incomp ? `<div class="aviso">Este lote quedó pendiente: completa ${[!CULTIVOS[l.cultivo] ? 'el cultivo' : '', !l.fecha_plantacion ? 'la fecha de plantación' : '', l.lat == null ? 'el punto GPS' : ''].filter(Boolean).join(', ')} y guarda para que entre en los cálculos.${l.notas && l.notas.includes('Cultivo en planilla:') ? ' ' + esc(l.notas) : ''}</div>` : ''}<div class="card">
    <label>Nombre del lote o potrero</label><input id="f_nombre" value="${esc(l.nombre)}" placeholder="Ej: Potrero 5 Norte">
    <div class="grid2"><div><label>N° de control</label><input id="f_ctrl" value="${esc(l.numero_control || '')}"></div><div><label>Categoría</label><input id="f_cat" value="${esc(l.categoria || '')}" placeholder="Ej: PB1, C1, Básica"></div></div>
    <div class="grid2"><div><label>Cultivo</label><select id="f_cultivo">${Object.entries(CULTIVOS).map(([k, v]) => `<option value="${k}" ${l.cultivo === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
    <div><label>Variedad</label><input id="f_variedad" value="${esc(l.variedad || '')}"></div></div>
    <div id="bloqueSusc"><label>Susceptibilidad a tizón tardío</label><select id="f_susc">${['susceptible', 'intermedia', 'resistente'].map(k => `<option ${l.susceptibilidad === k ? 'selected' : ''}>${k}</option>`).join('')}</select></div>
    <div class="grid2"><div><label id="lblPlant">Fecha de plantación</label><input type="date" id="f_plant" value="${esc(l.fecha_plantacion || '')}"></div>
    <div><label>Fecha de emergencia (opcional)</label><input type="date" id="f_emer" value="${esc(l.fecha_emergencia || '')}"></div></div>
    <div class="tiny">Si no pones emergencia, se estima con grados día.</div>
    <div class="grid3"><div><label>Superficie (ha)</label><input type="number" step="0.01" id="f_sup" value="${esc(l.superficie_ha || '')}"></div>
    <div><label>Entre hileras (m)</label><input type="number" step="0.01" id="f_eh" value="${esc(l.distancia_hileras_m || '')}" placeholder="0,75"></div>
    <div><label>Sobre hilera (m)</label><input type="number" step="0.01" id="f_sh" value="${esc(l.distancia_plantas_m || '')}" placeholder="0,30"></div></div>
    <label>Fecha de cosecha prevista (opcional)</label><input type="date" id="f_cos" value="${esc(l.fecha_cosecha || '')}">
    <h3>Punto GPS</h3>
    <button class="btn sec blk" id="gps">📍 Usar mi ubicación actual</button>
    <div id="gpsMsg" class="tiny" style="margin-top:6px"></div>
    <div class="grid2"><div><label>Latitud</label><input type="number" step="0.00001" id="f_lat" value="${esc(l.lat)}" placeholder="-40.9"></div>
    <div><label>Longitud</label><input type="number" step="0.00001" id="f_lon" value="${esc(l.lon)}" placeholder="-73.1"></div></div>
    <div class="grid3"><div><label>UTM Este</label><input type="number" step="1" id="f_ue" placeholder="655019"></div><div><label>UTM Norte</label><input type="number" step="1" id="f_un" placeholder="5469170"></div><div><label>Huso</label><input type="number" step="1" id="f_uh" value="${esc(l.utm_huso || 18)}"></div></div>
    <div class="tiny">WGS84, hemisferio sur. Puedes escribir latitud y longitud o UTM: el otro par se calcula solo. También puedes tocar el mapa para marcar el punto.</div>
    <div id="f_map" class="mapa" style="height:230px;margin-top:8px"></div>
    <div id="mapa" class="small" style="margin-top:6px"></div>
    <label>Notas</label><textarea id="f_notas">${esc(l.notas || '')}</textarea>
    <label class="chk"><input type="checkbox" id="f_activo" ${l.activo !== false ? 'checked' : ''}>Lote activo (temporada en curso)</label>
    <div id="err"></div>
    <button class="btn blk" id="guardar" style="margin-top:10px">Guardar lote</button>
    ${id ? '<button class="btn peligro blk" id="borrar" style="margin-top:10px">Eliminar lote</button>' : ''}
  </div>`;
  const ajustar = () => { const c = $('#f_cultivo').value; $('#bloqueSusc').style.display = c === 'papa' ? '' : 'none'; $('#lblPlant').textContent = c === 'papa' ? 'Fecha de plantación' : 'Fecha de siembra'; };
  const mapa = () => { const la = $('#f_lat').value, lo = $('#f_lon').value; $('#mapa').innerHTML = la && lo ? `<a href="https://www.google.com/maps?q=${la},${lo}" target="_blank" rel="noopener">Ver punto en el mapa</a>` : ''; };
  $('#f_cultivo').onchange = ajustar; ajustar(); mapa();
  const deLL = () => { const la = +$('#f_lat').value, lo = +$('#f_lon').value; if ($('#f_lat').value && $('#f_lon').value && Math.abs(la) <= 90 && Math.abs(lo) <= 180) { const u = M.aUTM(la, lo, +$('#f_uh').value || 18); $('#f_ue').value = u.e; $('#f_un').value = u.n; } };
  const deU = () => { const e = +$('#f_ue').value, n = +$('#f_un').value; if (e > 100000 && e < 900000 && n > 1000000 && n < 10000000) { const p = M.deUTM(e, n, +$('#f_uh').value || 18, true); $('#f_lat').value = p.lat; $('#f_lon').value = p.lon; } };
  const fm = mapaPunto('f_map', l.lat, l.lon, (la, lo) => { $('#f_lat').value = la; $('#f_lon').value = lo; deLL(); mapa(); });
  const mover = () => { mapa(); fm && fm.mover(+$('#f_lat').value, +$('#f_lon').value); };
  $('#f_lat').oninput = () => { deLL(); mover(); }; $('#f_lon').oninput = () => { deLL(); mover(); };
  $('#f_ue').oninput = () => { deU(); mover(); }; $('#f_un').oninput = () => { deU(); mover(); }; $('#f_uh').oninput = () => { deU(); mover(); };
  deLL();
  $('#gps').onclick = async () => {
    $('#gpsMsg').innerHTML = '<span class="spin"></span> Buscando señal GPS…';
    try { const p = await pedirGPS(); $('#f_lat').value = p.lat; $('#f_lon').value = p.lon; deLL(); mover(); $('#gpsMsg').textContent = `Ubicación tomada (precisión ± ${p.prec} m).`; }
    catch (e) { $('#gpsMsg').innerHTML = `<span style="color:var(--bad)">${esc(e.message)}</span>`; }
  };
  $('#guardar').onclick = () => {
    const o = Object.assign(l, {
      nombre: $('#f_nombre').value.trim(), numero_control: $('#f_ctrl').value.trim() || null, categoria: $('#f_cat').value.trim() || null, cultivo: $('#f_cultivo').value, variedad: $('#f_variedad').value.trim(), susceptibilidad: $('#f_susc').value,
      fecha_plantacion: $('#f_plant').value, fecha_emergencia: $('#f_emer').value || null, superficie_ha: $('#f_sup').value ? +$('#f_sup').value : null, distancia_hileras_m: $('#f_eh').value ? +$('#f_eh').value : null, distancia_plantas_m: $('#f_sh').value ? +$('#f_sh').value : null, fecha_cosecha: $('#f_cos').value || null,
      lat: $('#f_lat').value ? +$('#f_lat').value : null, lon: $('#f_lon').value ? +$('#f_lon').value : null, notas: $('#f_notas').value.trim(), activo: $('#f_activo').checked, utm_huso: +$('#f_uh').value || 18,
      updated_at: new Date().toISOString()
    });
    const errs = [];
    if (!o.nombre) errs.push('Falta el nombre.');
    if (!o.fecha_plantacion) errs.push('Falta la fecha de plantación o siembra.');
    if (o.lat == null || o.lon == null || Math.abs(o.lat) > 90 || Math.abs(o.lon) > 180) errs.push('Falta el punto GPS (latitud y longitud).');
    if (o.fecha_plantacion > hoyStr()) errs.push('La fecha de plantación no puede ser futura.');
    if (errs.length) { $('#err').innerHTML = `<div class="error">${errs.join('<br>')}</div>`; return; }
    if (!o.created_at) o.created_at = new Date().toISOString();
    guardarRegistro('lotes', o); delete memClima[o.id];
    toast('Lote guardado');
    pila = [{ fn: vInicio, titulo: 'AgroClima LP' }]; ir._act = { fn: () => vLote(o.id), titulo: o.nombre };
    document.querySelectorAll('nav button').forEach(x => x.classList.toggle('on', x.dataset.tab === 'inicio'));
    $('#titulo').textContent = o.nombre; $('#btnAtras').style.display = ''; window.scrollTo(0, 0); vLote(o.id);
  };
  if (id) $('#borrar').onclick = () => borrarLote(id);
}

// ---------- Vista: Detalle del lote ----------
function motivoTipo(m) { return m.startsWith('viento') ? 'viento' : m.startsWith('lluvia') ? 'lluvia' : m.includes('(alta)') ? 'tempAlta' : m.includes('(baja)') ? 'tempBaja' : 'horario'; }
function htmlAhora(ven) {
  if (!ven || !ven.ahora) return '<div class="tiny">Sin pronóstico horario.</div>';
  const a = ven.ahora, fuera = a.motivos.length === 1 && a.motivos[0] === 'fuera de horario';
  const mot = a.motivos.filter(m => m !== 'fuera de horario');
  const A = CFG.aplicacion;
  const crit = [
    ['viento', `Viento ${n0(a.viento)} km/h, límite ${A.vientoMax} km/h${a.rafaga != null ? ` (ráfagas ${n0(a.rafaga)})` : ''}`, (a.viento || 0) < A.vientoMax],
    ['lluvia', `Sin lluvia en las próximas ${A.horasSinLluvia} h`, !a.motivos.some(m => m.startsWith('lluvia'))],
    [a.t > A.tempMax ? 'tempAlta' : 'tempBaja', `Temperatura ${n1(a.t)} °C, rango ${A.tempMin}–${A.tempMax} °C`, a.t >= A.tempMin && a.t <= A.tempMax],
    ['horario', `Horario ${A.horaIni}:00–${A.horaFin}:00`, !fuera && !a.motivos.includes('fuera de horario')]
  ];
  const expl = `<ul class="pasos">${crit.map(([k, t, ok]) => `<li class="${ok ? 'si' : 'no'}">${esc(t)}${!ok ? `<div class="fund">${fundTxt(G.FUND.ventana[k])}</div>` : ''}</li>`).join('')}</ul>
    <div class="fund">${fundTxt(G.FUND.ventana.hr)} Ahora la HR es de ${n0(a.rh)} %.</div>
    ${a.ok ? `<div class="fund">${fundTxt(G.FUND.ventana.viento)}</div>` : ''}`;
  return `<div class="ahora ${a.ok ? 'si' : 'no'}"><b>${a.ok ? '✓ Ahora SÍ se puede aplicar' : fuera ? '– Ahora: fuera del horario de aplicación' : '✕ Ahora NO se puede aplicar'}</b>
  <div class="small" style="margin-top:4px">Viento ${n0(a.viento)} km/h${a.rafaga != null ? ` (ráfagas ${n0(a.rafaga)})` : ''} · ${n1(a.t)} °C · HR ${n0(a.rh)} %</div>
  ${mot.length ? `<div class="small" style="margin-top:4px">Motivo: ${esc(mot.join(', '))}</div>` : ''}</div>${porque('', expl)}`;
}
function htmlVentanas(ven) {
  const A = CFG.aplicacion;
  let h = `<div class="tiny" style="margin-bottom:6px">Criterio: viento bajo ${A.vientoMax} km/h, sin lluvia ${A.horasSinLluvia} h después, ${A.tempMin}–${A.tempMax} °C, entre ${A.horaIni}:00 y ${A.horaFin}:00.</div>`;
  if (!ven.lista.length) {
    const b = ven.bloqueos || {}; const m = [];
    if (b.viento) m.push(`viento sobre ${A.vientoMax} km/h (${b.viento} h)`); if (b.lluvia) m.push(`lluvia (${b.lluvia} h)`); if (b.temp) m.push(`temperatura (${b.temp} h)`);
    const f = []; if (b.viento) f.push(G.FUND.ventana.viento); if (b.lluvia) f.push(G.FUND.ventana.lluvia); if (b.temp) f.push(G.FUND.ventana.tempAlta);
    return h + `<div class="error">No hay ventanas en las próximas 72 h.${m.length ? ' Bloquea: ' + m.join(', ') + '.' : ''}</div>${f.length ? porque('', fundLista(f)) : ''}`;
  }
  return h + ven.lista.slice(0, 8).map((w, i) => `<div class="vent${i >= 3 ? ' noRes' : ''}"><span><b>${fFecha(w.ini)}</b> ${fHora(w.ini)}–${pad(+fHora(w.fin).slice(0, 2) + 1)}:00 <span class="tiny">(${w.horas} h)</span></span><span class="small muted">viento ≤ ${w.vmax} km/h · ${w.tmin}–${w.tmax} °C</span></div>`).join('');
}
function htmlEnfermedad(k, r, l) {
  const pasos = r.pasos && r.pasos.length ? `<div class="sub">Cómo llegó a esta decisión, con los datos de tu lote</div>${pasosHtml(r.pasos)}` : '';
  const fund = G.FUND[k] ? `<div class="sub">Fundamento</div>${fundLista(G.FUND[k])}` : '';
  const prot = r.datos && r.datos.prot && r.datos.prot.hay ? `<details style="margin-top:6px"><summary class="small">Por qué importa la protección</summary>${fundLista(G.FUND.proteccion)}</details>` : '';
  return `<div class="enf"><div class="row"><div class="nom grow">${ENF[k]}</div>${badge(r.decision)}</div><div class="small" style="margin-top:4px">${esc(r.motivo)}</div>
    ${porque('', pasos + fund + prot + (ENF_FICHA[k] ? `<a href="#" class="small" data-ficha="${ENF_FICHA[k]}">Ver la ficha completa</a>` : ''))}</div>`;
}
async function vLote(id, forzar) {
  const l = DB.lotes.find(x => x.id === id); if (!l) return ir(vInicio, 'AgroClima LP');
  if (!loteCompleto(l)) return vLoteForm(id);
  V().innerHTML = `<div class="card vacio"><span class="spin"></span> Descargando clima del punto GPS…</div>`;
  let c;
  try { c = await climaLote(l, forzar); }
  catch (e) { V().innerHTML = `<div class="error">${esc(e.message)}</div><button class="btn sec blk" id="editar">Editar lote</button>`; $('#editar').onclick = () => ir(() => vLoteForm(id), 'Editar lote', true); return; }
  const A = analizarLote(l, c.h); subirClimaDiario(l, A);
  const hd = A.hd || {}; const hoy = hoyStr();
  const pp7 = A.pas.slice(-7).reduce((t, d) => t + d.pp, 0), ppF = A.fut.reduce((t, d) => t + d.pp, 0);
  const diasDesde = M.difDias(l.fecha_plantacion, hoy);
  const et = A.et;
  const cult = CFG[l.cultivo] || CFG.papa;
  let h = '';
  h += `<div class="small muted" style="margin:0 2px 8px">${[l.numero_control ? `N° de control <b>${esc(l.numero_control)}</b>` : '', l.categoria ? `Categoría <b>${esc(l.categoria)}</b>` : '', l.notas && l.notas.startsWith('Agricultor:') ? esc(l.notas) : '', utmTxt(l), `<a href="https://www.google.com/maps?q=${l.lat},${l.lon}" target="_blank" rel="noopener">Google Maps</a>`].filter(Boolean).join(' · ')}</div>`;
  if (c.cache) h += `<div class="aviso">Sin conexión. Mostrando clima guardado el ${new Date(c.ts).toLocaleString('es-CL')}.</div>`;
  const T = { res: '', sag: '', clima: '', fis: '', apl: '', lt: '' };
  T.res = htmlResumenSol(l, A) + htmlCiclo(l, A);
  // Decisión
  if (Object.keys(A.dec.enfermedades).length) {
    T.clima += `<div class="card"><div class="row"><h2 class="grow" style="margin:0">${l.cultivo === 'papa' ? 'Decisión de aplicación' : 'Alertas'}</h2>${badge(A.dec.global, A)}</div>${A.dec.global === 'APLICAR' ? `<div class=\"${condAplicar(A).hay ? 'okmsg' : 'aviso'}\" style=\"margin-top:8px\">${condAplicar(A).txt}</div>` : ''}
    <div style="margin-top:8px">${Object.entries(A.dec.enfermedades).map(([k, r]) => htmlEnfermedad(k, r, l)).join('')}</div>
    <div class="tiny" style="margin-top:6px">Apoyo a la decisión con modelos referenciales. Confirma con monitoreo en terreno.</div></div>`;
  }
  // Ventana
  T.clima += `<div class="card"><h2>¿Se puede aplicar?</h2>${htmlAhora(A.ven)}<h3>Ventanas próximas 72 h</h3>${htmlVentanas(A.ven)}</div>`;
  // Fenología
  T.fis += `<div class="card"><h2>Estado fenológico</h2>
    ${et ? `<div class="row" style="align-items:center;gap:10px"><div class="dibEt">${dibujoEtapa(l.cultivo, et.i, 84)}</div><div class="grow"><b style="font-size:17px">${esc(et.actual)}</b><div class="tiny">${diasDesde} días desde ${l.cultivo === 'papa' ? 'plantación' : 'siembra'}</div>${claveEtapa(l.cultivo, et.i) ? `<div class="small">Qué se ve: ${esc(claveEtapa(l.cultivo, et.i))}</div>` : ''}${et.ajuste ? `<div class="small"><b>Ajustado en terreno:</b> ${et.ajuste > 0 ? '+' : ''}${n0(et.ajuste)} GD (el modelo solo decía ${esc(et.actualModelo)})</div>` : ''}</div></div>
    ${et.siguiente ? `<div class="bar"><i style="width:${Math.max(2, Math.min(100, et.pct))}%"></i></div><div class="small muted">Faltan ${n0(et.faltan)} GD para <b>${esc(et.siguiente)}</b>${et.fechaSig ? ` · aprox. ${fFechaL(et.fechaSig)}` : ''}</div>` : ''}` : '<div class="muted">Sin datos aún.</div>'}
    <div class="grid3" style="margin-top:10px"><div class="kpi"><b>${n0(hd.gdAc)}</b><span>GD acumulados (base ${cult.base} °C)</span></div>
    ${l.cultivo === 'papa' ? `<div class="kpi"><b>${n0(hd.pdAc)}</b><span>P-días desde emergencia</span></div>` : `<div class="kpi"><b>${n1(A.gdProm)}</b><span>GD por día (prom.)</span></div>`}
    <div class="kpi"><b>${A.S.fechaEmergencia ? fFecha(A.S.fechaEmergencia) : '—'}</b><span>Emergencia${A.S.emergenciaEstimada ? ' (estimada)' : ''}</span></div></div>
    <div style="margin-top:10px">${grafico(A.S.dias.map(d => ({ x: d.fecha, y: d.gdAc, fut: d.fecha > hoy })), { tipo: 'linea', unidad: 'GD', titulo: 'Grados día acumulados', marcas: cult.etapas.slice(1).map(e => ({ y: e.gd, n: e.n })) })}</div>
    <div class="tiny">Grados día acumulados. Líneas punteadas: umbral de cada etapa. Tramo punteado: pronóstico.</div>
    ${htmlEtapaGuia(l, et)}
    ${porque('grados día', htmlPorqueGD(l, A, cult))}</div>`;
  T.fis += htmlVisitas(l, A);
  T.sag += htmlNorma(l, A) + htmlDepuracion(l, A);
  // Clima
  T.clima += `<div class="card"><h2>Precipitación y clima</h2>
    <div class="grid3"><div class="kpi"><b>${n1(hd.ppAc)}</b><span>mm desde ${l.cultivo === 'papa' ? 'plantación' : 'siembra'}</span></div><div class="kpi"><b>${n1(pp7)}</b><span>mm últimos 7 días</span></div><div class="kpi"><b>${n1(ppF)}</b><span>mm pronóstico 7 días</span></div></div>
    <div style="margin-top:10px">${grafico(A.S.dias.map(d => ({ x: d.fecha, y: d.pp, fut: d.fecha > hoy })), { tipo: 'barra', unidad: 'mm', titulo: 'Precipitación diaria' })}</div>
    <div class="tiny">Precipitación diaria (mm). Celeste: pronóstico.</div>
    <h3>Lluvia acumulada desde ${l.cultivo === 'papa' ? 'plantación' : 'siembra'}</h3>
    <div>${grafico(A.S.dias.map(d => ({ x: d.fecha, y: d.ppAc, fut: d.fecha > hoy })), { tipo: 'linea', unidad: 'mm', titulo: 'Lluvia acumulada', color: '#2a78d6' })}</div>
    <div class="tiny">Milímetros sumados día a día. Tramo punteado: lo que agrega el pronóstico.</div>
    <h3>Temperaturas máxima y mínima</h3>
    <div>${grafico(A.S.dias.map(d => ({ x: d.fecha, y: d.tmax, y2: d.tmin, fut: d.fecha > hoy })), { tipo: 'linea', unidad: '°C', titulo: 'Temperaturas', color: '#c2512b', color2: '#2a78d6', leyenda: ['Máx', 'Mín'] })}</div>
    <div class="tiny">Las mínimas bajo ${(CFG[l.cultivo] || CFG.papa).base} °C no suman grados día; las heladas (bajo 0 °C) dañan el follaje.</div>
    ${A.pas.some(d => d.etc != null) ? (() => { let acc = 0; const ser = A.S.dias.map(d => { acc += (d.pp || 0) - (d.etc || 0); return { x: d.fecha, y: Math.round(acc * 10) / 10, fut: d.fecha > hoy }; }); return `<h3>Balance hídrico acumulado (lluvia − consumo)</h3><div>${grafico(ser, { tipo: 'linea', unidad: 'mm', titulo: 'Balance hídrico', color: '#2f6b3f' })}</div><div class="tiny">Sobre 0: llovió más de lo que el cultivo consumió (ET0 × Kc). Bajo 0: déficit acumulado; si baja rápido en tuberización, conviene regar.</div>`; })() : ''}
    ${l.cultivo === 'papa' && A.S.dias.some(d => d.vs != null) ? `<h3>Riesgo diario de tizón (severidad de Wallin)</h3><div>${grafico(A.S.dias.slice(-40).map(d => ({ x: d.fecha, y: d.vs || 0, fut: d.fecha > hoy, col: d.vs >= 3 ? '#c62828' : d.vs >= 2 ? '#e0a100' : null })), { tipo: 'barra', unidad: 'VS', titulo: 'Severidad de tizón' })}</div><div class="tiny">Valor de 0 a 4 por día según horas de humedad alta y temperatura. Rojo: 3-4 (días muy favorables); amarillo: 2.</div>` : ''}
    <h3>Próximos días</h3><div class="scroll"><table class="tabla"><tr><th>Día</th><th>Mín</th><th>Máx</th><th>mm</th><th>Viento</th><th>HR≥90</th>${l.cultivo === 'papa' ? '<th>Sev. tizón</th>' : ''}</tr>
    ${A.fut.slice(0, 7).map(d => `<tr><td>${fFecha(d.fecha)}</td><td>${n0(d.tmin)}°</td><td>${n0(d.tmax)}°</td><td>${n1(d.pp)}</td><td>${n0(d.viento)}</td><td>${d.h90} h</td>${l.cultivo === 'papa' ? `<td>${d.vs}${d.smith ? ' S' : ''}</td>` : ''}</tr>`).join('')}</table></div>
    <div class="row wrap" style="margin-top:10px"><button class="btn sec grow" id="obs">Anotar lluvia de pluviómetro</button><button class="btn sec grow" id="tabla">Ver tabla diaria</button></div>
    <div class="tiny" style="margin-top:6px">Fuente: Open-Meteo para el punto ${l.lat}, ${l.lon}. Actualizado ${new Date(c.ts).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hour12: false })} h</div></div>`;
  if (l.cultivo === 'papa') { const nAt = estadoApps(l).atras.length; T.apl += `<button class="btn blk noRes" data-revisar="1" style="margin-bottom:10px">🔍 ¿Qué le falta a esta solicitud?${nAt ? ` (${nAt} pendientes)` : ''}</button>` + htmlCalendario(l, A) + htmlBodegaLote(l); }
  T.clima += htmlBalance(l, A);
  if (l.cultivo === 'papa') T.clima += `<div class="card" id="afiLote"><h2>Vuelo de pulgones</h2><div class="tiny"><span class="spin"></span></div></div>`;
  T.fis += htmlCrecimiento(l, A);
  // Aplicaciones
  const apps = A.apps.sort((a, b) => a.fecha < b.fecha ? 1 : -1);
  T.apl += `<div class="card"><div class="row"><h2 class="grow" style="margin:0">Aplicaciones registradas (${apps.length})</h2><button class="btn" id="nuevaApp">+ Registrar</button></div>
    ${apps.length ? apps.map(a => htmlAppFila(a, false)).join('') : '<div class="tiny" style="margin-top:8px">Sin aplicaciones registradas.</div>'}
    ${htmlCarencia(apps)}</div>`;
  T.lt = htmlLinea(l, A);
  const tabs = FICHA_TABS;
  h += `<div class="fichaTabs noPrint" id="fichaTabs">${tabs.map(([k, t]) => `<button class="ftab" data-tab="${k}">${t}</button>`).join('')}</div>`;
  h += tabs.map(([k, t]) => `<div class="tabP" data-t="${k}"><div class="tabTit">${t}</div>${T[k] || '<div class="card tiny">Sin información.</div>'}</div>`).join('');
  h += `<div class="row" style="margin-bottom:12px"><button class="btn sec grow" id="editar">Editar lote</button><button class="btn sec grow" id="recargar">Recargar clima</button></div>`;
  V().innerHTML = h;
  enlazarNorma(l); enlazarCalendario(l); enlazarFicha(l, A); if (l.cultivo === 'papa') pintarAfidos('#afiLote', true);
  if ($('#l_vis')) $('#l_vis').onclick = () => { vVisita._A = { id: l.id, A }; ir(() => vVisita(l.id), 'Visita a terreno', true); };
  V().querySelectorAll('[data-bv]').forEach(b => b.onclick = () => { if (confirm('¿Borrar esta visita? Se quita también su ajuste.')) { borrarRegistro('visitas', b.dataset.bv); delete memClima[l.id]; vLote(l.id); } });
  $('#editar').onclick = () => ir(() => vLoteForm(id), 'Editar lote', true);
  $('#recargar').onclick = () => vLote(id, true);
  $('#nuevaApp').onclick = () => ir(() => vAppForm(null, id, A.ven), 'Registrar aplicación', true);
  $('#obs').onclick = () => ir(() => vObs(id), 'Pluviómetro', true);
  $('#tabla').onclick = () => ir(() => vTabla(l, A), 'Tabla diaria', true);
  const bm = $('#nuevoMuestreo'); if (bm) bm.onclick = () => ir(() => vMuestreo(null, id), 'Muestreo', true);
  V().querySelectorAll('[data-muestreo]').forEach(e => e.onclick = () => ir(() => vMuestreo(e.dataset.muestreo, id), 'Muestreo', true));
  V().querySelectorAll('.vent[data-app]').forEach(e => e.onclick = () => ir(() => vAppForm(e.dataset.app), 'Editar aplicación', true));
}

// ---------- Vista: Tabla diaria + CSV ----------
function vTabla(l, A) {
  const papa = l.cultivo === 'papa'; const hoy = hoyStr();
  const filas = A.S.dias.slice().reverse();
  V().innerHTML = `<div class="card"><div class="row" style="margin-bottom:8px"><div class="grow small muted">${esc(l.nombre)} · ${filas.length} días</div><button class="btn sec" id="csv">Descargar CSV</button></div>
  <div class="scroll" style="max-height:70vh"><table class="tabla"><tr><th>Fecha</th><th>Mín</th><th>Máx</th><th>mm</th><th>mm ac.</th><th>GD</th><th>GD ac.</th><th>Viento</th><th>HR≥90</th>${papa ? '<th>P-d ac.</th><th>Sev. T</th><th>FAST</th><th>Bot. h</th>' : ''}</tr>
  ${filas.map(d => `<tr class="${d.fecha > hoy ? 'fut' : ''}"><td>${fFechaL(d.fecha)}${d.ppManual ? '*' : ''}</td><td>${n1(d.tmin)}</td><td>${n1(d.tmax)}</td><td>${n1(d.pp)}</td><td>${n1(d.ppAc)}</td><td>${n1(d.gd)}</td><td>${n0(d.gdAc)}</td><td>${n0(d.viento)}</td><td>${d.h90}</td>${papa ? `<td>${n0(d.pdAc)}</td><td>${d.vs}${d.smith ? 'S' : ''}</td><td>${d.fast}</td><td>${d.hbot}</td>` : ''}</tr>`).join('')}</table></div>
  <div class="tiny" style="margin-top:6px">Cursiva: pronóstico. * lluvia de pluviómetro. S: período Smith.</div></div>`;
  $('#csv').onclick = () => {
    const cab = ['fecha', 'tmin', 'tmax', 'tmed', 'pp_mm', 'pp_acum', 'gd', 'gd_acum', 'viento_max_kmh', 'rafaga_max_kmh', 'hr_media', 'horas_hr90'].concat(papa ? ['pdias_acum', 'sev_tizon', 'smith', 'fast', 'horas_botritis'] : []).concat(['tipo']);
    const lin = A.S.dias.map(d => [d.fecha, d.tmin, d.tmax, d.tmed, d.pp, d.ppAc, d.gd, d.gdAc, d.viento, d.rafaga, d.hr, d.h90].concat(papa ? [d.pdAc, d.vs, d.smith ? 1 : 0, d.fast, d.hbot] : []).concat([d.fecha > hoy ? 'pronostico' : 'observado']).join(';'));
    const blob = new Blob(['﻿' + cab.join(';') + '\n' + lin.join('\n').replace(/\./g, ',')], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `clima_${l.nombre.replace(/\W+/g, '_')}_${hoy}.csv`; a.click();
  };
}

// ---------- Vista: Observación pluviómetro ----------
function vObs(loteId) {
  const l = DB.lotes.find(x => x.id === loteId);
  const lista = DB.obs.filter(o => o.lote_id === loteId).sort((a, b) => a.fecha < b.fecha ? 1 : -1);
  V().innerHTML = `<div class="card"><div class="small muted">${esc(l.nombre)}</div>
    <label>Fecha</label><input type="date" id="o_f" value="${M.sumarDias(hoyStr(), -1)}">
    <div class="grid3"><div><label>Lluvia (mm)</label><input type="number" step="0.1" id="o_pp"></div><div><label>T mín (opc.)</label><input type="number" step="0.1" id="o_tmin"></div><div><label>T máx (opc.)</label><input type="number" step="0.1" id="o_tmax"></div></div>
    <label>Nota</label><input id="o_nota">
    <div class="tiny" style="margin-top:6px">Lo que anotes reemplaza el dato de Open-Meteo de ese día en los cálculos.</div>
    <button class="btn blk" id="o_g" style="margin-top:10px">Guardar</button></div>
    <div class="card"><h2>Registros</h2>${lista.length ? lista.map(o => `<div class="vent"><span><b>${fFechaL(o.fecha)}</b> ${o.pp != null ? n1(o.pp) + ' mm' : ''} ${o.tmin != null ? ' · mín ' + n1(o.tmin) : ''}${o.tmax != null ? ' · máx ' + n1(o.tmax) : ''}<br><span class="tiny">${esc(o.nota || '')}</span></span><button class="btn sec" data-del="${o.id}">Borrar</button></div>`).join('') : '<div class="tiny">Sin registros.</div>'}</div>`;
  $('#o_g').onclick = () => {
    const f = $('#o_f').value; if (!f) return toast('Falta la fecha');
    const v = id => $(id).value === '' ? null : +$(id).value;
    const prev = DB.obs.find(o => o.lote_id === loteId && o.fecha === f);
    guardarRegistro('obs', { id: prev ? prev.id : uid(), lote_id: loteId, fecha: f, pp: v('#o_pp'), tmin: v('#o_tmin'), tmax: v('#o_tmax'), nota: $('#o_nota').value.trim(), created_at: prev ? prev.created_at : new Date().toISOString() });
    toast('Guardado'); vObs(loteId);
  };
  V().querySelectorAll('[data-del]').forEach(b => b.onclick = () => { borrarRegistro('obs', b.dataset.del); vObs(loteId); });
}

// ================= VISTAS: aplicaciones, productos, muestreos, guía, estudio, calculadoras =================
const objetivosTxt = o => (o || '').split(',').filter(Boolean).map(x => ENF[x] || x).join(', ');
const numOrNull = v => v === '' || v == null || isNaN(+v) ? null : +v;
const barajar = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

document.addEventListener('click', e => {
  const f = e.target.closest('[data-ficha]');
  if (f) { e.preventDefault(); const fi = G.FICHAS.find(x => x.id === f.dataset.ficha); if (fi) ir(() => vFicha(fi.id), fi.t, true); }
});

// ---------- Fundamentos (el porqué) ----------
const UI = Object.assign({ abrir: false }, LS.get('ac_ui', {}));
if (!LS.get('ac_ui_v14', false)) { UI.abrir = false; LS.set('ac_ui', UI); LS.set('ac_ui_v14', true); }
const FTE = { manual: 'Manual INIA 2009', inifap: 'INIFAP 2020', fao: 'FAO 2009', fragTizon: 'FRAG 2025', fragGral: 'FRAG 2024', fragCer: 'FRAG cereales 2024', irag1: 'IRAG 2021', irag2: 'IRAG cereales 2021', irag5: 'IRAG papa 2022', wrag: 'WRAG 2025', wragAmen: 'WRAG', malezas: 'AHDB 2019', hrac: 'WRAG 2022', joe: 'AHDB 2021', pudSeca: 'BPC 2006', hutton: 'Hutton 2022', cb08: 'AHDB CB08', ciampi: 'Ciampi 1973', sin: 'AHDB 2021', general: 'conocimiento general' };
const fuenteTag = k => `<span class="fte" title="${esc(G.FUENTES[k] || '')}">${esc(FTE[k] || k)}</span>`;
const fundTxt = f => f ? `${esc(f[0])} ${fuenteTag(f[1])}` : '';
const fundLista = arr => `<ul class="lst small">${arr.map(f => `<li>${fundTxt(f)}</li>`).join('')}</ul>`;
const decComa = t => String(t).replace(/(\d)\.(\d)/g, '$1,$2');
const pasosHtml = pasos => `<ul class="pasos">${pasos.map(p => `<li class="${p.est}">${esc(decComa(p.t))}</li>`).join('')}</ul>`;
function porque(titulo, html) { return html ? `<details class="pq" ${UI.abrir ? 'open' : ''}><summary>¿Por qué?${titulo ? ' · ' + esc(titulo) : ''}</summary><div class="pqc">${html}</div></details>` : ''; }
function guiaEtapa(cultivo, nombre) { const lista = G.ETAPAS_GUIA[cultivo === 'papa' ? 'papa' : 'cereal']; return nombre ? (lista.find(e => e.re.test(nombre)) || null) : null; }
function htmlEtapaGuia(l, et) {
  if (!et) return '';
  const g = guiaEtapa(l.cultivo, et.actual), gs = et.siguiente ? guiaEtapa(l.cultivo, et.siguiente) : null;
  const items = g => `<ul class="lst small">${g.items.map(([q, p, f]) => `<li><b>${esc(q)}</b> ${esc(p)} ${fuenteTag(f)}</li>`).join('')}</ul>`;
  let h = '';
  if (g) h += `<h3>Qué hacer en esta etapa y por qué</h3>${items(g)}`;
  if (gs && gs !== g) h += `<details><summary>Prepara la siguiente etapa: ${esc(et.siguiente)}</summary>${items(gs)}</details>`;
  return h;
}
function htmlPorqueGD(l, A, cult) {
  const ay = A.pas[A.pas.length - 2] || A.hd;
  let h = fundLista(G.FUND.gd);
  if (ay) h += `<div class="sub">Cálculo de ayer (${fFechaL(ay.fecha)})</div><div class="small">Temperaturas de ${n1(ay.tmin)} a ${n1(ay.tmax)} °C. Promediando cada hora (T − ${cult.base} °C${cult.tope != null ? `, con tope ${cult.tope} °C` : ''}) sumó <b>${n1(ay.gd)} GD</b>. Con la fórmula simple (máx + mín)/2 − base habría sumado ${n1(Math.max(0, (ay.tmax + ay.tmin) / 2 - cult.base))} GD.</div>`;
  if (A.S.emergenciaEstimada) h += `<div class="small" style="margin-top:6px">La emergencia es estimada: es el día en que se alcanzaron ${cult.etapas[1] ? cult.etapas[1].gd : '—'} GD. Si anotas la fecha real en el lote, todo se recalcula desde ahí.</div>`;
  h += `<div class="small" style="margin-top:6px">La fecha de la próxima etapa se estima con el promedio de GD por día de los últimos 7 días y el pronóstico (${n1(A.gdProm)} GD/día).</div>`;
  return h;
}

function infoProd(nombre) {
  const out = []; String(nombre).split(/ o | \+ |, |\(| \/ /).map(x => x.replace(/\)|antes|temporada 2024/g, '').trim().replace(/^o /, '')).filter(Boolean).forEach(n => { const k = G.claveDe(n); if (k && !out.some(o => o.k === k)) out.push(Object.assign({ k }, G.PROD_IA[k])); });
  return out;
}
function htmlBloqueProg(b, compacto) {
  return `<div class="enf"><div class="row"><b class="grow">${b.ddp} DDP · ${esc(b.etapa)}</b></div>
    <table class="tabla izq" style="margin-top:4px">${b.filas.map(([p, obj, dos]) => { const inf = infoProd(p); return `<tr><td class="small"><b>${esc(p)}</b>${inf.length ? `<br><span class="tiny">${inf.map(x => `${esc(x.ia)} · ${esc(x.g)}${x.v === 'verificar' ? ' (verificar)' : ''}`).join('<br>')}</span>` : ''}</td><td class="small">${esc(obj)}</td><td class="small">${esc(dos)}</td></tr>`; }).join('')}</table>
    ${b.por && b.por.length ? porque('este momento', fundLista(b.por)) : ''}</div>`;
}
function htmlProgramaLote(l, A) {
  if (l.cultivo !== 'papa') return '';
  const ddp = M.difDias(l.fecha_plantacion, hoyStr());
  const P = G.PROG_FITO;
  let i = -1; P.forEach((b, k) => { if (b.ddp <= ddp) i = k; });
  const act = P[i], sig = P[i + 1];
  if (!act && !sig) return '';
  const ult = DB.apps.filter(a => a.lote_id === l.id && (a.objetivo || '').includes('tizon') && a.grupo).sort((a, b) => a.fecha < b.fecha ? 1 : -1)[0];
  let h = `<div class="card"><div class="row"><h2 class="grow" style="margin:0">Programa de referencia</h2><span class="tiny">${ddp} DDP</span></div>
    <div class="tiny" style="margin:4px 0 8px">Calendario de semilleros del sur (variedades de 90-100 días). Úsalo como orden de productos y de rotación; la alerta de arriba dice si la semana realmente lo exige.</div>`;
  if (sig) h += `<div class="sub">Próximo: a los ${sig.ddp} DDP (en ${sig.ddp - ddp} días)</div>${htmlBloqueProg(sig)}`;
  if (act) h += `<details><summary class="small">Lo que correspondía a los ${act.ddp} DDP</summary>${htmlBloqueProg(act)}</details>`;
  if (ult && sig) { const gs = [...new Set(sig.filas.filter(f => /tiz/i.test(f[1])).map(f => G.grupoDe(f[0])).filter(Boolean))].join(' · '); h += `<div class="small" style="margin-top:6px">Tu última aplicación contra tizón fue del grupo <b>${esc(ult.grupo)}</b> (${fFechaL(ult.fecha)}). Lo próximo del programa contra tizón usa: ${esc(gs || '—')}. ${gs.split(/[ ·+]+/).includes(String(ult.grupo).split(/[ (]/)[0]) ? '<b>Repetiría el grupo</b>: considera alternar.' : 'Cambia de grupo: está bien rotado.'}</div>`; }
  return h + `<a href="#" class="small" data-ficha="prog-fito">Ver el programa completo</a></div>`;
}

// ---------- Lote: filas de aplicación, carencia, balance, crecimiento ----------
function htmlAppFila(a, conLote) {
  const l = DB.lotes.find(x => x.id === a.lote_id);
  const dosis = a.dosis_ha != null ? `${n1(a.dosis_ha)} ${esc(a.unidad || '')}` : (a.dosis ? esc(a.dosis) : '');
  return `<div class="vent" data-app="${a.id}" style="cursor:pointer"><span><b>${fFechaL(a.fecha)}</b> ${esc(a.producto || '')}${a.grupo ? ` <span class="tag">${esc(a.grupo)}</span>` : ''}<br><span class="tiny">${conLote && l ? esc(l.nombre) + ' · ' : ''}${TIPOS[a.tipo] || ''}${objetivosTxt(a.objetivo) ? ' · ' + objetivosTxt(a.objetivo) : ''}${dosis ? ' · ' + dosis : ''}</span></span><span class="tiny">${a.viento_kmh != null ? n0(a.viento_kmh) + ' km/h' : ''}</span></div>`;
}
function htmlCarencia(apps) {
  const hoy = hoyStr(); let max = null, prod = '';
  apps.forEach(a => { if (a.carencia_dias > 0) { const f = M.sumarDias(a.fecha, +a.carencia_dias); if (!max || f > max) { max = f; prod = a.producto; } } });
  if (!max || max <= hoy) return '';
  return `<div class="aviso">Carencia: no cosechar antes del <b>${fFechaL(max)}</b> (${esc(prod)}).</div>`;
}
function htmlBalance(l, A) {
  const pas = A.pas, fut = A.fut;
  if (!pas.some(d => d.etc != null)) return '';
  const s = (arr, k) => arr.reduce((t, d) => t + (d[k] || 0), 0);
  const ppA = s(pas, 'pp'), etA = s(pas, 'etc'), bal = ppA - etA;
  const u7 = pas.slice(-7), b7 = s(u7, 'pp') - s(u7, 'etc');
  const f7 = fut.slice(0, 7), bf = s(f7, 'pp') - s(f7, 'etc');
  const kc = A.hd ? A.hd.kc : null;
  const col = v => v < 0 ? 'color:var(--bad)' : 'color:var(--ok)';
  return `<div class="card"><h2>Balance hídrico</h2>
    <div class="grid3"><div class="kpi"><b>${n0(ppA)}</b><span>mm de lluvia</span></div><div class="kpi"><b>${n0(etA)}</b><span>mm consumidos por el cultivo (ETc)</span></div><div class="kpi"><b style="${col(bal)}">${bal > 0 ? '+' : ''}${n0(bal)}</b><span>mm de balance</span></div></div>
    <div class="vent"><span>Últimos 7 días</span><span style="${col(b7)}">${b7 > 0 ? '+' : ''}${n1(b7)} mm</span></div>
    <div class="vent"><span>Próximos 7 días (pronóstico)</span><span style="${col(bf)}">${bf > 0 ? '+' : ''}${n1(bf)} mm</span></div>
    ${porque('balance', fundLista(G.FUND.balance) + (A.hd && A.hd.et0 != null ? `<div class="sub">Cálculo de hoy</div><div class="small">ET₀ ${n1(A.hd.et0)} mm × Kc ${(Math.round(A.hd.kc * 100) / 100).toLocaleString('es-CL')} = <b>${n1(A.hd.etc)} mm</b> de consumo. El Kc se interpola según los grados día acumulados (${n0(A.hd.gdAc)}).</div>` : ''))}</div>`;
}
function gdEnFecha(A, fecha) {
  const d = A.S.dias.find(x => x.fecha === fecha); if (d) return d.gdAc;
  const ult = A.S.dias[A.S.dias.length - 1]; if (!ult) return null;
  if (fecha < ult.fecha) return null;
  return ult.gdAc + A.gdProm * M.difDias(ult.fecha, fecha);
}
function puntosMuestreo(l, A) {
  return DB.muestreos.filter(m => m.lote_id === l.id).sort((a, b) => a.fecha < b.fecha ? -1 : 1).map(m => {
    const r = l.cultivo === 'papa' ? M.rendPapa({ largo_m: m.largo_m, entre_hilera_m: m.entre_hilera_m || l.distancia_hileras_m, plantas: m.plantas, tuberculos: m.tuberculos, peso_kg: m.peso_kg }) : { kgha: M.rendCereal(m.espigas_m2, m.granos_espiga, m.pmg) };
    return Object.assign({}, m, r || {}, { gdAc: gdEnFecha(A, m.fecha) });
  });
}
function htmlCrecimiento(l, A) {
  const pts = puntosMuestreo(l, A);
  const cult = CFG[l.cultivo] || CFG.papa;
  let h = `<div class="card"><div class="row"><h2 class="grow" style="margin:0">Crecimiento y rendimiento</h2><button class="btn" id="nuevoMuestreo">+ Muestreo</button></div>`;
  if (!pts.length) return h + `<div class="tiny" style="margin-top:8px">${l.cultivo === 'papa' ? 'Registra muestreos (metros cosechados, plantas, tubérculos y peso). Con dos o más, la app proyecta el rendimiento a cosecha.' : 'Registra espigas/m², granos por espiga y peso de mil granos para estimar el rendimiento.'}</div></div>`;
  if (l.cultivo === 'papa') {
    h += `<table class="tabla" style="margin-top:8px"><tr><th>Fecha</th><th>t/ha</th><th>Tub/planta</th><th>g/tub</th><th>GD</th></tr>${pts.map(p => `<tr data-muestreo="${p.id}" style="cursor:pointer"><td>${fFechaL(p.fecha)}</td><td><b>${n1(p.tha)}</b></td><td>${n1(p.tubPlanta)}</td><td>${n0(p.pesoMedio)}</td><td>${n0(p.gdAc)}</td></tr>`).join('')}</table>`;
    const hoy = hoyStr();
    let gdObj = null, fechaObj = null, etiq = '';
    if (l.fecha_cosecha && l.fecha_cosecha > hoy) { gdObj = gdEnFecha(A, l.fecha_cosecha); fechaObj = l.fecha_cosecha; etiq = 'a la cosecha prevista'; }
    else {
      const ultEt = cult.etapas[cult.etapas.length - 1];
      const hd = A.hd; gdObj = ultEt.gd; etiq = `a ${ultEt.n.toLowerCase()}`;
      if (hd && A.gdProm > 0.3 && ultEt.gd > hd.gdAc) fechaObj = M.sumarDias(hoy, Math.ceil((ultEt.gd - hd.gdAc) / A.gdProm));
    }
    const gdFin = cult.etapas[cult.etapas.length - 1].gd;
    const ult = pts[pts.length - 1];
    const gdCorto = ult && ult.gdAc != null ? Math.max(0, gdEnFecha(A, M.sumarDias(hoy, 14)) - ult.gdAc) : null;
    const pr = M.proyeccion(pts, gdObj, gdFin, gdCorto);
    if (pr) h += `<div class="okmsg">En 14 días, al ritmo actual: <b>${n1(pr.corto)} t/ha</b>.<br>Proyección ${etiq}${fechaObj ? ` (≈ ${fFechaL(fechaObj)})` : ''}: <b>${n1(pr.tha)} t/ha</b>.</div><div class="tiny">Tasa entre los dos últimos muestreos: ${n1(pr.tasaGD * 100)} t/ha cada 100 GD. Para la cosecha se supone que el llenado se frena de a poco hasta detenerse en ${esc(cult.etapas[cult.etapas.length - 1].n.toLowerCase())}. Mientras más muestreos, mejor la estimación.</div>`;
    else if (pts.length === 1) h += `<div class="tiny" style="margin-top:6px">Con un segundo muestreo la app calcula la tasa de llenado y la proyección.</div>`;
    if (pts.length >= 2) h += `<div style="margin-top:8px">${grafico(pts.map(p => ({ x: p.fecha, y: p.tha || 0 })), { tipo: 'linea', unidad: 't/ha', titulo: 'Rendimiento por muestreo' })}</div>`;
    const u = pts[pts.length - 1], pa = pts[pts.length - 2];
    let calc = u && u.tha != null ? `<div class="sub">Cálculo del último muestreo</div><div class="small">t/ha = ${n1(u.peso_kg)} kg ÷ (${n1(u.largo_m)} m × ${(u.entre_hilera_m || l.distancia_hileras_m || 0).toLocaleString('es-CL')} m) × 10 = <b>${n1(u.tha)} t/ha</b>. Se cosechó una superficie de ${n1(u.largo_m * (u.entre_hilera_m || l.distancia_hileras_m || 0))} m² y se lleva a hectárea (10.000 m²).</div>` : '';
    if (pr && pa) calc += `<div class="small" style="margin-top:6px">Tasa = (${n1(u.tha)} − ${n1(pa.tha)}) t/ha ÷ (${n0(u.gdAc)} − ${n0(pa.gdAc)}) GD = ${(Math.round(pr.tasaGD * 1000) / 1000).toLocaleString('es-CL')} t/ha por GD.</div>`;
    h += porque('proyección', calc + fundLista(G.FUND.proyeccion));
  } else {
    h += `<table class="tabla" style="margin-top:8px"><tr><th>Fecha</th><th>Espigas/m²</th><th>Granos/esp.</th><th>PMG g</th><th>kg/ha</th></tr>${pts.map(p => `<tr data-muestreo="${p.id}" style="cursor:pointer"><td>${fFechaL(p.fecha)}</td><td>${n0(p.espigas_m2)}</td><td>${n0(p.granos_espiga)}</td><td>${n1(p.pmg)}</td><td><b>${n0(p.kgha)}</b></td></tr>`).join('')}</table>`;
  }
  return h + '</div>';
}

// ---------- Muestreo ----------
function vMuestreo(id, loteId) {
  const m = id ? clon(DB.muestreos.find(x => x.id === id)) : { id: uid(), lote_id: loteId, fecha: hoyStr() };
  const l = DB.lotes.find(x => x.id === (m.lote_id || loteId));
  const papa = l.cultivo === 'papa';
  V().innerHTML = `<div class="card"><div class="small muted">${esc(l.nombre)} · ${CULTIVOS[l.cultivo]}</div>
    <label>Fecha</label><input type="date" id="m_f" value="${esc(m.fecha)}">
    ${papa ? `<div class="grid2"><div><label>Metros de hilera cosechados</label><input type="number" step="0.1" id="m_l" value="${esc(m.largo_m ?? 3)}"></div><div><label>Distancia entre hileras (m)</label><input type="number" step="0.01" id="m_eh" value="${esc(m.entre_hilera_m ?? l.distancia_hileras_m ?? 0.75)}"></div></div>
    <div class="grid3"><div><label>Plantas</label><input type="number" id="m_p" value="${esc(m.plantas ?? '')}"></div><div><label>Tubérculos</label><input type="number" id="m_t" value="${esc(m.tuberculos ?? '')}"></div><div><label>Peso total (kg)</label><input type="number" step="0.01" id="m_k" value="${esc(m.peso_kg ?? '')}"></div></div>
    <div class="tiny">Opcional, para calibres: kg por tamaño.</div>
    <div class="grid3"><div><label>&lt; 35 mm (kg)</label><input type="number" step="0.01" id="m_c1" value="${esc(m.kg_chico ?? '')}"></div><div><label>35-55 mm (kg)</label><input type="number" step="0.01" id="m_c2" value="${esc(m.kg_medio ?? '')}"></div><div><label>&gt; 55 mm (kg)</label><input type="number" step="0.01" id="m_c3" value="${esc(m.kg_grande ?? '')}"></div></div>`
      : `<div class="grid3"><div><label>Espigas/m²</label><input type="number" id="m_e" value="${esc(m.espigas_m2 ?? '')}"></div><div><label>Granos por espiga</label><input type="number" step="0.1" id="m_g" value="${esc(m.granos_espiga ?? '')}"></div><div><label>Peso de mil granos (g)</label><input type="number" step="0.1" id="m_pmg" value="${esc(m.pmg ?? '')}"></div></div>
    <div class="tiny">Si aún no hay grano, pon el peso de mil granos esperado de la variedad.</div>`}
    <label>Notas</label><input id="m_n" value="${esc(m.notas || '')}">
    <div id="m_res" class="okmsg" style="display:none"></div>
    <button class="btn blk" id="m_g_btn" style="margin-top:10px">Guardar muestreo</button>
    ${id ? '<button class="btn peligro blk" id="m_b" style="margin-top:10px">Eliminar</button>' : ''}</div>`;
  const leer = () => papa ? { largo_m: numOrNull($('#m_l').value), entre_hilera_m: numOrNull($('#m_eh').value), plantas: numOrNull($('#m_p').value), tuberculos: numOrNull($('#m_t').value), peso_kg: numOrNull($('#m_k').value), kg_chico: numOrNull($('#m_c1').value), kg_medio: numOrNull($('#m_c2').value), kg_grande: numOrNull($('#m_c3').value) }
    : { espigas_m2: numOrNull($('#m_e').value), granos_espiga: numOrNull($('#m_g').value), pmg: numOrNull($('#m_pmg').value) };
  const calc = () => {
    const v = leer(); let t = '';
    if (papa) { const r = M.rendPapa(v); if (r) { t = `<b>${n1(r.tha)} t/ha</b>${r.tubPlanta != null ? ` · ${n1(r.tubPlanta)} tubérculos/planta` : ''}${r.pesoMedio != null ? ` · ${r.pesoMedio} g/tubérculo` : ''}${r.plantasHa ? ` · ${n0(r.plantasHa)} plantas/ha` : ''}`; const tot = (v.kg_chico || 0) + (v.kg_medio || 0) + (v.kg_grande || 0); if (tot > 0) t += `<br>Calibres: ${n0(100 * (v.kg_chico || 0) / tot)} % chico · ${n0(100 * (v.kg_medio || 0) / tot)} % medio · ${n0(100 * (v.kg_grande || 0) / tot)} % grande`; } }
    else { const k = M.rendCereal(v.espigas_m2, v.granos_espiga, v.pmg); if (k) t = `<b>${n0(k)} kg/ha</b> (${n1(k / 100)} qqm/ha)`; }
    $('#m_res').style.display = t ? '' : 'none'; $('#m_res').innerHTML = t;
  };
  V().querySelectorAll('input').forEach(i => i.oninput = calc); calc();
  $('#m_g_btn').onclick = () => {
    if (!$('#m_f').value) return toast('Falta la fecha');
    const o = Object.assign(m, leer(), { fecha: $('#m_f').value, notas: $('#m_n').value.trim(), lote_id: l.id });
    if (!o.created_at) o.created_at = new Date().toISOString();
    guardarRegistro('muestreos', o); toast('Muestreo guardado'); $('#btnAtras').click();
  };
  if (id) $('#m_b').onclick = () => { if (confirm('¿Eliminar este muestreo?')) { borrarRegistro('muestreos', id); $('#btnAtras').click(); } };
}

// ---------- Aplicaciones ----------
function vAplicaciones() {
  const lotes = DB.lotes;
  const filtro = vAplicaciones._f || '';
  const apps = DB.apps.filter(a => !filtro || a.lote_id === filtro).sort((a, b) => a.fecha < b.fecha ? 1 : -1);
  V().innerHTML = `<button class="btn blk" id="nueva" style="margin-bottom:12px" ${lotes.length ? '' : 'disabled'}>+ Registrar aplicación</button>
  ${!lotes.length ? '<div class="card vacio">Primero crea un lote.</div>' : `<select id="fl" style="margin-bottom:12px"><option value="">Todos los lotes</option>${lotes.map(l => `<option value="${l.id}" ${l.id === filtro ? 'selected' : ''}>${esc(l.nombre)}</option>`).join('')}</select>`}
  ${apps.length ? `<div class="card">${apps.map(a => htmlAppFila(a, true)).join('')}</div>` : lotes.length ? '<div class="card vacio">Sin aplicaciones registradas.</div>' : ''}`;
  if (lotes.length) { $('#nueva').onclick = () => ir(() => vAppForm(null, filtro || null, null), 'Registrar aplicación', true); $('#fl').onchange = e => { vAplicaciones._f = e.target.value; vAplicaciones(); }; }
  V().querySelectorAll('.vent[data-app]').forEach(e => e.onclick = () => ir(() => vAppForm(e.dataset.app), 'Editar aplicación', true));
}
function vAppForm(id, loteId, ven, pre) {
  const l0 = DB.lotes.find(x => x.id === loteId) || DB.lotes[0] || {};
  const a = id ? clon(DB.apps.find(x => x.id === id)) : { id: uid(), lote_id: l0.id, fecha: hoyStr(), hora: `${pad(new Date().getHours())}:00`, producto: '', ingrediente: '', grupo: '', clase: 'fungicida', tipo: 'contacto', objetivo: l0.cultivo === 'papa' ? 'tizon' : '', dosis_ha: null, unidad: 'L/ha', volumen_ha: null, superficie_ha: l0.superficie_ha || null, carencia_dias: null, viento_kmh: ven && ven.ahora ? Math.round(ven.ahora.viento) : '', notas: '' };
  if (!id && pre) Object.assign(a, pre);
  const obj = (a.objetivo || '').split(',');
  const prods = DB.prods.slice().sort((x, y) => x.nombre.localeCompare(y.nombre));
  V().innerHTML = `<div class="card">
    <label>Lote</label><select id="a_lote">${DB.lotes.map(l => `<option value="${l.id}" ${l.id === a.lote_id ? 'selected' : ''}>${esc(l.nombre)}</option>`).join('')}</select>
    <div class="grid2"><div><label>Fecha</label><input type="date" id="a_f" value="${esc(a.fecha)}"></div><div><label>Hora</label><input type="time" id="a_h" value="${esc(a.hora || '')}"></div></div>
    ${prods.length ? `<label>Desde mis productos</label><select id="a_sel"><option value="">— elegir —</option>${prods.map(p => `<option value="${p.id}" ${p.nombre === a.producto ? 'selected' : ''}>${esc(p.nombre)}${p.grupo ? ' · ' + esc(p.grupo) : ''}${p.stock != null ? ` · bodega ${n1(quedaBodega(p))} ${CAL.unidadBase(p.stock_unidad || p.unidad)}` : ''}</option>`).join('')}</select>` : '<div class="tiny" style="margin-top:8px">Tip: guarda tus productos en Más → Mis productos para llenar esto solo.</div>'}
    <label>Producto comercial</label><input id="a_p" value="${esc(a.producto || '')}">
    <div class="grid2"><div><label>Ingrediente activo</label><input id="a_i" list="dl_ia" value="${esc(a.ingrediente || '')}"></div><div><label>Grupo (FRAC/IRAC/HRAC)</label><input id="a_gr" value="${esc(a.grupo || '')}" placeholder="Ej: M3, 40, 3A"></div></div>
    <datalist id="dl_ia">${G.INGREDIENTES.map(x => `<option value="${esc(x.ia)}">${esc(x.g)} · ${x.clase}</option>`).join('')}</datalist>
    <div class="grid2"><div><label>Clase</label><select id="a_c">${Object.entries(CLASES).map(([k, v]) => `<option value="${k}" ${a.clase === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div><div><label>Movilidad</label><select id="a_t">${Object.entries(TIPOS).map(([k, v]) => `<option value="${k}" ${a.tipo === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div></div>
    <div class="grid3"><div><label>Dosis</label><input type="number" step="0.01" id="a_d" value="${esc(a.dosis_ha ?? '')}"></div><div><label>Unidad</label><select id="a_u">${['L/ha', 'kg/ha', 'cc/100 L', 'g/100 L'].map(u => `<option ${a.unidad === u ? 'selected' : ''}>${u}</option>`).join('')}</select></div><div><label>Carencia (días)</label><input type="number" id="a_car" value="${esc(a.carencia_dias ?? '')}"></div></div>
    <div class="grid2"><div><label>Agua (L/ha)</label><input type="number" id="a_vol" value="${esc(a.volumen_ha ?? '')}"></div><div><label>Superficie aplicada (ha)</label><input type="number" step="0.01" id="a_sup" value="${esc(a.superficie_ha ?? '')}"></div></div>
    <div id="a_tot" class="tiny" style="margin-top:6px"></div>
    <label>Objetivo</label>
    <div class="row wrap">${Object.entries(ENF).map(([k, v]) => `<label class="chk" style="margin-right:12px"><input type="checkbox" class="a_o" value="${k}" ${obj.includes(k) ? 'checked' : ''}>${v}</label>`).join('')}</div>
    <div id="a_rot"></div>
    <label>Viento al aplicar (km/h)</label><input type="number" id="a_v" value="${esc(a.viento_kmh == null ? '' : a.viento_kmh)}">
    <div id="a_aviso"></div>
    <label>Notas</label><textarea id="a_n">${esc(a.notas || '')}</textarea>
    <label class="chk"><input type="checkbox" id="a_sag" ${a.aviso_sag ? 'checked' : ''}>Avisé al SAG al menos 24 h antes (fecha, hora, producto y reingreso) y lo anoté en el letrero</label>
    <div class="tiny">Lo exige la norma de certificación de semillas en papa (punto 9.3) y en cereales durante el período de inspecciones (punto 9.4).</div>
    <button class="btn blk" id="a_g" style="margin-top:10px">Guardar aplicación</button>
    ${id ? '<button class="btn peligro blk" id="a_b" style="margin-top:10px">Eliminar</button>' : ''}</div>`;
  const objs = () => [...document.querySelectorAll('.a_o:checked')].map(x => x.value).join(',');
  const revisar = () => {
    const v = +$('#a_v').value;
    $('#a_aviso').innerHTML = $('#a_v').value !== '' && v >= CFG.aplicacion.vientoMax ? `<div class="error">Viento de ${v} km/h: sobre el máximo de ${CFG.aplicacion.vientoMax} km/h. No corresponde aplicar.</div>` : '';
    const appsLote = DB.apps.filter(x => x.lote_id === $('#a_lote').value && x.id !== a.id);
    const r = M.rotacion(appsLote, $('#a_gr').value.trim(), objs(), $('#a_f').value);
    let t = '';
    if (r && r.repite) t = `<div class="error">Mismo grupo (${esc(r.ultimo.grupo)}) que la aplicación anterior del ${fFechaL(r.ultimo.fecha)} (${esc(r.ultimo.producto || '')}). Para evitar resistencia conviene cambiar de grupo (alternancia estricta, FRAG).</div>`;
    else if (r && r.ultimo) t = `<div class="tiny" style="margin-top:6px">Aplicación anterior para este objetivo: ${fFechaL(r.ultimo.fecha)}, grupo ${esc(r.ultimo.grupo)}.${r.vecesGrupo ? ` Este grupo ya se usó ${r.vecesGrupo} ${r.vecesGrupo === 1 ? 'vez' : 'veces'} en el lote.` : ''}${r.multisitio ? ' Multisitio: bajo riesgo.' : ''}</div>`;
    if (r && r.ultimo) t += porque('rotación', fundLista(G.FUND.rotacion));
    $('#a_rot').innerHTML = t;
    const d = numOrNull($('#a_d').value), sup = numOrNull($('#a_sup').value), vol = numOrNull($('#a_vol').value), u = $('#a_u').value;
    let tot = '';
    if (d != null && sup) {
      if (u === 'L/ha' || u === 'kg/ha') tot = `Producto total: <b>${n1(d * sup)} ${u.split('/')[0]}</b>`;
      else if (vol) tot = `Producto total: <b>${n1(d * vol * sup / 100 / 1000)} ${u.startsWith('cc') ? 'L' : 'kg'}</b>`;
      if (vol) tot += ` · Agua total: ${n0(vol * sup)} L`;
    }
    const sp = DB.prods.find(p => p.stock != null && CAL.esProducto($('#a_p').value, p));
    if (sp) {
      const U = CAL.unidadBase(sp.stock_unidad || sp.unidad), otras = DB.apps.filter(x => x.id !== a.id);
      const queda = +sp.stock - CAL.usado(sp, otras, DB.lotes).q, esta = CAL.cantidadApp({ lote_id: $('#a_lote').value, dosis_ha: d, unidad: u, volumen_ha: vol, superficie_ha: sup }, DB.lotes);
      tot += `${tot ? '<br>' : ''}Bodega (${esc(sp.nombre)}): quedan <b>${n1(queda)} ${U}</b>${esta != null ? `; después de esta aplicación quedarían ${n1(queda - esta)} ${U}` : ''}.`;
      if (esta != null && esta > queda + 0.0001) tot += `<div class="error">No alcanza lo que hay en bodega: faltan ${n1(esta - queda)} ${U}.</div>`;
    }
    $('#a_tot').innerHTML = tot;
  };
  const sel = $('#a_sel');
  if (sel) sel.onchange = () => {
    const p = DB.prods.find(x => x.id === sel.value); if (!p) return;
    $('#a_p').value = p.nombre; $('#a_i').value = p.ingrediente || ''; $('#a_gr').value = p.grupo || '';
    if (p.clase) $('#a_c').value = p.clase; if (p.movilidad) $('#a_t').value = p.movilidad;
    if (p.dosis_ha != null) $('#a_d').value = p.dosis_ha; if (p.unidad) $('#a_u').value = p.unidad;
    if (p.carencia_dias != null) $('#a_car').value = p.carencia_dias;
    revisar();
  };
  $('#a_i').onchange = () => { const r = G.INGREDIENTES.find(x => x.ia.toLowerCase() === $('#a_i').value.trim().toLowerCase()); if (r) { if (!$('#a_gr').value) $('#a_gr').value = r.g; $('#a_c').value = r.clase; $('#a_t').value = r.mov; revisar(); } };
  V().querySelectorAll('input,select').forEach(e => { e.addEventListener('input', revisar); e.addEventListener('change', revisar); });
  revisar();
  $('#a_g').onclick = () => {
    const o = Object.assign(a, { aviso_sag: $('#a_sag').checked, lote_id: $('#a_lote').value, fecha: $('#a_f').value, hora: $('#a_h').value, producto: $('#a_p').value.trim(), ingrediente: $('#a_i').value.trim(), grupo: $('#a_gr').value.trim(), clase: $('#a_c').value, tipo: $('#a_t').value, dosis_ha: numOrNull($('#a_d').value), unidad: $('#a_u').value, carencia_dias: numOrNull($('#a_car').value), volumen_ha: numOrNull($('#a_vol').value), superficie_ha: numOrNull($('#a_sup').value), objetivo: objs(), viento_kmh: numOrNull($('#a_v').value), notas: $('#a_n').value.trim() });
    if (!o.fecha || !o.producto) return toast('Faltan la fecha y el producto');
    if (!o.created_at) o.created_at = new Date().toISOString();
    guardarRegistro('apps', o); toast('Aplicación guardada'); $('#btnAtras').click();
  };
  if (id) $('#a_b').onclick = () => { if (confirm('¿Eliminar esta aplicación?')) { borrarRegistro('apps', id); toast('Eliminada'); $('#btnAtras').click(); } };
}




// =====================================================================
// IMPORTAR APLICACIONES DESDE EXCEL (planilla aplicaciones_papa_INIA_La_Pampa.xlsx)
// =====================================================================
function vImportarApps() {
  V().innerHTML = `<div class="card"><h2>Importar aplicaciones</h2>
    <div class="small">Sube la planilla de aplicaciones (Excel). Se cargan las filas con <b>¿Se aplicó? = SI</b>, con la fecha de aplicación (o la del calendario si está vacía) y la dosis de la fila. Las filas "REGISTRADA", "NO" o vacías no se cargan.</div>
    <input type="file" id="ia_f" accept=".xlsx" style="margin-top:10px"><div id="ia_res" style="margin-top:10px"></div></div>`;
  $('#ia_f').onchange = async e => {
    const f = e.target.files[0]; if (!f) return; $('#ia_res').innerHTML = '<span class="spin"></span> Leyendo…';
    let filas; try { filas = await XL.leer(f); } catch (er) { $('#ia_res').innerHTML = `<div class="error">${esc(er.message)}</div>`; return; }
    const nz = v => CAL.norm(v).replace(/[¿?°º.]/g, '').trim();
    const hi = filas.findIndex(r => r.some(c => /control/.test(nz(c))) && r.some(c => nz(c) === 'producto'));
    if (hi < 0) { $('#ia_res').innerHTML = '<div class="error">No encontré las columnas "N° control" y "Producto".</div>'; return; }
    const cab = filas[hi].map(nz), col = re => cab.findIndex(c => re.test(c));
    const C = { ctl: col(/control/), pot: col(/^potrero/), prod: col(/^producto$/), tipo: col(/^tipo/), grupo: col(/^grupo/), dosis: col(/^dosis/), uni: col(/^unidad/), agua: col(/agua/), si: col(/se aplico|aplicada|aplico/), fa: col(/fecha de aplic/), fc: col(/fecha cal/), notas: col(/^notas/) };
    const v = (r, k) => C[k] >= 0 ? String(r[C[k]] ?? '').trim() : '';
    const num = x => { const n = parseFloat(String(x).replace(',', '.')); return isNaN(n) ? null : n; };
    const ok = [], ya = [], mal = [], cor = [];
    filas.slice(hi + 1).forEach((r, i) => {
      const si = nz(v(r, 'si')); if (!(si === 'si' || si === 'x')) return;
      const fila = hi + 2 + i, ctl = v(r, 'ctl'), prod = v(r, 'prod');
      const cands = DB.lotes.filter(l => l.activo !== false && String(l.numero_control || '').trim() === ctl);
      const l = cands.length > 1 ? (cands.find(x => x.cultivo === 'papa' && (!v(r, 'pot') || CAL.norm(x.nombre).startsWith(CAL.norm(v(r, 'pot'))))) || cands[0]) : cands[0];
      const fecha = XL.fecha(v(r, 'fa')) || XL.fecha(v(r, 'fc'));
      if (!l) return mal.push(`Fila ${fila}: no encontré la solicitud N° ${esc(ctl || '—')}`);
      if (!prod) return mal.push(`Fila ${fila} (N° ${esc(ctl)}): falta el producto`);
      if (!fecha) return mal.push(`Fila ${fila} (N° ${esc(ctl)}, ${esc(prod)}): falta la fecha`);
      if (fecha > hoyStr()) return mal.push(`Fila ${fila} (N° ${esc(ctl)}, ${esc(prod)}): la fecha ${fFechaL(fecha)} es futura`);
      const ex = DB.apps.find(a => a.lote_id === l.id && String(a.fecha).slice(0, 10) === fecha && CAL.mismoNombre(a.producto, prod));
      if (ex) { const d = num(v(r, 'dosis')); if (d != null && Math.abs((+ex.dosis_ha || 0) - d) > 0.0001) cor.push({ ex, d, txt: `N° ${esc(ctl)} · ${esc(ex.producto)} · ${fFecha(fecha)}: ${ex.dosis_ha != null ? n2(+ex.dosis_ha) : '—'} → <b>${n2(d)}</b> ${esc(ex.unidad || '')}` }); else ya.push(`N° ${esc(ctl)} · ${esc(prod)} · ${fFecha(fecha)}`); return; }
      const bp = DB.prods.find(p => CAL.esProducto(prod, p)), tipo = CAL.norm(v(r, 'tipo'));
      const uni = v(r, 'uni') || (bp ? CAL.unidadBase(bp.stock_unidad || bp.unidad) + '/ha' : 'L/ha');
      ok.push({ id: uid(), lote_id: l.id, fecha, producto: bp ? bp.nombre : prod, clase: ['fungicida', 'insecticida', 'herbicida', 'desecante', 'fertilizante', 'foliar', 'otro'].includes(tipo) ? tipo : (bp ? bp.clase : 'otro'), grupo: v(r, 'grupo') || (bp ? bp.grupo || '' : ''), ingrediente: bp ? bp.ingrediente || '' : '', dosis_ha: num(v(r, 'dosis')), unidad: /\/ha|100 l/i.test(uni) ? uni.replace(/^(\w+)\/ha$/i, (m, u) => (/kg/i.test(u) ? 'kg' : 'L') + '/ha') : uni + '/ha', volumen_ha: num(v(r, 'agua')), superficie_ha: +l.superficie_ha || null, carencia_dias: bp ? bp.carencia_dias ?? null : null, notas: ['Importada desde planilla.', v(r, 'notas')].filter(Boolean).join(' '), created_at: new Date().toISOString(), _l: l });
    });
    const porL = {}; ok.forEach(a => (porL[a._l.numero_control + ' · ' + a._l.nombre] = (porL[a._l.numero_control + ' · ' + a._l.nombre] || 0) + 1));
    const tot = ok.length + cor.length;
    $('#ia_res').innerHTML = `<div class="grid3"><div class="kpi"><b>${ok.length}</b><span>para cargar${cor.length ? ` + ${cor.length} a corregir` : ''}</span></div><div class="kpi"><b>${ya.length}</b><span>ya estaban</span></div><div class="kpi"><b>${mal.length}</b><span>con problemas</span></div></div>
      ${ok.length ? `<div class="small" style="margin-top:8px">${Object.entries(porL).map(([k, n]) => `N° ${esc(k)}: <b>${n}</b>`).join('<br>')}</div>` : ''}
      ${cor.length ? `<details style="margin-top:8px" open><summary class="small">Dosis a corregir en lo ya registrado (${cor.length})</summary><div class="tiny">${cor.map(c => c.txt).join('<br>')}</div></details>` : ''}
      ${tot ? `<button class="btn blk" id="ia_ok" style="margin-top:10px">Cargar ${ok.length}${cor.length ? ` y corregir ${cor.length}` : ''}</button>` : '<div class="tiny" style="margin-top:8px">No hay filas nuevas con "SI" para cargar.</div>'}
      ${mal.length ? `<details style="margin-top:8px" open><summary class="small">Filas con problemas (${mal.length})</summary><div class="tiny">${mal.join('<br>')}</div></details>` : ''}
      ${ya.length ? `<details style="margin-top:6px"><summary class="small">Ya estaban registradas (${ya.length})</summary><div class="tiny">${ya.join('<br>')}</div></details>` : ''}`;
    if ($('#ia_ok')) $('#ia_ok').onclick = () => { ok.forEach(a => { delete a._l; guardarRegistro('apps', a); }); cor.forEach(c => guardarRegistro('apps', Object.assign(clon(c.ex), { dosis_ha: c.d }))); toast(`${ok.length} cargadas${cor.length ? `, ${cor.length} corregidas` : ''}`); $('#ia_res').innerHTML = `<div class="okmsg">Listo: ${ok.length} aplicaciones cargadas${cor.length ? ` y ${cor.length} corregidas` : ''}. Ya aparecen en el Resumen de cada solicitud y se descuentan de la bodega.</div>`; };
  };
}


// =====================================================================
// VUELO DE PULGONES (ÁFIDOS) · grados día base 4 °C desde el 1 de julio
// =====================================================================
const AFI_REC = [
  'Instala trampas amarillas de agua a la altura del follaje antes de la emergencia y revísalas 2 veces por semana. Elimina papas guachas y malezas hospederas.',
  'Revisa las trampas 2 a 3 veces por semana. Alerta si hay más de 10 pulgones por trampa en la semana o aparece el primer Myzus persicae (pulgón verde). Semilleros protegidos desde la emergencia (aceite mineral).',
  'Revisa trampas y brotes 3 veces por semana. Refuerza la protección en los días con muchas horas aptas de vuelo.',
  'Período crítico para PVY. Si las capturas suben, planifica la destrucción del follaje de los semilleros (referencia holandesa: 2 Myzus alados por trampa al día durante varios días).',
  'Mantén la protección hasta la destrucción del follaje: en otoño el pulgón de los cereales sigue volando en días templados.',
  'Temporada de vuelos terminada.'];
async function datosAfidos(forzar) {
  const ref = DB.lotes.find(l => l.activo !== false && l.cultivo === 'papa' && l.lat != null) || DB.lotes.find(l => l.lat != null);
  const lat = ref ? +(+ref.lat).toFixed(3) : -40.91, lon = ref ? +(+ref.lon).toFixed(3) : -73.16, hoy = hoyStr(), ini = M.afiInicio(hoy);
  const firma = `a2,${lat.toFixed(2)},${lon.toFixed(2)},${hoy}`, c = LS.get('ac_afi', null);
  if (!forzar && c && c.firma === firma && Date.now() - c.ts < 3 * 3600e3) return c.R;
  const base = `latitude=${lat}&longitude=${lon}&hourly=temperature_2m,precipitation,wind_speed_10m&timezone=America%2FSantiago&wind_speed_unit=kmh`;
  const traer = async u => { for (let k = 0; k < 3; k++) { try { return await getJSON(u); } catch (e) { if (k === 2) throw e; await new Promise(r => setTimeout(r, 1500 * (k + 1))); } } };
  const serie = j => ({ time: j.hourly.time, t: j.hourly.temperature_2m, pp: j.hourly.precipitation, ws: j.hourly.wind_speed_10m });
  try {
    const F = serie(await traer(`https://api.open-meteo.com/v1/forecast?${base}&past_days=92&forecast_days=7`));
    // Lo antiguo (1 de julio hasta hace 92 días) no cambia: se guarda una vez por temporada.
    const kA = `ac_afi_ar_${ini}_${lat.toFixed(2)},${lon.toFixed(2)}`, fin = M.sumarDias(hoy, -91);
    let A = LS.get(kA, null), aviso = '';
    if (fin > ini && (!A || A.fin < fin)) {
      try { const j = await traer(`https://archive-api.open-meteo.com/v1/archive?${base}&start_date=${ini}&end_date=${fin}`); A = Object.assign(serie(j), { fin }); LS.set(kA, A); }
      catch (e) { if (!A) aviso = 'No se pudo bajar el clima de julio a agosto; esos días se estimaron con el promedio de La Pampa.'; }
    }
    let h = F;
    if (A) { const set = new Set(F.time), H = { time: [], t: [], pp: [], ws: [] }; A.time.forEach((t, i) => { if (set.has(t) || A.t[i] == null) return; H.time.push(t); H.t.push(A.t[i]); H.pp.push(A.pp[i]); H.ws.push(A.ws[i]); }); F.time.forEach((t, i) => { H.time.push(t); H.t.push(F.t[i]); H.pp.push(F.pp[i]); H.ws.push(F.ws[i]); }); h = H; }
    const R = M.afidos(h, hoy); if (!R) throw new Error('sin datos');
    R.lugar = ref ? String(ref.nombre).split(' · ')[0] : 'INIA La Pampa'; R.aviso = aviso;
    LS.set('ac_afi', { firma, ts: Date.now(), R }); return R;
  } catch (e) {
    if (c && c.R) { const R = Object.assign({}, c.R, { aviso: `Sin conexión con el servicio de clima (${e.message}). Se muestra el último cálculo, del ${new Date(c.ts).toLocaleString('es-CL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}.` }); return R; }
    throw new Error('no hay conexión con el servicio de clima (Open-Meteo). Revisa la señal y toca Actualizar.');
  }
}
const afiCls = n => n >= 3 ? 'error' : n >= 1 ? 'aviso' : 'okmsg';
const afiHoras = d => { if (!d || !d.hs.length) return 'sin horas aptas'; const t = []; let a = d.hs[0], b = a; d.hs.slice(1).concat([99]).forEach(x => { if (x === b + 1) b = x; else { t.push(`${pad(a)}–${pad(b + 1)} h`); a = b = x; } }); return `${d.horas} h (${t.join(', ')})`; };
function afiAdel(R) { const a = R.adelanto; return a == null ? '' : Math.abs(a) <= 3 ? 'igual que un año normal' : `${Math.abs(a)} días ${a > 0 ? 'adelantado' : 'atrasado'} respecto a un año normal`; }
function afiBarra(R) {
  const F = M.AFI.fases, hoy = hoyStr(), col = ['#5e8f4e', '#d39a00', '#e07b00', '#c62828', '#e07b00', '#5e8f4e'];
  const fecha = f => { if (!f.gd) return R.ini; const d = R.dias.find(x => x.gd >= f.gd); if (d) return { f: d.f, est: d.fut }; const y = +R.ini.slice(0, 4), P = M.AFI.prom.map(([md, g]) => [`${+md.slice(0, 2) < 7 ? y + 1 : y}-${md}`, g]); for (let i = 1; i < P.length; i++) if (f.gd <= P[i][1]) { const [a, g0] = P[i - 1], [b, g1] = P[i]; return { f: M.sumarDias(a, Math.round(M.difDias(a, b) * (f.gd - g0) / (g1 - g0)) - (R.adelanto || 0)), est: true }; } return null; };
  return `<div style="margin-top:6px">${F.map((f, i) => { const on = i === R.faseI, pas = i < R.faseI, fe = i ? fecha(f) : null, sigG = F[i + 1] ? F[i + 1].gd : null;
    return `<div class="row" style="align-items:center;gap:10px;padding:7px 8px;border-radius:8px;${on ? 'background:var(--warnbg);font-weight:700;' : ''}${pas ? 'opacity:.55;' : ''}"><span style="width:12px;height:12px;border-radius:50%;background:${col[i]};flex:none"></span><span class="grow small">${esc(f.n)}${on ? ' ← hoy' : ''}<br><span class="tiny" style="font-weight:400">${f.gd}${sigG ? '–' + sigG : '+'} GD</span></span><span class="small" style="text-align:right">${fe ? `${fe.est ? '≈ ' : ''}${fFecha(fe.f)}` : '1 jul'}</span></div>`; }).join('')}</div>
    <div class="tiny">Fecha en que empieza cada fase: real si ya pasó; con ≈ si es estimada (pronóstico o año normal ajustado por el adelanto actual).</div>`;
}
function htmlAfidos(R, compacto) {
  const f = R.fase, hoy = hoyStr(), pr = R.sig && R.fechaSig ? M.difDias(hoy, R.fechaSig) : null;
  const alerta = R.sig && pr != null && pr <= 7 ? `<div class="aviso"><b>Alerta:</b> pasa a <b>${esc(R.sig.n)}</b> ${pr <= 0 ? 'hoy' : `en ${pr} día${pr > 1 ? 's' : ''} (aprox. ${fFechaL(R.fechaSig)})`} al llegar a ${R.sig.gd} GD.</div>` : '';
  const cab = `<div class="${afiCls(f.nivel)}" style="margin-top:8px"><b style="font-size:16px">${esc(f.n)}</b><br>${esc(f.txt)}</div>${alerta}
    <div class="grid3" style="margin-top:8px"><div class="kpi"><b>${n0(R.gd)}</b><span>GD acumulados (base 4 °C desde 1 jul)</span></div><div class="kpi"><b>${R.adelanto == null ? '—' : (R.adelanto > 0 ? '+' : '') + R.adelanto}</b><span>días vs. año normal (${n0(R.prom)} GD)</span></div><div class="kpi"><b>${R.hoy.horas}</b><span>horas aptas de vuelo hoy</span></div></div>`;
  if (compacto) return `<h2>Vuelo de pulgones</h2>${R.aviso ? `<div class="tiny" style="color:var(--bad)">${esc(R.aviso)}</div>` : ''}${cab}<div class="small" style="margin-top:6px">${R.sig ? `Próxima fase: <b>${esc(R.sig.n)}</b> con ${R.sig.gd} GD${R.fechaSig ? `, aprox. ${fFechaL(R.fechaSig)}` : ''}. ` : ''}Temporada ${afiAdel(R)}.</div><button class="btn sec blk" data-afi="1" style="margin-top:8px">Ver curva de vuelo</button>`;
  const ds = R.dias.filter(d => d.f >= M.sumarDias(hoy, -20)), cD = (d) => d.iv >= 5 ? (d.fut ? '#e89a9a' : '#c62828') : d.iv >= 2 ? (d.fut ? '#efcf73' : '#d39a00') : (d.fut ? '#a9c99c' : '#5e8f4e');
  const pk = R.dias.filter(d => d.f >= M.sumarDias(hoy, 1)).sort((a, b) => b.iv - a.iv)[0];
  return `<h2>Vuelo de pulgones (áfidos)</h2><div class="tiny">Clima de ${esc(R.lugar)}. Vale para toda la zona.</div>${R.aviso ? `<div class="aviso">${esc(R.aviso)}</div>` : ''}${cab}
    <div class="small" style="margin-top:6px">${R.sig ? `Próxima fase: <b>${esc(R.sig.n)}</b> con ${R.sig.gd} GD${R.fechaSig ? `, aprox. <b>${fFechaL(R.fechaSig)}</b>` : ''} (suma ${n1(R.ritmo)} GD por día). ` : ''}Temporada ${afiAdel(R)}.</div>
    <h3>Fases de la temporada (grados día)</h3>${afiBarra(R)}
    <h3>Grados día acumulados de pulgones</h3>
    <div>${grafico(R.dias.map(d => ({ x: d.f, y: d.gd, fut: d.fut })), { tipo: 'linea', unidad: 'GD', titulo: 'GD pulgones', color: '#7a4b9a', marcas: M.AFI.fases.slice(1).filter(x => x.gd <= Math.max(R.gd7 * 1.3, 700)).map(x => ({ y: x.gd, n: x.n })) })}</div>
    <div class="tiny">Desde el 1 de julio. Líneas punteadas: inicio de cada fase. Tramo punteado: pronóstico.</div>
    <h3>Oportunidad de vuelo por día</h3>
    <div>${grafico(ds.map(d => ({ x: d.f, y: d.iv, fut: d.fut, col: cD(d) })), { tipo: 'barra', unidad: '', titulo: 'Índice de vuelo' })}</div>
    <div class="tiny">Suma de las horas con condiciones de vuelo (cada hora vale de 0 a 1). Verde menos de 2 · amarillo 2 a 5 · rojo más de 5. Colores claros: pronóstico.</div>
    <div class="small" style="margin-top:6px">Hoy: ${afiHoras(R.hoy)}.${pk && pk.iv >= 2 ? ` Día con más vuelo en la semana: <b>${fFechaL(pk.f)}</b> (${afiHoras(pk)}).` : ''}</div>
    <h3>Qué hacer en papa semilla</h3><div class="small">${esc(AFI_REC[R.faseI])}</div>
    ${porque('curva de vuelo', `<p><b>Grados día (GD):</b> se suma cada día lo que la temperatura media pasa de 4 °C, desde el 1 de julio. 4 °C es el umbral de desarrollo del pulgón verde (Myzus persicae ≈ 4,3 °C). Mientras más GD, más generaciones de pulgones y más alados.</p>
      <p><b>Fases:</b> los cortes de ${M.AFI.fases.slice(1).map(x => x.gd).join(', ')} GD son <b>provisionales</b>. Se ajustaron con 10 temporadas (2015-2025) de clima de La Pampa, para que en un año normal el inicio de vuelos caiga a mediados de noviembre y el máximo en enero-febrero. Un invierno y primavera más cálidos adelantan los vuelos (en Inglaterra, unos 12 días por cada grado más).</p>
      <p><b>Hora apta para vuelo:</b> entre 7 y 20 h; temperatura sobre 11 °C (vuelo pleno entre 17 y 27 °C, baja sobre 27 °C); viento a 10 m hasta 12 km/h (la mitad hasta 18 km/h; sobre eso no vuelan); sin lluvia (menos de 0,2 mm en la hora).</p>
      <p><b>Ajuste:</b> anota la fecha del primer pulgón en tus trampas amarillas cada temporada; con 3 a 5 temporadas se pueden corregir los cortes.</p>
      <p class="tiny">Fuentes: Bell et al. 2023 y Hemming et al. 2022 (Rothamsted Insect Survey); Wiktelius 1981; Walters y Dixon 1984; Haine 1955 (viento); Davis, Radcliffe y Ragsdale 2006 (umbrales de M. persicae); INIA, portal pulgon.inia.cl y ficha técnica 03 INIA Intihuasi (más de 10 pulgones por trampa por semana); Manual del cultivo de la papa INIA-INDAP (destrucción de follaje).</p>`)}`;
}
async function pintarAfidos(sel, compacto) {
  const el = $(sel); if (!el) return;
  try { const R = await datosAfidos(false); el.innerHTML = htmlAfidos(R, compacto); const b = el.querySelector('[data-afi]'); if (b) b.onclick = () => ir(vAfidos, 'Vuelo de pulgones', true); }
  catch (e) { el.innerHTML = `<h2>Vuelo de pulgones</h2><div class="aviso">No se pudo calcular: ${esc(e.message)}</div><button class="btn sec blk" data-afir="1">Reintentar</button>`; const b = el.querySelector('[data-afir]'); if (b) b.onclick = () => { el.innerHTML = '<h2>Vuelo de pulgones</h2><div class="tiny"><span class="spin"></span> Reintentando…</div>'; pintarAfidos(sel, compacto); }; }
}
async function vAfidos() {
  V().innerHTML = `<div class="card" id="afiV"><h2>Vuelo de pulgones</h2><div class="tiny"><span class="spin"></span> Sumando grados día desde el 1 de julio…</div></div><button class="btn sec blk" id="afiR">Actualizar</button>`;
  $('#afiR').onclick = async () => { LS.set('ac_afi', null); vAfidos(); };
  pintarAfidos('#afiV', false);
}

// =====================================================================
// HISTORIAL DE CONDICIONES PARA APLICAR (días aptos, por solicitud)
// =====================================================================
function diasAptos(h, desde, hasta) {
  const A = CFG.aplicacion, out = {};
  for (let i = 0; i < h.time.length; i++) {
    const f = h.time[i].slice(0, 10); if (f < desde || f > hasta) continue;
    const d = out[f] || (out[f] = { f, horas: 0, ventanas: [], pp: 0, vmax: 0, mot: { viento: 0, lluvia: 0, temp: 0 }, cur: null });
    d.pp += h.pp[i] || 0; const hr = +h.time[i].slice(11, 13);
    const e = M.evalHora(h, i, CFG), enH = hr >= A.horaIni && hr < A.horaFin;
    if (enH) d.vmax = Math.max(d.vmax, h.ws[i] || 0);
    if (e.ok) { d.horas++; if (!d.cur) d.cur = { ini: hr, fin: hr }; d.cur.fin = hr; }
    else { if (enH) e.motivos.forEach(m => { if (m.startsWith('viento')) d.mot.viento++; else if (m.startsWith('lluvia')) d.mot.lluvia++; else if (m.startsWith('temp')) d.mot.temp++; }); if (d.cur) { if (d.cur.fin - d.cur.ini + 1 >= A.horasMinVentana) d.ventanas.push(d.cur); d.cur = null; } }
  }
  return Object.values(out).map(d => { if (d.cur && d.cur.fin - d.cur.ini + 1 >= A.horasMinVentana) d.ventanas.push(d.cur); delete d.cur; d.apto = d.ventanas.length > 0; const m = Object.entries(d.mot).sort((a, b) => b[1] - a[1])[0]; d.motivo = d.apto ? '' : m[1] ? { viento: `viento ≥${A.vientoMax} km/h`, lluvia: 'lluvia', temp: 'temperatura' }[m[0]] : 'sin horas suficientes'; return d; }).sort((a, b) => a.f < b.f ? -1 : 1);
}
async function vHistorial() {
  const ls = DB.lotes.filter(l => l.activo !== false && loteCompleto(l)).sort((a, b) => (a.cultivo === 'papa' ? 0 : 1) - (b.cultivo === 'papa' ? 0 : 1) || String(a.numero_control || a.nombre).localeCompare(String(b.numero_control || b.nombre)));
  if (!ls.length) { V().innerHTML = '<div class="card vacio">No hay solicitudes completas.</div>'; return; }
  const st = vHistorial._s || (vHistorial._s = { id: ls[0].id, desde: null, hasta: hoyStr() });
  const l = ls.find(x => x.id === st.id) || ls[0], hoy = hoyStr(); if (!st.desde || st.desde < l.fecha_plantacion) st.desde = l.fecha_plantacion;
  V().innerHTML = `<div class="card noRes"><label>Solicitud</label><select id="h_l">${ls.map(x => `<option value="${x.id}" ${x.id === l.id ? 'selected' : ''}>${x.numero_control ? 'N° ' + esc(x.numero_control) + ' · ' : ''}${esc(x.nombre)} (${CULTIVOS[x.cultivo] || x.cultivo})</option>`).join('')}</select>
    <div class="grid2"><div><label>Desde</label><input type="date" id="h_d" value="${st.desde}" min="${l.fecha_plantacion}" max="${hoy}"></div><div><label>Hasta</label><input type="date" id="h_h" value="${st.hasta > hoy ? hoy : st.hasta}" min="${l.fecha_plantacion}" max="${hoy}"></div></div>
    <div class="row wrap" style="gap:6px;margin-top:6px"><button class="btn sec chipSel" data-hr="7">Últimos 7 días</button><button class="btn sec chipSel" data-hr="30">Últimos 30</button><button class="btn sec chipSel" data-hr="0">Desde plantación</button></div></div>
    <div id="h_res"><div class="card vacio"><span class="spin"></span> Revisando el clima hora por hora…</div></div>`;
  $('#h_l').onchange = e => { st.id = e.target.value; st.desde = null; vHistorial(); };
  $('#h_d').onchange = e => { st.desde = e.target.value; vHistorial(); };
  $('#h_h').onchange = e => { st.hasta = e.target.value; vHistorial(); };
  V().querySelectorAll('[data-hr]').forEach(b => b.onclick = () => { const n = +b.dataset.hr; st.hasta = hoy; st.desde = n ? M.sumarDias(hoy, -n + 1) : l.fecha_plantacion; vHistorial(); });
  let c; try { c = await climaLote(l, false); } catch (e) { $('#h_res').innerHTML = `<div class="error">${esc(e.message)}</div>`; return; }
  const ds = diasAptos(c.h, st.desde, st.hasta > hoy ? hoy : st.hasta), A = CFG.aplicacion;
  const apt = ds.filter(d => d.apto), hT = ds.reduce((t, d) => t + d.horas, 0);
  const vt = d => d.ventanas.map(v => `${pad(v.ini)}–${pad(v.fin + 1)} h`).join(', ');
  const motC = {}; ds.filter(d => !d.apto).forEach(d => motC[d.motivo] = (motC[d.motivo] || 0) + 1);
  let h = `<div class="card"><h2>Condiciones para aplicar</h2><div class="small muted">${esc(l.nombre)}${l.numero_control ? ' · N° ' + esc(l.numero_control) : ''} · ${fFechaL(st.desde)} al ${fFechaL(ds.length ? ds[ds.length - 1].f : st.hasta)}</div>
    <div class="grid3" style="margin-top:8px"><div class="kpi"><b>${apt.length}</b><span>días con condiciones</span></div><div class="kpi"><b>${ds.length - apt.length}</b><span>días sin condiciones</span></div><div class="kpi"><b>${hT}</b><span>horas aptas en total</span></div></div>
    ${ds.length - apt.length ? `<div class="small" style="margin-top:6px">Días sin condiciones por: ${Object.entries(motC).map(([k, n]) => `${k} ${n}`).join(' · ')}.</div>` : ''}
    <div style="margin-top:10px">${grafico(ds.map(d => ({ x: d.f, y: d.horas, col: d.apto ? null : '#bbb' })), { tipo: 'barra', unidad: 'h', titulo: 'Horas aptas para aplicar por día' })}</div>
    <div class="tiny">Horas aptas por día (barras grises: día sin una ventana de al menos ${A.horasMinVentana} h seguidas).</div></div>`;
  // atrasos de la solicitud
  if (l.cultivo === 'papa') {
    const ev = eventosLote(l), tot = diasAptos(c.h, l.fecha_plantacion, hoy), aptoEn = (a, b) => tot.filter(d => d.apto && d.f >= a && d.f <= b);
    const pend = ev.filter(e => !e.app && e.fecha < hoy && e.fecha >= st.desde && e.fecha <= st.hasta);
    const tarde = ev.filter(e => e.app && String(e.app.fecha).slice(0, 10) > e.fecha && e.fecha >= st.desde && e.fecha <= st.hasta);
    if (pend.length || tarde.length) {
      h += `<div class="card"><h2>Atrasos y días que se pudo aplicar</h2>`;
      if (tarde.length) h += `<h3>Aplicadas con atraso</h3>` + tarde.map(e => { const fa = String(e.app.fecha).slice(0, 10), d = aptoEn(e.fecha, M.sumarDias(fa, -1)); return `<div class="vent" style="align-items:flex-start"><span class="small"><b>${esc(e.app.producto || e.prod)}</b> · calendario ${fFecha(e.fecha)}, aplicada ${fFecha(fa)} (${M.difDias(e.fecha, fa)} días después)<br><span class="tiny">${d.length ? `En ese tiempo hubo <b>${d.length} día${d.length > 1 ? 's' : ''} con condiciones</b>: ${d.map(x => fFecha(x.f) + ' ' + vt(x)).join('; ')}` : 'No hubo ningún día con condiciones en ese tiempo: el atraso se justifica por el clima.'}</span></span></div>`; }).join('');
      if (pend.length) h += `<h3>Pendientes (sin registrar)</h3>` + pend.map(e => { const d = aptoEn(e.fecha, hoy); return `<div class="vent" style="align-items:flex-start"><span class="small"><b>${esc(e.prod)}</b> · calendario ${fFecha(e.fecha)} (${M.difDias(e.fecha, hoy)} días)<br><span class="tiny">${d.length ? `Desde esa fecha hubo <b>${d.length} día${d.length > 1 ? 's' : ''} con condiciones</b>: ${d.slice(0, 8).map(x => fFecha(x.f)).join(', ')}${d.length > 8 ? '…' : ''}` : 'No ha habido ningún día con condiciones desde esa fecha.'}</span></span></div>`; }).join('');
      h += `</div>`;
    }
  }
  h += `<div class="card"><h2>Día a día</h2><div class="scroll"><table class="tabla"><tr><th>Día</th><th>¿Se pudo?</th><th>Horas aptas</th><th>Lluvia</th><th>Viento máx</th></tr>
    ${ds.slice().reverse().map(d => `<tr><td>${fFecha(d.f)}</td><td style="text-align:left">${d.apto ? '<b>Sí</b>' : 'No'}${d.apto ? '' : `<br><span class="tiny">${esc(d.motivo)}</span>`}</td><td style="text-align:left">${d.horas ? `${d.horas} h${d.ventanas.length ? `<br><span class="tiny">${vt(d)}</span>` : ''}` : '0'}</td><td>${n1(d.pp)} mm</td><td>${n0(d.vmax)} km/h</td></tr>`).join('')}</table></div>
    ${porque('', fundLista([[`Una hora es apta cuando el viento es menor a ${A.vientoMax} km/h, no llueve (menos de ${A.lluviaMinima} mm) en las ${A.horasSinLluvia} horas siguientes, la temperatura está entre ${A.tempMin} y ${A.tempMax} °C y es entre las ${A.horaIni}:00 y las ${A.horaFin}:00. Un día tiene condiciones si hay al menos ${A.horasMinVentana} horas aptas seguidas.`, 'general'], ['Los datos son los registrados por Open-Meteo para el punto GPS de la solicitud (modelo meteorológico, no una estación en el potrero). Si anotaste lluvia de pluviómetro, cuenta en los totales diarios.', 'general'], ['Sirve como respaldo cuando una aplicación no se pudo hacer: muestra día por día si el clima lo permitía. Los criterios se cambian en Ajustes.', 'general']]))}</div>`;
  $('#h_res').innerHTML = h;
}

// =====================================================================
// MENSAJES MANUALES (pop-up a todos los teléfonos). Tabla ac_mensajes; los envía GitHub Actions cada 15 min.
// =====================================================================
async function sha256(t) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
const fHoraMsg = iso => { const d = new Date(iso); return d.toLocaleDateString('es-CL', { weekday: 'short', day: 'numeric', month: 'numeric' }) + ' ' + d.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hour12: false }); };
async function claveAdmin() { const r = await sb('GET', 'ac_config?id=eq.mensajes&select=datos'); return r && r[0] && r[0].datos ? r[0].datos.pin : null; }
async function vMensajes() {
  V().innerHTML = '<div class="card vacio"><span class="spin"></span> Cargando mensajes…</div>';
  let lista = [], pin = null, err = '';
  try { [lista, pin] = await Promise.all([sb('GET', 'ac_mensajes?select=*&order=enviar_en.desc&limit=40'), claveAdmin()]); }
  catch (e) { err = /ac_mensajes|42P01|PGRST205/.test(e.message) ? 'Falta crear la tabla de mensajes en Supabase.' : e.message; }
  const admin = true; // sin clave: cualquiera con la app puede enviar y borrar mensajes
  const ahora = new Date().toISOString();
  const env = lista.filter(m => m.enviado_en || m.enviar_en <= ahora), prog = lista.filter(m => !m.enviado_en && m.enviar_en > ahora);
  LS.set('ac_msj_leido', ahora);
  let h = err ? `<div class="error">${esc(err)}</div>` : '';
  h += `<div class="card"><h2>Mensajes de INIA La Pampa</h2>${env.length ? env.map(m => `<div class="vent" data-mid="${m.id}" style="align-items:flex-start;cursor:pointer"><span><b>${esc(m.titulo || 'INIA La Pampa')}</b><br><span class="small">${esc(m.texto || '')}</span><br><span class="tiny">${fHoraMsg(m.enviado_en || m.enviar_en)}${m.autor ? ' · ' + esc(m.autor) : ''}${admin && m.enviado_en ? ` · llegó a ${m.enviados || 0} teléfono${m.enviados === 1 ? '' : 's'}` : ''}${!m.enviado_en ? ' · enviándose' : ''}</span></span></div>`).join('') : '<div class="tiny">Todavía no hay mensajes.</div>'}${env.length ? '<div class="tiny" style="margin-top:6px">Mantén apretado un mensaje para borrarlo o cambiarlo.</div>' : ''}</div>`;
  if (admin) {
    const def = new Date(Date.now() + 3600e3); def.setMinutes(0, 0, 0); const loc = new Date(def.getTime() - def.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    h += `<div class="card"><h2>Enviar un mensaje a todos</h2>
      <label>Título</label><input id="m_t" maxlength="60" value="INIA La Pampa">
      <label>Mensaje</label><textarea id="m_x" rows="3" maxlength="300" placeholder="Ej.: Mañana a las 8:30 aplicación de Bravo en Maitén Sur. Ocupar EPP."></textarea><div class="tiny" id="m_c">0 / 300</div>
      <label>Firma (opcional)</label><input id="m_a" maxlength="40" value="${esc(LS.get('ac_msj_firma', 'Carlos Jaque'))}">
      <label>Cuándo</label><div class="row" style="gap:12px"><label class="chk"><input type="radio" name="m_w" value="ya" checked>Lo antes posible</label><label class="chk"><input type="radio" name="m_w" value="prog">Programar</label></div>
      <input type="datetime-local" id="m_f" value="${loc}" style="display:none">
      <button class="btn blk" id="m_g" style="margin-top:10px">Guardar y enviar</button>
      <div class="tiny" style="margin-top:6px">Lo envía el programa de GitHub, que revisa cada 15 minutos: llega dentro de 15 a 30 minutos desde la hora elegida (GitHub a veces se atrasa algo más). Solo lo reciben los teléfonos que activaron las notificaciones; el resto lo ve aquí al abrir la app.</div></div>`;
    if (prog.length) h += `<div class="card"><h2>Programados (${prog.length})</h2>${prog.map(m => `<div class="vent"><span><b>${esc(m.titulo || '')}</b><br><span class="small">${esc(m.texto || '')}</span><br><span class="tiny">sale ${fHoraMsg(m.enviar_en)}</span></span><button class="btn sec" data-mdel="${m.id}">Cancelar</button></div>`).join('')}</div>`;

  } else if (!err) {
    h += `<div class="card"><h2>${pin ? 'Enviar mensajes (administrador)' : 'Activar el envío de mensajes'}</h2><div class="tiny">${pin ? 'Escribe la clave de administrador para enviar mensajes desde este teléfono.' : 'Crea una clave de administrador. Solo quien la sepa podrá enviar mensajes; el resto solo los lee.'}</div>
      <label>Clave</label><input type="password" id="m_pin" autocomplete="off">${pin ? '' : '<label>Repite la clave</label><input type="password" id="m_pin2" autocomplete="off">'}
      <button class="btn blk" id="m_in" style="margin-top:10px">${pin ? 'Entrar' : 'Crear clave'}</button></div>`;
  }
  V().innerHTML = h;
  if ($('#m_in')) $('#m_in').onclick = async () => {
    const v = $('#m_pin').value.trim(); if (v.length < 4) return toast('La clave debe tener al menos 4 caracteres');
    const hs = await sha256('agroclima:' + v);
    if (!pin) { if (v !== $('#m_pin2').value.trim()) return toast('Las claves no coinciden'); try { await sb('POST', 'ac_config?on_conflict=id', [{ id: 'mensajes', datos: { pin: hs } }], 'resolution=merge-duplicates'); } catch (e) { return toast('No se pudo guardar: ' + e.message); } }
    else if (hs !== pin) return toast('Clave incorrecta');
    LS.set('ac_admin', hs); toast('Modo administrador'); vMensajes();
  };
  if ($('#m_out')) $('#m_out').onclick = () => { LS.set('ac_admin', ''); vMensajes(); };
  if ($('#m_x')) $('#m_x').oninput = () => $('#m_c').textContent = $('#m_x').value.length + ' / 300';
  V().querySelectorAll('input[name=m_w]').forEach(r => r.onchange = () => $('#m_f').style.display = r.value === 'prog' && r.checked ? '' : 'none');
  if ($('#m_g')) $('#m_g').onclick = async () => {
    const t = $('#m_t').value.trim(), x = $('#m_x').value.trim(), a = $('#m_a').value.trim(); if (!x) return toast('Escribe el mensaje');
    const prog = V().querySelector('input[name=m_w]:checked').value === 'prog';
    const cu = prog ? new Date($('#m_f').value) : new Date(); if (prog && (isNaN(cu) || cu < new Date(Date.now() - 60e3))) return toast('Elige una fecha y hora futura');
    LS.set('ac_msj_firma', a);
    try { await sb('POST', 'ac_mensajes', [{ id: uid(), titulo: t || 'INIA La Pampa', texto: x + (a ? ' — ' + a : ''), autor: a || null, enviar_en: cu.toISOString(), created_at: new Date().toISOString() }], 'return=minimal'); }
    catch (e) { return toast('No se pudo guardar: ' + e.message); }
    toast(prog ? 'Programado para ' + fHoraMsg(cu.toISOString()) : 'Guardado: sale en los próximos minutos'); vMensajes();
  };
  V().querySelectorAll('[data-mid]').forEach(el => mantener(el, () => {
    const m = lista.find(x => x.id === el.dataset.mid); if (!m) return;
    const ov = document.createElement('div'); ov.className = 'ovl';
    ov.innerHTML = `<div class="card" style="max-width:360px;margin:20vh auto 0"><h2 style="margin-bottom:4px">${esc(m.titulo || 'Mensaje')}</h2><div class="small" style="margin-bottom:10px">${esc(m.texto || '')}</div>
      <button class="btn blk" data-mm="edit">Borrar y escribir otro</button><button class="btn peligro blk" data-mm="del" style="margin-top:8px">Borrar</button><button class="btn sec blk" data-mm="x" style="margin-top:8px">Cancelar</button>
      <div class="tiny" style="margin-top:6px">Borrarlo lo quita de la app. Si ya llegó como notificación a algún teléfono, esa notificación no se puede retirar.</div></div>`;
    document.body.appendChild(ov);
    ov.onclick = async ev => { const b = ev.target.closest('[data-mm]'); if (!b) { if (ev.target === ov) ov.remove(); return; } const k = b.dataset.mm; ov.remove(); if (k === 'x') return;
      try { await sb('DELETE', 'ac_mensajes?id=eq.' + m.id); } catch (e) { return toast('No se pudo borrar: ' + e.message); }
      toast('Mensaje borrado'); await vMensajes();
      if (k === 'edit' && $('#m_x')) { const firma = m.autor ? ' — ' + m.autor : ''; $('#m_t').value = m.titulo || 'INIA La Pampa'; $('#m_x').value = (m.texto || '').endsWith(firma) ? m.texto.slice(0, -firma.length) : (m.texto || ''); $('#m_x').oninput(); $('#m_x').focus(); $('#m_x').scrollIntoView({ block: 'center' }); }
    };
  }));
  V().querySelectorAll('[data-mdel]').forEach(b => b.onclick = async () => { if (!confirm('¿Cancelar este mensaje programado?')) return; try { await sb('DELETE', 'ac_mensajes?id=eq.' + b.dataset.mdel); toast('Cancelado'); } catch (e) { toast(e.message); } vMensajes(); });
}
// Tarjeta en Inicio con los mensajes nuevos (de los últimos 7 días que no se han visto)
async function pintarMensajesInicio() {
  const box = $('#msjBox'); if (!box || !nubeLista()) return;
  try {
    const desde = new Date(Date.now() - 7 * 86400e3).toISOString(), ahora = new Date().toISOString(), leido = LS.get('ac_msj_leido', '');
    const r = await sb('GET', `ac_mensajes?select=id,titulo,texto,enviar_en,enviado_en&enviar_en=gte.${encodeURIComponent(desde)}&enviar_en=lte.${encodeURIComponent(ahora)}&order=enviar_en.desc&limit=3`);
    const nuevos = (r || []).filter(m => !leido || m.enviar_en > leido); if (!nuevos.length || !$('#msjBox')) return;
    box.innerHTML = `<div class="card" style="border:2px solid var(--brand);cursor:pointer" id="msjCard"><div class="row"><h2 class="grow" style="margin:0">📣 ${nuevos.length === 1 ? 'Mensaje nuevo' : nuevos.length + ' mensajes nuevos'}</h2><span class="tiny">ver ›</span></div>${nuevos.map(m => `<div class="small" style="margin-top:6px"><b>${esc(m.titulo || '')}:</b> ${esc(m.texto || '')}<br><span class="tiny">${fHoraMsg(m.enviar_en)}</span></div>`).join('')}</div>`;
    $('#msjCard').onclick = () => ir(vMensajes, 'Mensajes', true);
  } catch (e) { }
}

// =====================================================================
// v13: FICHA DE LA SOLICITUD (pestañas) Y LÍNEA DE TIEMPO
// =====================================================================
const FICHA_TABS = [['res', 'Resumen'], ['sag', 'SAG'], ['clima', 'Agroclima'], ['fis', 'Fisiología y fenología'], ['apl', 'Aplicaciones'], ['lt', 'Línea de tiempo']];
function eventosLote(l) { if (l.cultivo !== 'papa') return []; const ev = CAL.eventos((l.norma || {}).prog || 'lp'); CAL.cruzar(l, ev, DB.apps); return ev; }
function inspeccionesLote(l, A) {
  const cat = l.categoria ? G.catNorma(l.cultivo, l.categoria) : null; if (!cat || cat === 'G' || !A) return [];
  const hoy = hoyStr(), ws = l.cultivo === 'papa' ? [['1ª inspección SAG (emergencia a floración)', /Emergencia/, /Floraci/], ['2ª inspección SAG (floración)', /Floraci/, /Desarrollo de tub/]] : [['Inspección SAG (grano lechoso a pastoso)', /Z75/, /Z85/]];
  return ws.map(([t, a, b]) => ({ t, fa: fechaParaGD(A, l, gdEtapa(l, a)), fb: fechaParaGD(A, l, gdEtapa(l, b)) })).filter(x => x.fa && x.fb).map(x => Object.assign(x, { estado: x.fb.f < hoy ? 'pasó' : x.fa.f <= hoy ? 'ahora' : 'viene' }));
}
function etapasFechas(l, A) { return ((CFG[l.cultivo] || CFG.papa).etapas || []).map((e, i) => ({ i, n: e.n, gd: e.gd, f: i === 0 ? { f: l.fecha_plantacion, est: false } : fechaParaGD(A, l, e.gd) })).filter(e => e.f); }
function estadoApps(l) {
  const hoy = hoyStr(), h7 = M.sumarDias(hoy, 7), ev = eventosLote(l);
  return { ev, hechas: ev.filter(e => e.app), atras: ev.filter(e => !e.app && e.fecha < hoy), prox: ev.filter(e => !e.app && e.fecha >= hoy && e.fecha <= h7), futuras: ev.filter(e => !e.app && e.fecha >= hoy), reg: DB.apps.filter(a => a.lote_id === l.id) };
}
const TIPO_CORTO = { fungicida: 'Fungicida', insecticida: 'Insecticida', herbicida: 'Herbicida', fertilizante: 'Fertilización', foliar: 'Foliar', desecante: 'Desecación' };
function filaEvento(e, i, pre) {
  const hoy = hoyStr(), atras = e.fecha < hoy;
  return `<div class="vent" data-${pre}="${i}" style="cursor:pointer"><span><b>${esc(e.prod)}</b> <span class="tag">${TIPO_CORTO[e.tipo] || e.tipo}</span><br><span class="tiny">${fFechaL(e.fecha)} · ${e.ddp} DDP · ${esc(e.obj)} · ${esc(e.dosis)}</span>${htmlStockEv(e)}</span><span class="tiny">${atras ? `<b>atrasada ${M.difDias(e.fecha, hoy)} d</b>` : e.fecha === hoy ? '<b>hoy</b>' : 'en ' + M.difDias(hoy, e.fecha) + ' d'}<br>Registrar ›</span></div>`;
}
function htmlResumenSol(l, A) {
  const et = A.et, hoy = hoyStr(), papa = l.cultivo === 'papa', dias = M.difDias(l.fecha_plantacion, hoy);
  const ins = inspeccionesLote(l, A), insA = ins.find(x => x.estado !== 'pasó');
  const v = A.ven.lista[0], pp7 = A.pas.slice(-7).reduce((t, d) => t + d.pp, 0), ppF = A.fut.reduce((t, d) => t + d.pp, 0);
  let h = `<div class="card"><h2>Cómo va la solicitud</h2>
    ${et ? `<div class="row" style="align-items:center;gap:10px"><div class="dibEt">${dibujoEtapa(l.cultivo, et.i, 72)}</div><div class="grow"><b style="font-size:17px">${esc(et.actual)}</b><div class="tiny">${dias} días desde ${papa ? 'plantación' : 'siembra'} · ${n0(A.hd ? A.hd.gdAc : 0)} GD</div>${et.siguiente ? `<div class="small">Viene <b>${esc(et.siguiente)}</b>${et.fechaSig ? ` hacia el ${fFechaL(et.fechaSig)}` : ''}</div>` : ''}</div>${Object.keys(A.dec.enfermedades).length ? badge(A.dec.global, A) : ''}</div>` : '<div class="muted">Sin datos de etapa aún.</div>'}`;
  if (papa) {
    const S = estadoApps(l);
    h += `<div class="grid3" style="margin-top:10px"><div class="kpi"><b>${S.reg.length}</b><span>aplicaciones registradas</span></div><div class="kpi"><b style="${S.atras.length ? 'color:var(--bad)' : ''}">${S.atras.length}</b><span>le faltan (calendario)</span></div><div class="kpi"><b>${S.prox.length}</b><span>vienen en 7 días</span></div></div>`;
    const sig = S.futuras[0];
    h += `<div style="margin-top:10px">${htmlProgreso([l])}</div><button class="btn blk noRes" data-revisar="1" style="margin-top:8px">🔍 ¿Qué le falta?</button>`;
    h += `<div class="small" style="margin-top:8px"><b>Próxima aplicación:</b> ${sig ? `${esc(sig.prod)} (${TIPO_CORTO[sig.tipo] || sig.tipo}), ${fFechaL(sig.fecha)}` : 'ninguna en el calendario'}.</div>`;
  }
  h += `<div class="small" style="margin-top:4px"><b>SAG:</b> ${insA ? `${esc(insA.t)}: ${insA.estado === 'ahora' ? '<b>es ahora</b>, hasta el ' + fFechaL(insA.fb.f) : 'desde el ' + fFechaL(insA.fa.f)}${insA.fa.est ? ' (estimado)' : ''}` : ins.length ? 'inspecciones de campo ya pasaron' : 'sin inspección de campo calculada (revisa la categoría)'}.</div>
    <div class="small" style="margin-top:4px"><b>Clima:</b> ${n1(pp7)} mm en los últimos 7 días, ${n1(ppF)} mm pronosticados; ${v ? `próxima ventana para aplicar el ${fFecha(v.ini)} ${fHora(v.ini)}–${pad(+fHora(v.fin).slice(0, 2) + 1)}:00` : '<b>sin ventana para aplicar en 72 h</b>'}.</div>
    ${A.dec.por.length && A.dec.global !== 'NO APLICAR' ? `<div class="small" style="margin-top:4px"><b>Alertas:</b> ${A.dec.por.map(k => ENF[k]).join(', ')}.</div>` : ''}</div>`;
  if (papa) {
    const S = estadoApps(l);
    resumenSol._ev = S.atras.slice(-6).concat(S.prox);
    h += `<div class="card"><div class="row"><h2 class="grow" style="margin:0">Para hacer</h2><button class="btn noRes" data-reglote="1" style="padding:6px 10px">+ Registrar</button></div>${resumenSol._ev.length ? resumenSol._ev.map((e, i) => filaEvento(e, i, 'rs')).join('') : '<div class="okmsg">Nada atrasado ni para los próximos 7 días.</div>'}${S.atras.length > 6 ? `<div class="tiny">Y ${S.atras.length - 6} atrasadas más; míralas en Aplicaciones.</div>` : ''}${S.atras.length ? `<button class="btn sec blk noRes" data-revisar="1" style="margin-top:8px">🔍 Revisar qué se hizo y qué falta…</button>` : ''}<div class="tiny" style="margin-top:4px">Atrasada = el calendario la indicaba y no hay una aplicación registrada que la cubra. <b>Mantén apretada una aplicación para darle visto bueno o quitarla si no se va a aplicar.</b></div></div>`;
  }
  return h;
}
function resumenSol() { }
function htmlBodegaLote(l) {
  const hoy = hoyStr(), bod = DB.prods.filter(p => p.stock != null); if (!bod.length) return `<div class="card"><h2>Bodega en esta solicitud</h2><div class="tiny">Carga el stock en Más → Mis productos.</div></div>`;
  const B = CAL.balance([l], DB.apps, DB.prods, hoy), apps = DB.apps.filter(a => a.lote_id === l.id);
  const filas = B.filas.filter(f => f.estado !== 'fuera' || apps.some(a => CAL.esProducto(a.producto, f.p))).map(f => {
    let aqui = 0; if (f.p) apps.forEach(a => { if (CAL.esProducto(a.producto, f.p) && (!f.p.stock_fecha || String(a.fecha).slice(0, 10) >= f.p.stock_fecha)) { const c = CAL.cantidadApp(a, DB.lotes); if (c) aqui += c; } });
    return Object.assign({}, f, { aqui, quedaTot: f.p ? quedaBodega(f.p) : 0 });
  });
  return `<div class="card"><h2>Bodega en esta solicitud${l.superficie_ha ? ` (${n1(l.superficie_ha)} ha)` : ''}</h2>${!+l.superficie_ha ? '<div class="aviso">Esta solicitud no tiene superficie: no se puede calcular cuánto producto lleva. Edítala y pon las hectáreas.</div>' : ''}
    <table class="tabla izq"><tr><th>Producto</th><th>Aplicado aquí</th><th>Falta aplicar aquí</th><th>Queda en bodega (total)</th></tr>
    ${filas.map(f => `<tr><td class="small"><b>${esc(f.nombre)}</b>${f.n ? `<br><span class="tiny">${f.n} aplic. pendientes</span>` : ''}</td><td class="small">${n1(f.aqui)} ${f.U}</td><td class="small">${n1(f.necesita)} ${f.U}</td><td class="small">${f.p ? `${n1(f.quedaTot)} ${f.U}` : '<b>No hay en bodega</b>'}</td></tr>`).join('')}</table>
    <div class="tiny" style="margin-top:4px">"Falta aplicar aquí" = dosis del calendario × superficie, solo lo que viene desde hoy. Lo aplicado se descuenta del stock total de la temporada.</div></div>`;
}
function htmlLinea(l, A) {
  const hoy = hoyStr(), papa = l.cultivo === 'papa', it = [], f = htmlLinea._f || 'todo';
  etapasFechas(l, A).forEach(e => it.push({ f: e.f.f, g: 'fen', ic: '◆', t: e.i === 0 ? (papa ? 'Plantación' : 'Siembra') : (e.f.f <= hoy ? 'Llega a ' : '') + e.n, s: e.i ? `${n0(e.gd)} GD${e.f.est ? ' · estimado' : ''}` : '' }));
  (DB.visitas || []).filter(v => v.lote_id === l.id).forEach(v => it.push({ f: String(v.fecha).slice(0, 10), g: 'fen', ic: '◎', t: 'Visita a terreno', s: ['Etapa vista: ' + (v.etapa || '—'), v.ajuste_gd ? 'ajuste ' + (v.ajuste_gd > 0 ? '+' : '') + v.ajuste_gd + ' GD' : '', v.notas].filter(Boolean).map(String).join(' · ') }));
  DB.apps.filter(a => a.lote_id === l.id).forEach(a => it.push({ f: String(a.fecha).slice(0, 10), g: a.clase || 'otro', ic: '●', t: 'Aplicado: ' + a.producto, s: [CLASES[a.clase], a.dosis_ha != null ? n1(a.dosis_ha) + ' ' + (a.unidad || '') : '', a.grupo ? 'grupo ' + a.grupo : ''].filter(Boolean).join(' · '), app: a.id }));
  const ev = eventosLote(l); htmlLinea._ev = ev;
  ev.forEach((e, i) => { if (e.app) return; it.push({ f: e.fecha, g: e.tipo, ic: e.fecha < hoy ? '✕' : '○', t: (e.fecha < hoy ? 'Faltó: ' : 'Viene: ') + e.prod, s: `${TIPO_CORTO[e.tipo] || e.tipo} · ${e.dosis}`, ev: i, atr: e.fecha < hoy }); });
  ((l.norma || {}).depu || []).forEach(d => { const n = DEPU_C.reduce((t, [k]) => t + (+d[k] || 0), 0); it.push({ f: d.fecha, g: 'sag', ic: '▲', t: 'Depuración: ' + n + ' plantas eliminadas', s: DEPU_C.filter(([k]) => +d[k]).map(([k, nn]) => nn.split(' (')[0] + ' ' + d[k]).join(' · ') + (d.quien ? ' · ' + d.quien : '') }); });
  inspeccionesLote(l, A).forEach(x => { it.push({ f: x.fa.f, g: 'sag', ic: '▣', t: 'Comienza ' + x.t, s: x.fa.est ? 'estimado' : '' }); it.push({ f: x.fb.f, g: 'sag', ic: '▣', t: 'Termina ' + x.t, s: x.fb.est ? 'estimado' : '' }); });
  const grupo = g => ({ fen: 'fen', sag: 'sag', fungicida: 'fung', insecticida: 'ins', herbicida: 'herb' })[g] || 'otras';
  const fil = it.filter(x => f === 'todo' || grupo(x.g) === f).sort((a, b) => a.f < b.f ? -1 : a.f > b.f ? 1 : 0);
  const iHoy = fil.findIndex(x => x.f > hoy);
  const fila = x => `<div class="lt-i${x.f > hoy ? ' lt-fut' : ''}${x.atr ? ' lt-atr' : ''}" ${x.app ? `data-ltapp="${x.app}"` : x.ev != null ? `data-ltev="${x.ev}"` : ''}><div class="lt-f">${fFecha(x.f)}</div><div class="lt-p">${x.ic}</div><div class="lt-t"><b>${esc(x.t)}</b>${x.s ? `<br><span class="tiny">${esc(x.s)}</span>` : ''}</div>${x.app || x.ev != null ? '<div class="tiny">›</div>' : ''}</div>`;
  const hoyF = `<div class="lt-hoy"><span>HOY ${fFechaL(hoy)}${A.et ? ' · ' + esc(A.et.actual) : ''}</span></div>`;
  const ops = [['todo', 'Todo'], ['fen', 'Fenología'], ['sag', 'SAG']].concat(papa ? [['fung', 'Fungicidas'], ['ins', 'Insecticidas'], ['herb', 'Herbicidas'], ['otras', 'Otras']] : []);
  return `<div class="card" id="ltCard"><h2>Línea de tiempo</h2><div class="row wrap noRes" style="gap:4px;margin-bottom:8px">${ops.map(([k, t]) => `<span class="chipF${f === k ? ' on' : ''}" data-ltf="${k}">${t}</span>`).join('')}</div>
    <div class="lt">${fil.length ? (iHoy < 0 ? fil.map(fila).join('') + hoyF : fil.slice(0, iHoy).map(fila).join('') + hoyF + fil.slice(iHoy).map(fila).join('')) : '<div class="tiny">Nada que mostrar con este filtro.</div>'}</div>
    <div class="tiny" style="margin-top:6px">◆ etapa · ◎ visita · ● aplicado · ○ viene · ✕ faltó (no registrada) · ▣ SAG · ▲ depuración. Toca una aplicación para verla o una pendiente para registrarla; mantén apretada una pendiente para darle visto bueno.</div></div>`;
}
function enlazarFicha(l, A) {
  const tabs = $('#fichaTabs'); if (!tabs) return;
  const mostrar = t => { fichaTab._t = t; tabs.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === t)); V().querySelectorAll('.tabP').forEach(p => p.classList.toggle('vis', p.dataset.t === t)); };
  tabs.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { mostrar(b.dataset.tab); window.scrollTo(0, 0); });
  mostrar(FICHA_TABS.some(([k]) => k === fichaTab._t && V().querySelector(`.tabP[data-t="${k}"]`)) ? fichaTab._t : 'res');
  V().querySelectorAll('[data-rs]').forEach(e => { e.onclick = () => { if (e._largo) { e._largo = false; return; } registrarEvento(l, resumenSol._ev[+e.dataset.rs]); }; mantener(e, () => menuEvento(l, resumenSol._ev[+e.dataset.rs], () => vLote(l.id))); });
  V().querySelectorAll('[data-hechas]').forEach(b => b.onclick = () => darPorHechas(l));
  V().querySelectorAll('[data-revisar]').forEach(b => b.onclick = () => revisarPotrero([l], `${l.nombre}${l.numero_control ? ' · N° ' + l.numero_control : ''}`));
  V().querySelectorAll('[data-reglote]').forEach(b => b.onclick = () => registrarGrupo([l.id], `${l.nombre}${l.numero_control ? ' · N° ' + l.numero_control : ''}`));
  enlazarCiclo();
  enlazarDepuracion(l);
  const enlazarLT = () => {
    const c = $('#ltCard'); if (!c) return;
    c.querySelectorAll('[data-ltf]').forEach(b => b.onclick = () => { htmlLinea._f = b.dataset.ltf; const t = document.createElement('div'); t.innerHTML = htmlLinea(l, A); c.replaceWith(t.firstElementChild); enlazarLT(); });
    c.querySelectorAll('[data-ltapp]').forEach(e => { e.onclick = () => { if (e._largo) { e._largo = false; return; } ir(() => vAppForm(e.dataset.ltapp), 'Editar aplicación', true); }; mantener(e, () => menuApp(e.dataset.ltapp, () => vLote(l.id))); });
    c.querySelectorAll('[data-ltev]').forEach(e => { e.onclick = () => { if (e._largo) { e._largo = false; return; } registrarEvento(l, htmlLinea._ev[+e.dataset.ltev]); }; mantener(e, () => menuEvento(l, htmlLinea._ev[+e.dataset.ltev], () => vLote(l.id))); });
  };
  enlazarLT();
}
function fichaTab() { }
// ---------- Registrar aplicaciones en varias solicitudes a la vez (potrero) o en una ----------
// Sugiere lo atrasado y lo que viene en 3 días según el calendario, y deja agregar una aplicación propia.
function registrarGrupo(ids, titulo) {
  const ls = ids.map(id => DB.lotes.find(l => l.id === id)).filter(Boolean); if (!ls.length) return;
  const hoy = hoyStr(), ay = M.sumarDias(hoy, -1), h3 = M.sumarDias(hoy, 3);
  const sug = {}; // por producto
  ls.forEach(l => estadoApps(l).ev.filter(e => !e.app && e.fecha <= h3 && e.fecha >= M.sumarDias(hoy, -21)).forEach(e => {
    const pre = preEvento(l, e), k = CAL.norm(pre.producto || e.prod), rg = rangoDosis(e, pre);
    const s = sug[k] || (sug[k] = { nombre: pre.producto || e.prod, tipo: e.tipo, dosis: rg.length ? rg[0][0] : pre.dosis_ha, unidad: pre.unidad || 'L/ha', ev: {}, atr: 0, prox: 0 });
    if (!s.ev[l.id]) s.ev[l.id] = e; e.fecha < hoy ? s.atr++ : s.prox++;
  }));
  const S = Object.values(sug).sort((a, b) => b.atr - a.atr || a.nombre.localeCompare(b.nombre));
  const bod = DB.prods.filter(p => p.stock != null).sort((a, b) => a.nombre.localeCompare(b.nombre));
  const ov = document.createElement('div'); ov.className = 'ovl';
  ov.innerHTML = `<div class="card" style="max-width:420px;margin:4vh auto 0;max-height:92vh;overflow:auto"><h2 style="margin-bottom:2px">Registrar aplicación</h2><div class="tiny">${esc(titulo || '')}</div>
    <div class="sub" style="margin-top:8px">Solicitudes</div>${ls.map(l => `<label class="chk" style="display:flex;gap:6px;margin:4px 0"><input type="checkbox" data-rl="${l.id}" checked style="width:auto;margin:0">N° ${esc(l.numero_control || '—')} · ${esc(l.variedad || '')} <span class="tiny">${+l.superficie_ha ? n1(l.superficie_ha) + ' ha' : ''}</span></label>`).join('')}
    <div class="sub" style="margin-top:8px">Fecha</div><div class="row wrap" style="gap:6px"><button class="btn sec chipSel on" data-sf="${hoy}" style="padding:6px 10px">Hoy</button><button class="btn sec chipSel" data-sf="${ay}" style="padding:6px 10px">Ayer</button></div><input type="date" id="rg_f" value="${hoy}" max="${hoy}" style="margin-top:6px">
    <div class="sub" style="margin-top:10px">Sugeridas por el calendario</div>${S.length ? S.map((x, i) => `<div class="vent" style="align-items:center;gap:8px"><label style="display:flex;gap:8px;align-items:center;flex:1"><input type="checkbox" data-rs="${i}" style="width:auto;margin:0"><span><b>${esc(x.nombre)}</b> <span class="tag">${TIPO_CORTO[x.tipo] || x.tipo}</span><br><span class="tiny">${x.atr ? `atrasada en ${Object.keys(x.ev).length} sol.` : `viene en ${Object.keys(x.ev).length} sol.`}</span></span></label><input type="number" inputmode="decimal" step="0.01" data-rd="${i}" value="${x.dosis ?? ''}" style="width:70px"><span class="tiny">${esc(x.unidad)}</span></div>`).join('') : '<div class="tiny">Nada atrasado ni para los próximos 3 días.</div>'}
    <div class="sub" style="margin-top:10px">Agregar otra aplicación</div><div id="rg_extra"></div><button class="btn sec blk" id="rg_mas" style="margin-top:6px">+ Agregar producto</button>
    <label style="margin-top:8px">Notas</label><input id="rg_n" placeholder="Ej.: con Mario, bomba de espalda">
    <button class="btn blk" id="rg_ok" style="margin-top:12px">Registrar</button><button class="btn sec blk" id="rg_x" style="margin-top:8px">Cancelar</button></div>`;
  document.body.appendChild(ov);
  ov.querySelectorAll('[data-sf]').forEach(b => b.onclick = () => { ov.querySelector('#rg_f').value = b.dataset.sf; ov.querySelectorAll('[data-sf]').forEach(x => x.classList.toggle('on', x === b)); });
  const extra = () => { const d = document.createElement('div'); d.className = 'rgX'; d.style.cssText = 'border:1px solid var(--line);border-radius:8px;padding:8px;margin-top:6px';
    d.innerHTML = `<select class="rgP"><option value="">Elegir producto de bodega…</option>${bod.map(p => `<option value="${p.id}">${esc(p.nombre)}${p.grupo ? ' · ' + esc(p.grupo) : ''}</option>`).join('')}<option value="otro">Otro (escribir nombre)</option></select><input class="rgN" placeholder="Nombre del producto" style="display:none;margin-top:6px"><div class="row" style="gap:6px;margin-top:6px;align-items:center"><input type="number" inputmode="decimal" step="0.01" class="rgD" placeholder="Dosis" style="flex:1"><select class="rgU" style="width:auto"><option>L/ha</option><option>kg/ha</option><option>cc/100 L</option><option>g/100 L</option></select><select class="rgT" style="width:auto">${['fungicida', 'insecticida', 'herbicida', 'desecante', 'fertilizante', 'foliar', 'otro'].map(t => `<option value="${t}">${TIPO_CORTO[t] || 'Otro'}</option>`).join('')}</select><button class="btn sec rgQ" style="padding:4px 8px">✕</button></div>`;
    ov.querySelector('#rg_extra').appendChild(d);
    d.querySelector('.rgP').onchange = e => { const v = e.target.value, p = bod.find(x => x.id === v); d.querySelector('.rgN').style.display = v === 'otro' ? '' : 'none'; if (p) { if (p.dosis_ha != null) d.querySelector('.rgD').value = p.dosis_ha; d.querySelector('.rgU').value = /kg/.test(p.unidad || p.stock_unidad || '') ? 'kg/ha' : (p.unidad && /100/.test(p.unidad) ? p.unidad : 'L/ha'); if (p.clase) d.querySelector('.rgT').value = p.clase; } };
    d.querySelector('.rgQ').onclick = () => d.remove(); };
  ov.querySelector('#rg_mas').onclick = extra;
  ov.querySelector('#rg_x').onclick = () => ov.remove();
  ov.querySelector('#rg_ok').onclick = () => {
    const f = ov.querySelector('#rg_f').value; if (!f || f > hoy) return toast('Revisa la fecha');
    const sel = ls.filter(l => ov.querySelector(`[data-rl="${l.id}"]`).checked); if (!sel.length) return toast('Marca al menos una solicitud');
    const notas = ov.querySelector('#rg_n').value.trim(), regs = [];
    S.forEach((x, i) => { if (!ov.querySelector(`[data-rs="${i}"]`).checked) return; const d = numOrNull(ov.querySelector(`[data-rd="${i}"]`).value);
      sel.forEach(l => { const e = x.ev[l.id]; const base = e ? preEvento(l, e) : { producto: x.nombre, clase: x.tipo, unidad: x.unidad }; regs.push(Object.assign({ id: uid(), lote_id: l.id, superficie_ha: +l.superficie_ha || null, created_at: new Date().toISOString() }, base, { fecha: f, dosis_ha: d, notas: ['✓ Registrada' + (sel.length > 1 ? ' por potrero' : '') + (e ? ` (calendario, ${e.ddp} DDP)` : '') + '.', notas].filter(Boolean).join(' ') })); }); });
    let falta = false;
    ov.querySelectorAll('.rgX').forEach(d => { const v = d.querySelector('.rgP').value, p = bod.find(x => x.id === v), nom = p ? p.nombre : d.querySelector('.rgN').value.trim(); if (!v && !nom) return; if (!nom) { falta = true; return; }
      sel.forEach(l => regs.push({ id: uid(), lote_id: l.id, fecha: f, producto: nom, ingrediente: p ? p.ingrediente || '' : '', grupo: p ? p.grupo || '' : '', clase: d.querySelector('.rgT').value, dosis_ha: numOrNull(d.querySelector('.rgD').value), unidad: d.querySelector('.rgU').value, superficie_ha: +l.superficie_ha || null, carencia_dias: p ? p.carencia_dias ?? null : null, notas: ['✓ Agregada a mano' + (sel.length > 1 ? ' por potrero' : '') + '.', notas].filter(Boolean).join(' '), created_at: new Date().toISOString() })); });
    if (falta) return toast('Falta el nombre de un producto');
    if (!regs.length) return toast('Marca una sugerida o agrega un producto');
    regs.forEach(a => guardarRegistro('apps', a)); ov.remove();
    toast(`${regs.length} aplicaci${regs.length > 1 ? 'ones registradas' : 'ón registrada'}`);
    if (ir._act && ir._act.fn) ir._act.fn();
  };
}



// =====================================================================
// AGROCLIMA · página principal de resumen (pestaña de abajo)
// =====================================================================
const DEC_C = { APLICAR: ['#fbe3e0', '#a12a1f', 'Aplicar'], VIGILAR: ['#fdf1cf', '#7a5600', 'Vigilar'], PROTEGIDO: ['#e3eef9', '#1f4e7a', 'Protegido'], 'NO APLICAR': ['#e5f0e0', '#2f5e23', 'Sin riesgo'], 'SOLO CLIMA': ['#eee', '#555', '—'] };
const celDec = d => { const c = DEC_C[d]; return c ? `<td style="text-align:center"><span style="background:${c[0]};color:${c[1]};border-radius:6px;padding:2px 6px;font-weight:600;white-space:nowrap">${c[2]}</span></td>` : '<td style="text-align:center">—</td>'; };
async function vAgroclima() {
  const lotes = DB.lotes.filter(l => l.activo !== false && loteCompleto(l));
  const potDe = l => String(l.nombre || '').split(' · ')[0].trim().toUpperCase(), hoy = hoyStr();
  const porPot = ls => { const g = {}; ls.forEach(l => (g[potDe(l)] = g[potDe(l)] || []).push(l)); Object.values(g).forEach(a => a.sort((x, y) => String(x.numero_control).localeCompare(String(y.numero_control), 'es', { numeric: true }))); return Object.keys(g).sort().map(k => [k, g[k]]); };
  const papa = porPot(lotes.filter(l => l.cultivo === 'papa')), cer = porPot(lotes.filter(l => l.cultivo !== 'papa'));
  if (!lotes.length) { V().innerHTML = '<div class="card vacio">No hay lotes activos con ubicación y fecha de plantación.</div>'; return; }
  const thP = '<tr><th>N° control</th><th style="text-align:left">Variedad</th><th style="text-align:left">Etapa</th><th>GD</th><th>Tizón</th><th>Altern.</th><th>Botritis</th><th style="text-align:left">Para aplicar</th><th style="text-align:left">Última aplicación</th><th style="text-align:left">SAG</th></tr>';
  const thC = '<tr><th>N° control</th><th style="text-align:left">Cultivo · variedad</th><th style="text-align:left">Etapa</th><th>GD</th><th>Riesgo</th><th style="text-align:left">Última aplicación</th><th style="text-align:left">SAG</th></tr>';
  const cuerpo = (G, nc) => G.map(([k, ls]) => `<tr><td colspan="${nc}" style="text-align:left;background:var(--bg2,#f3f4ef);font-weight:700;padding-top:8px">${esc(k)} <span class="tiny" style="font-weight:400">· ${ls.length} sol. · ${n1(ls.reduce((t, l) => t + (+l.superficie_ha || 0), 0))} ha</span></td></tr>${ls.map(l => `<tr data-id="${l.id}" style="cursor:pointer"><td><b>${esc(l.numero_control || '—')}</b></td>${'<td class="tiny">…</td>'.repeat(nc - 1)}</tr>`).join('')}`).join('');
  V().innerHTML = `<div class="card" id="ag_cli"><h2>Clima de la zona hoy</h2><div class="tiny"><span class="spin"></span></div></div>
    <div class="card" id="ag_rie"><h2>Riesgos</h2><div class="tiny"><span class="spin"></span> Calculando todas las solicitudes…</div></div>
    <div class="card" id="ag_afi"><h2>Vuelo de pulgones</h2><div class="tiny"><span class="spin"></span></div></div>
    ${papa.length ? `<div class="card"><h2>Cuadro resumen · Papa</h2><div class="tiny" id="ag_prog"><span class="spin"></span> Calculando…</div><div style="overflow-x:auto;margin-top:6px"><table class="tabla" id="ag_tp"><thead>${thP}</thead><tbody>${cuerpo(papa, 10)}</tbody></table></div><div class="tiny" style="margin-top:6px">Toca una fila para abrir la solicitud. "Para aplicar": atrasadas y las de los próximos 7 días según el calendario.</div></div>` : ''}
    ${cer.length ? `<div class="card"><h2>Cuadro resumen · Cereales</h2><div style="overflow-x:auto;margin-top:6px"><table class="tabla" id="ag_tc"><thead>${thC}</thead><tbody>${cuerpo(cer, 7)}</tbody></table></div></div>` : ''}`;
  V().querySelectorAll('tr[data-id]').forEach(tr => tr.onclick = () => { const l = DB.lotes.find(x => x.id === tr.dataset.id); ir(() => vLote(l.id), l.nombre, true); });
  pintarAfidos('#ag_afi', true);
  const R = { enf: { tizon: {}, alternaria: {}, botritis: {} }, cer: {}, atr: 0, prox: 0, sag: [] };
  let ref = null, n = 0; const tot = lotes.length;
  for (const [, ls] of papa.concat(cer)) for (const l of ls) {
    const tr = V().querySelector(`tr[data-id="${l.id}"]`); if (!tr) return;
    try {
      const c = await climaLote(l, false), A = analizarLote(l, c.h), et = A.et, en = A.dec.enfermedades || {};
      if (!ref && l.cultivo === 'papa') ref = { l, A };
      const ap = DB.apps.filter(a => a.lote_id === l.id).sort((a, b) => String(b.fecha).localeCompare(String(a.fecha))), u = ap[0];
      const ult = u ? `${fFecha(u.fecha)} ${esc(ap.filter(a => String(a.fecha).slice(0, 10) === String(u.fecha).slice(0, 10)).map(a => a.producto).join(', '))}` : '—';
      const ins = inspeccionesLote(l, A).find(x => x.estado !== 'pasó'), sag = ins ? `${ins.estado === 'ahora' ? '<b>Ahora</b> ' : ''}${esc(ins.t.split(' (')[0])}${ins.estado === 'viene' ? ' · ' + fFecha(ins.fa.f) : ''}` : '—';
      if (ins && ins.estado === 'ahora') R.sag.push(l);
      const etq = et ? `<span style="display:inline-flex;align-items:center;gap:3px">${dibujoEtapa(l.cultivo, et.i, 26)}${esc(et.actual)}</span>` : '—';
      let h = `<td><b>${esc(l.numero_control || '—')}</b></td>`;
      if (l.cultivo === 'papa') {
        const E = estadoApps(l); R.atr += E.atras.length; R.prox += E.prox.length;
        ['tizon', 'alternaria', 'botritis'].forEach(k => { const d = en[k] && en[k].decision; if (d) (R.enf[k][d] = R.enf[k][d] || []).push(l); });
        const pa = [E.atras.length ? `<b style="color:var(--bad)">${E.atras.length} atrasada${E.atras.length > 1 ? 's' : ''}</b>` : '', E.prox.length ? `${fFecha(E.prox[0].fecha)} ${esc([...new Set(E.prox.filter(e => e.fecha === E.prox[0].fecha).map(e => String(e.prod).split(/ \(| o /)[0]))].join(', '))}` : ''].filter(Boolean).join('<br>') || '—';
        h += `<td style="text-align:left">${esc(l.variedad || '')}</td><td style="text-align:left">${etq}</td><td>${n0(A.hd ? A.hd.gdAc : 0)}</td>${['tizon', 'alternaria', 'botritis'].map(k => celDec(en[k] && en[k].decision)).join('')}<td style="text-align:left" class="tiny">${pa}</td><td style="text-align:left" class="tiny">${ult}</td><td style="text-align:left" class="tiny">${sag}</td>`;
      } else {
        (R.cer[A.dec.global] = R.cer[A.dec.global] || []).push(l);
        h += `<td style="text-align:left">${CULTIVOS[l.cultivo]}${l.variedad ? ' · ' + esc(l.variedad) : ''}</td><td style="text-align:left">${etq}</td><td>${n0(A.hd ? A.hd.gdAc : 0)}</td>${celDec(A.dec.global)}<td style="text-align:left" class="tiny">${ult}</td><td style="text-align:left" class="tiny">${sag}</td>`;
      }
      tr.innerHTML = h;
    } catch (e) { tr.lastElementChild.textContent = e.message; }
    n++; const pr = $('#ag_prog'); if (pr) pr.innerHTML = n < tot ? `<span class="spin"></span> Calculando ${n} de ${tot}…` : `${tot} solicitudes · clima al ${fFechaL(hoy)}`;
    if (n === 1 || n === tot) pintarAgroCli(ref);
  }
  // riesgos (resumen de todo lo entrelazado)
  const ctl = l => 'N° ' + (l.numero_control || '—');
  const linea = (t, k) => { const o = R.enf[k], a = o.APLICAR || [], v = o.VIGILAR || []; return `<div class="vent"><span><b>${t}</b><br><span class="tiny">${a.length ? 'Aplicar en ' + a.map(ctl).join(', ') : v.length ? 'Vigilar ' + v.length + ' solicitudes' : 'Sin riesgo en papa'}</span></span>${celDec(a.length ? 'APLICAR' : v.length ? 'VIGILAR' : 'NO APLICAR').replace(/<\/?td[^>]*>/g, '')}</div>`; };
  const A0 = ref && ref.A, D = A0 ? A0.pas.slice(-7) : [], F3 = A0 ? A0.fut.slice(0, 4) : [], est = [];
  if (A0) {
    const tope = (CFG.papa && CFG.papa.tope) || 29, cal = F3.filter(d => d.tmax >= tope), hel = A0.fut.slice(0, 8).filter(d => d.tmin <= 1), et7 = D.reduce((t, d) => t + (d.et0 || 0), 0), pp7 = D.reduce((t, d) => t + (d.pp || 0), 0);
    if (cal.length) est.push(`Calor ≥ ${tope} °C: ${cal.map(d => fFecha(d.fecha)).join(', ')}`);
    if (hel.length) est.push(`Helada: ${hel.map(d => `${fFecha(d.fecha)} (${n1(d.tmin)} °C)`).join(', ')}`);
    if (et7 > 0 && pp7 - et7 < -10) est.push(`Falta de agua: ${n0(pp7 - et7)} mm en 7 días (lluvia ${n0(pp7)}, evapotranspiración ${n0(et7)})`);
  }
  const cerA = (R.cer.APLICAR || []).length, cerV = (R.cer.VIGILAR || []).length;
  const rie = $('#ag_rie'); if (rie) rie.innerHTML = `<h2>Riesgos</h2>${papa.length ? linea('Tizón tardío', 'tizon') + linea('Alternaria', 'alternaria') + linea('Botritis', 'botritis') : ''}
    ${cer.length ? `<div class="vent"><span><b>Cereales</b><br><span class="tiny">${cerA ? 'Aplicar en ' + R.cer.APLICAR.map(ctl).join(', ') : cerV ? 'Vigilar ' + cerV + ' solicitudes' : 'Sin riesgo'}</span></span>${celDec(cerA ? 'APLICAR' : cerV ? 'VIGILAR' : 'NO APLICAR').replace(/<\/?td[^>]*>/g, '')}</div>` : ''}
    <div class="vent"><span><b>Estrés del cultivo</b><br><span class="tiny">${est.length ? est.map(esc).join('<br>') : 'Sin calor, helada ni falta de agua'}</span></span>${celDec(est.length ? 'VIGILAR' : 'NO APLICAR').replace(/<\/?td[^>]*>/g, '')}</div>
    ${papa.length ? `<div class="vent"><span><b>Calendario de aplicaciones</b><br><span class="tiny">${R.atr} atrasadas · ${R.prox} en los próximos 7 días</span></span>${celDec(R.atr ? 'VIGILAR' : 'NO APLICAR').replace(/<\/?td[^>]*>/g, '')}</div>` : ''}
    <div class="vent"><span><b>Inspección SAG</b><br><span class="tiny">${R.sag.length ? 'En período ahora: ' + R.sag.map(ctl).join(', ') : 'Ninguna en período ahora'}</span></span></div>`;
}
function pintarAgroCli(ref) {
  const el = $('#ag_cli'); if (!el) return; if (!ref) { el.innerHTML = '<h2>Clima de la zona hoy</h2><div class="tiny">Sin lotes de papa con clima.</div>'; return; }
  const A = ref.A, d = A.hd || {}, ca = condAplicar(A), fut = A.fut.filter(x => x.fecha > hoyStr()).slice(0, 5), vmax = CFG.aplicacion.vientoMax;
  el.innerHTML = `<h2>Clima de la zona hoy</h2><div class="tiny">Según ${esc(String(ref.l.nombre).split(' · ')[0])}.</div>
    <div class="grid3" style="margin-top:8px"><div class="kpi"><b>${n0(d.tmin)}–${n0(d.tmax)} °C</b><span>mín – máx</span></div><div class="kpi"><b>${n1(d.pp || 0)} mm</b><span>lluvia</span></div><div class="kpi"><b>${n0(d.viento || 0)} km/h</b><span>viento máx</span></div></div>
    ${ca ? `<div class="${ca.hay ? 'okmsg' : 'aviso'}" style="margin-top:8px"><b>${ca.hay ? 'Hay condiciones para aplicar' : 'No hay condiciones para aplicar'}</b><br>${esc(ca.txt)}</div>` : ''}
    <div style="overflow-x:auto;margin-top:8px"><table class="tabla"><thead><tr><th>Día</th><th>Mín/Máx</th><th>Lluvia</th><th>Viento</th></tr></thead><tbody>${fut.map(x => `<tr><td>${fFechaL(x.fecha)}</td><td>${n0(x.tmin)}/${n0(x.tmax)} °C</td><td>${n1(x.pp)} mm</td><td>${n0(x.viento)} km/h${x.viento >= vmax ? ' ⚠' : ''}</td></tr>`).join('')}</tbody></table></div>`;
}

// ---------- Copiar y pegar (o reemplazar) aplicaciones entre potreros ----------
const PORTA = { get: () => LS.get('ac_porta', null), set: v => LS.set('ac_porta', v) };
const CAMPOS_APP = ['producto', 'ingrediente', 'grupo', 'clase', 'dosis_ha', 'unidad', 'mojamiento', 'carencia_dias'];
function copiarApps(ls, titulo) {
  const g = {};
  DB.apps.filter(a => ls.some(l => l.id === a.lote_id)).forEach(a => { const f = String(a.fecha).slice(0, 10), k = `${f}|${String(a.producto || '').toLowerCase()}|${a.dosis_ha}`; (g[k] = g[k] || { f, a, n: 0 }).n++; });
  const L = Object.values(g).sort((x, y) => x.f < y.f ? 1 : x.f > y.f ? -1 : String(x.a.producto).localeCompare(String(y.a.producto)));
  if (!L.length) { toast('Este potrero no tiene aplicaciones registradas'); return; }
  const ult = L[0].f, fechas = [...new Set(L.map(x => x.f))];
  const ov = document.createElement('div'); ov.className = 'ovl';
  ov.innerHTML = `<div class="card" style="max-width:420px;margin:4vh auto 0;max-height:92vh;overflow:auto"><h2 style="margin-bottom:2px">Copiar aplicaciones</h2><div class="tiny">${esc(titulo)} · marca las que quieres copiar</div>
    <div class="row wrap" style="gap:6px;margin-top:8px"><button class="btn sec chipSel on" data-cs="ult" style="padding:6px 10px">Última fecha</button><button class="btn sec chipSel" data-cs="todo" style="padding:6px 10px">Todas</button><button class="btn sec chipSel" data-cs="nada" style="padding:6px 10px">Ninguna</button></div>
    ${fechas.map(f => `<div class="sub" style="margin-top:10px">${fFechaL(f)}</div>${L.map((x, i) => x.f !== f ? '' : `<label class="vent" style="align-items:center;gap:8px;cursor:pointer"><input type="checkbox" data-ci="${i}" ${x.f === ult ? 'checked' : ''} style="width:auto;margin:0"><span class="grow"><b>${esc(x.a.producto)}</b> <span class="tag">${TIPO_CORTO[x.a.clase] || x.a.clase || ''}</span><br><span class="tiny">${x.a.dosis_ha != null ? n2(x.a.dosis_ha) + ' ' + esc(x.a.unidad || '') : 'sin dosis'} · en ${x.n} solicitud${x.n > 1 ? 'es' : ''}</span></span></label>`).join('')}`).join('')}
    <button class="btn blk" id="cp_ok" style="margin-top:12px">Copiar</button><button class="btn sec blk" id="cp_x" style="margin-top:8px">Cancelar</button></div>`;
  document.body.appendChild(ov);
  ov.querySelector('#cp_x').onclick = () => ov.remove();
  ov.querySelectorAll('[data-cs]').forEach(b => b.onclick = () => { ov.querySelectorAll('[data-cs]').forEach(x => x.classList.toggle('on', x === b)); ov.querySelectorAll('[data-ci]').forEach(c => c.checked = b.dataset.cs === 'todo' || (b.dataset.cs === 'ult' && L[+c.dataset.ci].f === ult)); });
  ov.querySelector('#cp_ok').onclick = () => {
    const sel = [...ov.querySelectorAll('[data-ci]:checked')].map(c => L[+c.dataset.ci]);
    if (!sel.length) { toast('Marca al menos una aplicación'); return; }
    PORTA.set({ origen: titulo, ts: Date.now(), items: sel.map(x => Object.assign({ fecha: x.f }, Object.fromEntries(CAMPOS_APP.map(k => [k, x.a[k] ?? null])))) });
    ov.remove(); toast(`${sel.length} aplicaci${sel.length > 1 ? 'ones copiadas' : 'ón copiada'}. Toca "Pegar" en otro potrero.`);
    if (ir._act && ir._act.fn) ir._act.fn();
  };
}
function pegarApps(ls, titulo) {
  const P = PORTA.get(); if (!P || !P.items.length) { toast('No hay aplicaciones copiadas'); return; }
  const hoy = hoyStr(), ay = M.sumarDias(hoy, -1), varias = new Set(P.items.map(x => x.fecha)).size > 1;
  const ov = document.createElement('div'); ov.className = 'ovl';
  ov.innerHTML = `<div class="card" style="max-width:420px;margin:4vh auto 0;max-height:92vh;overflow:auto"><h2 style="margin-bottom:2px">Pegar aplicaciones</h2><div class="tiny">Copiadas de ${esc(P.origen)} → ${esc(titulo)}</div>
    <div class="sub" style="margin-top:8px">Solicitudes</div>${ls.map(l => `<label class="chk" style="display:flex;gap:6px;margin:4px 0"><input type="checkbox" data-pl="${l.id}" checked style="width:auto;margin:0">N° ${esc(l.numero_control || '—')} · ${esc(l.variedad || '')} <span class="tiny">${+l.superficie_ha ? n1(l.superficie_ha) + ' ha' : ''}</span></label>`).join('')}
    <div class="sub" style="margin-top:8px">Fecha</div><div class="row wrap" style="gap:6px"><button class="btn sec chipSel on" data-pf="hoy" style="padding:6px 10px">Hoy</button><button class="btn sec chipSel" data-pf="ay" style="padding:6px 10px">Ayer</button><button class="btn sec chipSel" data-pf="orig" style="padding:6px 10px">${varias ? 'Fechas originales' : 'Misma fecha (' + fFecha(P.items[0].fecha) + ')'}</button></div><input type="date" id="pg_f" value="${hoy}" max="${hoy}" style="margin-top:6px">
    <div class="sub" style="margin-top:10px">Productos</div>${P.items.map((x, i) => `<div class="vent" style="align-items:center;gap:8px"><label style="display:flex;gap:8px;align-items:center;flex:1"><input type="checkbox" data-pi="${i}" checked style="width:auto;margin:0"><span><b>${esc(x.producto)}</b><br><span class="tiny">${fFecha(x.fecha)} · ${TIPO_CORTO[x.clase] || x.clase || ''}</span></span></label><input type="number" step="any" inputmode="decimal" data-pd="${i}" value="${x.dosis_ha ?? ''}" style="width:74px;margin:0"><span class="tiny">${esc(x.unidad || '')}</span></div>`).join('')}
    <div class="sub" style="margin-top:10px">Si ya hay aplicaciones ese día</div>
    <label class="chk" style="display:flex;gap:6px;margin:4px 0"><input type="radio" name="pg_m" value="sumar" checked style="width:auto;margin:0">Agregar (dejar las que ya están)</label>
    <label class="chk" style="display:flex;gap:6px;margin:4px 0"><input type="radio" name="pg_m" value="reemp" style="width:auto;margin:0">Reemplazar (borrar las de ese día y poner estas)</label>
    <div class="tiny" id="pg_info"></div>
    <button class="btn blk" id="pg_ok" style="margin-top:12px">Pegar</button><button class="btn sec blk" id="pg_x" style="margin-top:8px">Cancelar</button></div>`;
  document.body.appendChild(ov);
  let modoF = 'hoy';
  const fechaDe = x => modoF === 'orig' ? x.fecha : ov.querySelector('#pg_f').value || hoy;
  const info = () => { const sel = [...ov.querySelectorAll('[data-pl]:checked')].map(c => c.dataset.pl), fs = new Set([...ov.querySelectorAll('[data-pi]:checked')].map(c => fechaDe(P.items[+c.dataset.pi]))), ya = DB.apps.filter(a => sel.includes(a.lote_id) && fs.has(String(a.fecha).slice(0, 10)));
    ov.querySelector('#pg_info').innerHTML = ya.length ? `Esas solicitudes ya tienen ${ya.length} aplicaci${ya.length > 1 ? 'ones' : 'ón'} ese día: ${esc([...new Set(ya.map(a => a.producto))].join(', '))}.` : 'Esas solicitudes no tienen aplicaciones ese día.'; };
  ov.querySelectorAll('[data-pf]').forEach(b => b.onclick = () => { ov.querySelectorAll('[data-pf]').forEach(x => x.classList.toggle('on', x === b)); modoF = b.dataset.pf; const i = ov.querySelector('#pg_f'); i.style.display = modoF === 'orig' ? 'none' : ''; if (modoF !== 'orig') i.value = modoF === 'ay' ? ay : hoy; info(); });
  ov.querySelector('#pg_f').onchange = () => { modoF = 'otra'; ov.querySelectorAll('[data-pf]').forEach(x => x.classList.remove('on')); info(); };
  ov.querySelectorAll('[data-pl],[data-pi]').forEach(c => c.onchange = info); info();
  ov.querySelector('#pg_x').onclick = () => ov.remove();
  ov.querySelector('#pg_ok').onclick = () => {
    const sel = ls.filter(l => ov.querySelector(`[data-pl="${l.id}"]`).checked), its = P.items.map((x, i) => ({ x, i })).filter(({ i }) => ov.querySelector(`[data-pi="${i}"]`).checked);
    if (!sel.length || !its.length) { toast('Marca al menos una solicitud y un producto'); return; }
    const reemp = ov.querySelector('[name="pg_m"]:checked').value === 'reemp', fs = new Set(its.map(({ x }) => fechaDe(x)));
    if ([...fs].some(f => f > hoy)) { toast('La fecha no puede ser futura'); return; }
    const borrar = reemp ? DB.apps.filter(a => sel.some(l => l.id === a.lote_id) && fs.has(String(a.fecha).slice(0, 10))) : [];
    if (borrar.length && !confirm(`Se borrarán ${borrar.length} aplicaciones de esas fechas y se pondrán las copiadas. ¿Seguir?`)) return;
    borrar.forEach(a => borrarRegistro('apps', a.id));
    let n = 0;
    sel.forEach(l => its.forEach(({ x, i }) => { const d = numOrNull(ov.querySelector(`[data-pd="${i}"]`).value); guardarRegistro('apps', Object.assign({ id: uid(), lote_id: l.id, superficie_ha: +l.superficie_ha || null, created_at: new Date().toISOString() }, Object.fromEntries(CAMPOS_APP.map(k => [k, x[k]])), { fecha: fechaDe(x), dosis_ha: d, notas: `✓ Copiada de ${P.origen}.` })); n++; }));
    ov.remove(); toast(`${n} aplicaci${n > 1 ? 'ones pegadas' : 'ón pegada'}${borrar.length ? ` (${borrar.length} reemplazadas)` : ''}`);
    if (ir._act && ir._act.fn) ir._act.fn();
  };
}

// ---------- Aplicado en el ciclo del cultivo (por solicitud) ----------
function htmlCiclo(l, A) {
  const hoy = hoyStr(), papa = l.cultivo === 'papa', et = etapasFechas(l, A);
  const apps = DB.apps.filter(a => a.lote_id === l.id).map(a => Object.assign({}, a, { f: String(a.fecha).slice(0, 10) })).sort((a, b) => a.f < b.f ? -1 : 1);
  const ev = eventosLote(l).filter(e => !e.app && e.fecha >= hoy);
  const fin = [et.length ? et[et.length - 1].f.f : hoy, hoy, ...ev.map(e => e.fecha), ...apps.map(a => a.f)].sort().pop();
  const D = Math.max(30, M.difDias(l.fecha_plantacion, fin) + 5), W = 340, x0 = 74, x = f => x0 + (W - x0 - 6) * Math.max(0, Math.min(1, M.difDias(l.fecha_plantacion, f) / D));
  const filas = [['fungicida', 'Fungicidas'], ['insecticida', 'Insecticidas'], ['herbicida', 'Herbicidas'], ['otro', 'Otras']];
  const filaDe = c => filas.findIndex(([k]) => k === c) >= 0 ? filas.findIndex(([k]) => k === c) : 3, y = i => 46 + i * 20, H = y(filas.length) + 6;
  let svg = `<svg viewBox="0 0 ${W} ${H}" class="graf" role="img" aria-label="Aplicaciones en el ciclo del cultivo"><style>.ct{font:9px system-ui;fill:var(--ink2)}.cl{font:10px system-ui;fill:var(--ink)}</style>`;
  et.forEach((e, i) => { const xa = x(e.f.f), xb = i + 1 < et.length ? x(et[i + 1].f.f) : W - 6; if (xb <= xa) return; svg += `<rect x="${xa}" y="14" width="${xb - xa}" height="${H - 20}" fill="${i % 2 ? '#e9ebe4' : '#f6f7f2'}"/>${xb - xa > 18 ? `<text class="ct" x="${xa + 2}" y="${24 + (i % 2) * 10}">${esc(e.n.split(' (')[0].replace('Inicio de ', 'Ini. ').replace('Desarrollo de ', 'Des. ').replace('Plantación', 'Plant.').slice(0, Math.max(3, Math.floor((xb - xa) / 4.6))))}</text>` : ''}`; });
  filas.forEach(([k, t], i) => svg += `<text class="cl" x="2" y="${y(i) + 3}">${t}</text><line x1="${x0}" x2="${W - 6}" y1="${y(i)}" y2="${y(i)}" stroke="#c9ccc2" stroke-dasharray="2 3"/>`);
  apps.forEach(a => { const i = filaDe(a.clase); svg += `<circle cx="${x(a.f)}" cy="${y(i)}" r="4.2" fill="var(--ink)"><title>${esc(a.producto)} · ${fFechaL(a.f)}</title></circle>`; });
  ev.forEach(e => { const i = filaDe(['fungicida', 'insecticida', 'herbicida'].includes(e.tipo) ? e.tipo : 'otro'); svg += `<circle cx="${x(e.fecha)}" cy="${y(i)}" r="3.6" fill="none" stroke="var(--ink)" stroke-width="1.2"><title>Viene: ${esc(e.prod)} · ${fFechaL(e.fecha)}</title></circle>`; });
  svg += `<line x1="${x(hoy)}" x2="${x(hoy)}" y1="14" y2="${H - 4}" stroke="var(--bad)" stroke-width="1.5"/><text class="ct" x="${x(hoy) + 2}" y="${H - 6}" style="fill:var(--bad)">hoy</text></svg>`;
  // por etapa
  const tramo = a => { let k = 0; et.forEach((e, i) => { if (a.f >= e.f.f) k = i; }); return k; };
  const grupos = {}; apps.forEach(a => (grupos[tramo(a)] = grupos[tramo(a)] || []).push(a));
  const cant = a => { const q = CAL.cantidadApp(a, DB.lotes); return q != null ? ` · ${n1(q)} ${CAL.unidadBase(a.unidad || 'L/ha')}` : ''; };
  let lista = et.map((e, i) => { const g = grupos[i] || [], hasta = i + 1 < et.length ? et[i + 1].f.f : null; if (!g.length && e.f.f > hoy) return ''; return `<div style="margin-top:8px"><b class="small">${esc(e.n)}</b> <span class="tiny">${fFechaL(e.f.f)}${hasta ? ' al ' + fFechaL(hasta) : ''}${e.f.est || (hasta && hasta > hoy) ? ' (estimado)' : ''}</span>${g.length ? g.map(a => `<div class="vent" data-capp="${a.id}" style="cursor:pointer;padding:5px 0"><span class="small">● ${fFecha(a.f)} · ${M.difDias(l.fecha_plantacion, a.f)} DDP · <b>${esc(a.producto || '')}</b>${a.grupo ? ` <span class="tag">${esc(a.grupo)}</span>` : ''}<br><span class="tiny">${CLASES[a.clase] || ''}${a.dosis_ha != null ? ' · ' + n1(a.dosis_ha) + ' ' + esc(a.unidad || '') : a.dosis ? ' · ' + esc(a.dosis) : ''}${cant(a)}${a.notas && /Visto bueno/.test(a.notas) ? ' · ✓ visto bueno' : ''}</span></span><span class="tiny">›</span></div>`).join('') : '<div class="tiny">Nada aplicado en esta etapa.</div>'}</div>`; }).join('');
  // rotación de grupos y totales
  const seq = k => apps.filter(a => a.clase === k && a.grupo).map(a => a.grupo);
  const rot = (k, t) => { const g = seq(k); if (!g.length) return ''; const rep = g.some((x, i) => i && x === g[i - 1]); return `<div class="small" style="margin-top:4px"><b>${t}:</b> ${g.map(esc).join(' → ')}${rep ? ' <b>▲ repite el mismo grupo seguido</b>' : ''}</div>`; };
  const tot = {}; apps.forEach(a => { const q = CAL.cantidadApp(a, DB.lotes); if (q == null) return; const k = a.producto + '|' + CAL.unidadBase(a.unidad || 'L/ha'); tot[k] = (tot[k] || 0) + q; });
  const nT = k => apps.filter(a => a.clase === k).length;
  return `<div class="card" id="cicloCard"><h2>Aplicado (${apps.length})</h2>${lista || '<div class="tiny">Sin aplicaciones registradas.</div>'}${apps.length ? '<div class="tiny" style="margin-top:6px">Mantén apretada una aplicación para corregir la fecha o la dosis, o borrarla.</div>' : ''}</div>`;
}
function enlazarCiclo() { V().querySelectorAll('[data-capp]').forEach(e => { e.onclick = () => { if (e._largo) { e._largo = false; return; } ir(() => vAppForm(e.dataset.capp), 'Editar aplicación', true); }; mantener(e, () => { const lid = (DB.apps.find(x => x.id === e.dataset.capp) || {}).lote_id; menuApp(e.dataset.capp, () => vLote(lid)); }); }); }

// ---------- Depuración (roguing) para el SAG: se guarda dentro de la solicitud (norma.depu) ----------
const DEPU_C = [['fueraTipo', 'Fuera de tipo y otras variedades'], ['virosisGrave', 'Virosis grave'], ['virosisLeve', 'Virosis leve'], ['pieNegro', 'Pie negro (Pectobacterium)']];
function poblacionLote(l) { const dh = +l.distancia_hileras_m || 0.75, sup = +l.superficie_ha || 0; return sup ? Math.round(sup * 10000 / (dh * 0.30)) : null; }
function tolDepu(l) { const cat = G.catNorma('papa', l.categoria); const i = G.NORMA_PAPA.categorias.indexOf(cat); if (i < 0) return null; const c = G.NORMA_PAPA.campo; return { cat, fueraTipo: c.fueraTipo[i], virosisGrave: c.virosisGrave[i], virosisLeve: c.virosisLeve[i], totalVirosis: c.totalVirosis[i], pieNegro: c.pieNegro[i] }; }
function pctDepu(d) { const b = +d.plantas || 0, o = {}; DEPU_C.forEach(([k]) => o[k] = b ? (+d[k] || 0) / b * 100 : null); o.totalVirosis = b ? ((+d.virosisGrave || 0) + (+d.virosisLeve || 0)) / b * 100 : null; return o; }
const pctTxt = x => x == null ? '—' : (x < 0.01 && x > 0 ? '<0,01' : n2(x)) + ' %';
function n2(x) { return (Math.round(x * 100) / 100).toLocaleString('es-CL', { maximumFractionDigits: 2 }); }
function htmlDepuracion(l, A) {
  if (l.cultivo !== 'papa') return '';
  const T = tolDepu(l), ds = ((l.norma || {}).depu || []).slice().sort((a, b) => a.fecha < b.fecha ? 1 : -1), hoy = hoyStr();
  let h = `<div class="card" id="depCard"><div class="row"><h2 class="grow" style="margin:0">Depuración</h2><button class="btn noRes" id="depN">+ Pasada</button></div>`;
  if (!T) return h + `<div class="aviso" style="margin-top:8px">La categoría "${esc(l.categoria || 'sin categoría')}" no tiene tolerancias de campo en la norma (G0/G1 o sin categoría). Igual puedes anotar las pasadas.</div>${ds.length ? htmlDepuLista(l, ds, null) : ''}</div>`;
  const ins = inspeccionesLote(l, A).find(x => x.estado !== 'pasó'), ult = ds[0];
  if (ins) {
    const dIns = M.difDias(hoy, ins.fa.f), dUlt = ult ? M.difDias(ult.fecha, hoy) : null;
    const msg = ins.estado === 'ahora' ? (dUlt == null || dUlt > 7 ? `La ${esc(ins.t)} <b>es ahora</b> y ${ult ? `la última depuración fue hace ${dUlt} días` : 'no hay depuraciones anotadas'}: conviene pasar antes de que llegue el inspector.` : `La ${esc(ins.t)} es ahora; última depuración hace ${dUlt} días.`) : `Próxima: ${esc(ins.t)} desde el ${fFechaL(ins.fa.f)}${ins.fa.est ? ' (estimado)' : ''}, en ${dIns} días. Haz una pasada en los 7 días antes.`;
    h += `<div class="${ins.estado === 'ahora' && (dUlt == null || dUlt > 7) ? 'aviso' : 'small'}" style="margin-top:8px">${msg}</div>`;
  }
  h += `<h3>Tolerancia de la norma para ${esc(T.cat)} (Cuadro 2, % de plantas)</h3><table class="tabla izq"><tr><th>Causa</th><th>Tolerancia</th><th>Última pasada</th><th>Temporada</th></tr>`;
  const tot = { plantas: 0 }; DEPU_C.forEach(([k]) => tot[k] = 0);
  ds.forEach(d => DEPU_C.forEach(([k]) => tot[k] += +d[k] || 0));
  const pU = ult ? pctDepu(ult) : null, base = ult ? +ult.plantas : poblacionLote(l), pT = base ? pctDepu(Object.assign({}, tot, { plantas: base })) : null;
  DEPU_C.concat([['totalVirosis', 'Total virosis']]).forEach(([k, n]) => {
    const u = pU ? pU[k] : null, sup = u != null && u > T[k];
    h += `<tr><td class="small">${n}</td><td class="small">${n2(T[k])} %</td><td class="small">${sup ? '<b>' : ''}${pctTxt(u)}${sup ? ' ▲</b>' : ''}</td><td class="small">${pctTxt(pT ? pT[k] : null)}</td></tr>`;
  });
  h += `</table>`;
  if (pU && T.fueraTipo === 0 && +ult.fueraTipo > 0) h += `<div class="small" style="margin-top:6px"><b>Fuera de tipo tiene tolerancia 0 en ${esc(T.cat)}:</b> el inspector no puede encontrar ninguna planta de otra variedad. Las ${ult.fueraTipo} que sacaste están bien eliminadas; vuelve a recorrer antes de la inspección.</div>`;
  if (pU && Object.keys(pU).some(k => k !== 'fueraTipo' && pU[k] != null && T[k] != null && pU[k] > T[k])) h += `<div class="aviso" style="margin-top:6px">▲ Lo eliminado en la última pasada supera la tolerancia de la inspección. No es un rechazo (lo que cuenta es lo que encuentre el inspector), pero indica mucha presión: repasa el lote antes de la inspección y revisa el origen de la semilla.</div>`;
  h += htmlDepuLista(l, ds, T);
  h += porque('', fundLista([['La tolerancia del Cuadro 2 se aplica a las plantas que encuentra el inspector en el semillero. Las plantas que sacas antes (con sus tubérculos) no se cuentan, por eso se depura antes de cada inspección.', 'normaPapa'], ['El porcentaje de cada pasada es plantas eliminadas ÷ plantas revisadas. Si no contaste, la app usa la población estimada del lote: superficie × 10.000 ÷ (distancia entre hileras × 0,30 m sobre la hilera).', 'normaPapa'], ['"Temporada" suma todas las pasadas sobre la población del lote: muestra la presión total del semillero.', 'normaPapa']]));
  return h + '</div>';
}
function htmlDepuLista(l, ds, T) {
  if (!ds.length) return '<div class="tiny" style="margin-top:8px">Sin pasadas anotadas.</div>';
  return `<h3>Pasadas (${ds.length})</h3>` + ds.map(d => { const p = pctDepu(d); return `<div class="vent" data-dep="${d.id}" style="cursor:pointer"><span><b>${fFechaL(d.fecha)}</b>${d.quien ? ' · ' + esc(d.quien) : ''}<br><span class="tiny">${DEPU_C.map(([k, n]) => `${n.split(' (')[0].replace('Fuera de tipo y otras variedades', 'Fuera de tipo')}: ${+d[k] || 0}`).join(' · ')} · ${d.plantas ? 'sobre ' + Number(d.plantas).toLocaleString('es-CL') + ' plantas' : ''}</span>${d.notas ? `<br><span class="small">${esc(d.notas)}</span>` : ''}</span><span class="tiny">${T && p.totalVirosis != null ? 'virosis ' + pctTxt(p.totalVirosis) : ''} ›</span></div>`; }).join('');
}
function enlazarDepuracion(l) {
  const c = $('#depCard'); if (!c) return;
  $('#depN').onclick = () => ir(() => vDepuracion(l.id, null), 'Depuración', true);
  c.querySelectorAll('[data-dep]').forEach(e => e.onclick = () => ir(() => vDepuracion(l.id, e.dataset.dep), 'Depuración', true));
}
function vDepuracion(loteId, depId) {
  const l = DB.lotes.find(x => x.id === loteId); if (!l) return;
  const ds = (l.norma || {}).depu || [], d = depId ? clon(ds.find(x => x.id === depId)) : { id: uid(), fecha: hoyStr(), plantas: poblacionLote(l), quien: '', notas: '' };
  const T = tolDepu(l);
  V().innerHTML = `<div class="card"><div class="small muted">${esc(l.nombre)}${l.numero_control ? ' · N° ' + esc(l.numero_control) : ''}${T ? ' · ' + T.cat : ''}</div>
    <div class="grid2"><div><label>Fecha</label><input type="date" id="d_f" value="${esc(d.fecha)}"></div><div><label>Quién depuró</label><input id="d_q" value="${esc(d.quien || '')}"></div></div>
    <label>Plantas revisadas</label><input type="number" id="d_pl" value="${esc(d.plantas ?? '')}">
    <div class="tiny">${poblacionLote(l) ? `Población estimada del lote: ${poblacionLote(l).toLocaleString('es-CL')} plantas (${n1(l.superficie_ha)} ha). Cámbialo si revisaste solo una parte.` : 'El lote no tiene superficie: escribe cuántas plantas revisaste.'}</div>
    <div class="sub">Plantas eliminadas</div>
    <div class="grid2">${DEPU_C.map(([k, n]) => `<div><label>${n}${T ? ` <span class="tiny">(tol. ${n2(T[k])} %)</span>` : ''}</label><input type="number" min="0" id="d_${k}" value="${esc(d[k] ?? '')}"></div>`).join('')}</div>
    <div id="d_calc" class="small" style="margin-top:8px"></div>
    <label>Notas (sector, síntomas, qué variedad apareció)</label><textarea id="d_n" rows="2">${esc(d.notas || '')}</textarea>
    <div class="row" style="margin-top:10px;gap:6px"><button class="btn grow" id="d_g">Guardar</button>${depId ? '<button class="btn peligro" id="d_b">Borrar</button>' : ''}</div></div>`;
  const leer = () => { const o = Object.assign({}, d, { fecha: $('#d_f').value, quien: $('#d_q').value.trim(), plantas: numOrNull($('#d_pl').value), notas: $('#d_n').value.trim() }); DEPU_C.forEach(([k]) => o[k] = numOrNull($('#d_' + k).value) || 0); return o; };
  const calc = () => { const o = leer(), p = pctDepu(o); $('#d_calc').innerHTML = o.plantas ? DEPU_C.concat([['totalVirosis', 'Total virosis']]).map(([k, n]) => { const sup = T && p[k] > T[k]; return `${n}: ${sup ? '<b>' : ''}${pctTxt(p[k])}${sup ? ' ▲ sobre la tolerancia</b>' : ''}`; }).join('<br>') : 'Escribe las plantas revisadas para calcular el porcentaje.'; };
  V().querySelectorAll('input').forEach(i => i.oninput = calc); calc();
  const guardarDep = fn => { const lo = clon(DB.lotes.find(x => x.id === loteId)); lo.norma = Object.assign({ chk: {} }, lo.norma || {}); lo.norma.depu = fn((lo.norma.depu || []).filter(x => x.id !== d.id)); lo.updated_at = new Date().toISOString(); guardarRegistro('lotes', lo); };
  $('#d_g').onclick = () => { const o = leer(); if (!o.fecha) return toast('Falta la fecha'); guardarDep(a => a.concat([o])); toast('Depuración guardada'); fichaTab._t = 'sag'; $('#btnAtras').click(); };
  if ($('#d_b')) $('#d_b').onclick = () => { if (!confirm('¿Borrar esta pasada de depuración?')) return; guardarDep(a => a); toast('Borrada'); fichaTab._t = 'sag'; $('#btnAtras').click(); };
}


// ---------- Bodega (stock) contra el calendario ----------
function quedaBodega(p) { return +p.stock - CAL.usado(p, DB.apps, DB.lotes).q; }
const BODEGA_EST = { sin: 'No hay en bodega', falta: 'No alcanza', alcanza: 'Alcanza', fuera: 'No se usa en lo que queda' };
function htmlStockEv(e) {
  if (!DB.prods.some(p => p.stock != null)) return '';
  const cs = CAL.componentes(e, DB.prods);
  if (!['fungicida', 'insecticida', 'herbicida', 'desecante'].includes(e.tipo) && !cs.some(c => c.p)) return '';
  return `<br><span class="tiny">${cs.map(c => c.p ? `Bodega: ${esc(c.p.nombre)}, quedan ${n1(quedaBodega(c.p))} ${esc(CAL.unidadBase(c.p.stock_unidad || c.p.unidad))}` : `<b>No está en bodega: ${esc(c.nombre)}</b>`).join(' · ')}</span>`;
}
function htmlBodega() {
  const hay = DB.prods.filter(p => p.stock != null), S = G.STOCK_LP;
  let h = `<div class="card" id="bodCard"><h2>Bodega y calendario La Pampa</h2>
    <div class="row noRes" style="flex-wrap:wrap;gap:6px;margin:6px 0"><button class="btn sec" id="bod_lp">Cargar el stock que llegó (${fFechaL(S.fecha)}, ${S.items.length} productos)</button><button class="btn sec" id="bod_x">Importar planilla de stock (Excel)</button><input type="file" id="bod_f" accept=".xlsx,.csv" style="display:none"></div>
    <div class="tiny noRes">La planilla necesita las columnas Producto y Cantidad (y si las tiene: Unidad, Ingrediente activo, Categoría, Empresa, Alternativa), como QUIMICOS_PAPA. Si el producto ya existe, se actualiza su cantidad.</div><div id="bod_msg"></div>`;
  if (!hay.length) return h + '<div class="vacio">Todavía no hay productos con stock. Carga el que llegó y la app te dice si alcanza para lo que falta del calendario.</div></div>';
  const B = CAL.balance(DB.lotes, DB.apps, DB.prods, hoyStr()), q = (x, U) => `${n1(x)} ${U}`;
  const usados = B.filas.filter(f => f.estado !== 'fuera'), fuera = B.filas.filter(f => f.estado === 'fuera');
  const nFalta = B.filas.filter(f => f.estado === 'sin' || f.estado === 'falta').length;
  h += `<div class="grid3" style="margin-top:8px"><div class="kpi"><b>${hay.length}</b><span>productos en bodega</span></div><div class="kpi"><b>${B.nPapa}</b><span>lotes de papa (${n1(B.ha)} ha)</span></div><div class="kpi"><b style="${nFalta ? 'color:var(--bad)' : ''}">${nFalta}</b><span>faltan o no alcanzan</span></div></div>
    <h3>Lo que falta aplicar del calendario, desde hoy hasta el final</h3>
    <table class="tabla izq"><tr><th>Producto</th><th>En bodega</th><th>Usado</th><th>Queda</th><th>Necesita</th><th>Estado</th></tr>
    ${usados.map(f => `<tr><td class="small"><b>${esc(f.nombre)}</b>${f.unidadCal ? ' *' : ''}<br><span class="tiny">${f.n} aplic. en ${f.nLotes} lote${f.nLotes === 1 ? '' : 's'} · desde ${fFecha(f.desde)}</span></td><td class="small">${f.p ? q(f.stock, f.U) : '—'}</td><td class="small">${f.p ? q(f.usado, f.U) : '—'}</td><td class="small">${f.p ? q(f.queda, f.U) : '—'}</td><td class="small">${q(f.necesita, f.U)}${f.sinDosis ? ` <span class="tiny">(+${f.sinDosis} sin dosis)</span>` : ''}</td><td class="small"><b>${f.estado === 'falta' ? `Faltan ${q(f.falta, f.U)}` : BODEGA_EST[f.estado]}</b></td></tr>`).join('')}</table>
    ${usados.some(f => f.unidadCal) ? `<div class="tiny" style="margin-top:4px">* El calendario indica la dosis en ${usados.filter(f => f.unidadCal).map(f => `${esc(f.nombre)}: ${f.unidadCal}/ha, y en bodega está en ${f.U}`).join('; ')}. Se calculó igual (1 a 1); revisa la dosis de la etiqueta y corrígela en el producto.</div>` : ''}
    ${fuera.length ? `<div class="small" style="margin-top:8px"><b>En bodega, pero no aparecen en lo que queda del calendario:</b> ${fuera.map(f => `${esc(f.nombre)} (${q(f.queda, f.U)})`).join(', ')}.</div>` : ''}
    ${B.sinSup.length ? `<div class="aviso">${B.sinSup.length} lote${B.sinSup.length > 1 ? 's' : ''} de papa sin superficie: no entran en la cuenta (${B.sinSup.slice(0, 4).map(l => esc(l.nombre)).join(', ')}${B.sinSup.length > 4 ? '…' : ''}).</div>` : ''}
    ${usados.some(f => f.usosSinDato) ? '<div class="tiny">Hay aplicaciones registradas sin dosis o sin superficie: no se pudieron descontar de la bodega.</div>' : ''}
    ${porque('', fundLista([['Lo necesario se calcula con las aplicaciones del calendario de cada lote (por defecto, calendario La Pampa) que todavía no están registradas, desde hoy hasta el final: dosis del calendario por hectárea × superficie del lote. Las atrasadas no se cuentan: si se van a hacer igual, regístralas o súmalas.', 'calendarioLP'], ['Lo usado se descuenta con las aplicaciones registradas desde la fecha de llegada, con la dosis y la superficie de cada registro.', 'bodegaLP'], ['Cuando el calendario da alternativas (Bravo o mancozeb), se cuenta la primera que hay en bodega. Si el mismo producto aparece dos veces con 2 días o menos de diferencia en un lote (metribuzina a los 30 y 31 DDP), se cuenta una sola vez porque son alternativas.', 'calendarioLP'], ['Las dosis deben salir de la etiqueta vigente autorizada por el SAG; las del calendario son su recomendación.', 'calendarioLP']]))}`;
  return h + '</div>';
}
function htmlBodegaHoy() {
  if (!DB.prods.some(p => p.stock != null)) return `<div class="card"><h2>Bodega</h2><div class="tiny">Carga el stock en Más → Mis productos y aquí verás si falta algo para las próximas 2 semanas.</div></div>`;
  const hoy = hoyStr(), B = CAL.balance(DB.lotes, DB.apps, DB.prods, hoy, M.sumarDias(hoy, 14));
  const f = B.filas.filter(x => (x.estado === 'sin' || x.estado === 'falta') && x.n);
  return `<div class="card"><h2>Bodega para las próximas 2 semanas</h2>${f.length ? f.map(x => `<div class="small" style="margin-top:4px"><b>${esc(x.nombre)}</b>: ${x.estado === 'sin' ? 'no hay en bodega' : `quedan ${n1(x.queda)} ${x.U}`}; se necesitan ${n1(x.necesita)} ${x.U} desde el ${fFecha(x.desde)} (${x.n} aplic.).</div>`).join('') : '<div class="okmsg">Lo que hay en bodega alcanza para lo que viene en 2 semanas.</div>'}</div>`;
}
function dosisCalendario(p) {
  const tmp = Object.assign({}, p, { stock: p.stock ?? 0 });
  for (const e of CAL.eventos('lp')) { const c = CAL.componentes(e, [tmp]).find(x => x.p === tmp); if (c && c.d && c.d.q != null) return [Math.round(c.d.q * 1000) / 1000, c.d.U]; }
  const k = G.claveDe(p.nombre); return k && G.PROG_DOSIS[k] ? [G.PROG_DOSIS[k][0], G.PROG_DOSIS[k][1].split('/')[0]] : null;
}
function aplicarStock(items, fecha) {
  let nuevos = 0, act = 0;
  items.forEach(it => {
    const ex = DB.prods.find(p => CAL.mismoNombre(p.nombre, it.nombre));
    const o = ex ? clon(ex) : { id: uid(), created_at: new Date().toISOString(), nombre: it.nombre, ingrediente: '', grupo: '', clase: it.clase || 'otro', movilidad: it.movilidad || 'contacto', dosis_ha: null, unidad: it.unidad + '/ha', carencia_dias: null, reingreso_h: null, objetivo: '', notas: 'Bodega INIA La Pampa. Verificar dosis, carencia y reingreso en la etiqueta SAG.' };
    Object.assign(o, { stock: it.cantidad, stock_unidad: it.unidad, stock_fecha: fecha, empresa: it.empresa || o.empresa || '', alternativa: it.alternativa || o.alternativa || '' });
    if (!o.ingrediente) o.ingrediente = it.ingrediente || '';
    if (!o.grupo && it.grupo) o.grupo = it.grupo;
    if (o.dosis_ha == null) { const d = dosisCalendario(o); if (d) { o.dosis_ha = d[0]; o.unidad = (d[1] === it.unidad ? d[1] : it.unidad) + '/ha'; } }
    delete o._pend; guardarRegistro('prods', o); ex ? act++ : nuevos++;
  });
  return { nuevos, act };
}
function grupoPorIngrediente(ia) {
  const gs = String(ia || '').split('+').map(x => { const n = CAL.norm(x); const r = G.INGREDIENTES.find(g => { const gi = CAL.norm(g.ia); return gi === n || gi.startsWith(n.slice(0, 7)) && n.length > 6; }); return r ? r.g : null; });
  return gs.every(Boolean) ? gs.join(' + ') : '';
}
async function importarStock(file) {
  const filas = await XL.leer(file);
  const hi = filas.findIndex(r => r.some(c => CAL.norm(c) === 'producto'));
  if (hi < 0) throw new Error('No encontré la columna "Producto".');
  const cab = filas[hi].map(c => CAL.norm(c)), col = re => cab.findIndex(c => re.test(c));
  const cP = col(/^producto$/), cI = col(/ingrediente/), cE = col(/^empresa$/), cA = col(/^alternativa$/), cC = col(/cantidad|stock|existencia/), cU = col(/^unidad/), cK = col(/categor|clase/);
  if (cC < 0) throw new Error('No encontré la columna "Cantidad".');
  const ref = n => G.STOCK_LP.items.find(x => CAL.mismoNombre(x[1], n));
  const items = filas.slice(hi + 1).filter(r => String(r[cP] || '').trim() && String(r[cC] || '').trim() !== '' && !isNaN(+String(r[cC]).replace(',', '.'))).map(r => {
    const nombre = String(r[cP]).trim(), cat = CAL.norm(cK >= 0 ? r[cK] : ''), R = ref(nombre), ia = cI >= 0 ? String(r[cI] || '').trim() : (R ? R[2] : '');
    const clase = /insect/.test(cat) ? 'insecticida' : /fungi/.test(cat) ? 'fungicida' : /herbi/.test(cat) ? 'herbicida' : /fosfito/i.test(nombre) ? 'fungicida' : R ? R[0] : 'otro';
    return { nombre, ingrediente: ia, empresa: cE >= 0 ? String(r[cE] || '').trim() : '', alternativa: cA >= 0 ? String(r[cA] || '').trim() : '', cantidad: +String(r[cC]).replace(',', '.'), unidad: /kg|^g/.test(CAL.norm(cU >= 0 ? r[cU] : 'L')) ? 'kg' : 'L', clase, grupo: R ? R[8] : grupoPorIngrediente(ia), movilidad: R ? R[9] : 'contacto' };
  });
  if (!items.length) throw new Error('No encontré filas con producto y cantidad.');
  return items;
}
function enlazarBodega() {
  if (!$('#bodCard')) return;
  $('#bod_lp').onclick = () => {
    const S = G.STOCK_LP, r = aplicarStock(S.items.map(([clase, nombre, ingrediente, empresa, alternativa, , cantidad, unidad, grupo, movilidad]) => ({ clase, nombre, ingrediente, empresa, alternativa, cantidad, unidad, grupo, movilidad })), S.fecha);
    toast(`Bodega: ${r.nuevos} nuevos, ${r.act} actualizados`); vProductos();
  };
  $('#bod_x').onclick = () => $('#bod_f').click();
  $('#bod_f').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const items = await importarStock(f);
      const fecha = prompt(`Encontré ${items.length} productos. ¿Fecha de llegada? (AAAA-MM-DD)`, hoyStr()); if (!fecha) return;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return toast('Fecha no válida');
      const r = aplicarStock(items, fecha); toast(`Bodega: ${r.nuevos} nuevos, ${r.act} actualizados`); vProductos();
    } catch (er) { $('#bod_msg').innerHTML = `<div class="error">${esc(er.message)}</div>`; }
  };
}

// ---------- Mis productos ----------
function vProductos() {
  const prods = DB.prods.slice().sort((a, b) => a.nombre.localeCompare(b.nombre));
  const fila = p => `<div class="vent" data-p="${p.id}" style="cursor:pointer"><span><b>${esc(p.nombre)}</b>${p.grupo ? ` <span class="tag">${esc(p.grupo)}</span>` : ''}<br><span class="tiny">${esc(p.ingrediente || '')} · ${CLASES[p.clase] || ''} · ${TIPOS[p.movilidad] || ''}</span></span><span class="tiny">${p.dosis_ha != null ? n1(p.dosis_ha) + ' ' + esc(p.unidad || '') : ''}${p.carencia_dias != null ? '<br>carencia ' + p.carencia_dias + ' d' : ''}${p.stock != null ? `<br>bodega: <b>${n1(quedaBodega(p))} ${esc(CAL.unidadBase(p.stock_unidad || p.unidad))}</b>` : ''}</span></div>`;
  const bod = prods.filter(p => p.stock != null), refs = prods.filter(p => p.stock == null);
  V().innerHTML = htmlBodega() + `<div class="card"><h2>Productos de la temporada (${bod.length})</h2>${bod.length ? bod.map(fila).join('') : '<div class="tiny">Carga el stock que llegó con el botón de arriba.</div>'}<div class="row noRes" style="margin-top:8px"><button class="btn sec grow" id="np">+ Agregar producto a la bodega</button></div></div>
    <details class="card noRes"><summary>Productos de referencia (${refs.length}): no se usan en los cálculos</summary>
    <div class="tiny" style="margin:6px 0">Sirven solo para consultar grupo, ingrediente o dosis. La app trabaja con los productos de la temporada; si uno de estos llega a bodega, ábrelo y ponle la cantidad.</div>
    <div class="row" style="margin-bottom:8px"><button class="btn sec grow" id="ej">Ejemplos INIA</button><button class="btn sec grow" id="pr">Programas del sur</button></div>
    ${refs.map(fila).join('')}</details>
    <div class="tiny">Las dosis siempre deben venir de la etiqueta vigente autorizada por el SAG.</div>`;
  enlazarBodega();
  $('#np').onclick = () => { vProductoForm._stock = true; ir(() => vProductoForm(null), 'Nuevo producto', true); };
  $('#ej').onclick = () => {
    let n = 0; G.PRODUCTOS_EJEMPLO.forEach(p => { if (!DB.prods.some(x => x.nombre === p.nombre)) { guardarRegistro('prods', Object.assign({ id: uid(), created_at: new Date().toISOString() }, p)); n++; } });
    toast(n ? `${n} herbicidas del manual INIA agregados` : 'Ya estaban cargados'); vProductos();
  };
  V().querySelectorAll('[data-p]').forEach(e => e.onclick = () => ir(() => vProductoForm(e.dataset.p), 'Producto', true));
  $('#pr').onclick = () => {
    let n = 0;
    Object.entries(G.PROD_IA).forEach(([k, x]) => {
      if (x.c === 'otro' || DB.prods.some(p => p.nombre === k)) return;
      const d = G.PROG_DOSIS[k];
      guardarRegistro('prods', { id: uid(), created_at: new Date().toISOString(), nombre: k, ingrediente: x.ia, grupo: x.g, clase: x.c, movilidad: x.m, dosis_ha: d ? d[0] : null, unidad: d ? d[1] : 'L/ha', notas: `Del programa de referencia de semilleros del sur.${x.v === 'verificar' ? ' Ingrediente y grupo por verificar.' : ''} Verificar dosis y carencia en la etiqueta SAG.` }); n++;
    });
    toast(n ? `${n} productos agregados` : 'Ya estaban cargados'); vProductos();
  };
}
function vProductoForm(id) {
  const p = id ? clon(DB.prods.find(x => x.id === id)) : { id: uid(), nombre: '', ingrediente: '', grupo: '', clase: 'fungicida', movilidad: 'contacto', dosis_ha: null, unidad: 'L/ha', carencia_dias: null, reingreso_h: null, objetivo: '', notas: '' };
  if (!id && vProductoForm._stock) { p.stock = 0; p.stock_fecha = hoyStr(); } vProductoForm._stock = false;
  V().innerHTML = `<div class="card">
    <label>Nombre comercial</label><input id="p_n" value="${esc(p.nombre)}">
    <label>Ingrediente activo</label><input id="p_i" list="dl_ia2" value="${esc(p.ingrediente || '')}">
    <datalist id="dl_ia2">${G.INGREDIENTES.map(x => `<option value="${esc(x.ia)}">${esc(x.g)} · ${x.clase}</option>`).join('')}</datalist>
    <div class="grid3"><div><label>Grupo</label><input id="p_g" value="${esc(p.grupo || '')}"></div><div><label>Clase</label><select id="p_c">${Object.entries(CLASES).map(([k, v]) => `<option value="${k}" ${p.clase === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div><div><label>Movilidad</label><select id="p_m">${Object.entries(TIPOS).map(([k, v]) => `<option value="${k}" ${p.movilidad === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div></div>
    <div class="grid2"><div><label>Dosis de etiqueta</label><input type="number" step="0.01" id="p_d" value="${esc(p.dosis_ha ?? '')}"></div><div><label>Unidad</label><select id="p_u">${['L/ha', 'kg/ha', 'cc/100 L', 'g/100 L'].map(u => `<option ${p.unidad === u ? 'selected' : ''}>${u}</option>`).join('')}</select></div></div>
    <div class="grid2"><div><label>Carencia (días)</label><input type="number" id="p_car" value="${esc(p.carencia_dias ?? '')}"></div><div><label>Reingreso (horas)</label><input type="number" id="p_re" value="${esc(p.reingreso_h ?? '')}"></div></div>
    <div class="grid2"><div><label>Empresa</label><input id="p_em" value="${esc(p.empresa || '')}"></div><div><label>Alternativa (mismo uso)</label><input id="p_al" value="${esc(p.alternativa || '')}"></div></div>
    <div class="sub">Bodega</div>
    <div class="grid3"><div><label>Cantidad que llegó</label><input type="number" step="0.01" id="p_st" value="${esc(p.stock ?? '')}"></div><div><label>Unidad</label><select id="p_su">${['L', 'kg'].map(u => `<option ${CAL.unidadBase(p.stock_unidad || p.unidad || 'L') === u ? 'selected' : ''}>${u}</option>`).join('')}</select></div><div><label>Fecha de llegada</label><input type="date" id="p_sf" value="${esc(p.stock_fecha || hoyStr())}"></div></div>
    <div class="tiny">Lo usado se descuenta solo con las aplicaciones que registres desde esa fecha (dosis × superficie). Deja la cantidad vacía si no lo tienes en bodega.</div>
    <label>Para qué (plagas o enfermedades de la etiqueta)</label><input id="p_o" value="${esc(p.objetivo || '')}">
    <label>Notas</label><textarea id="p_no">${esc(p.notas || '')}</textarea>
    <div id="p_info"></div>
    <button class="btn blk" id="p_s" style="margin-top:10px">Guardar</button>
    ${id ? '<button class="btn peligro blk" id="p_b" style="margin-top:10px">Eliminar</button>' : ''}</div>`;
  const info = () => { const r = G.INGREDIENTES.find(x => x.ia.toLowerCase() === $('#p_i').value.trim().toLowerCase()); $('#p_info').innerHTML = r ? `<div class="tiny" style="margin-top:6px">Referencia: ${esc(r.ia)} es del grupo ${esc(r.g)} (${r.clase}).</div>` : ''; return r; };
  $('#p_i').onchange = () => { const r = info(); if (r) { if (!$('#p_g').value) $('#p_g').value = r.g; $('#p_c').value = r.clase; $('#p_m').value = r.mov; } };
  info();
  $('#p_s').onclick = () => {
    const o = Object.assign(p, { nombre: $('#p_n').value.trim(), ingrediente: $('#p_i').value.trim(), grupo: $('#p_g').value.trim(), clase: $('#p_c').value, movilidad: $('#p_m').value, dosis_ha: numOrNull($('#p_d').value), unidad: $('#p_u').value, carencia_dias: numOrNull($('#p_car').value), reingreso_h: numOrNull($('#p_re').value), objetivo: $('#p_o').value.trim(), notas: $('#p_no').value.trim() });
    if (!o.nombre) return toast('Falta el nombre');
    Object.assign(o, { empresa: $('#p_em').value.trim(), alternativa: $('#p_al').value.trim(), stock: numOrNull($('#p_st').value), stock_unidad: $('#p_su').value, stock_fecha: $('#p_sf').value || null });
    if (o.stock == null) { o.stock_fecha = null; }
    if (!o.created_at) o.created_at = new Date().toISOString();
    guardarRegistro('prods', o); toast('Producto guardado'); $('#btnAtras').click();
  };
  if (id) $('#p_b').onclick = () => { if (confirm('¿Eliminar este producto?')) { borrarRegistro('prods', id); $('#btnAtras').click(); } };
}

// ---------- Guía ----------
const textoFicha = f => [f.t, f.sci, f.res, ...(f.sint || []), ...(f.cond || []), f.ciclo, f.momento, ...(f.cultural || []), ...(f.quimico || []).map(q => q.ia + ' ' + q.g), ...(f.resist || []), ...((f.sec || []).flatMap(s => [s.h, ...s.p]))].filter(Boolean).join(' ').toLowerCase();
const sinTilde = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
function vGuia() {
  const q = vGuia._q || '';
  V().innerHTML = `<input id="g_q" placeholder="Buscar: tizón, boquillas, metribuzina, pulgón…" value="${esc(q)}" style="margin-bottom:12px">
    <div class="grid2" style="margin-bottom:12px"><button class="btn" id="g_qt">¿Qué tengo?</button><button class="btn sec" id="g_est">Estudiar</button></div>
    <div class="grid2" style="margin-bottom:12px"><button class="btn sec" id="g_dib">Estados fenológicos</button><button class="btn sec" id="g_mz">Identificar malezas</button></div>
    <div id="g_res"></div>`;
  const pintar = () => {
    const t = sinTilde($('#g_q').value.trim().toLowerCase()); vGuia._q = $('#g_q').value;
    if (t.length >= 2) {
      const res = G.FICHAS.map(f => ({ f, s: sinTilde(textoFicha(f)), tt: sinTilde(f.t.toLowerCase()) })).filter(x => t.split(/\s+/).every(w => x.s.includes(w))).sort((a, b) => (b.tt.includes(t) ? 1 : 0) - (a.tt.includes(t) ? 1 : 0));
      $('#g_res').innerHTML = res.length ? `<div class="card">${res.map(x => filaFicha(x.f)).join('')}</div>` : '<div class="card vacio">Sin resultados.</div>';
    } else {
      $('#g_res').innerHTML = Object.entries(G.CATS).map(([k, v]) => { const n = G.FICHAS.filter(f => f.cat === k).length; return `<div class="card lote" data-cat="${k}"><div class="row"><b class="grow">${v}</b><span class="tiny">${n}</span></div></div>`; }).join('') + `<div class="tiny">La guía resume tus archivos (INIA, INIFAP, FAO, FRAG, IRAG, WRAG y AHDB). Cada ficha indica su fuente. Lo marcado como "general" no viene de tus archivos.</div>`;
      V().querySelectorAll('[data-cat]').forEach(e => e.onclick = () => ir(() => vCategoria(e.dataset.cat), G.CATS[e.dataset.cat], true));
    }
  };
  $('#g_q').oninput = pintar; pintar();
  $('#g_qt').onclick = () => ir(vQueTengo, '¿Qué tengo?', true);
  $('#g_est').onclick = () => ir(vEstudiar, 'Estudiar', true);
  $('#g_dib').onclick = () => ir(() => vEstados(), 'Estados fenológicos', true);
  $('#g_mz').onclick = () => ir(vMalezas, 'Malezas del sur', true);
}
const filaFicha = f => `<div class="vent" data-ficha="${f.id}" style="cursor:pointer"><span><b>${esc(f.t)}</b>${f.sci ? `<br><span class="tiny"><i>${esc(f.sci)}</i></span>` : ''}</span><span class="tiny">${G.CATS[f.cat]}</span></div>`;
function vCategoria(cat) {
  V().innerHTML = `<div class="card">${G.FICHAS.filter(f => f.cat === cat).map(filaFicha).join('')}</div>`;
}
function lista(tit, arr) { return arr && arr.length ? `<h3>${tit}</h3><ul class="lst">${arr.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''; }
function tablaHtml(tb) { return tb ? `<h3>${esc(tb.tit)}</h3><div class="scroll" style="max-height:none"><table class="tabla izq"><tr>${tb.cab.map(c => `<th>${esc(c)}</th>`).join('')}</tr>${tb.filas.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></div>` : ''; }
function vFicha(id) {
  const f = G.FICHAS.find(x => x.id === id);
  let h = `<div class="card"><div class="tiny">${G.CATS[f.cat]}</div><h2 style="font-size:19px;margin:4px 0">${esc(f.t)}</h2>${f.sci ? `<div class="muted"><i>${esc(f.sci)}</i></div>` : ''}<p>${esc(f.res)}</p>
    ${f.alerta ? `<button class="btn sec blk" id="f_al">Ver el riesgo en mis lotes</button>` : ''}${f.calc ? `<button class="btn sec blk" id="f_calc" style="margin-top:8px">Abrir calculadora</button>` : ''}</div>`;
  let c = lista('Síntomas', f.sint) + lista('Condiciones que lo favorecen', f.cond) + (f.ciclo ? `<h3>Ciclo</h3><p>${esc(f.ciclo)}</p>` : '') + (f.momento ? `<h3>Momento de control</h3><p>${esc(f.momento)}</p>` : '') + lista('Manejo cultural y preventivo', f.cultural);
  if (c) h += `<div class="card">${c}</div>`;
  if (f.quimico && f.quimico.length) h += `<div class="card"><h2>Control químico por grupo</h2><table class="tabla izq"><tr><th>Grupo</th><th>Ingrediente activo</th><th>Notas</th></tr>${f.quimico.map(q => `<tr><td><b>${esc(q.g)}</b></td><td>${esc(q.ia)}${q.mov ? `<br><span class="tiny">${esc(q.mov)}</span>` : ''}</td><td class="small">${esc(q.n || '')}</td></tr>`).join('')}</table><div class="tiny" style="margin-top:6px">Las situaciones de resistencia son del Reino Unido y Europa, y las dosis de México son solo referencia. En Chile usa productos registrados en el SAG y su etiqueta.</div></div>`;
  if (f.resist && f.resist.length) h += `<div class="card">${lista('Para que siga funcionando', f.resist)}</div>`;
  if (f.prog) h += `<div class="card"><h2>Calendario por días desde plantación</h2>${f.prog.map(b => htmlBloqueProg(b)).join('')}<div class="tiny" style="margin-top:6px">Ingrediente y grupo: los marcados (verificar) los completé yo; revisa la etiqueta. Las dosis son las del programa: en tu lote manda la etiqueta SAG vigente.</div></div>`;
  if (f.tablaRaw) h += `<div class="card"><div class="scroll" style="max-height:none"><table class="tabla izq"><tr>${f.tablaRaw.cab.map(c => `<th>${esc(c)}</th>`).join('')}</tr>${f.tablaRaw.filas.map(r => `<tr>${r.map(c => `<td class="small">${esc(c)}</td>`).join('')}</tr>`).join('')}</table></div></div>`;
  if (f.sec) h += f.sec.map(s => `<div class="card">${lista(s.h, s.p)}</div>`).join('');
  if (f.tabla) h += `<div class="card">${tablaHtml(f.tabla)}</div>`;
  if (f.confunde) h += `<div class="card"><h3 style="margin-top:0">Se confunde con</h3><p>${esc(f.confunde)}</p></div>`;
  const preg = G.PREGUNTAS.filter(q => q.f === f.id).length;
  h += `<div class="card"><h3 style="margin-top:0">Fuentes</h3><ul class="lst small">${(f.fuentes || []).map(k => `<li>${esc(G.FUENTES[k])}</li>`).join('')}</ul>${preg ? `<button class="btn sec blk" id="f_q">Practicar ${preg} pregunta${preg > 1 ? 's' : ''} de esta ficha</button>` : ''}</div>`;
  V().innerHTML = h;
  if (f.maleza) cargarFotosMalezas().then(F => { const fs = F[f.maleza]; if (!fs || !V().firstElementChild) return; V().firstElementChild.insertAdjacentHTML('beforeend', `<div class="fotosM">${fs.map((src, i) => `<figure><img src="${src}" alt=""><figcaption class="tiny">${fs.length > 1 ? (i ? 'Plántula' : 'Planta adulta') : 'Foto'}</figcaption></figure>`).join('')}</div><div class="tiny">Fotos: Espinoza, Malezas del Sur de Chile (INIA).</div>`); }).catch(() => { });
  if (f.alerta) $('#f_al').onclick = () => { document.querySelectorAll('nav button').forEach(x => x.classList.toggle('on', x.dataset.tab === 'inicio')); ir(vInicio, 'AgroClima LP'); };
  if (f.calc) $('#f_calc').onclick = () => abrirCalc(f.calc);
  if (preg) $('#f_q').onclick = () => ir(() => quiz(G.PREGUNTAS.filter(q => q.f === f.id), 'Ficha: ' + f.t), 'Estudiar', true);
}
function vQueTengo() {
  const cult = vQueTengo._c || 'papa';
  const sel = vQueTengo._s || (vQueTengo._s = new Set());
  const sint = G.SINTOMAS.filter(s => s.c === cult);
  const org = [...new Set(sint.map(s => s.o))];
  V().innerHTML = `<div class="grid2" style="margin-bottom:12px"><button class="btn ${cult === 'papa' ? '' : 'sec'}" data-c="papa">Papa</button><button class="btn ${cult === 'cereal' ? '' : 'sec'}" data-c="cereal">Cereales</button></div>
    <div class="card"><div class="tiny">Marca lo que ves en el cultivo.</div>${org.map(o => `<h3>${o}</h3>${sint.filter(s => s.o === o).map(s => `<label class="chk"><input type="checkbox" data-s="${s.id}" ${sel.has(s.id) ? 'checked' : ''}>${esc(s.t)}</label>`).join('')}`).join('')}</div>
    <div id="qt_res"></div>`;
  V().querySelectorAll('[data-c]').forEach(b => b.onclick = () => { vQueTengo._c = b.dataset.c; vQueTengo._s = new Set(); vQueTengo(); });
  const pintar = () => {
    const ids = [...sel].filter(x => sint.some(s => s.id === x));
    if (!ids.length) { $('#qt_res').innerHTML = ''; return; }
    const res = G.FICHAS.map(f => ({ f, n: (f.sx || []).filter(x => ids.includes(x)).length })).filter(x => x.n).sort((a, b) => b.n - a.n || (a.f.sx.length - b.f.sx.length));
    $('#qt_res').innerHTML = `<div class="card"><h2>Posibles causas</h2>${res.map(x => `<div class="vent" data-ficha="${x.f.id}" style="cursor:pointer"><span><b>${esc(x.f.t)}</b><br><span class="tiny"><i>${esc(x.f.sci || '')}</i></span></span><span class="tag">${x.n} de ${ids.length}</span></div>`).join('')}<div class="tiny" style="margin-top:6px">Es una orientación. Confirma en terreno o en laboratorio: muchas enfermedades se parecen y la pudrición bacteriana no se diagnostica solo por síntomas (Ciampi 1973).</div></div>`;
  };
  V().querySelectorAll('[data-s]').forEach(c => c.onchange = () => { c.checked ? sel.add(c.dataset.s) : sel.delete(c.dataset.s); pintar(); });
  pintar();
}

// ---------- Estudiar ----------
function vEstudiar() {
  const mejores = LS.get('ac_quiz', {});
  V().innerHTML = `<div class="card"><h2>Preguntas</h2><div class="tiny">10 preguntas al azar, con explicación y enlace a la ficha.</div>
    ${[['', 'Todas las categorías'], ...Object.entries(G.CATS)].filter(([k]) => !k || G.PREGUNTAS.some(q => q.cat === k)).map(([k, v]) => `<div class="vent" data-q="${k}" style="cursor:pointer"><span>${v}</span><span class="tiny">${G.PREGUNTAS.filter(q => !k || q.cat === k).length} preg.${mejores[k || 'todas'] != null ? ' · mejor ' + mejores[k || 'todas'] + ' %' : ''}</span></div>`).join('')}</div>
    <div class="card"><h2>Tarjetas</h2><div class="tiny">Pregunta adelante y respuesta atrás, para repasar.</div><button class="btn sec blk" id="e_t" style="margin-top:8px">Repasar con tarjetas</button></div>`;
  V().querySelectorAll('[data-q]').forEach(e => e.onclick = () => { const k = e.dataset.q; ir(() => quiz(barajar(G.PREGUNTAS.filter(q => !k || q.cat === k)).slice(0, 10), k ? G.CATS[k] : 'Todas', k || 'todas'), 'Preguntas', true); });
  $('#e_t').onclick = () => ir(() => tarjetas(barajar(G.PREGUNTAS)), 'Tarjetas', true);
}
function quiz(preguntas, titulo, clave) {
  let i = 0, ok = 0;
  const ps = preguntas.map(q => { const ord = barajar(q.o.map((t, k) => ({ t, k }))); return Object.assign({}, q, { ord }); });
  const pintar = () => {
    if (i >= ps.length) {
      const pct = Math.round(100 * ok / ps.length);
      if (clave) { const m = LS.get('ac_quiz', {}); if (m[clave] == null || pct > m[clave]) { m[clave] = pct; LS.set('ac_quiz', m); } }
      V().innerHTML = `<div class="card vacio"><div style="font-size:34px;font-weight:700">${ok} / ${ps.length}</div><div>${pct >= 80 ? 'Muy bien.' : pct >= 50 ? 'Vas bien; repasa las fichas de las que fallaste.' : 'Repasa las fichas y vuelve a intentarlo.'}</div><button class="btn blk" id="q_r" style="margin-top:14px">Otra ronda</button></div>`;
      $('#q_r').onclick = () => quiz(barajar(preguntas), titulo, clave); return;
    }
    const q = ps[i];
    V().innerHTML = `<div class="card"><div class="tiny">${esc(titulo)} · ${i + 1} de ${ps.length}</div><h2 style="margin-top:6px;font-size:16px">${esc(q.p)}</h2>${q.ord.map(o => `<button class="opt" data-k="${o.k}">${esc(o.t)}</button>`).join('')}<div id="q_fb"></div></div>`;
    V().querySelectorAll('.opt').forEach(b => b.onclick = () => {
      const k = +b.dataset.k, bien = k === q.r; if (bien) ok++;
      V().querySelectorAll('.opt').forEach(x => { x.disabled = true; if (+x.dataset.k === q.r) x.classList.add('bien'); else if (x === b) x.classList.add('mal'); });
      $('#q_fb').innerHTML = `<div class="${bien ? 'okmsg' : 'error'}"><b>${bien ? 'Correcto.' : 'No es esa.'}</b> ${esc(q.e)}</div>${q.f ? `<a href="#" class="small" data-ficha="${q.f}">Ver ficha</a>` : ''}<button class="btn blk" id="q_n" style="margin-top:10px">${i + 1 < ps.length ? 'Siguiente' : 'Ver resultado'}</button>`;
      $('#q_n').onclick = () => { i++; pintar(); };
    });
  };
  pintar();
}
function tarjetas(ps) {
  let i = 0, vuelta = false;
  const pintar = () => {
    const q = ps[i];
    V().innerHTML = `<div class="tiny" style="text-align:center;margin-bottom:6px">${i + 1} de ${ps.length} · ${G.CATS[q.cat]}</div>
      <div class="card flash" id="t_c">${vuelta ? `<div class="tiny">Respuesta</div><div style="font-size:17px;font-weight:650;margin:8px 0">${esc(q.o[q.r])}</div><div class="small muted">${esc(q.e)}</div>${q.f ? `<a href="#" class="small" data-ficha="${q.f}">Ver ficha</a>` : ''}` : `<div class="tiny">Pregunta</div><div style="font-size:17px;font-weight:650;margin-top:8px">${esc(q.p)}</div><div class="tiny" style="margin-top:14px">Toca para ver la respuesta</div>`}</div>
      <div class="grid2"><button class="btn sec" id="t_a" ${i ? '' : 'disabled'}>Anterior</button><button class="btn" id="t_s">${i + 1 < ps.length ? 'Siguiente' : 'Volver al inicio'}</button></div>`;
    $('#t_c').onclick = e => { if (e.target.closest('[data-ficha]')) return; vuelta = !vuelta; pintar(); };
    $('#t_a').onclick = () => { i--; vuelta = false; pintar(); };
    $('#t_s').onclick = () => { i = (i + 1) % ps.length; vuelta = false; pintar(); };
  };
  pintar();
}

// ---------- Calcular ----------
const CALCS = {
  estanque: ['Producto por estanque', 'Dosis por hectárea o por concentración, estanques y total'],
  mochila: ['Calibrar bomba de espalda', 'Litros por hectárea según caudal, paso y faja'],
  barra: ['Calibrar pulverizador de barra', 'Velocidad, L/ha y revisión de boquillas'],
  densidad: ['Densidad de plantación', 'Plantas, tallos y semilla por hectárea'],
  fertilizacion: ['Fertilización de papa (INIA)', 'N, P₂O₅ y K₂O según suelo, análisis y rendimiento'],
  demanda: ['Demanda de nutrientes por rendimiento', 'Método del programa de semilleros: extracción por tonelada'],
  bases: ['Equilibrio de bases del suelo', 'Ca, Mg y K respecto de la suma de bases'],
  rendPapa: ['Rendimiento de papa', 'Desde un muestreo de hilera'],
  rendCereal: ['Rendimiento de cereal', 'Por componentes: espigas, granos y PMG']
};
function vCalcular() {
  V().innerHTML = `<div class="card">${Object.entries(CALCS).map(([k, [t, d]]) => `<div class="vent" data-k="${k}" style="cursor:pointer"><span><b>${t}</b><br><span class="tiny">${d}</span></span><span class="tiny">›</span></div>`).join('')}</div>`;
  V().querySelectorAll('[data-k]').forEach(e => e.onclick = () => abrirCalc(e.dataset.k));
}
const nf = (x, d = 2) => x == null || isNaN(x) ? '—' : (Math.round(x * 10 ** d) / 10 ** d).toLocaleString('es-CL');
const calcPq = (como, fund) => porque('cálculo', (como ? `<div class="sub">Cómo se calculó</div><div class="small">${como}</div>` : '') + (fund && fund.length ? `<div class="sub">Por qué importa</div>${fundLista(fund)}` : ''));
function abrirCalc(k) { ir(() => CALC_FN[k](), CALCS[k][0], true); }
function campoN(id, et, val, paso) { return `<div><label>${et}</label><input type="number" step="${paso || 'any'}" id="${id}" value="${val ?? ''}"></div>`; }
const vN = id => { const e = document.getElementById(id); return e && e.value !== '' ? +e.value : null; };
function enVivo(fn) { V().querySelectorAll('input,select').forEach(e => { e.addEventListener('input', fn); e.addEventListener('change', fn); }); fn(); }
function interp(xs, ys, x) { if (x <= xs[0]) return ys[0]; for (let i = 1; i < xs.length; i++) if (x <= xs[i]) return ys[i - 1] + (ys[i] - ys[i - 1]) * (x - xs[i - 1]) / (xs[i] - xs[i - 1]); return ys[ys.length - 1]; }
function interp2(rend, xs, tabla, R, X) { // tabla[rendIndex][xIndex]
  const porR = tabla.map(fila => interp(xs, fila, X));
  return interp(rend, porR, R);
}
const CALC_FN = {
  estanque() {
    const prods = DB.prods.filter(p => p.dosis_ha != null);
    V().innerHTML = `<div class="card">${prods.length ? `<label>Desde mis productos</label><select id="c_p"><option value="">—</option>${prods.map(p => `<option value="${p.id}">${esc(p.nombre)} (${n1(p.dosis_ha)} ${esc(p.unidad)})</option>`).join('')}</select>` : ''}
      <label>Tipo de dosis</label><select id="c_m"><option value="ha">Por hectárea (L o kg/ha)</option><option value="conc">Por concentración (cc o g por 100 L)</option></select>
      <div class="grid2">${campoN('c_d', 'Dosis', '', 0.01)}${campoN('c_v', 'Agua (L/ha)', 200)}${campoN('c_e', 'Capacidad del estanque (L)', 15)}${campoN('c_s', 'Superficie (ha)', 1, 0.01)}</div>
      <div id="c_r" class="okmsg"></div></div>`;
    const calc = () => {
      const d = vN('c_d'), v = vN('c_v'), e = vN('c_e'), s = vN('c_s'), m = $('#c_m').value;
      if (d == null || !e) { $('#c_r').innerHTML = 'Completa la dosis y el estanque.'; return; }
      let porEst, total, txt = '';
      if (m === 'ha') { if (!v) { $('#c_r').innerHTML = 'Falta el agua por hectárea.'; return; } porEst = d * e / v; total = s ? d * s : null; txt = `Por estanque de ${n1(e)} L: <b>${n1(porEst * 1000)} cc o g</b> de producto (${n1(porEst)} L o kg).`; }
      else { porEst = d * e / 100; total = s && v ? d * v * s / 100 / 1000 : null; txt = `Por estanque de ${n1(e)} L: <b>${n1(porEst)} cc o g</b> de producto.`; }
      if (s && v) { const est = v * s / e; txt += `<br>Para ${n1(s)} ha: ${n0(v * s)} L de mezcla, unos ${n1(est)} estanques.`; }
      if (total != null) txt += `<br>Producto total: <b>${n1(total)} L o kg</b>.`;
      const como = m === 'ha' ? `Producto por estanque = dosis ${nf(d)} × estanque ${nf(e)} L ÷ agua ${nf(v)} L/ha = ${nf(porEst, 3)} L o kg. La mezcla debe llevar la misma proporción que una hectárea: cada litro lleva 1/${nf(v, 0)} de la dosis.` : `Producto por estanque = ${nf(d)} por 100 L × ${nf(e)} L ÷ 100 = ${nf(porEst)} cc o g.`;
      $('#c_r').innerHTML = txt + '<br><span class="tiny">Llena hasta la mitad con agua, echa el producto, enjuaga la medida, agita y completa.</span>' + calcPq(como, [['El cálculo vale solo si el equipo está calibrado: si aplica más agua de la que crees, sobredosificas; si aplica menos, subdosificas.', 'manual'], ['Subdosificar es una de las causas de resistencia: los individuos medianamente resistentes sobreviven y se multiplican.', 'irag1'], ['Con dosis por concentración, la dosis real por hectárea cambia si cambias el volumen de agua.', 'general']]);
    };
    const sel = $('#c_p'); if (sel) sel.onchange = () => { const p = DB.prods.find(x => x.id === sel.value); if (p) { $('#c_d').value = p.dosis_ha; $('#c_m').value = p.unidad.includes('100') ? 'conc' : 'ha'; calc(); } };
    enVivo(calc);
  },
  mochila() {
    V().innerHTML = `<div class="card"><h3 style="margin-top:0">Método por caudal</h3><div class="grid2">${campoN('m_q', 'Caudal (L/min)', 0.6, 0.01)}${campoN('m_a', 'Ancho de faja (m)', 1, 0.1)}${campoN('m_d', 'Distancia recorrida (m)', 60)}${campoN('m_t', 'Tiempo (s)', 60)}</div><div id="m_r1" class="okmsg"></div>
      <h3>Método por superficie de prueba</h3><div class="grid2">${campoN('m_s', 'Superficie asperjada (m²)', 100)}${campoN('m_l', 'Litros gastados', 1, 0.01)}</div><div id="m_r2" class="okmsg"></div>
      <div class="tiny">Calibra con agua limpia, bombeando parejo (unas 30 veces por minuto). Paso típico: 1 m/s.</div></div>`;
    enVivo(() => {
      const q = vN('m_q'), a = vN('m_a'), d = vN('m_d'), t = vN('m_t');
      if (q && a && d && t) { const vel = d / t * 60, lha = q / (vel * a) * 10000; $('#m_r1').innerHTML = `Velocidad: ${n1(vel)} m/min (${n1(vel * 0.06)} km/h) → <b>${n0(lha)} L/ha</b>` + calcPq(`Velocidad = ${nf(d)} m ÷ ${nf(t)} s × 60 = ${nf(vel, 1)} m/min. En un minuto mojas ${nf(vel, 1)} m × ${nf(a)} m = ${nf(vel * a, 1)} m² con ${nf(q)} L. L/ha = ${nf(q)} ÷ ${nf(vel * a, 1)} × 10.000 = ${nf(lha, 0)} L/ha.`, [['Sin calibrar no sabes cuánta agua aplicas por hectárea y, por lo tanto, cuánto producto. Calibra con agua limpia, sobre vegetación parecida a la que vas a tratar.', 'manual'], ['Para ajustes chicos cambia la velocidad o la presión; para ajustes grandes, la boquilla.', 'manual']]); } else $('#m_r1').innerHTML = 'Completa los datos.';
      const s = vN('m_s'), l = vN('m_l'); $('#m_r2').innerHTML = s && l ? `<b>${n0(l / s * 10000)} L/ha</b>` : 'Completa los datos.';
    });
  },
  barra() {
    V().innerHTML = `<div class="card"><h3 style="margin-top:0">Velocidad</h3><div class="grid2">${campoN('b_d', 'Distancia (m)', 100)}${campoN('b_t', 'Tiempo (s)', 60)}</div>
      <h3>Volumen</h3><div class="grid2">${campoN('b_q', 'Caudal promedio por boquilla (L/min)', 1.2, 0.01)}${campoN('b_e', 'Distancia entre boquillas (m)', 0.5, 0.01)}</div><div id="b_r" class="okmsg"></div>
      <h3>Revisar boquillas</h3><label>Caudal de cada boquilla (L/min), separados por coma</label><input id="b_l" placeholder="1.20, 1.18, 1.31, 1.22"><div id="b_r2"></div>
      <div class="tiny" style="margin-top:6px">Mide la velocidad en el mismo potrero y con carga. Reemplaza las boquillas que se desvíen más de 10 % del promedio.</div></div>`;
    enVivo(() => {
      const d = vN('b_d'), t = vN('b_t'), q = vN('b_q'), e = vN('b_e');
      if (d && t) { const kmh = d * 3.6 / t; $('#b_r').innerHTML = `Velocidad: <b>${n1(kmh)} km/h</b>` + (q && e ? ` → <b>${n0(q * 600 / (kmh * e))} L/ha</b>` : '') + calcPq(`Velocidad = ${nf(d)} m × 3,6 ÷ ${nf(t)} s = ${nf(kmh, 1)} km/h.${q && e ? ` L/ha = ${nf(q)} L/min × 600 ÷ (${nf(kmh, 1)} km/h × ${nf(e)} m) = ${nf(q * 600 / (kmh * e), 0)}. El 600 sale de pasar minutos a horas (×60) y m² a hectárea (×10.000 ÷ 1.000 m por km).` : ''}`, [['La velocidad se mide en el mismo potrero y con carga, porque la rueda patina distinto según el suelo.', 'manual'], ['Una boquilla gastada entrega más líquido y descuadra la distribución: se cambia si se desvía más de 10 % del promedio.', 'manual'], ['Para duplicar el caudal hay que cuadruplicar la presión, y más presión da gota más fina y más deriva.', 'manual']]); } else $('#b_r').innerHTML = 'Completa los datos.';
      const v = $('#b_l').value.split(/[;,\s]+/).map(x => +x.replace(',', '.')).filter(x => x > 0);
      if (v.length >= 2) {
        const pr = v.reduce((a, b) => a + b, 0) / v.length;
        $('#b_r2').innerHTML = `<div class="tiny" style="margin:6px 0">Promedio ${(Math.round(pr * 100) / 100).toLocaleString('es-CL')} L/min</div>` + v.map((x, i) => { const dv = (x - pr) / pr * 100; const mal = Math.abs(dv) > 10; return `<div class="vent"><span>Boquilla ${i + 1}: ${x} L/min</span><span style="color:${mal ? 'var(--bad)' : 'var(--ok)'}">${dv > 0 ? '+' : ''}${n1(dv)} %${mal ? ' → cambiar' : ''}</span></div>`; }).join('');
      } else $('#b_r2').innerHTML = '';
    });
  },
  densidad() {
    V().innerHTML = `<div class="card"><div class="grid2">${campoN('d_eh', 'Entre hileras (m)', 0.75, 0.01)}${campoN('d_sh', 'Sobre hilera (m)', 0.3, 0.01)}${campoN('d_t', 'Tallos por planta', 4, 0.1)}${campoN('d_p', 'Peso medio de la semilla (g)', 60)}</div>
      <label>Objetivo</label><select id="d_o"><option value="semilla">Semilla (200.000-300.000 tallos/ha)</option><option value="consumo">Consumo fresco (140.000-200.000)</option><option value="grande">Tubérculos sobre 65 mm (80.000-140.000)</option></select>
      <div id="d_r" class="okmsg"></div><div class="tiny">Rangos del manual INIA. Los tallos por calibre de cada variedad están en la ficha "Densidad de plantación".</div></div>`;
    const R = { semilla: [200000, 300000], consumo: [140000, 200000], grande: [80000, 140000] };
    enVivo(() => {
      const eh = vN('d_eh'), sh = vN('d_sh'), t = vN('d_t'), p = vN('d_p');
      if (!eh || !sh) { $('#d_r').innerHTML = 'Completa las distancias.'; return; }
      const pl = 10000 / (eh * sh), tl = t ? pl * t : null, [a, b] = R[$('#d_o').value];
      let txt = `<b>${n0(pl)} plantas/ha</b>`;
      if (tl) { txt += ` · <b>${n0(tl)} tallos/ha</b> (${n1(tl / 10000)} por m²)`; txt += tl < a ? `<br>Bajo el objetivo: acorta la distancia sobre hilera a ~${n0(10000 * t / (eh * a) * 100)} cm o usa semilla más grande.` : tl > b ? `<br>Sobre el objetivo: alarga la distancia sobre hilera a ~${n0(10000 * t / (eh * b) * 100)} cm.` : '<br>Dentro del objetivo.'; }
      if (p) txt += `<br>Semilla: ${n0(pl * p / 1000)} kg/ha.`;
      $('#d_r').innerHTML = txt + calcPq(`Plantas/ha = 10.000 m² ÷ (${nf(eh)} m × ${nf(sh)} m) = ${nf(pl, 0)}.${tl ? ` Tallos/ha = ${nf(pl, 0)} × ${nf(t, 1)} = ${nf(tl, 0)}.` : ''}${p ? ` Semilla = ${nf(pl, 0)} × ${nf(p, 0)} g ÷ 1.000 = ${nf(pl * p / 1000, 0)} kg/ha.` : ''}`, [['La densidad real de la papa es la de tallos: cada tallo principal se comporta como una planta, con sus raíces, estolones y tubérculos.', 'manual'], ['Más tallos dan más tubérculos por hectárea, pero más chicos. Por eso para semilla se busca más densidad que para consumo.', 'manual'], ['Los tallos por planta dependen de la variedad, el calibre y la edad fisiológica de la semilla: la brotación múltiple da más tallos.', 'manual']]);
    });
  },
  fertilizacion() {
    const REND = [25, 35, 45, 55];
    const N = { 'rojo-deg': [90, 140, 210, 300], 'rojo-leg': [60, 100, 180, 250], 'trumao-deg': [50, 75, 160, 220], 'trumao-leg': [40, 60, 75, 140] };
    const PX = [5, 10, 15, 20, 25];
    const P = { trumao: [[200, 100, 80, 60, 50], [330, 200, 120, 70, 60], [460, 360, 250, 150, 100], [600, 470, 350, 240, 140]], rojo: [[160, 90, 70, 50, 40], [250, 170, 110, 75, 60], [360, 280, 200, 110, 70], [440, 360, 280, 190, 110]] };
    const KX = [50, 100, 150, 200, 250];
    const K = [[140, 100, 80, 60, 50], [250, 140, 120, 100, 80], [360, 250, 160, 120, 100], [460, 350, 240, 180, 120]];
    V().innerHTML = `<div class="card"><div class="grid2"><div><label>Suelo</label><select id="f_s"><option value="trumao">Trumao</option><option value="rojo">Rojo arcilloso</option></select></div><div><label>Antecedente</label><select id="f_a"><option value="deg">Pradera degradada</option><option value="leg">Pradera leguminosa 3 años</option></select></div>
      ${campoN('f_r', 'Rendimiento esperado (t/ha)', 45)}${campoN('f_p', 'P Olsen (ppm)', 12)}${campoN('f_k', 'K disponible (ppm)', 120)}</div>
      <h3>Fertilizantes</h3><div class="grid3">${campoN('f_un', '% N del nitrogenado', 46)}${campoN('f_up', '% P₂O₅ del fosforado', 46)}${campoN('f_uk', '% K₂O del potásico', 60)}</div>
      <div id="f_res" class="okmsg"></div>
      <div class="tiny">Tablas de Sierra (1993) del manual INIA, interpoladas, para secano con 25-55 t/ha y pH 5,4-6,5. La tabla de potasio es de trumaos. Por defecto: urea 46 % N, superfosfato triple 46 % P₂O₅ y muriato 60 % K₂O. El N en dosis medias va todo a la plantación; sobre 180 U, 40 % en preabonadura y no más de 20 % a la aporca.</div></div>`;
    enVivo(() => {
      const s = $('#f_s').value, a = $('#f_a').value, r = vN('f_r'), pp = vN('f_p'), kk = vN('f_k');
      if (!r) { $('#f_res').innerHTML = 'Pon el rendimiento esperado.'; return; }
      const n = interp(REND, N[`${s}-${a}`], r);
      const p = pp != null ? interp2(REND, PX, P[s], r, pp) : null;
      const k = kk != null ? interp2(REND, KX, K, r, kk) : null;
      const un = vN('f_un'), up = vN('f_up'), uk = vN('f_uk');
      const fuera = r < 25 || r > 55 ? '<br><span class="tiny">El rendimiento está fuera del rango de la tabla (25-55 t/ha); se usa el extremo.</span>' : '';
      const pq = calcPq(`Las tablas traen valores para 25, 35, 45 y 55 t/ha (y para niveles fijos de P y K). Para ${nf(r, 0)} t/ha se interpola en línea recta entre los dos valores vecinos. Ej.: N ${s === 'trumao' ? 'en trumao' : 'en rojo arcilloso'} = ${n0(n)} kg/ha.`, [['La dosis depende de lo que exportará el cultivo (rendimiento esperado) menos lo que entrega el suelo (análisis).', 'manual'], ['En los suelos del sur, entre 50 y 70 % del efecto de la fertilización es del fósforo: los trumaos lo fijan y la papa explora poco el suelo. Por eso va localizado bajo y al lado de la semilla.', 'manual'], ['El potasio debe subir junto con el nitrógeno (relación N:K de 1:1 a 1:2,5). La papa es sensible al cloro: usar el muriato con moderación.', 'manual'], ['El exceso de nitrógeno atrasa la tuberización y la madurez, baja la calidad y oscurece la fritura.', 'fao']]);
      $('#f_res').innerHTML = `<b>N: ${n0(n)} kg/ha</b>${un ? ` → ${n0(n / un * 100)} kg/ha de nitrogenado` : ''}` + (p != null ? `<br><b>P₂O₅: ${n0(p)} kg/ha</b>${up ? ` → ${n0(p / up * 100)} kg/ha de fosforado` : ''}` : '') + (k != null ? `<br><b>K₂O: ${n0(k)} kg/ha</b>${uk ? ` → ${n0(k / uk * 100)} kg/ha de potásico` : ''}` : '') + fuera + `<br><span class="tiny">Producto = nutriente ÷ % del fertilizante × 100.</span>` + pq;
    });
  },
  demanda() {
    V().innerHTML = `<div class="card"><div class="grid2">${campoN('n_r', 'Rendimiento esperado (t/ha)', 40)}${campoN('n_s', 'Aporte de N del suelo (kg/ha, opcional)', '')}</div><div id="n_res"></div>
      <div class="tiny">Extracción por tonelada del programa de semilleros del sur: N 4,5; P 0,9; K 5; Mg 1; S 1; Ca 1,6 kg/t.</div></div>`;
    enVivo(() => {
      const r = vN('n_r'), sn = vN('n_s'); if (!r) { $('#n_res').innerHTML = ''; return; }
      const filas = G.DEMANDA.map(([n, k]) => [n, k, k * r]);
      const conv = { P: ['P₂O₅', 2.29], K: ['K₂O', 1.2], Mg: ['MgO', 1.66], Ca: ['CaO', 1.4] };
      $('#n_res').innerHTML = `<table class="tabla izq" style="margin-top:8px"><tr><th>Nutriente</th><th>kg/t</th><th>kg/ha</th><th>Como óxido</th></tr>${filas.map(([n, k, t]) => `<tr><td>${n}</td><td>${nf(k, 4)}</td><td><b>${nf(t, t < 1 ? 3 : 0)}</b></td><td>${conv[n] ? `${nf(t * conv[n][1], 0)} ${conv[n][0]}` : ''}</td></tr>`).join('')}</table>
        ${sn != null ? `<div class="okmsg">N a aplicar ≈ ${n0(r * 4.5)} − ${n0(sn)} = <b>${n0(Math.max(0, r * 4.5 - sn))} kg/ha</b></div>` : ''}` +
        calcPq(`Demanda = extracción por tonelada × rendimiento. Ej.: N = 4,5 kg/t × ${nf(r, 0)} t = ${nf(4.5 * r, 0)} kg/ha. Para pasar a óxido: P × 2,29 = P₂O₅; K × 1,2 = K₂O.`, [['La dosis es lo que exporta el cultivo menos lo que entrega el suelo. Por eso el programa aplica solo 80 kg de N para 40 t: sus suelos tienen mucha materia orgánica.', 'programas'], ['El fósforo se aplica muy por sobre la demanda porque los trumaos lo fijan: la dosis sale de las tablas por P Olsen, no solo de la extracción.', 'manual'], ['El N y el K deben subir juntos (N:K de 1:1 a 1:2,5).', 'manual']]);
    });
  },
  bases() {
    V().innerHTML = `<div class="card"><div class="tiny">Valores del análisis de suelo en meq/100 g (cmol/kg).</div><div class="grid2">${campoN('q_ca', 'Calcio (Ca)', 3)}${campoN('q_mg', 'Magnesio (Mg)', 0.6)}${campoN('q_k', 'Potasio (K)', 0.4)}${campoN('q_na', 'Sodio (Na)', 0.1)}</div>
      <label>¿El K viene en ppm?</label><select id="q_kp"><option value="no">No, en meq/100 g</option><option value="si">Sí, en ppm (se divide por 391)</option></select><div id="q_res"></div></div>`;
    enVivo(() => {
      const ca = vN('q_ca'), mg = vN('q_mg'), na = vN('q_na') || 0; let k = vN('q_k');
      if (!ca || !mg || k == null) { $('#q_res').innerHTML = ''; return; }
      if ($('#q_kp').value === 'si') k = k / 391;
      const sb = ca + mg + k + na;
      const R = [['Ca / suma de bases', 100 * ca / sb, 65, 85, '%'], ['Mg / suma de bases', 100 * mg / sb, 6, 12, '%'], ['K / suma de bases', 100 * k / sb, 2, 5, '%'], ['K / Mg', k / mg, 0.2, 0.3, ''], ['Ca / Mg', ca / mg, 4, 6, ''], ['Ca / K', ca / k, 15, 30, '']];
      $('#q_res').innerHTML = `<div class="kpi" style="margin-top:8px"><b>${nf(sb)}</b><span>suma de bases (meq/100 g)</span></div>` + R.map(([n, v, a, b, u]) => { const ok = v >= a && v <= b; return `<div class="vent"><span>${n}<br><span class="tiny">ideal ${String(a).replace('.', ',')}-${String(b).replace('.', ',')}${u}</span></span><span style="color:${ok ? 'var(--ok)' : 'var(--bad)'}"><b>${nf(v, u ? 0 : 2)}${u}</b> ${ok ? '✓' : v < a ? 'bajo' : 'alto'}</span></div>`; }).join('') +
        calcPq(`Suma de bases = Ca + Mg + K + Na = ${nf(ca)} + ${nf(mg)} + ${nf(k, 3)} + ${nf(na)} = ${nf(sb)}. Cada razón divide un catión por otro o por la suma.`, [['Los cationes compiten por entrar a la raíz: si uno está en exceso, frena la absorción de otro. El potasio alto frena al calcio y al magnesio; el calcio alto (por ejemplo, después de encalar) puede subir la necesidad de potasio.', 'manual'], ['En la papa el calcio del tubérculo influye en la calidad de la piel y en la brotación de la semilla.', 'fao'], ['Los rangos ideales son los que usa el programa de fertilización de semilleros.', 'programas']]);
    });
  },
  rendPapa() {
    V().innerHTML = `<div class="card"><div class="grid2">${campoN('r_l', 'Metros de hilera', 3, 0.1)}${campoN('r_e', 'Entre hileras (m)', 0.75, 0.01)}${campoN('r_p', 'Plantas', 10)}${campoN('r_t', 'Tubérculos', 80)}${campoN('r_k', 'Peso total (kg)', 6, 0.01)}</div><div id="r_r" class="okmsg"></div><div class="tiny">Para guardar muestreos y proyectar a cosecha, regístralos desde el lote.</div></div>`;
    enVivo(() => { const r = M.rendPapa({ largo_m: vN('r_l'), entre_hilera_m: vN('r_e'), plantas: vN('r_p'), tuberculos: vN('r_t'), peso_kg: vN('r_k') }); $('#r_r').innerHTML = r ? `<b>${n1(r.tha)} t/ha</b>${r.tubPlanta != null ? ` · ${n1(r.tubPlanta)} tub/planta` : ''}${r.pesoMedio != null ? ` · ${r.pesoMedio} g/tub` : ''}${r.plantasHa ? ` · ${n0(r.plantasHa)} plantas/ha` : ''}` + calcPq(`Superficie = ${nf(vN('r_l'))} m × ${nf(vN('r_e'))} m = ${nf(vN('r_l') * vN('r_e'))} m². t/ha = ${nf(vN('r_k'))} kg ÷ ${nf(vN('r_l') * vN('r_e'))} m² × 10 = ${nf(r.tha, 1)} (kg/m² × 10 = t/ha).`, [['Muestrear varios puntos representativos: un solo punto puede estar en una falla o en un manchón bueno.', 'general'], ['Tubérculos por planta y peso medio muestran si el rendimiento viene por número (densidad de tallos) o por tamaño (llenado).', 'manual']]) : 'Completa los datos.'; });
  },
  rendCereal() {
    V().innerHTML = `<div class="card"><div class="grid3">${campoN('k_e', 'Espigas/m²', 500)}${campoN('k_g', 'Granos/espiga', 40, 0.1)}${campoN('k_p', 'PMG (g)', 45, 0.1)}</div><div id="k_r" class="okmsg"></div><div class="tiny">kg/ha = espigas/m² × granos por espiga × PMG ÷ 100.</div></div>`;
    enVivo(() => { const k = M.rendCereal(vN('k_e'), vN('k_g'), vN('k_p')); $('#k_r').innerHTML = k ? `<b>${n0(k)} kg/ha</b> (${n1(k / 100)} qqm/ha)` + calcPq(`Granos/m² = ${nf(vN('k_e'), 0)} × ${nf(vN('k_g'), 1)} = ${nf(vN('k_e') * vN('k_g'), 0)}. Peso = granos × PMG ÷ 1.000 = ${nf(vN('k_e') * vN('k_g') * vN('k_p') / 1000, 0)} g/m², que por 10 da ${nf(k, 0)} kg/ha.`, [['El rendimiento se arma por etapas: las espigas se definen en macolla, los granos por espiga cerca de la espigadura y el peso del grano en el llenado. Saber qué componente falló dice en qué etapa estuvo el problema.', 'general']]) : 'Completa los datos.'; });
  }
};

// ---------- Más ----------
function vMas() {
  const items = [['aplic', 'Aplicaciones', 'Registro de todas las aplicaciones', () => ir(vAplicaciones, 'Aplicaciones', true)], ['prods', 'Mis productos', 'Productos con grupo, dosis y carencia', () => ir(vProductos, 'Mis productos', true)], ['impA', 'Importar aplicaciones (Excel)', 'Cargar las aplicaciones hechas desde la planilla', () => ir(vImportarApps, 'Importar aplicaciones', true)], ['afi', 'Vuelo de pulgones', 'Curva de vuelo de áfidos en grados día', () => ir(vAfidos, 'Vuelo de pulgones', true)], ['hist', 'Historial de condiciones', 'Días en que se pudo aplicar y atrasos, por solicitud', () => ir(vHistorial, 'Historial de condiciones', true)], ['msj', 'Mensajes a la gente', 'Avisos de INIA La Pampa; enviar uno a todos los teléfonos', () => ir(vMensajes, 'Mensajes', true)], ['ajustes', 'Ajustes', 'Nube, criterios y parámetros de los modelos', () => ir(vAjustes, 'Ajustes', true)], ['fuentes', 'Fuentes de la guía', 'Documentos usados', () => ir(vFuentes, 'Fuentes', true)]];
  V().innerHTML = `<div class="card">${items.map(([k, t, d]) => `<div class="vent" data-m="${k}" style="cursor:pointer"><span><b>${t}</b><br><span class="tiny">${d}</span></span><span class="tiny">›</span></div>`).join('')}</div><div class="tiny" style="text-align:center">AgroClima LP · versión 14</div>`;
  V().querySelectorAll('[data-m]').forEach(e => e.onclick = () => items.find(x => x[0] === e.dataset.m)[3]());
}
function vFuentes() {
  V().innerHTML = `<div class="card"><ul class="lst small">${Object.entries(G.FUENTES).map(([k, v]) => { const n = G.FICHAS.filter(f => (f.fuentes || []).includes(k)).length; return `<li>${esc(v)} <span class="tiny">(${n} ficha${n === 1 ? '' : 's'})</span></li>`; }).join('')}</ul></div>`;
}

// =====================================================================
// IMPORTAR EXCEL DE CULTIVOS
// Lee .xlsx (o .csv) sin librerías: el .xlsx es un zip con XML adentro.
// Columnas mínimas: N° de control, categoría, cultivo y fecha de plantación.
// Opcionales: variedad, potrero/nombre, superficie, latitud, longitud, emergencia, agricultor.
// =====================================================================
const XL = {};
XL.unzip = async function (buf) {
  const u8 = new Uint8Array(buf), dv = new DataView(buf), out = {};
  let e = -1; for (let i = u8.length - 22; i >= Math.max(0, u8.length - 66000); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('El archivo no es un Excel .xlsx válido. Si es .xls antiguo, ábrelo en Excel y guárdalo como .xlsx.');
  const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true);
  const td = new TextDecoder();
  for (let k = 0; k < n; k++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const met = dv.getUint16(p + 10, true), cs = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
    const name = td.decode(u8.subarray(p + 46, p + 46 + nl));
    p += 46 + nl + xl + cl;
    if (!/^xl\/(workbook\.xml|_rels\/workbook\.xml\.rels|sharedStrings\.xml|styles\.xml|worksheets\/[^/]+\.xml)$/.test(name)) continue;
    const ini = off + 30 + dv.getUint16(off + 26, true) + dv.getUint16(off + 28, true);
    const data = u8.subarray(ini, ini + cs);
    if (met === 0) out[name] = td.decode(data);
    else if (met === 8) out[name] = await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  }
  return out;
};
XL.leer = async function (file) {
  const nom = file.name.toLowerCase();
  if (nom.endsWith('.csv') || nom.endsWith('.txt')) {
    const t = (await file.text()).replace(/^﻿/, '');
    const sep = (t.split('\n')[0].match(/;/g) || []).length >= (t.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
    return t.split(/\r?\n/).filter(x => x.trim()).map(l => l.split(sep).map(c => c.replace(/^"|"$/g, '').trim()));
  }
  const z = await XL.unzip(await file.arrayBuffer()), P = s => new DOMParser().parseFromString(s, 'application/xml');
  const ss = z['xl/sharedStrings.xml'] ? [...P(z['xl/sharedStrings.xml']).getElementsByTagName('si')].map(si => [...si.getElementsByTagName('t')].map(t => t.textContent).join('')) : [];
  // formatos de fecha (para saber qué números son fechas)
  const fechaFmt = new Set();
  if (z['xl/styles.xml']) {
    const st = P(z['xl/styles.xml']), propios = {};
    [...st.getElementsByTagName('numFmt')].forEach(f => propios[f.getAttribute('numFmtId')] = f.getAttribute('formatCode'));
    const xfs = st.getElementsByTagName('cellXfs')[0];
    if (xfs) [...xfs.getElementsByTagName('xf')].forEach((x, i) => { const id = +x.getAttribute('numFmtId'); if ((id >= 14 && id <= 22) || (id >= 45 && id <= 47) || (propios[id] && /[dy]/i.test(propios[id].replace(/"[^"]*"|\[[^\]]*\]/g, '')))) fechaFmt.add(i); });
  }
  // primera hoja según el libro
  let hoja = Object.keys(z).filter(k => k.startsWith('xl/worksheets/')).sort()[0];
  try {
    const wb = P(z['xl/workbook.xml']), rid = wb.getElementsByTagName('sheet')[0].getAttribute('r:id');
    const rel = [...P(z['xl/_rels/workbook.xml.rels']).getElementsByTagName('Relationship')].find(r => r.getAttribute('Id') === rid);
    const t = rel.getAttribute('Target').replace(/^\/?(xl\/)?/, 'xl/'); if (z[t]) hoja = t;
  } catch (e) { }
  if (!hoja) throw new Error('No encontré hojas en el archivo.');
  const filas = [];
  [...P(z[hoja]).getElementsByTagName('row')].forEach(r => {
    const fila = [];
    [...r.getElementsByTagName('c')].forEach(c => {
      const ref = c.getAttribute('r') || '', col = ref.replace(/\d+/g, '').split('').reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1;
      const t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0], s = +c.getAttribute('s');
      let val = '';
      if (t === 's') val = ss[+(v ? v.textContent : 0)] ?? '';
      else if (t === 'inlineStr') val = [...c.getElementsByTagName('t')].map(x => x.textContent).join('');
      else if (v) { val = v.textContent; if (t !== 'str' && t !== 'b' && fechaFmt.has(s) && !isNaN(+val)) val = XL.serial(+val); }
      fila[col >= 0 ? col : fila.length] = String(val).trim();
    });
    filas[(+r.getAttribute('r') || filas.length + 1) - 1] = Array.from(fila, x => x ?? '');
  });
  return Array.from(filas, x => x || []);
};
XL.serial = n => { const d = new Date(Date.UTC(1899, 11, 30) + Math.round(n) * 864e5); return d.toISOString().slice(0, 10); };
XL.norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
XL.CAMPOS = [
  ['control', /\bcontrol\b|n ?ctrl|^n ?c$/],
  ['categoria', /categ/],
  ['cultivo', /cultivo|especie/],
  ['variedad', /variedad|cultivar/],
  ['emergencia', /emergen/],
  ['fecha', /plantac|siembra|f plant|fecha p|fecha s/],
  ['superficie', /superficie|\bsup\b|hectar|\bha\b/],
  ['lat', /^lat/], ['lon', /^lon|^lng/],
  ['este', /\beste\b|utm e|^x$|coord x|^e$/], ['norte', /\bnorte\b|utm n|^y$|coord y|^n$/], ['huso', /huso|^zona|^uso$/],
  ['hileras', /hilera/],
  ['estado', /^estado/], ['precedentes', /precedente|cultivo anterior/], ['loteSem', /lote.{0,4}semilla|semilla.{0,6}lote|lote hembra|lote de origen/], ['kgSem', /kg.{0,6}(semilla|sembrad)/],
  ['agricultor', /agricultor|productor|cliente|semillero|multiplicador/],
  ['nombre', /potrero|^lote$|nombre|predio|sector|campo/]
];
XL.mapear = function (filas) {
  let mejor = { i: -1, n: 0, m: {} };
  for (let i = 0; i < Math.min(20, filas.length); i++) {
    const m = {}; (filas[i] || []).forEach((c, j) => { const h = XL.norm(c); if (!h) return; const f = XL.CAMPOS.find(([k, re]) => !(k in m) && re.test(h)); if (f) m[f[0]] = j; });
    if (!('fecha' in m)) (filas[i] || []).forEach((c, j) => { if (XL.norm(c) === 'fecha' && !Object.values(m).includes(j)) m.fecha = j; });
    const n = Object.keys(m).length; if (n > mejor.n) mejor = { i, n, m };
  }
  return mejor;
};
XL.fecha = function (v) {
  if (v == null || v === '') return null; v = String(v).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(v)) return v.slice(0, 10);
  if (/^\d{5}(\.\d+)?$/.test(v)) return XL.serial(+v);
  const m = v.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/);
  if (m) { let y = +m[3]; if (y < 100) y += 2000; const d = `${y}-${pad(+m[2])}-${pad(+m[1])}`; return isNaN(new Date(d)) ? null : d; }
  return null;
};
XL.cultivo = function (v, def) {
  const s = XL.norm(v); if (!s) return def;
  if (/papa|patata|solanum/.test(s)) return 'papa'; if (/trigo/.test(s)) return 'trigo'; if (/avena/.test(s)) return 'avena'; if (/cebada/.test(s)) return 'cebada';
  return null;
};
XL.num = v => { if (v == null || v === '') return null; const n = +String(v).replace(/\s/g, '').replace(',', '.'); return isFinite(n) ? n : null; };

function vImportar() {
  const ultimo = DB.lotes.filter(l => l.lat != null).sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || ''))[0];
  V().innerHTML = `<div class="card"><h2>Importar planilla de cultivos</h2>
    <div class="small">Sube un Excel (.xlsx) o CSV con una fila por cultivo. Necesito como mínimo estas columnas: <b>N° de control, categoría, cultivo y fecha de plantación</b>. Si trae variedad, potrero, superficie, agricultor y la ubicación (UTM Este y Norte con huso, o latitud y longitud), también los tomo.</div>
    <input type="file" id="x_file" accept=".xlsx,.csv,.txt" style="margin-top:10px">
    <div id="x_msg"></div></div>
    <div id="x_prev"></div>
    ${porque('', fundLista([['Con la fecha de plantación o siembra y el punto GPS, la app baja el clima desde ese día y calcula sola los grados día, la etapa fenológica, la lluvia y el agua acumuladas, las alertas de tizón, alternaria y botritis (o de pulgones en cereales) y las ventanas de aplicación de cada lote.', 'general'], ['El N° de control sirve de llave: si vuelves a importar la misma planilla, se actualizan los lotes que ya tenías en vez de duplicarlos.', 'general']]))}`;
  $('#x_file').onchange = async ev => {
    const f = ev.target.files[0]; if (!f) return;
    $('#x_msg').innerHTML = '<div class="tiny"><span class="spin"></span> Leyendo planilla…</div>';
    try { const filas = await XL.leer(f); previsualizar(filas, ultimo); $('#x_msg').innerHTML = `<div class="tiny">${esc(f.name)} · ${filas.length} filas leídas.</div>`; }
    catch (e) { $('#x_msg').innerHTML = `<div class="error">${esc(e.message)}</div>`; }
  };
}
function previsualizar(filas, ultimo) {
  const mp = XL.mapear(filas);
  if (mp.i < 0 || !('fecha' in mp.m)) { $('#x_prev').innerHTML = `<div class="error">No encontré la columna de fecha de plantación. Revisa que la planilla tenga una fila de títulos (por ejemplo: N° control, Categoría, Cultivo, Fecha plantación).</div>`; return; }
  const M_ = mp.m, cel = (f, k) => k in M_ ? (f[M_[k]] ?? '') : '';
  const NOMBRES = { estado: 'Estado SAG', precedentes: 'Cultivos precedentes', loteSem: 'Lote de semilla', kgSem: 'Kg de semilla', control: 'N° control', categoria: 'Categoría', cultivo: 'Cultivo', variedad: 'Variedad', fecha: 'Fecha plantación', emergencia: 'Emergencia', superficie: 'Superficie', lat: 'Latitud', lon: 'Longitud', hileras: 'Entre hileras', agricultor: 'Agricultor', nombre: 'Potrero / nombre' };
  const st = { def: 'papa', lat: ultimo ? ultimo.lat : '', lon: ultimo ? ultimo.lon : '', fix: {}, incompletas: false };
  const armar = () => filas.slice(mp.i + 1).filter(f => f && f.some(x => String(x).trim())).map((f, k) => {
    const r = { fila: mp.i + 2 + k, control: String(cel(f, 'control')).trim(), categoria: String(cel(f, 'categoria')).trim(), variedad: String(cel(f, 'variedad')).trim(),
      cultivo: XL.cultivo(cel(f, 'cultivo'), st.def), cultivoTxt: String(cel(f, 'cultivo')).trim(), fecha: XL.fecha(cel(f, 'fecha')), emergencia: XL.fecha(cel(f, 'emergencia')),
      superficie: XL.num(cel(f, 'superficie')), lat: XL.num(cel(f, 'lat')), lon: XL.num(cel(f, 'lon')), este: XL.num(cel(f, 'este')), norte: XL.num(cel(f, 'norte')), huso: XL.num(cel(f, 'huso')) || 18, hileras: XL.num(cel(f, 'hileras')),
      agricultor: String(cel(f, 'agricultor')).trim(), nombre: String(cel(f, 'nombre')).trim(), prec: String(cel(f, 'precedentes')).trim(), estado: String(cel(f, 'estado')).trim(), loteSem: String(cel(f, 'loteSem')).trim(), kgSem: XL.num(cel(f, 'kgSem')), errs: [] };
    const fx = st.fix[r.fila] || {}; if (fx.cultivo) r.cultivo = fx.cultivo; if (fx.fecha) r.fecha = fx.fecha;
    if (!r.cultivo) r.errs.push(`cultivo "${r.cultivoTxt || 'vacío'}" no reconocido`);
    if (!r.fecha) r.errs.push('falta fecha de plantación'); else if (r.fecha > hoyStr()) { r.errs.push('fecha futura'); r.fecha = null; }
    // UTM: si vienen en columnas Este/Norte, o si pegaron UTM en las columnas de latitud/longitud
    if ((r.este == null || r.norte == null) && r.lat != null && r.lon != null && Math.abs(r.lat) > 90 && Math.abs(r.lon) > 180) { r.este = Math.min(r.lat, r.lon); r.norte = Math.max(r.lat, r.lon); r.lat = r.lon = null; }
    if (r.lat != null && (Math.abs(r.lat) > 90 || r.lon == null || Math.abs(r.lon) > 180)) { r.lat = r.lon = null; }
    r.ubic = r.lat != null ? 'GPS' : '';
    if (r.lat == null && r.este > 100000 && r.este < 900000 && r.norte > 1000000 && r.norte < 10000000) { const p = M.deUTM(r.este, r.norte, r.huso, true); r.lat = p.lat; r.lon = p.lon; r.ubic = `UTM ${r.huso}`; }
    { const cands = r.control ? DB.lotes.filter(l => l.numero_control && String(l.numero_control) === r.control && (!r.cultivo || !l.cultivo || l.cultivo === r.cultivo)) : []; r.existe = cands.length === 1 ? cands[0] : cands.find(l => r.nombre && l.nombre === r.nombre) || null; }
    return r;
  });
  const pintar = () => {
    const rs = armar(), ok = rs.filter(r => !r.errs.length), inc = rs.filter(r => r.errs.length);
    const aImportar = ok.concat(st.incompletas ? inc : []);
    const sinGps = aImportar.filter(r => r.lat == null);
    const fila = r => `<td>${r.fila}</td><td>${esc(r.control || '—')}</td><td>${esc(r.categoria || '—')}</td>`;
    $('#x_prev').innerHTML = `<div class="card"><h2>Revisión antes de importar</h2>
      <div class="small">Columnas reconocidas (fila ${mp.i + 1}): ${Object.keys(M_).map(k => `<span class="tag">${NOMBRES[k]}</span>`).join(' ')}</div>
      ${!('control' in M_) ? '<div class="aviso">No encontré la columna N° de control. Los lotes se crearán igual, pero al reimportar se duplicarán.</div>' : ''}
      ${!('cultivo' in M_) ? `<label>La planilla no trae columna de cultivo. ¿Qué cultivo son?</label><select id="x_def">${Object.entries(CULTIVOS).map(([k, v]) => `<option value="${k}" ${st.def === k ? 'selected' : ''}>${v}</option>`).join('')}</select>` : ''}
      <h3>Completas: ${ok.length}</h3>
      ${ok.length ? `<div style="overflow-x:auto"><table class="tabla izq"><thead><tr><th>Fila</th><th>N° control</th><th>Categoría</th><th>Cultivo</th><th>Variedad</th><th>Plantación</th><th>Ubicación</th><th></th></tr></thead><tbody>
        ${ok.map(r => `<tr>${fila(r)}<td>${CULTIVOS[r.cultivo]}</td><td>${esc(r.variedad || '—')}</td><td>${fFechaL(r.fecha)}</td><td>${r.ubic || 'punto común'}</td><td class="tiny">${r.existe ? 'actualiza' : 'nuevo'}</td></tr>`).join('')}</tbody></table></div>` : '<div class="tiny">Ninguna fila trae todos los datos.</div>'}
      ${inc.length ? `<h3>Incompletas: ${inc.length}</h3>
        <div class="tiny">No entran en el cálculo hasta tener cultivo y fecha. Puedes completarlas aquí mismo, o importarlas igual y completarlas después desde el lote.</div>
        <div style="overflow-x:auto"><table class="tabla izq"><thead><tr><th>Fila</th><th>N° control</th><th>Categoría</th><th>Falta</th><th>Cultivo</th><th>Plantación</th></tr></thead><tbody>
        ${inc.map(r => `<tr>${fila(r)}<td class="small" style="color:var(--bad)">${esc(r.errs.join(', '))}</td>
          <td><select data-fx="cultivo" data-f="${r.fila}"><option value="">${esc(r.cultivoTxt || '—')}</option>${Object.entries(CULTIVOS).map(([k, v]) => `<option value="${k}" ${r.cultivo === k ? 'selected' : ''}>${v}</option>`).join('')}</select></td>
          <td><input type="date" data-fx="fecha" data-f="${r.fila}" value="${r.fecha || ''}" max="${hoyStr()}"></td></tr>`).join('')}</tbody></table></div>
        <label class="chk"><input type="checkbox" id="x_inc" ${st.incompletas ? 'checked' : ''}>Importar también las ${inc.length} incompletas como pendientes</label>` : ''}
      ${sinGps.length ? `<h3>Punto GPS para ${sinGps.length} lote${sinGps.length > 1 ? 's' : ''} sin coordenadas</h3>
        <div class="tiny">El clima se baja de este punto. Párate en el campo y toma tu ubicación, o escríbela. Después puedes corregir cada lote por separado.</div>
        <button class="btn sec blk" id="x_gps" style="margin-top:6px">📍 Usar mi ubicación actual</button><div id="x_gmsg" class="tiny"></div>
        <div class="grid2"><div><label>Latitud</label><input type="number" step="0.00001" id="x_lat" value="${esc(st.lat)}" placeholder="-40.9"></div><div><label>Longitud</label><input type="number" step="0.00001" id="x_lon" value="${esc(st.lon)}" placeholder="-73.1"></div></div>` : ''}
      <div id="x_err"></div>
      <button class="btn blk" id="x_ok" style="margin-top:10px" ${aImportar.length ? '' : 'disabled'}>Importar ${ok.length} completa${ok.length === 1 ? '' : 's'}${st.incompletas && inc.length ? ` y ${inc.length} pendiente${inc.length === 1 ? '' : 's'}` : ''}</button></div>`;
    if ($('#x_def')) $('#x_def').onchange = e => { st.def = e.target.value; pintar(); };
    if ($('#x_inc')) $('#x_inc').onchange = e => { st.incompletas = e.target.checked; pintar(); };
    V().querySelectorAll('[data-fx]').forEach(el => el.onchange = () => { const f = st.fix[el.dataset.f] || (st.fix[el.dataset.f] = {}); f[el.dataset.fx] = el.value; pintar(); });
    if ($('#x_lat')) { $('#x_lat').oninput = e => st.lat = e.target.value; $('#x_lon').oninput = e => st.lon = e.target.value; }
    if ($('#x_gps')) $('#x_gps').onclick = async () => {
      $('#x_gmsg').innerHTML = '<span class="spin"></span> Buscando señal GPS…';
      try { const p = await pedirGPS(); st.lat = p.lat; st.lon = p.lon; pintar(); $('#x_gmsg').textContent = `Ubicación tomada (± ${p.prec} m).`; }
      catch (e) { $('#x_gmsg').innerHTML = `<span style="color:var(--bad)">${esc(e.message)}</span>`; }
    };
    $('#x_ok').onclick = () => {
      const pOk = st.lat !== '' && st.lon !== '' && Math.abs(+st.lat) <= 90 && Math.abs(+st.lon) <= 180;
      if (sinGps.length && !pOk) { $('#x_err').innerHTML = '<div class="error">Falta el punto GPS para los lotes que no traen coordenadas.</div>'; return; }
      let nuevos = 0, act = 0, pend = 0; const ahora = new Date().toISOString();
      aImportar.forEach(r => {
        const base = r.existe ? clon(r.existe) : { id: uid(), susceptibilidad: 'susceptible', activo: true, created_at: ahora };
        const nombre = r.nombre || [r.control ? `N° ${r.control}` : '', r.variedad, r.categoria].filter(Boolean).join(' · ') || `Fila ${r.fila}`;
        const notas = [base.notas && !/^(Agricultor|Cultivo en planilla|Semilla):/.test(base.notas) ? base.notas : '', r.agricultor ? `Agricultor: ${r.agricultor}` : '', r.loteSem || r.kgSem ? `Semilla: ${r.loteSem ? 'lote ' + r.loteSem : ''}${r.kgSem ? ` (${n0(r.kgSem)} kg)` : ''}` : '', !r.cultivo && r.cultivoTxt ? `Cultivo en planilla: ${r.cultivoTxt}` : ''].filter(Boolean).join(' · ');
        if (r.prec) base.norma = Object.assign({ chk: {} }, base.norma || {}, { precedentes: r.prec.split(/\s*,\s*/).map(x => x.trim()).filter(Boolean) });
        if (/inscrit|aprob|acept/i.test(r.estado || '')) { base.norma = Object.assign({ chk: {} }, base.norma || {}); base.norma.chk = Object.assign({}, base.norma.chk, { inscrito: true }); }
        Object.assign(base, { nombre: r.existe && !r.nombre ? base.nombre : nombre, cultivo: r.cultivo || null, variedad: r.variedad || base.variedad || '', numero_control: r.control || base.numero_control || null,
          categoria: r.categoria || base.categoria || null, fecha_plantacion: r.fecha || null, fecha_emergencia: r.emergencia || base.fecha_emergencia || null,
          superficie_ha: r.superficie ?? base.superficie_ha ?? null, distancia_hileras_m: r.hileras ?? base.distancia_hileras_m ?? null,
          lat: r.lat ?? base.lat ?? +st.lat, lon: r.lon ?? base.lon ?? +st.lon, utm_huso: r.huso || base.utm_huso || 18, notas, updated_at: ahora });
        guardarRegistro('lotes', base); delete memClima[base.id]; if (r.errs.length) pend++; else r.existe ? act++ : nuevos++;
      });
      toast(`${nuevos} lotes nuevos${act ? `, ${act} actualizados` : ''}${pend ? `, ${pend} pendientes por completar` : ''}`, 4000);
      pila = [{ fn: vInicio, titulo: 'AgroClima LP' }]; ir._act = { fn: vResumen, titulo: 'Resumen de lotes' };
      $('#titulo').textContent = 'Resumen de lotes'; $('#btnAtras').style.display = ''; vResumen();
    };
  };
  pintar();
}

// ---------- Resumen de todos los lotes en una tabla (para PDF / CSV) ----------
async function vResumen() {
  const pendR = DB.lotes.filter(l => l.activo !== false && !loteCompleto(l));
  const lotes = DB.lotes.filter(l => l.activo !== false && loteCompleto(l)).sort((a, b) => String(a.numero_control || a.nombre).localeCompare(String(b.numero_control || b.nombre), 'es', { numeric: true }));
  if (!lotes.length) { V().innerHTML = '<div class="card vacio">No hay lotes activos.</div>'; return; }
  V().innerHTML = `<div class="card"><div class="row"><div class="grow small muted">${lotes.length} lotes activos · clima al ${fFechaL(hoyStr())}</div><button class="btn sec" id="r_csv">Descargar CSV</button></div>
    <div class="tiny" id="r_prog"><span class="spin"></span> Calculando 0 de ${lotes.length}…</div>
    <div style="overflow-x:auto;margin-top:8px"><table class="tabla" id="r_tab"><thead><tr><th>N° control</th><th>Categoría</th><th>Cultivo · variedad</th><th>UTM (E / N)</th><th>Plantación</th><th>Días</th><th>GD acum.</th><th>Etapa</th><th>Lluvia acum. (mm)</th><th>Lluvia 7 d</th><th>Decisión</th><th>Próxima ventana</th></tr></thead>
    <tbody>${lotes.map(l => `<tr data-id="${l.id}" style="cursor:pointer"><td>${esc(l.numero_control || '—')}</td><td>${esc(l.categoria || '—')}</td><td>${CULTIVOS[l.cultivo]}${l.variedad ? ' · ' + esc(l.variedad) : ''}</td><td>${utmCorto(l)}</td><td>${fFechaL(l.fecha_plantacion)}</td><td>${M.difDias(l.fecha_plantacion, hoyStr())}</td><td colspan="6" class="tiny">…</td></tr>`).join('')}</tbody></table></div>
    <div class="tiny" style="margin-top:6px">Toca una fila para ver el detalle del lote con el porqué de cada decisión.</div>${pendR.length ? `<div class="aviso" style="margin-top:8px">${pendR.length} lote${pendR.length > 1 ? 's' : ''} pendiente${pendR.length > 1 ? 's' : ''} por completar (falta cultivo o fecha). Están al final de la lista de Lotes.</div>` : ''}</div>
    ${porque('', fundLista([['Grados día: el desarrollo del cultivo depende de la temperatura acumulada sobre la base (papa 2 °C, cereales 0 °C), no de los días de calendario. Por eso dos lotes plantados el mismo día pueden estar en etapas distintas si están en puntos con clima distinto.', 'inifap'], ['La lluvia acumulada desde plantación orienta sobre el riego y sobre el lavado de los productos de contacto; la de los últimos 7 días se relaciona con el riesgo de tizón.', 'general'], ['La decisión resume las alertas de enfermedades del lote. La ventana considera el viento bajo el límite, la ausencia de lluvia, la temperatura y el horario.', 'general']]))}`;
  const filas = {};
  V().querySelectorAll('#r_tab tbody tr').forEach(tr => tr.onclick = () => { const l = DB.lotes.find(x => x.id === tr.dataset.id); ir(() => vLote(l.id), l.nombre, true); });
  let n = 0;
  for (const l of lotes) {
    const tr = V().querySelector(`#r_tab tr[data-id="${l.id}"]`); if (!tr) return;
    try {
      const c = await climaLote(l, false), A = analizarLote(l, c.h), hd = A.hd || {};
      const pp7 = A.pas.slice(-7).reduce((t, d) => t + d.pp, 0), v = A.ven.lista[0];
      const ven = v ? `${fFecha(v.ini)} ${fHora(v.ini)}–${pad(+fHora(v.fin).slice(0, 2) + 1)}:00` : 'Sin ventana 72 h';
      filas[l.id] = { gd: n0(hd.gdAc), et: A.et ? A.et.actual : '—', pp: n1(hd.ppAc), pp7: n1(pp7), dec: A.dec.global, ven };
      tr.lastElementChild.remove();
      tr.insertAdjacentHTML('beforeend', `<td>${n0(hd.gdAc)}</td><td style="text-align:left">${A.et ? `<span style="display:inline-flex;align-items:center;gap:4px">${dibujoEtapa(l.cultivo, A.et.i, 34)}${esc(A.et.actual)}</span>` : '—'}</td><td>${n1(hd.ppAc)}</td><td>${n1(pp7)}</td><td>${badge(A.dec.global)}</td><td>${ven}</td>`);
    } catch (e) { tr.lastElementChild.textContent = e.message; }
    n++; const pr = $('#r_prog'); if (pr) pr.innerHTML = n < lotes.length ? `<span class="spin"></span> Calculando ${n} de ${lotes.length}…` : 'Listo. Para guardarlo en PDF usa el botón PDF de arriba.';
  }
  $('#r_csv').onclick = () => {
    const cab = ['N° control', 'Categoría', 'Cultivo', 'Variedad', 'Plantación', 'Días', 'GD acumulados', 'Etapa', 'Lluvia acumulada mm', 'Lluvia 7 días mm', 'Decisión', 'Próxima ventana', 'UTM Este', 'UTM Norte', 'Huso', 'Latitud', 'Longitud'];
    const lin = lotes.map(l => { const f = filas[l.id] || {}; return [l.numero_control || '', l.categoria || '', CULTIVOS[l.cultivo], l.variedad || '', l.fecha_plantacion, M.difDias(l.fecha_plantacion, hoyStr()), f.gd || '', f.et || '', f.pp || '', f.pp7 || '', f.dec || '', f.ven || '', ...(u => u ? [u.e, u.n, u.zona] : ['', '', ''])(utmDe(l)), l.lat, l.lon].map(x => String(x).replace(/;/g, ',')).join(';'); });
    const blob = new Blob(['﻿' + cab.join(';') + '\n' + lin.join('\n')], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `resumen_lotes_${hoyStr()}.csv`; a.click();
  };
}


// ---------- UTM y mapas ----------
const loteCompleto = l => !!(l && l.fecha_plantacion && CULTIVOS[l.cultivo] && l.lat != null && l.lon != null);
const utmDe = l => l && l.lat != null && l.lon != null ? M.aUTM(+l.lat, +l.lon, +l.utm_huso || 18) : null;
const utmTxt = l => { const u = utmDe(l); return u ? `UTM ${u.zona}S E ${u.e} · N ${u.n}` : ''; };
const utmCorto = l => { const u = utmDe(l); return u ? `${u.e} / ${u.n}` : '—'; };
const CAPAS = {
  sat: () => L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, maxNativeZoom: 18, attribution: 'Imágenes © Esri' }),
  calles: () => L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' })
};
function mapaBase(idDiv, centro, zoom) {
  if (typeof L === 'undefined') { const d = $('#' + idDiv); if (d) d.innerHTML = '<div class="tiny" style="padding:10px">El mapa no está disponible.</div>'; return null; }
  const map = L.map(idDiv, { zoomControl: true, attributionControl: true }).setView(centro, zoom);
  map.attributionControl.setPrefix('Leaflet');
  let capa = (UI.capa === 'calles' ? CAPAS.calles : CAPAS.sat)().addTo(map);
  const Sw = L.Control.extend({ options: { position: 'topright' }, onAdd() {
    const b = L.DomUtil.create('div', 'mapsw');
    b.innerHTML = `<span data-c="sat">Satélite</span><span data-c="calles">Calles</span>`;
    const marcar = () => b.querySelectorAll('span').forEach(x => x.classList.toggle('on', x.dataset.c === (UI.capa || 'sat')));
    b.querySelectorAll('span').forEach(x => x.onclick = e => { L.DomEvent.stop(e); UI.capa = x.dataset.c; LS.set('ac_ui', UI); map.removeLayer(capa); capa = CAPAS[UI.capa]().addTo(map); marcar(); });
    marcar(); L.DomEvent.disableClickPropagation(b); return b;
  } });
  map.addControl(new Sw());
  setTimeout(() => map.invalidateSize(), 120);
  return map;
}
// Mapa chico del formulario: tocar para marcar el punto
function mapaPunto(idDiv, lat, lon, alMarcar) {
  const hay = lat != null && lon != null && lat !== '' && lon !== '';
  const map = mapaBase(idDiv, hay ? [+lat, +lon] : [-40.91, -73.16], hay ? 16 : 11); if (!map) return null;
  const ico = L.divIcon({ className: 'pin', html: '<i></i>', iconSize: [22, 22], iconAnchor: [11, 11] });
  let mk = hay ? L.marker([+lat, +lon], { icon: ico, draggable: true }).addTo(map) : null;
  const poner = (la, lo) => { if (!mk) { mk = L.marker([la, lo], { icon: ico, draggable: true }).addTo(map); mk.on('dragend', () => { const p = mk.getLatLng(); alMarcar(+p.lat.toFixed(6), +p.lng.toFixed(6)); }); } else mk.setLatLng([la, lo]); };
  if (mk) mk.on('dragend', () => { const p = mk.getLatLng(); alMarcar(+p.lat.toFixed(6), +p.lng.toFixed(6)); });
  map.on('click', e => { poner(e.latlng.lat, e.latlng.lng); alMarcar(+e.latlng.lat.toFixed(6), +e.latlng.lng.toFixed(6)); });
  return { mover(la, lo) { if (isFinite(la) && isFinite(lo) && Math.abs(la) <= 90 && Math.abs(lo) <= 180 && la && lo) { poner(la, lo); map.setView([la, lo], Math.max(map.getZoom(), 15)); } } };
}
const COLOR_DEC = { APLICAR: '#c62828', VIGILAR: '#e0a100', PROTEGIDO: '#1e63b5', 'NO APLICAR': '#2e7d32', 'SOLO CLIMA': '#777' };
async function vMapa() {
  const lotes = DB.lotes.filter(l => l.activo !== false && loteCompleto(l));
  V().innerHTML = `<div class="card" style="padding:8px"><div id="m_map" class="mapa" style="height:calc(100vh - 250px);min-height:320px"></div>
    <div class="row" style="margin-top:8px;flex-wrap:wrap;gap:6px"><button class="btn sec" id="m_yo">📍 Dónde estoy</button><button class="btn sec" id="m_todo">Ver todos</button><span class="tiny grow" id="m_prog"></span></div>
    <div class="leyenda tiny" style="margin-top:6px">${Object.entries(COLOR_DEC).map(([k, c]) => `<span><i style="background:${c}"></i>${k === 'SOLO CLIMA' ? 'Sin modelo' : k.charAt(0) + k.slice(1).toLowerCase()}</span>`).join('')}<span><i style="background:#fff;border:2px solid #333"></i>Calculando</span></div></div>
    ${porque('', fundLista([['El color de cada punto es la decisión del lote hoy, calculada con el clima de su propio punto GPS. Por eso dos lotes vecinos pueden tener colores distintos si uno ya está protegido o si su cultivo está en otra etapa.', 'general'], ['Ver los lotes juntos ayuda a ordenar la ruta de aplicación: partir por los que dicen APLICAR y aprovechar la misma ventana de viento para los cercanos.', 'general'], ['Las coordenadas UTM se muestran en WGS84 huso 18 sur, igual que en las solicitudes al SAG.', 'general']]))}`;
  if (!lotes.length) { $('#m_map').innerHTML = '<div class="vacio">No hay lotes con punto GPS.</div>'; return; }
  const map = mapaBase('m_map', [lotes[0].lat, lotes[0].lon], 13); if (!map) return;
  const bounds = L.latLngBounds(lotes.map(l => [l.lat, l.lon]));
  const todo = () => lotes.length > 1 ? map.fitBounds(bounds.pad(0.25), { maxZoom: 16 }) : map.setView([lotes[0].lat, lotes[0].lon], 16);
  todo(); $('#m_todo').onclick = todo;
  const mks = {};
  lotes.forEach(l => {
    const m = L.circleMarker([l.lat, l.lon], { radius: 9, color: '#222', weight: 2, fillColor: '#fff', fillOpacity: 1 }).addTo(map);
    m.bindTooltip(esc(l.numero_control || l.nombre), { permanent: true, direction: 'right', offset: [8, 0], className: 'etq' });
    const pop = dec => `<b>${esc(l.nombre)}</b><br>${l.numero_control ? `N° ${esc(l.numero_control)} · ` : ''}${l.categoria ? esc(l.categoria) + ' · ' : ''}${CULTIVOS[l.cultivo]}${l.variedad ? ' ' + esc(l.variedad) : ''}<br>Plantación ${fFechaL(l.fecha_plantacion)}<br>${utmTxt(l)}${dec ? `<br>${dec}` : ''}<br><a href="#" data-lote="${l.id}">Ver lote</a> · <a href="https://www.google.com/maps?q=${l.lat},${l.lon}" target="_blank" rel="noopener">Google Maps</a>`;
    m.bindPopup(pop()); m._pop = pop; mks[l.id] = m;
  });
  map.on('popupopen', e => { const a = e.popup.getElement().querySelector('[data-lote]'); if (a) a.onclick = ev => { ev.preventDefault(); const l = DB.lotes.find(x => x.id === a.dataset.lote); ir(() => vLote(l.id), l.nombre, true); }; });
  let yo = null;
  $('#m_yo').onclick = async () => { $('#m_prog').textContent = 'Buscando GPS…'; try { const p = await pedirGPS(); if (yo) map.removeLayer(yo); yo = L.circleMarker([p.lat, p.lon], { radius: 7, color: '#fff', weight: 3, fillColor: '#1a73e8', fillOpacity: 1 }).addTo(map).bindTooltip('Tú', { permanent: true, direction: 'top' }); map.setView([p.lat, p.lon], Math.max(map.getZoom(), 15)); $('#m_prog').textContent = `Tú: ${utmTxt({ lat: p.lat, lon: p.lon })}`; } catch (e) { $('#m_prog').textContent = e.message; } };
  let n = 0;
  for (const l of lotes) {
    try { const c = await climaLote(l, false), A = analizarLote(l, c.h), d = A.dec.global; const m = mks[l.id]; if (!m || !m._map) return; m.setStyle({ fillColor: COLOR_DEC[d] || '#777' }); m.setPopupContent(m._pop(badge(d) + (A.et ? ' ' + esc(A.et.actual) : ''))); } catch (e) { }
    n++; const pr = $('#m_prog'); if (pr && !pr.textContent.startsWith('Tú')) pr.textContent = n < lotes.length ? `Calculando decisiones ${n} de ${lotes.length}…` : `${lotes.length} lotes`;
  }
}

// =====================================================================
// DIBUJOS DE ESTADOS FENOLÓGICOS (esquemas propios, simplificados)
// Línea de suelo en y=88. Se dibujan con líneas y rellenos simples para que se lean igual en blanco y negro.
// =====================================================================
const DIB = {};
DIB.hojaPapa = (x, y, ang, t, col) => { // hoja compuesta: raquis con 2 pares de folíolos y uno terminal
  const r = ang * Math.PI / 180, dx = Math.cos(r) * t, dy = Math.sin(r) * t;
  let h = `<path d="M${x} ${y} L${x + dx} ${y + dy}" stroke="#2f5d2a" stroke-width="1.2"/>`;
  [0.45, 0.75].forEach(f => { const px = x + dx * f, py = y + dy * f; h += `<ellipse cx="${px - dy * 0.18}" cy="${py + dx * 0.18}" rx="${t * 0.17}" ry="${t * 0.1}" transform="rotate(${ang - 30} ${px - dy * 0.18} ${py + dx * 0.18})" fill="${col}" stroke="#2f5d2a" stroke-width=".6"/><ellipse cx="${px + dy * 0.18}" cy="${py - dx * 0.18}" rx="${t * 0.17}" ry="${t * 0.1}" transform="rotate(${ang + 30} ${px + dy * 0.18} ${py - dx * 0.18})" fill="${col}" stroke="#2f5d2a" stroke-width=".6"/>`; });
  return h + `<ellipse cx="${x + dx}" cy="${y + dy}" rx="${t * 0.2}" ry="${t * 0.12}" transform="rotate(${ang} ${x + dx} ${y + dy})" fill="${col}" stroke="#2f5d2a" stroke-width=".6"/>`;
};
DIB.papa = function (i) {
  const H = [0, 9, 20, 30, 44, 50, 52, 46, 18][i], col = i === 7 ? '#c9c06a' : i === 8 ? '#a08b62' : '#6fae5a';
  const tub = [0, 0, 0, 2, 4, 7, 10, 11, 11][i], est = i >= 2;
  let s = `<rect x="0" y="88" width="120" height="52" fill="#efe6d6"/><line x1="0" y1="88" x2="120" y2="88" stroke="#7a6a4f" stroke-width="1.5"/>`;
  s += `<ellipse cx="60" cy="112" rx="11" ry="8" fill="${i >= 5 ? '#d8cfb6' : '#e9d9a6'}" stroke="#7a6a4f"/>`; // semilla madre
  if (i === 0) s += `<path d="M60 104 q2 -6 0 -11" stroke="#7fa36a" stroke-width="2" fill="none"/><circle cx="60" cy="93" r="1.6" fill="#7fa36a"/>`;
  // raíces
  s += `<path d="M52 116 q-10 8 -16 16 M68 116 q10 8 16 16 M58 119 q-2 9 -6 15 M63 119 q3 9 7 15" stroke="#9c8a6a" stroke-width=".8" fill="none"/>`;
  if (est) { // estolones
    [[-1, 100], [1, 98], [-1, 106]].forEach(([d, y], k) => { if (k === 2 && i < 4) return; const x2 = 60 + d * (14 + Math.min(i, 6) * 3.2); s += `<path d="M60 ${y} Q${60 + d * 8} ${y + 3} ${x2} ${y + 2}" stroke="#bfa98a" stroke-width="1.3" fill="none"/>`; if (tub) s += `<ellipse cx="${x2 + d * tub * 0.6}" cy="${y + 2}" rx="${tub}" ry="${tub * 0.75}" fill="#ead9a0" stroke="#7a6a4f"/>`; });
  }
  if (i >= 1) {
    const top = 88 - H;
    if (i === 8) { s += `<path d="M58 88 L50 ${top + 4} M62 88 L70 ${top + 6} M60 88 L61 ${top}" stroke="${col}" stroke-width="1.6" fill="none"/>`; }
    else {
      s += `<path d="M60 88 L60 ${top}" stroke="#2f5d2a" stroke-width="2"/>`;
      if (i >= 3) s += `<path d="M60 ${88 - H * 0.35} L${46} ${top + 8} M60 ${88 - H * 0.45} L${74} ${top + 6}" stroke="#2f5d2a" stroke-width="1.6"/>`;
      const n = [0, 1, 2, 3, 4, 5, 5, 4][i];
      for (let k = 0; k < n; k++) { const y = 88 - H * (0.3 + 0.65 * (k + 1) / (n + 0.5)), lado = k % 2 ? 1 : -1, t = 8 + Math.min(i, 5) * 2.2; s += DIB.hojaPapa(60, y, lado > 0 ? -25 : -155, t, col); }
      if (i >= 3) { s += DIB.hojaPapa(46, top + 8, -140, 12, col) + DIB.hojaPapa(74, top + 6, -40, 12, col); }
      s += `<ellipse cx="60" cy="${top}" rx="${3 + Math.min(i, 5)}" ry="${2 + Math.min(i, 5) * 0.6}" fill="${col}" stroke="#2f5d2a" stroke-width=".6"/>`;
      if (i === 4) [[56, top - 6], [62, top - 8], [67, top - 4]].forEach(([x, y]) => { s += `<line x1="60" y1="${top}" x2="${x}" y2="${y}" stroke="#2f5d2a" stroke-width=".7"/>`; for (let p = 0; p < 5; p++) { const a = p * 72 * Math.PI / 180; s += `<circle cx="${x + Math.cos(a) * 2.2}" cy="${y + Math.sin(a) * 2.2}" r="1.6" fill="#fff" stroke="#6b4fa0" stroke-width=".6"/>`; } s += `<circle cx="${x}" cy="${y}" r="1" fill="#e8c400"/>`; });
      if (i === 7) s += `<path d="M48 ${top + 20} l4 3 M72 ${top + 16} l-4 3" stroke="#7a6a4f" stroke-width="1"/>`;
    }
  }
  return s;
};
DIB.tallo = (x0, ang, largo, col, hojas, espiga, tipoEsp, grano) => {
  const r = (90 - ang) * Math.PI / 180, x1 = x0 + Math.cos(r) * largo, y1 = 88 - Math.sin(r) * largo;
  let s = `<path d="M${x0} 88 Q${x0 + (x1 - x0) * 0.2} ${88 - largo * 0.5} ${x1} ${y1}" stroke="${col}" stroke-width="1.6" fill="none"/>`;
  for (let k = 0; k < hojas; k++) { const f = 0.25 + 0.6 * k / Math.max(1, hojas), px = x0 + (x1 - x0) * f, py = 88 - (88 - y1) * f, d = k % 2 ? 1 : -1; s += `<path d="M${px} ${py} q${d * 10} -4 ${d * 18} 4 q${-d * 8} -2 ${-d * 18} -1" fill="${col}" stroke="#2f5d2a" stroke-width=".5"/>`; }
  if (espiga) {
    if (tipoEsp === 'panoja') { for (let k = 0; k < 6; k++) { const yy = y1 - 2 - k * 3.2, d = k % 2 ? 1 : -1; s += `<path d="M${x1} ${yy + 2} q${d * 4} -1 ${d * 7} 3" stroke="${col}" stroke-width=".8" fill="none"/><ellipse cx="${x1 + d * 7}" cy="${yy + 6}" rx="1.4" ry="2.4" fill="${grano}" stroke="#2f5d2a" stroke-width=".4"/>`; } s += `<line x1="${x1}" y1="${y1}" x2="${x1}" y2="${y1 - 20}" stroke="${col}" stroke-width="1"/>`; }
    else { const L = espiga === 0.5 ? 8 : 16; for (let k = 0; k < (espiga === 0.5 ? 3 : 6); k++) { const yy = y1 - 3 - k * 2.6; s += `<ellipse cx="${x1 - 1.6}" cy="${yy}" rx="1.7" ry="2.4" fill="${grano}" stroke="#2f5d2a" stroke-width=".4"/><ellipse cx="${x1 + 1.6}" cy="${yy - 1.2}" rx="1.7" ry="2.4" fill="${grano}" stroke="#2f5d2a" stroke-width=".4"/>`; if (tipoEsp === 'barba') s += `<line x1="${x1 + 1.6}" y1="${yy - 3}" x2="${x1 + 4}" y2="${yy - 12}" stroke="#8a8a5a" stroke-width=".4"/>`; } }
  }
  return s;
};
DIB.cereal = function (i, cultivo) {
  const col = i >= 10 ? '#c8ae6a' : i === 9 ? '#b8b860' : '#6fae5a', tipo = cultivo === 'avena' ? 'panoja' : cultivo === 'cebada' ? 'barba' : 'espiga';
  const grano = i >= 10 ? '#d9b866' : i === 9 ? '#d6cf8a' : i === 8 ? '#a8cf8a' : '#7fb86a';
  let s = `<rect x="0" y="88" width="120" height="52" fill="#efe6d6"/><line x1="0" y1="88" x2="120" y2="88" stroke="#7a6a4f" stroke-width="1.5"/>`;
  s += `<ellipse cx="60" cy="98" rx="3" ry="2" fill="#e2c787" stroke="#7a6a4f" stroke-width=".6"/>`;
  s += `<path d="M59 100 q-4 10 -10 20 M60 100 q1 12 0 24 M61 100 q5 10 11 19" stroke="#9c8a6a" stroke-width=".7" fill="none"/>`;
  if (i === 0) return s + `<path d="M60 96 q1 -3 0 -5" stroke="#9cbf7a" stroke-width="1.4" fill="none"/>`;
  const H = [0, 8, 14, 18, 34, 46, 54, 56, 56, 55, 52][i];
  const hojas = [0, 1, 3, 3, 3, 4, 4, 4, 4, 4, 3][i];
  const esp = i >= 6 ? (i === 6 ? 0.5 : 1) : 0;
  const n = i >= 3 ? 3 : 1;
  for (let k = 0; k < n; k++) { const ang = n === 1 ? 0 : [-14, 0, 14][k] * (i >= 4 ? 0.55 : 1), larg = H * (k === 1 || n === 1 ? 1 : 0.88), inc = i >= 10 && esp ? 6 : 0; s += DIB.tallo(60, ang + inc * (k - 1), larg, col, hojas, esp, tipo, grano); }
  if (i >= 4 && i <= 5) s += `<circle cx="60" cy="${88 - H * 0.35}" r="1.6" fill="#2f5d2a"/>`;
  if (i === 7) for (let k = 0; k < 4; k++) s += `<rect x="${tipo === 'panoja' ? 66 : 63}" y="${88 - H - 4 - k * 3}" width="2.4" height="1.2" fill="#e8c400" stroke="#7a6a00" stroke-width=".3"/>`;
  return s;
};
function dibujoEtapa(cultivo, i, ancho) {
  const cont = cultivo === 'papa' ? DIB.papa(i) : DIB.cereal(i, cultivo);
  return `<svg viewBox="0 24 120 102" width="${ancho || 120}" height="${Math.round((ancho || 120) * 102 / 120)}" role="img" aria-label="Esquema del estado">${cont}</svg>`;
}
function idxEtapa(l, nombre) { const et = (CFG[l.cultivo] || CFG.papa).etapas; const k = et.findIndex(e => e.n === nombre); return k < 0 ? 0 : k; }
// Galería para comparar en terreno
function vEstados(cultivo) {
  cultivo = cultivo || vEstados._c || 'papa'; vEstados._c = cultivo;
  const et = (CFG[cultivo] || CFG.papa).etapas;
  V().innerHTML = `<div class="grid2" style="grid-template-columns:repeat(4,1fr);margin-bottom:10px">${Object.entries(CULTIVOS).map(([k, v]) => `<button class="btn ${k === cultivo ? '' : 'sec'}" data-c="${k}">${v}</button>`).join('')}</div>
    <div class="card"><div class="tiny">Esquemas simplificados para comparar con lo que ves en el potrero. Debajo de cada uno: los grados día con que el modelo espera ese estado (base ${(CFG[cultivo] || CFG.papa).base} °C).</div>
    <div class="galeria">${et.map((e, i) => `<div class="est">${dibujoEtapa(cultivo, i, 110)}<b>${esc(e.n)}</b><span class="tiny">${e.gd} GD</span>${claveEtapa(cultivo, i) ? `<span class="tiny">${esc(claveEtapa(cultivo, i))}</span>` : ''}</div>`).join('')}</div></div>
    ${porque('', fundLista([['Los grados día ordenan las etapas, pero la variedad, la semilla y el manejo las mueven. Por eso conviene confirmar en terreno y dejar registrado lo que ves: el modelo se corrige con tu observación.', 'inifap'], ['En cereales se usa la escala Zadoks (Z): el primer dígito es la fase (1 hojas, 2 macollos, 3 encañado, 5 espigadura, 6 floración, 7 grano lechoso, 8 grano pastoso).', 'general']]))}`;
  V().querySelectorAll('[data-c]').forEach(b => b.onclick = () => vEstados(b.dataset.c));
}
function claveEtapa(cultivo, i) {
  if (cultivo === 'papa') return ['Tubérculo-semilla con brotes bajo tierra', 'Brotes recién asoman', 'Estolones blancos en la base del tallo', 'Puntas de estolón engrosadas (doble del grosor)', 'Primeras flores abiertas', 'Tubérculos de 3 a 5 cm', 'Tubérculos sobre 5 cm, follaje cerrado', 'Hojas bajeras amarillas', 'Follaje seco, piel firme'][i];
  return ['Semilla con radícula', 'Coleóptilo y primera hoja', 'Tres hojas desplegadas', 'Primeros macollos', 'Primer nudo palpable en el tallo', 'Hoja bandera desplegada', cultivo === 'avena' ? 'Panoja a medio salir' : 'Espiga a medio salir', 'Anteras visibles', 'Grano con líquido lechoso', 'Grano pastoso, se marca con la uña', 'Grano duro, planta amarilla'][i];
}

// =====================================================================
// VISITA A TERRENO: lo que ves corrige al modelo
// =====================================================================
function ajusteLote(l) {
  const v = (DB.visitas || []).filter(x => x.lote_id === l.id && x.fecha <= hoyStr()).sort((a, b) => a.fecha < b.fecha ? 1 : -1)[0];
  return v ? { gd: +v.ajuste_gd || 0, v } : { gd: 0, v: null };
}
function vVisita(loteId) {
  const l = DB.lotes.find(x => x.id === loteId), et = (CFG[l.cultivo] || CFG.papa).etapas;
  const A = vVisita._A && vVisita._A.id === l.id ? vVisita._A.A : null;
  const gdM = A && A.hd ? A.hd.gdAc : null, kM = A && A.et ? idxEtapa(l, A.et.actualModelo || A.et.actual) : null;
  const st = { k: null, foto: null };
  V().innerHTML = `<div class="card"><h2>¿Qué ves en el potrero?</h2>
    <div class="small">${esc(l.nombre)} · el modelo calcula <b>${gdM != null ? n0(gdM) + ' GD' : '—'}</b>${kM != null ? ` y espera <b>${esc(et[kM].n)}</b>` : ''}.</div>
    <div class="tiny">Toca el dibujo que más se parece a la mayoría de las plantas (no a la más adelantada).</div>
    <div class="galeria">${et.map((e, i) => `<div class="est sel" data-k="${i}">${dibujoEtapa(l.cultivo, i, 92)}<b>${esc(e.n)}</b><span class="tiny">${esc(claveEtapa(l.cultivo, i) || '')}</span></div>`).join('')}</div>
    <div class="grid2"><div><label>Fecha de la visita</label><input type="date" id="v_f" value="${hoyStr()}" max="${hoyStr()}"></div><div><label>Altura de planta (cm)</label><input type="number" id="v_h" step="1"></div></div>
    <div class="grid2"><div><label>Cobertura del suelo (%)</label><input type="number" id="v_c" min="0" max="100" step="5"></div><div><label>Plantas por metro (opcional)</label><input type="number" id="v_p" step="0.1"></div></div>
    <label>Lo que viste (síntomas, plagas, estado general)</label><textarea id="v_n"></textarea>
    <h3>Foto de referencia</h3>
    <input type="file" id="v_foto" accept="image/*" capture="environment"><div id="v_fprev"></div><div id="v_ia"></div>
    <div id="v_res"></div><div id="v_err"></div>
    <button class="btn blk" id="v_ok" style="margin-top:10px">Guardar visita y ajustar</button>
    <button class="btn sec blk" id="v_mu" style="margin-top:8px">Además, registrar un muestreo de rendimiento</button></div>
    ${porque('', fundLista([['Si lo que ves no coincide con el modelo, la app suma o resta los grados día que faltan para que el estado coincida (al punto medio de la etapa que marcaste). Desde ahí calcula de nuevo las fechas de las etapas siguientes.', 'general'], ['La diferencia suele venir de la semilla (fisiológicamente vieja emerge antes), la variedad (precoz o tardía), la fecha real de emergencia o del microclima del potrero.', 'manual'], ['Marca el estado de la mayoría: si la mitad o más de las plantas lo muestra, la etapa empezó.', 'general']]))}`;
  const calc = () => {
    if (st.k == null) { $('#v_res').innerHTML = ''; return null; }
    const g0 = et[st.k].gd, g1 = et[st.k + 1] ? et[st.k + 1].gd : g0 + 250, medio = Math.round((g0 + g1) / 2);
    let aj = 0, txt;
    if (gdM == null) txt = 'Sin cálculo del modelo para comparar.';
    else if (gdM >= g0 && gdM < g1) txt = `Coincide con el modelo (${n0(gdM)} GD está dentro de ${g0}–${g1} GD). No se ajusta.`;
    else { aj = medio - Math.round(gdM); txt = `El modelo va ${aj > 0 ? 'atrasado' : 'adelantado'}: tenía ${n0(gdM)} GD y la etapa que ves va de ${g0} a ${g1} GD. Se ajusta en <b>${aj > 0 ? '+' : ''}${aj} GD</b>${A && A.gdProm > 0.3 ? ` (unos ${Math.abs(Math.round(aj / A.gdProm))} días ${aj > 0 ? 'adelante' : 'atrás'} en las fechas)` : ''}.`; }
    $('#v_res').innerHTML = `<div class="${aj ? 'aviso' : 'okmsg'}" style="margin-top:8px">${txt}</div>${st.k === 1 && !l.fecha_emergencia ? `<label class="chk"><input type="checkbox" id="v_em" checked>Guardar la fecha de la visita como fecha de emergencia del lote (mejora el cálculo de alternaria)</label>` : ''}`;
    return aj;
  };
  V().querySelectorAll('.est.sel').forEach(d => d.onclick = () => { st.k = +d.dataset.k; V().querySelectorAll('.est.sel').forEach(x => x.classList.toggle('on', x === d)); calc(); });
  $('#v_foto').onchange = async e => { const f = e.target.files[0]; if (!f) return; st.foto = await achicarFoto(f, 900, 0.7); $('#v_fprev').innerHTML = `<img src="${st.foto}" style="max-width:100%;border-radius:8px;margin-top:6px">`; if (typeof panelIA === 'function') panelIA('#v_ia', st, l, A); };
  $('#v_mu').onclick = () => ir(() => vMuestreo(null, l.id), 'Muestreo', true);
  $('#v_ok').onclick = () => {
    if (st.k == null) { $('#v_err').innerHTML = '<div class="error">Marca el dibujo del estado que ves.</div>'; return; }
    const aj = calc() || 0;
    const v = { id: uid(), lote_id: l.id, fecha: $('#v_f').value || hoyStr(), etapa_idx: st.k, etapa: et[st.k].n, gd_modelo: gdM != null ? Math.round(gdM) : null, ajuste_gd: aj,
      altura_cm: $('#v_h').value ? +$('#v_h').value : null, cobertura: $('#v_c').value ? +$('#v_c').value : null, plantas_m: $('#v_p').value ? +$('#v_p').value : null,
      notas: $('#v_n').value.trim(), foto: st.foto, ia: st.ia || null, created_at: new Date().toISOString() };
    DB.visitas = DB.visitas || []; guardarRegistro('visitas', v);
    if ($('#v_em') && $('#v_em').checked) { const lo = clon(l); lo.fecha_emergencia = v.fecha; lo.updated_at = new Date().toISOString(); guardarRegistro('lotes', lo); }
    delete memClima[l.id]; toast('Visita guardada'); $('#btnAtras').click();
  };
}
function achicarFoto(file, max, q) {
  return new Promise((ok, mal) => { const img = new Image(); img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(img.src); ok(c.toDataURL('image/jpeg', q)); }; img.onerror = () => mal(new Error('No pude leer la foto.')); img.src = URL.createObjectURL(file); });
}
function htmlVisitas(l, A) {
  const vs = (DB.visitas || []).filter(x => x.lote_id === l.id).sort((a, b) => a.fecha < b.fecha ? 1 : -1);
  const ult = vs[0], dias = ult ? M.difDias(ult.fecha, hoyStr()) : null;
  let h = `<div class="card"><div class="row"><h2 class="grow" style="margin:0">Terreno</h2><button class="btn" id="l_vis">Registrar lo que veo</button></div>`;
  if (!ult) h += `<div class="aviso" style="margin-top:8px">Aún no confirmas el estado en terreno. Cuando vayas al potrero, marca lo que ves y la proyección se ajusta a la realidad.</div>`;
  else if (dias > 10) h += `<div class="aviso" style="margin-top:8px">Tu última visita fue hace ${dias} días. ¿Fuiste al potrero? Confirma el estado para mantener ajustada la proyección.</div>`;
  vs.slice(0, 4).forEach(v => { h += `<div class="vent" style="align-items:flex-start"><span>${v.foto ? `<img src="${esc(v.foto)}" style="width:64px;height:64px;object-fit:cover;border-radius:6px;float:left;margin-right:8px">` : ''}<b>${fFechaL(v.fecha)}</b> · ${esc(v.etapa)}<br><span class="tiny">${v.ajuste_gd ? `Ajuste ${v.ajuste_gd > 0 ? '+' : ''}${v.ajuste_gd} GD (modelo ${n0(v.gd_modelo)} GD)` : 'Coincidió con el modelo'}${v.altura_cm ? ` · ${v.altura_cm} cm` : ''}${v.cobertura != null ? ` · ${v.cobertura} % cobertura` : ''}</span>${v.notas ? `<br><span class="small">${esc(v.notas)}</span>` : ''}${v.ia ? `<br><span class="tiny">IA: ${esc(String(v.ia).slice(0, 220))}${String(v.ia).length > 220 ? '…' : ''}</span>` : ''}</span><button class="btn sec noRes" data-bv="${v.id}" style="padding:4px 8px">✕</button></div>`; });
  return h + '</div>';
}

// =====================================================================
// IA GRATUITA PARA INTERPRETAR FOTOS (Gemini, nivel gratuito de Google AI Studio)
// =====================================================================
const IA_MODELO_DEF = 'gemini-2.5-flash';
let IA = LS.get('ac_ia', { key: '', modelo: IA_MODELO_DEF });
async function iaFoto(dataUrl, prompt) {
  if (!IA.key) throw new Error('Falta la clave de Gemini (Más → Ajustes).');
  const modelos = [...new Set([IA.modelo || IA_MODELO_DEF, IA_MODELO_DEF, 'gemini-flash-latest', 'gemini-2.0-flash'])];
  const body = { contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: 'image/jpeg', data: dataUrl.split(',')[1] } }] }], generationConfig: { temperature: 0.2, responseMimeType: 'application/json' } };
  let ult;
  for (const m of modelos) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent?key=${encodeURIComponent(IA.key)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (r.status === 404) { ult = new Error(`El modelo ${m} no está disponible.`); continue; }
    if (!r.ok) { const t = await r.text(); if (r.status === 429) throw new Error('Se alcanzó el límite gratuito de Gemini por ahora. Prueba en unos minutos.'); if (r.status === 400 || r.status === 403) throw new Error('Gemini rechazó la clave o la consulta. Revisa la clave en Ajustes. ' + t.slice(0, 120)); throw new Error(`Gemini ${r.status}: ${t.slice(0, 150)}`); }
    const j = await r.json(), txt = ((j.candidates || [])[0] || {}).content ? j.candidates[0].content.parts.map(p => p.text || '').join('') : '';
    if (!txt) throw new Error('La IA no devolvió respuesta (puede que la foto no se haya podido analizar).');
    try { return JSON.parse(txt.replace(/^```json|```$/g, '').trim()); } catch (e) { return { observaciones: txt }; }
  }
  throw ult || new Error('No hay modelo disponible.');
}
function panelIA(sel, st, l, A) {
  const box = $(sel); if (!box) return;
  const et = (CFG[l.cultivo] || CFG.papa).etapas;
  if (!IA.key) { box.innerHTML = `<div class="aviso" style="margin-top:6px">La foto queda guardada como referencia. Para que la IA la interprete, pon tu clave gratuita de Gemini en Más → Ajustes.</div>`; return; }
  box.innerHTML = `<button class="btn sec blk" id="ia_go" style="margin-top:6px">Interpretar la foto con IA</button><div id="ia_out"></div>`;
  $('#ia_go').onclick = async () => {
    $('#ia_out').innerHTML = '<div class="tiny"><span class="spin"></span> Analizando la foto…</div>';
    const prompt = `Eres agrónomo especialista en ${CULTIVOS[l.cultivo].toLowerCase()} en el sur de Chile (zona de Osorno y Llanquihue). Analiza la foto de un lote${l.categoria ? ` de semilla categoría ${l.categoria}` : ''}${l.variedad ? `, variedad ${l.variedad}` : ''}. Datos del modelo: ${A && A.hd ? Math.round(A.hd.gdAc) + ' grados día acumulados' : 'sin dato'}, ${M.difDias(l.fecha_plantacion, hoyStr())} días desde ${l.cultivo === 'papa' ? 'plantación' : 'siembra'}${A && A.et ? `, estado estimado por el modelo: ${A.et.actual}` : ''}.
Estados posibles (índice: nombre): ${et.map((e, i) => `${i}: ${e.n}`).join('; ')}.
Responde SOLO un JSON con: {"etapa_idx": número del estado que mejor calza con lo que se ve (o null si la foto no permite saberlo), "confianza": "alta"|"media"|"baja", "por_que_etapa": "qué se ve en la foto que indica ese estado", "problemas": [{"nombre": "plaga, enfermedad, deficiencia o daño posible", "evidencia": "qué se ve", "que_revisar": "cómo confirmarlo en terreno"}], "observaciones": "estado general en 1-2 frases", "advertencia": "límites de este análisis"}. Escribe en español de Chile, breve y técnico. Si ves síntomas compatibles con enfermedades reguladas en la certificación de semilla (virus, pie negro, tizón), dilo.`;
    try {
      const r = await iaFoto(st.foto, prompt);
      const k = Number.isInteger(r.etapa_idx) && et[r.etapa_idx] ? r.etapa_idx : null;
      st.ia = [k != null ? `Estado: ${et[k].n} (confianza ${r.confianza || '—'})` : 'Estado: no determinable', String(r.observaciones || '').replace(/\.\s*$/, ''), (r.problemas || []).map(p => `${p.nombre}: ${p.evidencia}`).join('; ')].filter(Boolean).join('. ');
      $('#ia_out').innerHTML = `<div class="card" style="margin:8px 0 0;background:#f7f8f5">
        <div><b>Estado según la IA:</b> ${k != null ? esc(et[k].n) : 'no se puede saber con esta foto'} <span class="tag">confianza ${esc(r.confianza || '—')}</span></div>
        ${r.por_que_etapa ? `<div class="small">${esc(r.por_que_etapa)}</div>` : ''}
        ${r.observaciones ? `<div class="small" style="margin-top:4px">${esc(r.observaciones)}</div>` : ''}
        ${(r.problemas || []).length ? `<h3>Posibles problemas</h3><ul class="lst small">${r.problemas.map(p => `<li><b>${esc(p.nombre)}</b>: ${esc(p.evidencia || '')}${p.que_revisar ? `<br><span class="tiny">Revisar: ${esc(p.que_revisar)}</span>` : ''}</li>`).join('')}</ul>` : ''}
        <div class="tiny" style="margin-top:4px">${esc(r.advertencia || 'Orientación de una IA: confirma en terreno y, si es enfermedad, con laboratorio.')}</div>
        ${k != null ? `<button class="btn sec blk" id="ia_usar" style="margin-top:6px">Usar este estado</button>` : ''}</div>`;
      if (k != null) $('#ia_usar').onclick = () => { const d = V().querySelector(`.est.sel[data-k="${k}"]`); if (d) { d.click(); d.scrollIntoView({ block: 'center' }); } };
    } catch (e) { $('#ia_out').innerHTML = `<div class="error">${esc(e.message)}</div>`; }
  };
}

// =====================================================================
// CUMPLIMIENTO DE LA NORMA SAG EN CADA LOTE
// =====================================================================
Object.assign(FTE, { normaPapa: 'Norma SAG papa 2017', normaCer: 'Res. SAG 4852/2022', malezasSur: 'Malezas del Sur (INIA)', sagCuar: 'SAG área libre', inia: 'INIA (internet)', calendarioLP: 'Calendario La Pampa', programas: 'Programas del sur', bodegaLP: 'Bodega INIA La Pampa' });
function fechaParaGD(A, l, gd) {
  const aj = A.et ? A.et.ajuste || 0 : 0;
  const d = A.S.dias.find(x => x.gdAc + aj >= gd);
  if (d) return { f: d.fecha, est: d.fecha > hoyStr() };
  if (!A.hd || A.gdProm <= 0.3) return null;
  return { f: M.sumarDias(hoyStr(), Math.ceil((gd - (A.hd.gdAc + aj)) / A.gdProm)), est: true };
}
const gdEtapa = (l, re) => { const e = (CFG[l.cultivo] || CFG.papa).etapas.find(x => re.test(x.n)); return e ? e.gd : null; };
function ventanaTxt(a, b) { if (!a) return 'sin estimar'; return `${fFechaL(a.f)}${b ? ' al ' + fFechaL(b.f) : ''}${(a.est || (b && b.est)) ? ' (estimado)' : ''}`; }
function estadoVentana(a, b) { const h = hoyStr(); if (!a) return ''; if (b && h > b.f) return 'pasó'; if (h >= a.f && (!b || h <= b.f)) return 'AHORA'; return 'próxima'; }
function htmlNorma(l, A) {
  const cat = G.catNorma(l.cultivo, l.categoria), N = l.norma || {}, chk = N.chk || {};
  let h = `<div class="card" id="normaCard"><div class="row"><h2 class="grow" style="margin:0">Norma SAG</h2>${cat ? `<span class="tag">${esc(cat === 'G' ? 'G0/G1' : cat)}</span>` : ''}</div>`;
  if (!l.categoria) return h + `<div class="aviso" style="margin-top:8px">Pon la categoría del semillero en el lote (por ejemplo PB1, B1, C1${l.cultivo === 'papa' ? ', C3' : ', C2'}) para ver lo que exige la norma.</div></div>`;
  if (!cat) return h + `<div class="aviso" style="margin-top:8px">No reconocí la categoría "${esc(l.categoria)}". Usa ${l.cultivo === 'papa' ? 'PB1, PB2, PB3, B1, B2, C1, C2 o C3' : 'PB, B, C1 o C2'}.</div></div>`;
  if (cat === 'G') return h + `<div class="small" style="margin-top:6px">Material de mantención: rige la sección de G0 y G1 (laboratorio y confinamiento).</div><a href="#" class="small" data-ficha="${l.cultivo === 'papa' ? 'norma-papa-g0g1' : 'norma-cereales'}">Ver requisitos</a></div>`;
  const filas = [], hoy = hoyStr(), apps = DB.apps.filter(a => a.lote_id === l.id), sinAviso = apps.filter(a => !a.aviso_sag);
  const fila = (t, cuando, est, nota) => filas.push(`<div class="vent"><span><b>${t}</b><br><span class="tiny">${cuando}${nota ? ' · ' + nota : ''}</span></span><span class="tag" ${est === 'AHORA' || est === 'vence' || est === 'vencido' ? 'style="border-color:var(--bad);color:var(--bad)"' : ''}>${est}</span></div>`);
  let tol = '', evalH = '', lista = [];
  if (l.cultivo === 'papa') {
    const iC = G.NORMA_PAPA.categorias.indexOf(cat), C = G.NORMA_PAPA.campo;
    const lim = M.sumarDias(l.fecha_plantacion, 30), dl = M.difDias(hoy, lim);
    fila('Inscripción del semillero', `hasta ${fFechaL(lim)} (30 días desde el término de plantación)`, chk.inscrito ? 'hecho' : dl < 0 ? 'vencido' : dl <= 7 ? 'vence' : `${dl} días`);
    const em = fechaParaGD(A, l, gdEtapa(l, /Emergencia/)), fl = fechaParaGD(A, l, gdEtapa(l, /Floraci/)), dt = fechaParaGD(A, l, gdEtapa(l, /Desarrollo de tub/)), se = fechaParaGD(A, l, gdEtapa(l, /Senescencia/)), ma = fechaParaGD(A, l, gdEtapa(l, /Madurez/));
    fila('1ª inspección SAG', `término de emergencia a inicio de floración: ${ventanaTxt(em, fl)}`, estadoVentana(em, fl));
    fila('2ª inspección SAG', `inicio a término de floración: ${ventanaTxt(fl, dt)}`, estadoVentana(fl, dt));
    fila('3ª inspección SAG', `antes de la cosecha, con muestras de suelo y tubérculos: ${l.fecha_cosecha ? fFechaL(l.fecha_cosecha) : ventanaTxt(ma)}`, l.fecha_cosecha && hoy > l.fecha_cosecha ? 'pasó' : 'antes de cosechar');
    fila('Depuración obligatoria', `desde la emergencia hasta el secado del follaje: ${ventanaTxt(em, se)}`, estadoVentana(em, se) === 'AHORA' ? 'AHORA' : estadoVentana(em, se));
    fila('Aviso de aplicaciones al SAG', '24 h antes, con fecha, hora, producto y reingreso, también en el letrero', sinAviso.length ? `${sinAviso.length} sin marcar` : apps.length ? 'al día' : 'sin aplicaciones');
    fila('Informar secado de follaje y fecha de cosecha', 'al SAG, antes de cosechar', chk.secado ? 'hecho' : 'pendiente');
    tol = `<h3>Tolerancias en campo para ${esc(G.NORMA_PAPA.nombres[cat])}</h3><div class="grid3">${[['Fuera de tipo', C.fueraTipo[iC]], ['Virosis grave', C.virosisGrave[iC]], ['Virosis leve', C.virosisLeve[iC]], ['Total virosis', C.totalVirosis[iC]], ['Pie negro', C.pieNegro[iC]], ['Post cosecha (virus)', G.NORMA_PAPA.postCosecha[cat.replace(/\d$/, '').replace(/^C$/, cat)] ?? G.NORMA_PAPA.postCosecha[cat]]].map(([t, v]) => `<div class="kpi"><b>${String(v).replace('.', ',')} %</b><span>${t}</span></div>`).join('')}</div>`;
    evalH = `<h3>Evaluar un recuento en terreno</h3><div class="tiny">Cuenta plantas en varios puntos del potrero (por ejemplo 5 puntos de 100 plantas) y anota cuántas tienen cada problema.</div>
      <div class="grid3"><div><label>Plantas revisadas</label><input type="number" id="n_n" min="1" value="${N.ult ? N.ult.n : ''}"></div><div><label>Fuera de tipo</label><input type="number" id="n_ft" min="0"></div><div><label>Pie negro</label><input type="number" id="n_pn" min="0"></div></div>
      <div class="grid2"><div><label>Virosis grave</label><input type="number" id="n_vg" min="0"></div><div><label>Virosis leve</label><input type="number" id="n_vl" min="0"></div></div>
      <button class="btn sec blk" id="n_ev" style="margin-top:6px">Comparar con la norma</button><div id="n_res"></div>`;
    lista = [['rot', 'Sin papa ni otras solanáceas en los últimos 4 años (y sin plantas voluntarias)'], ['ais', 'Aislado 10 m de otros cultivos'], ['letr', 'Letrero visible con N° de control y nombre del potrero'], ['lim', 'Límites entre semilleros visibles (croquis con hileras si es menos de 0,2 ha)'], ['etiq', 'Etiquetas de la semilla plantada (o CAM / certificado final si es propia) adjuntas a la solicitud'], ['inscrito', 'Solicitud de inscripción presentada'], ['secado', 'Fecha de secado y de cosecha informadas al SAG']];
  } else {
    const hab = N.habito || 'invernal', plazo = hab === 'primaveral' ? 60 : 90, lim = M.sumarDias(l.fecha_plantacion, plazo), dl = M.difDias(hoy, lim);
    fila('Solicitud de certificación', `hasta ${fFechaL(lim)} (${plazo} días desde la siembra, hábito ${hab})`, chk.inscrito ? 'hecho' : dl < 0 ? 'vencido' : dl <= 10 ? 'vence' : `${dl} días`);
    const z75 = fechaParaGD(A, l, gdEtapa(l, /Z75/)), z85 = fechaParaGD(A, l, gdEtapa(l, /Z85/)), z55 = fechaParaGD(A, l, gdEtapa(l, /Z55/));
    fila('Informar inicio de grano lechoso', `por el Sistema web de Semillas: ${ventanaTxt(z75)}`, chk.lechoso ? 'hecho' : estadoVentana(z75, z85) === 'AHORA' ? 'AHORA' : 'pendiente');
    fila('Inspección SAG', `entre grano lechoso y pastoso, sin aviso: ${ventanaTxt(z75, z85)}`, estadoVentana(z75, z85));
    fila('Depuración', `desde inicio de espigadura, planta completa: ${ventanaTxt(z55, z85)}`, estadoVentana(z55, z85));
    fila('Aviso de aplicaciones al SAG', '24 h antes durante el período de inspecciones, con ingrediente activo', sinAviso.length ? `${sinAviso.length} sin marcar` : apps.length ? 'al día' : 'sin aplicaciones');
    const t = G.NORMA_CER.tol.normal[cat];
    tol = `<h3>Tolerancias para ${esc(G.NORMA_CER.nombres[cat])}</h3><div class="grid3"><div class="kpi"><b>${t[0]}</b><span>espigas fuera de tipo cada 10.000</span></div><div class="kpi"><b>${t[1]}</b><span>espigas de otros cereales cada 10.000</span></div><div class="kpi"><b>0</b><span>ajo silvestre (rechazo)</span></div></div>
      <label>Hábito de la variedad</label><select id="n_hab"><option value="invernal" ${hab === 'invernal' ? 'selected' : ''}>Invernal o alternativo (90 días)</option><option value="primaveral" ${hab === 'primaveral' ? 'selected' : ''}>Primaveral (60 días)</option></select>`;
    evalH = `<h3>Evaluar un recuento en terreno</h3><div class="tiny">Cuenta espigas en varios puntos (por ejemplo 10 puntos de 1 m lineal) y anota las fuera de tipo y las de otros cereales.</div>
      <div class="grid3"><div><label>Espigas revisadas</label><input type="number" id="n_n" min="1"></div><div><label>Fuera de tipo</label><input type="number" id="n_ft" min="0"></div><div><label>Otros cereales</label><input type="number" id="n_oc" min="0"></div></div>
      <label class="chk"><input type="checkbox" id="n_ajo">Vi ajo silvestre (Allium vineale)</label>
      <button class="btn sec blk" id="n_ev" style="margin-top:6px">Comparar con la norma</button><div id="n_res"></div>`;
    lista = [['rot', 'Sin la misma especie la temporada anterior (salvo misma variedad de igual o anterior categoría aprobada)'], ['ais', 'Separado al menos 2 m de otros semilleros'], ['letr', 'Letrero con N° de solicitud, superficie y nombre del potrero'], ['ajo', 'Revisado: sin ajo silvestre'], ['inscrito', 'Solicitud presentada'], ['lechoso', 'Inicio de grano lechoso informado al SAG']];
  }
  const prec = N.precedentes || [];
  if (prec.length) {
    const norm = x => x.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    let msg, ok;
    if (l.cultivo === 'papa') { const malos = prec.slice(0, 4).map((x, i) => [x, i]).filter(([x]) => /PAPA|TOMATE|AJI|PIMENT|BERENJ|TABACO|SOLAN/.test(norm(x))); ok = !malos.length; msg = ok ? 'Sin papa ni solanáceas en las últimas 4 temporadas: cumple la rotación.' : `Hubo ${malos.map(([x, i]) => `${x.toLowerCase()} hace ${i + 1} temporada${i ? 's' : ''}`).join(', ')}: la norma exige 4 años sin solanáceas.`; }
    else { const esp = { trigo: /TRIGO/, avena: /AVENA/, cebada: /CEBADA/ }[l.cultivo]; ok = !(esp && esp.test(norm(prec[0]))); msg = ok ? 'La temporada anterior no fue la misma especie: cumple la rotación.' : `La temporada anterior fue ${prec[0].toLowerCase()}: solo se acepta si fue la misma variedad, de igual o anterior categoría y aprobada en campo. Revísalo.`; }
    filas.push(`<div class="vent"><span><b>Rotación según cultivos precedentes</b><br><span class="tiny">${esc(prec.join(' → '))} (de la más reciente a la más antigua) · ${esc(msg)}</span></span><span class="tag" ${ok ? '' : 'style="border-color:var(--bad);color:var(--bad)"'}>${ok ? 'cumple' : 'revisar'}</span></div>`);
  }
  h += `<div class="small muted" style="margin:6px 0">${esc(l.cultivo === 'papa' ? G.NORMA_PAPA.nombres[cat] : G.NORMA_CER.nombres[cat])}. Las fechas de inspección salen del modelo de grados día${A.et && A.et.ajuste ? ', ajustado con tu visita a terreno' : ''}.</div>${filas.join('')}${tol}
    <h3>Lista de cumplimiento</h3>${lista.map(([k, t]) => `<label class="chk"><input type="checkbox" data-nc="${k}" ${chk[k] ? 'checked' : ''}>${esc(t)}</label>`).join('')}
    <div class="noRes">${evalH}</div>
    ${(N.evals || []).length ? `<h3>Recuentos guardados</h3>${N.evals.slice(-4).reverse().map(e => `<div class="vent"><span class="small">${fFechaL(e.fecha)} · ${esc(e.txt)}</span><span class="tag">${e.ok ? 'cumple' : 'excede'}</span></div>`).join('')}` : ''}
    <a href="#" class="small" data-ficha="${l.cultivo === 'papa' ? 'norma-papa' : 'norma-cereales'}">Ver la norma completa</a>
    ${porque('', fundLista(l.cultivo === 'papa' ? [['Las tolerancias del Cuadro 2 son el máximo de plantas con cada problema que acepta el inspector. Si se superan, el semillero se rechaza o baja de categoría; por eso la depuración se hace antes de cada inspección.', 'normaPapa'], ['Las inspecciones se fijan por estado fenológico y no por fecha: por eso la app las estima con los grados día de tu lote.', 'normaPapa'], ['Avisar las aplicaciones 24 h antes permite al SAG programar la inspección sin entrar al potrero durante el reingreso.', 'normaPapa']] : [['Las tolerancias se expresan por 10.000 espigas: al contar menos espigas la app escala el resultado.', 'normaCer'], ['La inspección es entre grano lechoso y pastoso porque es cuando mejor se distinguen las espigas fuera de tipo y la planta todavía tiene clorofila.', 'normaCer']]))}</div>`;
  return h;
}
function enlazarNorma(l) {
  const card = $('#normaCard'); if (!card) return;
  const guardar = mod => { const lo = clon(DB.lotes.find(x => x.id === l.id)); lo.norma = Object.assign({ chk: {} }, lo.norma || {}); mod(lo.norma); lo.updated_at = new Date().toISOString(); guardarRegistro('lotes', lo); Object.assign(l, lo); };
  card.querySelectorAll('[data-nc]').forEach(c => c.onchange = () => { guardar(n => { n.chk = n.chk || {}; n.chk[c.dataset.nc] = c.checked; }); toast('Guardado'); });
  if ($('#n_hab')) $('#n_hab').onchange = e => { guardar(n => n.habito = e.target.value); vLote(l.id); };
  if ($('#n_ev')) $('#n_ev').onclick = () => {
    const n = +$('#n_n').value, v = id => +($('#' + id) ? $('#' + id).value || 0 : 0);
    if (!n) { $('#n_res').innerHTML = '<div class="error">Anota cuántas revisaste.</div>'; return; }
    const cat = G.catNorma(l.cultivo, l.categoria); let res = [], ok = true;
    if (l.cultivo === 'papa') {
      const iC = G.NORMA_PAPA.categorias.indexOf(cat), C = G.NORMA_PAPA.campo;
      const pct = x => 100 * x / n, items = [['Fuera de tipo', v('n_ft'), C.fueraTipo[iC]], ['Virosis grave', v('n_vg'), C.virosisGrave[iC]], ['Virosis leve', v('n_vl'), C.virosisLeve[iC]], ['Total virosis', v('n_vg') + v('n_vl'), C.totalVirosis[iC]], ['Pie negro', v('n_pn'), C.pieNegro[iC]]];
      items.forEach(([t, x, tl]) => { const p = pct(x), bien = p <= tl + 1e-9; ok = ok && bien; res.push([t, `${x} de ${n} = ${n1(p)} %`, `máx. ${String(tl).replace('.', ',')} %`, bien]); });
      const minN = Math.min(...items.map(i => i[2]).filter(x => x > 0)); if (n < 100 / minN) res.push(['Ojo', `Con ${n} plantas, una sola planta es ${n1(100 / n)} %: para evaluar ${String(minN).replace('.', ',')} % necesitas revisar al menos ${Math.ceil(100 / minN)} plantas.`, '', null]);
    } else {
      const t = G.NORMA_CER.tol.normal[cat], k = 10000 / n;
      [['Fuera de tipo', v('n_ft'), t[0]], ['Otros cereales', v('n_oc'), t[1]]].forEach(([tt, x, tl]) => { const e = x * k, bien = e <= tl + 1e-9; ok = ok && bien; res.push([tt, `${x} en ${n} = ${n1(e)} cada 10.000`, `máx. ${tl}`, bien]); });
      if ($('#n_ajo').checked) { ok = false; res.push(['Ajo silvestre', 'presente', 'causal de rechazo', false]); }
    }
    $('#n_res').innerHTML = `<div class="${ok ? 'okmsg' : 'error'}" style="margin-top:8px"><b>${ok ? 'Cumple la norma con este recuento.' : 'Excede la tolerancia: depura antes de la inspección y vuelve a contar.'}</b></div>
      <table class="tabla izq" style="margin-top:6px">${res.map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td><td>${r[3] == null ? '' : r[3] ? '✓' : '✕'}</td></tr>`).join('')}</table>
      <button class="btn sec blk" id="n_save" style="margin-top:6px">Guardar este recuento</button>`;
    $('#n_save').onclick = () => { guardar(nn => { nn.evals = (nn.evals || []).concat([{ fecha: hoyStr(), ok, txt: res.filter(r => r[3] != null).map(r => `${r[0]} ${r[1].split(' = ')[1]}`).join('; ') }]); }); toast('Recuento guardado'); vLote(l.id); };
  };
}

// ---------- Identificar malezas en terreno ----------
function vMalezas() {
  const st = vMalezas._st || (vMalezas._st = { q: '', tipo: '', ciclo: '', color: '' });
  const colores = ['amarillo', 'blanco', 'azul', 'lila', 'violeta', 'rosado', 'rojo', 'púrpura'];
  V().innerHTML = `<div class="card"><input id="mz_q" placeholder="Buscar: ñilhue, rabanito, hojas opuestas, rizoma…" value="${esc(st.q)}">
    <label>Hoja</label><div class="row" style="flex-wrap:wrap;gap:6px">${[['', 'Todas'], ['angosta', 'Angosta (pastos y juncos)'], ['ancha', 'Ancha (hoja ancha)']].map(([k, t]) => `<button class="btn ${st.tipo === k ? '' : 'sec'}" data-mt="${k}">${t}</button>`).join('')}</div>
    <label>Ciclo</label><div class="row" style="flex-wrap:wrap;gap:6px">${[['', 'Todos'], ['anual', 'Anual'], ['bianual', 'Bianual'], ['perenne', 'Perenne']].map(([k, t]) => `<button class="btn ${st.ciclo === k ? '' : 'sec'}" data-mc="${k}">${t}</button>`).join('')}</div>
    <label>Color de la flor</label><select id="mz_col"><option value="">Cualquiera</option>${colores.map(c => `<option ${st.color === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
    <div id="mz_res"></div>
    ${porque('', fundLista([['Para identificar en terreno, parte por el tipo de hoja: las gramíneas tienen hojas angostas con nervaduras paralelas y vaina; las de hoja ancha, nervaduras ramificadas. Esto también define el herbicida: los graminicidas no controlan hoja ancha y viceversa.', 'malezas'], ['El ciclo importa para el control: las anuales se controlan evitando que semillen; las perennes rebrotan de rizomas, bulbos o raíces profundas y necesitan herbicidas sistémicos o control repetido.', 'malezas'], ['Las descripciones vienen del libro de Espinoza (INIA Carillanca), escaneado: puede haber alguna palabra mal leída.', 'malezasSur']]))}`;
  const pintar = () => {
    const q = sinTilde(st.q.toLowerCase().trim());
    const res = G.MALEZAS.filter(m => (!st.tipo || m.tipo === st.tipo) && (!st.ciclo || m.cicloTipo === st.ciclo) && (!st.color || m.color.includes(st.color)) && (!q || q.split(/\s+/).every(w => sinTilde([m.com.join(' '), m.sci, m.fam, m.partes.map(p => p.join(' ')).join(' '), m.hab].join(' ').toLowerCase()).includes(w))));
    const fams = [...new Set(res.map(m => m.fam))].sort();
    const FT = window.FOTOS_MALEZAS || {};
    $('#mz_res').innerHTML = res.length ? fams.map(f => `<div class="card"><h3 style="margin-top:0">${esc(f)}</h3>${res.filter(m => m.fam === f).map(m => `<div class="vent" data-ficha="maleza-${m.id}" style="cursor:pointer;justify-content:flex-start;gap:10px">${FT[m.id] ? `<img src="${FT[m.id][0]}" class="mini" alt="">${FT[m.id][1] ? `<img src="${FT[m.id][1]}" class="mini" alt="">` : ''}` : '<span class="mini"></span>'}<span style="flex:1"><b>${esc(m.com[0] || m.sci)}</b>${m.com.length > 1 ? `<span class="tiny"> · ${esc(m.com.slice(1).join(', '))}</span>` : ''}<br><span class="tiny"><i>${esc(m.sci)}</i>${m.cicloTipo ? ' · ' + m.cicloTipo : ''}</span></span><span class="tiny">›</span></div>`).join('')}</div>`).join('') + `<div class="tiny" style="text-align:center">${res.length} de ${G.MALEZAS.length} especies</div>` : '<div class="card vacio">Ninguna especie con esos filtros.</div>';
  };
  if (!window.FOTOS_MALEZAS) cargarFotosMalezas().then(pintar).catch(() => { });
  $('#mz_q').oninput = e => { st.q = e.target.value; pintar(); };
  $('#mz_col').onchange = e => { st.color = e.target.value; pintar(); };
  V().querySelectorAll('[data-mt]').forEach(b => b.onclick = () => { st.tipo = b.dataset.mt; vMalezas(); });
  V().querySelectorAll('[data-mc]').forEach(b => b.onclick = () => { st.ciclo = b.dataset.mc; vMalezas(); });
  pintar();
}

// =====================================================================
// CALENDARIO DE APLICACIONES DEL LOTE: lo que ya debería estar aplicado y lo que viene
// =====================================================================
function cruzarAplicaciones(l, ev) { return CAL.cruzar(l, ev, DB.apps); }
const TIPOS_AP = CAL.TIPOS_AP, PROGRAMAS_LOTE = CAL.PROGRAMAS_LOTE, tipoDe = CAL.tipoDe, eventosPrograma = CAL.eventos;
function htmlCalendario(l, A) {
  const N = l.norma || {}, prog = N.prog || 'lp', filt = htmlCalendario._f || '';
  if (l.cultivo !== 'papa') {
    const apps = DB.apps.filter(a => a.lote_id === l.id).sort((a, b) => a.fecha < b.fecha ? 1 : -1);
    return `<div class="card" id="calCard"><h2>Calendario de aplicaciones</h2><div class="tiny">Aún no hay un programa de referencia de cereales cargado: si me mandas el que usan, lo agrego igual que en papa. Abajo están tus aplicaciones registradas.</div>${apps.length ? apps.map(a => htmlAppFila(a)).join('') : ''}</div>`;
  }
  const hoy = hoyStr(), ddp = M.difDias(l.fecha_plantacion, hoy);
  const ev = eventosPrograma(prog), extra = cruzarAplicaciones(l, ev);
  const vis = ev.filter(e => !filt || e.tipo === filt);
  const pas = vis.filter(e => e.fecha <= hoy), fut = vis.filter(e => e.fecha > hoy);
  const faltan = pas.filter(e => !e.app), hechas = pas.filter(e => e.app);
  const fila = (e, i) => `<div class="vent cal ${e.app ? 'ok' : e.fecha <= hoy ? 'falta' : ''}" ${e.app ? '' : `data-calev="${i}"`} style="align-items:flex-start"><span style="flex:1"><b>${fFechaL(e.fecha)}</b> <span class="tiny">${e.ddp < 0 ? 'antes de plantar' : e.ddp + ' DDP'}${e.etapa ? ' · ' + esc(e.etapa) : ''}</span><br>${esc(e.prod)} <span class="tag">${TIPOS_AP[e.tipo]}</span><br><span class="tiny">${esc(e.obj)} · ${esc(e.dosis)}${G.grupoDe && G.grupoDe(e.prod) ? ' · grupo ' + esc(G.grupoDe(e.prod)) : ''}</span>${e.app ? '' : htmlStockEv(e)}
    ${e.app ? `<br><span class="small">✓ Registrada el ${fFechaL(e.app.fecha)}: ${esc(e.app.producto || '')}</span>` : e.fecha <= hoy ? `<br><span class="small" style="color:var(--bad)">✕ No hay aplicación registrada cerca de esa fecha</span>` : `<br><span class="small">En ${M.difDias(hoy, e.fecha)} días</span>`}</span>
    ${!e.app ? `<button class="btn sec noRes" data-reg="${i}" style="padding:4px 8px">Registrar</button>` : ''}</div>`;
  const idx = e => ev.indexOf(e);
  let h = `<div class="card" id="calCard"><div class="row"><h2 class="grow" style="margin:0">Calendario de aplicaciones</h2><span class="tiny">${ddp} DDP</span></div>
    <select id="cal_prog" style="margin-top:6px">${Object.entries(PROGRAMAS_LOTE).map(([k, t]) => `<option value="${k}" ${k === prog ? 'selected' : ''}>${t}</option>`).join('')}</select>
    <div class="row noRes" style="flex-wrap:wrap;gap:4px;margin:8px 0">${[['', 'Todas']].concat(Object.entries(TIPOS_AP).filter(([k]) => ev.some(e => e.tipo === k))).map(([k, t]) => `<button class="btn ${filt === k ? '' : 'sec'}" data-cf="${k}" style="padding:4px 9px;font-size:12.5px">${t}</button>`).join('')}</div>
    <div class="grid3"><div class="kpi"><b>${hechas.length}</b><span>registradas</span></div><div class="kpi"><b style="${faltan.length ? 'color:var(--bad)' : ''}">${faltan.length}</b><span>deberían estar aplicadas y no figuran</span></div><div class="kpi"><b>${fut.length}</b><span>vienen</span></div></div>
    ${fut.length ? `<h3>Lo que viene</h3>${fut.slice(0, 6).map(e => fila(e, idx(e))).join('')}${fut.length > 6 ? `<details><summary class="small">Ver ${fut.length - 6} más</summary>${fut.slice(6).map(e => fila(e, idx(e))).join('')}</details>` : ''}` : ''}
    ${faltan.length ? `<h3>Deberían estar aplicadas</h3>${faltan.map(e => fila(e, idx(e))).join('')}` : ''}
    ${hechas.length ? `<details><summary class="small">Ya registradas (${hechas.length})</summary>${hechas.map(e => fila(e, idx(e))).join('')}</details>` : ''}
    ${extra.length ? `<details><summary class="small">Aplicaciones registradas fuera del programa (${extra.length})</summary>${extra.map(a => htmlAppFila(a)).join('')}</details>` : ''}
    ${ev.omitidas && ev.omitidas.length ? `<details><summary class="small">Quitadas del calendario (${ev.omitidas.length})</summary>${ev.omitidas.map(e => `<div class="vent"><span><b>${esc(e.prod)}</b><br><span class="tiny">${fFechaL(e.fecha)} · ${e.ddp} DDP · ${esc(e.dosis)}</span></span><button class="btn sec noRes" data-rest="${esc(CAL.claveEv(e))}" style="padding:4px 8px">Restaurar</button></div>`).join('')}</details>` : ''}
    ${porque('', fundLista([['El calendario se arma con los días desde plantación (DDP) del programa elegido. Una aplicación cuenta como hecha si registraste algo del mismo tipo o el mismo producto hasta 5 días antes o después.', 'programas'], ['El programa ordena los productos y la rotación de grupos, pero no reemplaza a la alerta: si el modelo dice que no hay riesgo, una aplicación de tizón se puede postergar; si hay riesgo alto, se adelanta.', 'programas'], ['Las fechas no se mueven con el clima: si tu cultivo va adelantado o atrasado (lo ves en la visita a terreno), considera el estado de la planta antes que el día exacto.', 'general']]))}
    <a href="#" class="small" data-ficha="${prog === 'lp' ? 'prog-lapampa' : 'prog-fito'}">Ver el programa completo</a></div>`;
  htmlCalendario._ev = ev;
  return h;
}
function enlazarCalendario(l) {
  if (!$('#calCard')) return;
  const guardar = mod => { const lo = clon(DB.lotes.find(x => x.id === l.id)); lo.norma = Object.assign({ chk: {} }, lo.norma || {}); mod(lo.norma); lo.updated_at = new Date().toISOString(); guardarRegistro('lotes', lo); Object.assign(l, lo); };
  if ($('#cal_prog')) $('#cal_prog').onchange = e => { guardar(n => n.prog = e.target.value); repintarCal(l); };
  $('#calCard').querySelectorAll('[data-cf]').forEach(b => b.onclick = () => { htmlCalendario._f = b.dataset.cf; repintarCal(l); });
  $('#calCard').querySelectorAll('[data-reg]').forEach(b => b.onclick = () => registrarEvento(l, htmlCalendario._ev[+b.dataset.reg]));
  $('#calCard').querySelectorAll('[data-calev]').forEach(el => mantener(el, () => menuEvento(l, htmlCalendario._ev[+el.dataset.calev])));
  $('#calCard').querySelectorAll('[data-rest]').forEach(b => b.onclick = () => { omitirEvento(DB.lotes.find(x => x.id === l.id), b.dataset.rest, false); toast('Restaurada en el calendario'); vLote(l.id); });
}
function registrarEvento(l, e) { const pre = preEvento(l, e); ir(() => vAppForm(null, l.id, null, pre), 'Nueva aplicación', true); }
// Datos de una aplicación armados desde un evento del calendario (producto de bodega, dosis, agua)
function preEvento(l, e) {
  {
    const k = G.PROD_IA && Object.keys(G.PROD_IA).find(x => e.prod.toLowerCase().startsWith(x.toLowerCase().split(' (')[0]));
    const pre = { producto: e.prod.split(/ o |\(/)[0].trim(), clase: e.tipo, fecha: e.fecha <= hoyStr() ? e.fecha : hoyStr(), dosis: e.dosis, objetivo: e.tipo === 'fungicida' ? (/botri/i.test(e.obj) ? 'botritis' : /altern/i.test(e.obj) ? 'alternaria' : 'tizon') : e.tipo === 'insecticida' ? 'pulgones' : '', grupo: G.grupoDe ? G.grupoDe(e.prod) : '', ingrediente: k ? G.PROD_IA[k].ia : '' };
    const cb = CAL.componentes(e, DB.prods)[0];
    if (cb && cb.p) Object.assign(pre, { producto: cb.p.nombre, ingrediente: cb.p.ingrediente || pre.ingrediente, grupo: cb.p.grupo || pre.grupo, movilidad: undefined, carencia_dias: cb.p.carencia_dias ?? null });
    if (cb && cb.d && cb.d.q != null) Object.assign(pre, { dosis_ha: Math.round(cb.d.q * 1000) / 1000, unidad: cb.d.U + '/ha' });
    const agua = (String(e.dosis).match(/en (\d+) L de agua/) || [])[1]; if (agua) pre.volumen_ha = +agua;
    delete pre.movilidad;
    return pre;
  }
}
// Mantener apretada una aplicación del calendario: darle visto bueno (queda registrada como aplicada)
// Selector rápido de fecha y dosis para el teléfono (botones + campo)
function selFechaDosis(fechas, dosis, unidad, fIni, dIni) {
  return `<div class="sub">Fecha de aplicación</div><div class="row wrap" style="gap:6px">${fechas.map(([f, t]) => `<button class="btn sec chipSel${f === fIni ? ' on' : ''}" data-sf="${f}" style="padding:6px 10px">${t}</button>`).join('')}</div>
    <input type="date" id="me_f" value="${fIni}" max="${hoyStr()}" style="margin-top:6px">
    <div class="sub" style="margin-top:10px">Dosis por hectárea</div>${dosis.length > 1 ? `<div class="row wrap" style="gap:6px">${dosis.map(([v, t]) => `<button class="btn sec chipSel${v === dIni ? ' on' : ''}" data-sd="${v}" style="padding:6px 10px">${t}</button>`).join('')}</div>` : ''}
    <div class="row" style="gap:6px;margin-top:6px;align-items:center"><input type="number" inputmode="decimal" step="0.01" id="me_d" value="${dIni ?? ''}" style="flex:1"><span class="small">${esc(unidad || '')}</span></div>`;
}
function enlazarSel(ov) {
  ov.querySelectorAll('[data-sf]').forEach(b => b.onclick = ev => { ev.stopPropagation(); ov.querySelector('#me_f').value = b.dataset.sf; ov.querySelectorAll('[data-sf]').forEach(x => x.classList.toggle('on', x === b)); });
  ov.querySelectorAll('[data-sd]').forEach(b => b.onclick = ev => { ev.stopPropagation(); ov.querySelector('#me_d').value = b.dataset.sd; ov.querySelectorAll('[data-sd]').forEach(x => x.classList.toggle('on', x === b)); });
  ov.querySelector('#me_f').oninput = () => ov.querySelectorAll('[data-sf]').forEach(x => x.classList.remove('on'));
  ov.querySelector('#me_d').oninput = () => ov.querySelectorAll('[data-sd]').forEach(x => x.classList.remove('on'));
}
// Rango de dosis del calendario ("1,5-2 L/ha" → mín, medio, máx) en la unidad que usa el registro
function rangoDosis(e, pre) {
  const max = pre.dosis_ha; if (max == null) return [];
  const m = String(e.dosis).replace(/(\d),(\d)/g, '$1.$2').match(/(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)/);
  const r = x => Math.round(x * 1000) / 1000, fmt = x => n2(x);
  if (!m || +m[2] <= +m[1]) return [[r(max), fmt(max)]];
  const lo = r(max * (+m[1]) / (+m[2])), mid = r((lo + max) / 2);
  return [[lo, 'mín ' + fmt(lo)], [mid, 'medio ' + fmt(mid)], [r(max), 'máx ' + fmt(max)]];
}
// Mantener apretada una aplicación del calendario: darle visto bueno con fecha y dosis, o quitarla
function menuEvento(l, e, despues) {
  if (!e || e.app) return;
  const hoy = hoyStr(), ay = M.sumarDias(hoy, -1), pre = preEvento(l, e), rg = rangoDosis(e, pre);
  const fechas = [[hoy, 'Hoy'], [ay, 'Ayer']].concat(e.fecha < ay ? [[e.fecha, 'Calendario ' + fFecha(e.fecha)]] : []);
  const ov = document.createElement('div'); ov.className = 'ovl';
  ov.innerHTML = `<div class="card" style="max-width:380px;margin:6vh auto 0;max-height:88vh;overflow:auto"><h2 style="margin-bottom:2px">${esc(pre.producto || e.prod)}</h2><div class="tiny" style="margin-bottom:6px">${esc(l.nombre)}${l.numero_control ? ' · N° ' + esc(l.numero_control) : ''}<br>Calendario: ${fFechaL(e.fecha)} · ${esc(e.dosis)}</div>
    ${selFechaDosis(fechas, rg, pre.unidad || 'L/ha', hoy, rg.length ? rg[0][0] : null)}
    <button class="btn blk" data-m="ok" style="margin-top:12px">✓ Dar visto bueno</button>
    <button class="btn sec blk" data-m="det" style="margin-top:8px">Registrar con más detalle…</button>
    <div class="sub" style="margin-top:12px">No se va a aplicar</div>
    <button class="btn peligro blk" data-m="q1">✕ Quitar de esta solicitud</button>
    <button class="btn peligro blk" data-m="qt" style="margin-top:8px">✕ Quitar de todas las solicitudes de papa</button>
    <div class="tiny" style="margin-top:4px">Se puede restaurar en Aplicaciones → Calendario → "Quitadas del calendario".</div>
    <button class="btn sec blk" data-m="x" style="margin-top:10px">Cancelar</button></div>`;
  document.body.appendChild(ov); enlazarSel(ov);
  ov.onclick = ev => {
    const b = ev.target.closest('[data-m]'); if (!b) { if (ev.target === ov) ov.remove(); return; }
    const m = b.dataset.m; if (m === 'x') return ov.remove();
    if (m === 'det') { ov.remove(); return registrarEvento(l, e); }
    if (m === 'q1' || m === 'qt') {
      ov.remove(); const k = CAL.claveEv(e);
      const ls = m === 'q1' ? [DB.lotes.find(x => x.id === l.id)] : DB.lotes.filter(x => x.cultivo === 'papa' && x.activo !== false);
      ls.forEach(x => omitirEvento(x, k, true));
      toast(`Quitada: ${String(e.prod).split(/ \(| o /)[0]}${m === 'qt' ? ` (${ls.length} solicitudes)` : ''}`);
      if (despues) despues(); else if (ir._act && ir._act.fn) ir._act.fn();
      return;
    }
    const f = ov.querySelector('#me_f').value, d = numOrNull(ov.querySelector('#me_d').value);
    if (!f) return toast('Elige la fecha'); if (f > hoy) return toast('La fecha no puede ser futura');
    ov.remove();
    guardarRegistro('apps', Object.assign({ id: uid(), lote_id: l.id, superficie_ha: +l.superficie_ha || null, created_at: new Date().toISOString() }, pre, { fecha: f, dosis_ha: d, notas: `✓ Visto bueno (calendario La Pampa, ${e.ddp} DDP).` }));
    toast('✓ ' + String(pre.producto || e.prod).split(/ \(| o /)[0] + ' aplicada');
    if (despues) despues(); else if (ir._act && ir._act.fn) ir._act.fn();
  };
}
// Mantener apretada una aplicación ya registrada: corregir fecha y dosis rápido, o borrarla
function menuApp(id, despues) {
  const a = DB.apps.find(x => x.id === id); if (!a) return;
  const hoy = hoyStr(), ay = M.sumarDias(hoy, -1), f0 = String(a.fecha).slice(0, 10);
  const fechas = [[hoy, 'Hoy'], [ay, 'Ayer']].concat(f0 !== hoy && f0 !== ay ? [[f0, fFecha(f0)]] : []);
  const ov = document.createElement('div'); ov.className = 'ovl';
  ov.innerHTML = `<div class="card" style="max-width:380px;margin:10vh auto 0;max-height:84vh;overflow:auto"><h2 style="margin-bottom:2px">${esc(a.producto || '')}</h2><div class="tiny" style="margin-bottom:6px">Registrada el ${fFechaL(f0)}${a.dosis_ha != null ? ' · ' + n1(a.dosis_ha) + ' ' + esc(a.unidad || '') : ''}</div>
    ${selFechaDosis(fechas, [], a.unidad || 'L/ha', f0, a.dosis_ha)}
    <button class="btn blk" data-m="ok" style="margin-top:12px">Guardar cambios</button>
    <button class="btn sec blk" data-m="det" style="margin-top:8px">Abrir el registro completo…</button>
    <button class="btn peligro blk" data-m="del" style="margin-top:8px">Borrar esta aplicación</button>
    <button class="btn sec blk" data-m="x" style="margin-top:8px">Cancelar</button></div>`;
  document.body.appendChild(ov); enlazarSel(ov);
  ov.onclick = ev => {
    const b = ev.target.closest('[data-m]'); if (!b) { if (ev.target === ov) ov.remove(); return; }
    const m = b.dataset.m; if (m === 'x') return ov.remove();
    if (m === 'det') { ov.remove(); return ir(() => vAppForm(id), 'Editar aplicación', true); }
    if (m === 'del') { if (!confirm('¿Borrar esta aplicación? Vuelve a quedar pendiente en el calendario.')) return; ov.remove(); borrarRegistro('apps', id); toast('Aplicación borrada'); }
    else { const f = ov.querySelector('#me_f').value; if (!f || f > hoy) return toast('Revisa la fecha'); ov.remove(); guardarRegistro('apps', Object.assign(clon(a), { fecha: f, dosis_ha: numOrNull(ov.querySelector('#me_d').value) })); toast('Aplicación corregida'); }
    if (despues) despues(); else if (ir._act && ir._act.fn) ir._act.fn();
  };
}
function omitirEvento(l, k, quitar) {
  const lo = clon(l); lo.norma = Object.assign({ chk: {} }, lo.norma || {});
  const set = new Set(lo.norma.omitir || []); quitar ? set.add(k) : set.delete(k); lo.norma.omitir = [...set];
  lo.updated_at = new Date().toISOString(); guardarRegistro('lotes', lo); Object.assign(l, lo);
}
// Marcar de una vez como hechas las aplicaciones atrasadas que el usuario elija
function darPorHechas(l) {
  const S = estadoApps(l); if (!S.atras.length) return toast('No hay atrasadas');
  const ov = document.createElement('div'); ov.className = 'ovl';
  ov.innerHTML = `<div class="card" style="max-width:420px;margin:6vh auto 0;max-height:84vh;overflow:auto"><h2>Dar por hechas (${esc(l.nombre)})</h2>
    <div class="tiny" style="margin-bottom:6px">Marca las que sí se hicieron. Se registran con la fecha y la dosis del calendario; después puedes corregir cualquiera. Cuando el calendario da alternativas el mismo día (por ejemplo al surco), deja marcada solo la que usaste.</div>
    <div class="row" style="gap:6px;margin-bottom:6px"><button class="btn sec grow" data-x="todas">Marcar todas</button><button class="btn sec grow" data-x="ninguna">Ninguna</button></div>
    ${S.atras.map((e, i) => `<label class="vent" style="cursor:pointer;justify-content:flex-start;gap:8px"><input type="checkbox" data-i="${i}" ${/elatus/i.test(e.prod) ? '' : 'checked'} style="width:auto;margin:0"><span><b>${esc(e.prod)}</b> <span class="tag">${TIPO_CORTO[e.tipo] || e.tipo}</span><br><span class="tiny">${fFechaL(e.fecha)} · ${esc(e.dosis)}</span></span></label>`).join('')}
    <div class="row" style="gap:6px;margin-top:10px"><button class="btn grow" data-x="ok">Registrar las marcadas</button><button class="btn sec" data-x="no">Cancelar</button></div></div>`;
  document.body.appendChild(ov);
  ov.onclick = ev => {
    const b = ev.target.closest('[data-x]'); if (!b) { if (ev.target === ov) ov.remove(); return; }
    const cb = [...ov.querySelectorAll('input[data-i]')];
    if (b.dataset.x === 'todas') return cb.forEach(c => c.checked = true);
    if (b.dataset.x === 'ninguna') return cb.forEach(c => c.checked = false);
    if (b.dataset.x === 'no') return ov.remove();
    const sel = cb.filter(c => c.checked).map(c => S.atras[+c.dataset.i]); ov.remove();
    sel.forEach(e => { const pre = preEvento(l, e), rg = rangoDosis(e, pre); guardarRegistro('apps', Object.assign({ id: uid(), lote_id: l.id, superficie_ha: +l.superficie_ha || null, created_at: new Date().toISOString() }, pre, { dosis_ha: rg.length ? rg[0][0] : pre.dosis_ha, fecha: e.fecha, notas: 'Dada por hecha desde el calendario La Pampa (' + e.ddp + ' DDP).' })); });
    toast(`${sel.length} aplicaciones registradas`); vLote(l.id);
  };
}
function repintarCal(l) { const c = $('#calCard'); if (!c) return; const tmp = document.createElement('div'); tmp.innerHTML = htmlCalendario(l, null); c.replaceWith(tmp.firstElementChild); enlazarCalendario(l); }

function cargarFotosMalezas() {
  if (window.FOTOS_MALEZAS) return Promise.resolve(window.FOTOS_MALEZAS);
  if (cargarFotosMalezas._p) return cargarFotosMalezas._p;
  return (cargarFotosMalezas._p = new Promise((ok, mal) => { const sc = document.createElement('script'); sc.src = 'malezas_fotos.js'; sc.onload = () => ok(window.FOTOS_MALEZAS || {}); sc.onerror = () => { cargarFotosMalezas._p = null; mal(new Error('Sin fotos')); }; document.head.appendChild(sc); }));
}

// =====================================================================
// SUELOS DEL SUR Y PLAN DE FERTILIZACIÓN COMPLETO
// =====================================================================
const SUELOS = {
  trumao: { n: 'Trumao (Andisol de cenizas volcánicas recientes)', tablaN: 'trumao', tablaP: 'trumao', fP: 1, da: 0.75, mo: 15, ph: '5,2-5,8', nMO: 3, ej: 'Series Osorno, Puyehue, Los Lagos, Freire (ejemplos)', prop: ['Esponjoso, liviano (densidad aparente 0,6-0,9) y muy bien drenado: el tubérculo crece sin deformarse.', 'La alofana fija gran parte del fósforo aplicado: por eso las dosis de P son altas y conviene localizarlo en la línea.', 'Mucha materia orgánica (10-20 %), pero muy estable: mineraliza poco N por cada % de MO.', 'Ácido, con aluminio que puede limitar raíces si la saturación pasa de 10-20 %; el encalado mejora P, Ca y Mg.'] },
  nadi: { n: 'Ñadi (Andisol con mal drenaje, sobre fierrillo)', tablaN: 'trumao', tablaP: 'trumao', fP: 1.1, da: 0.7, mo: 18, ph: '5,0-5,6', nMO: 2.5, ej: 'Depresión intermedia de Los Lagos y Llanquihue (ejemplos: Frutillar, Alerce)', prop: ['Suelo delgado (30-60 cm) sobre un estrato cementado (fierrillo) que impide el drenaje: se satura en invierno.', 'Exceso de agua en el período de tubérculos favorece sarna polvorienta y pudriciones: elegir potreros drenados o con zanjas.', 'Fijación de P muy alta y alta acidez; el N se pierde por desnitrificación cuando se encharca: parcializar.'] },
  rojo: { n: 'Rojo arcilloso (Ultisol o Alfisol de cenizas antiguas)', tablaN: 'rojo', tablaP: 'rojo', fP: 1, da: 1.2, mo: 6, ph: '5,3-6,0', nMO: 12, ej: 'Lomajes y Cordillera de la Costa (ejemplos: Collipulli, Metrenco, Cudico)', prop: ['Más arcilla y densidad: se compacta y forma terrones; preparar profundo (30-40 cm) y no trabajarlo mojado.', 'Fija menos fósforo que el trumao: dosis de P más bajas para el mismo análisis.', 'Menos materia orgánica (4-8 %) pero que mineraliza más N por cada %.', 'Retiene bien el agua, pero el drenaje es más lento: cuidar el anegamiento.'] },
  transicion: { n: 'Transición trumao-rojo arcilloso', tablaN: 'trumao', tablaP: 'rojo', fP: 1.15, da: 0.95, mo: 10, ph: '5,2-5,8', nMO: 6, ej: 'Pie de lomajes entre la depresión intermedia y la costa (ejemplos)', prop: ['Características intermedias: fija P más que un rojo arcilloso, pero menos que un trumao.', 'Usa las tablas mixtas y corrige con el análisis.'] },
  aluvial: { n: 'Aluvial de terrazas (Inceptisol o Entisol)', tablaN: 'rojo', tablaP: 'rojo', fP: 0.9, da: 1.3, mo: 4, ph: '5,5-6,5', nMO: 14, ej: 'Vegas y terrazas de ríos', prop: ['Textura variable (franco a arenoso), pedregosidad posible: revisar profundidad útil.', 'Fija poco P; poca MO, el N del suelo dura poco: parcializar el nitrogenado.', 'Riesgo de heladas en terrazas bajas y de inundación en invierno.'] },
  arena: { n: 'Arenas o trumao arenoso (Entisol volcánico)', tablaN: 'rojo', tablaP: 'rojo', fP: 0.85, da: 1.3, mo: 3, ph: '5,5-6,2', nMO: 12, ej: 'Sectores de arenas volcánicas y dunas antiguas', prop: ['Retiene poca agua y pocos nutrientes: el K y el N se lavan con la lluvia o el riego.', 'Parcializar N y K, riego frecuente y de poca lámina.', 'La sarna común se favorece en suelos secos y livianos al inicio de la tuberización.'] },
  organico: { n: 'Orgánico o turba (Histosol)', tablaN: 'trumao', tablaP: 'trumao', fP: 1, da: 0.35, mo: 40, ph: '4,5-5,3', nMO: 1, ej: 'Chiloé y sectores de turberas (ejemplos)', prop: ['Muy ácido, liviano y con mucha agua: el pH se corrige con cal en varias temporadas.', 'Puede faltar cobre, boro y zinc.', 'Si se drena mucho, la turba se oxida y se pierde: manejo cuidadoso.'] }
};
const ANTEC = {
  deg: { n: 'Pradera degradada o antigua (más de 5 años)', base: 'deg', cred: 0, av: 'Revisa gusano blanco antes de plantar (hoyos de 30 × 30 cm): las praderas viejas son su hábitat.' },
  leg: { n: 'Pradera con trébol (leguminosa, 3 años o más)', base: 'leg', cred: 0, av: '' },
  rot: { n: 'Pradera recién roturada (menos de 1 año desde la rotura)', base: 'deg', cred: -10, av: 'La materia orgánica de la pradera recién incorporada todavía inmoviliza N al inicio. Revisa gusano blanco y gusano cortador.' },
  cereal: { n: 'Cereal (trigo, avena, cebada)', base: 'deg', cred: -15, av: 'El rastrojo de cereal (relación C/N alta) inmoviliza N al descomponerse: no lo incorpores justo antes de plantar.' },
  raps: { n: 'Raps, lupino o leguminosa de grano', base: 'leg', cred: -10, av: '' },
  barbecho: { n: 'Barbecho o cultivo de cobertura', base: 'mix', cred: 0, av: '' },
  papa: { n: 'Papa u otra solanácea', base: 'mix', cred: 0, av: 'Para semilla certificada la norma SAG exige 4 años sin papa ni solanáceas. Aun para consumo, repetir papa aumenta rizoctonia, sarna y nematodos.' }
};
CALCS.fertCompleto = ['Plan de fertilización completo', 'Tipo de suelo, cultivo anterior, análisis completo, encalado y micronutrientes'];
CALC_FN.fertCompleto = function () {
  const st = vNum => vNum;
  V().innerHTML = `<div class="card"><h3 style="margin-top:0">Potrero</h3>
    <label>Tipo de suelo</label><select id="fc_s">${Object.entries(SUELOS).map(([k, v]) => `<option value="${k}">${v.n}</option>`).join('')}</select><div id="fc_sd" class="tiny"></div>
    <label>Cultivo anterior</label><select id="fc_a">${Object.entries(ANTEC).map(([k, v]) => `<option value="${k}">${v.n}</option>`).join('')}</select>
    <div class="grid2"><div><label>Destino</label><select id="fc_d"><option value="semilla">Semilla (semillero)</option><option value="consumo">Consumo</option></select></div><div><label>Riego</label><select id="fc_r"><option value="no">Secano</option><option value="si">Con riego</option></select></div></div>
    ${campoN('fc_rend', 'Rendimiento esperado (t/ha)', 40)}
    <h3>Análisis de suelo (deja vacío lo que no tengas)</h3>
    <div class="grid3">${campoN('fc_mo', 'Materia orgánica (%)', '', 0.1)}${campoN('fc_ph', 'pH en agua', '', 0.1)}${campoN('fc_al', 'Al intercambiable (cmol/kg)', '', 0.01)}${campoN('fc_p', 'P Olsen (ppm)', '', 0.1)}${campoN('fc_k', 'K (ppm)', '', 1)}${campoN('fc_ca', 'Ca (cmol/kg)', '', 0.01)}${campoN('fc_mg', 'Mg (cmol/kg)', '', 0.01)}${campoN('fc_na', 'Na (cmol/kg)', '', 0.01)}${campoN('fc_so', 'S disponible (ppm)', '', 0.1)}${campoN('fc_zn', 'Zn (ppm)', '', 0.01)}${campoN('fc_b', 'B (ppm)', '', 0.01)}${campoN('fc_prof', 'Profundidad a corregir (cm)', 20, 1)}</div>
    <h3>Fertilizantes que usarás</h3><div class="grid3">${campoN('fc_un', '% N del nitrogenado', 46)}${campoN('fc_up', '% P₂O₅ del fosforado', 46)}${campoN('fc_uk', '% K₂O del potásico', 60)}</div>
    <div id="fc_res"></div></div>`;
  enVivo(() => {
    const s = $('#fc_s').value, S = SUELOS[s], a = $('#fc_a').value, A = ANTEC[a], dest = $('#fc_d').value, riego = $('#fc_r').value === 'si';
    $('#fc_sd').innerHTML = `${esc(S.ej)} · MO típica ${S.mo} % · pH típico ${S.ph} · densidad aparente ~${String(S.da).replace('.', ',')}<ul class="lst">${S.prop.map(p => `<li>${esc(p)}</li>`).join('')}</ul>`;
    const r = vN('fc_rend'); if (!r) { $('#fc_res').innerHTML = '<div class="aviso">Pon el rendimiento esperado.</div>'; return; }
    const REND = [25, 35, 45, 55], TN = { 'rojo-deg': [90, 140, 210, 300], 'rojo-leg': [60, 100, 180, 250], 'trumao-deg': [50, 75, 160, 220], 'trumao-leg': [40, 60, 75, 140] };
    const tN = b => interp(REND, TN[`${S.tablaN}-${b}`], r);
    let nBase = A.base === 'mix' ? (tN('deg') + tN('leg')) / 2 : tN(A.base);
    const pasos = [`Base INIA (Sierra 1993) para ${S.tablaN === 'trumao' ? 'trumao' : 'rojo arcilloso'}, antecedente ${A.base === 'mix' ? 'intermedio' : A.base === 'leg' ? 'leguminosa' : 'pradera degradada'} y ${nf(r, 0)} t/ha: ${n0(nBase)} kg N/ha.`];
    let nAj = nBase;
    if (A.cred) { nAj -= A.cred; pasos.push(`Cultivo anterior (${A.n.toLowerCase()}): ${A.cred < 0 ? '+' : '−'}${Math.abs(A.cred)} kg por inmovilización o aporte.`); }
    const mo = vN('fc_mo');
    if (mo != null) { const d = Math.max(-40, Math.min(40, (mo - S.mo) * S.nMO)); if (Math.abs(d) >= 3) { nAj -= d; pasos.push(`Materia orgánica ${nf(mo, 1)} % frente a ${S.mo} % típico del suelo: ${d > 0 ? '−' : '+'}${n0(Math.abs(d))} kg (cada % extra entrega unos ${S.nMO} kg de N en este suelo).`); } }
    if (s === 'organico') { nAj *= 0.85; pasos.push('Suelo orgánico: −15 % por la mineralización de la turba.'); }
    if (riego) { nAj *= 1.1; pasos.push('Con riego el rendimiento y la absorción son más parejos: +10 %.'); }
    if (dest === 'semilla') { nAj *= 0.85; pasos.push('Semillero: −15 % para no alargar el ciclo ni el follaje (más tizón y más difícil de secar).'); }
    nAj = Math.max(0, nAj);
    // P
    const pp = vN('fc_p'), PX = [5, 10, 15, 20, 25], TP = { trumao: [[200, 100, 80, 60, 50], [330, 200, 120, 70, 60], [460, 360, 250, 150, 100], [600, 470, 350, 240, 140]], rojo: [[160, 90, 70, 50, 40], [250, 170, 110, 75, 60], [360, 280, 200, 110, 70], [440, 360, 280, 190, 110]] };
    const p = pp != null ? interp2(REND, PX, TP[S.tablaP], r, pp) * S.fP : null;
    // K
    let kk = vN('fc_k'); const KX = [50, 100, 150, 200, 250], TK = [[140, 100, 80, 60, 50], [250, 140, 120, 100, 80], [360, 250, 160, 120, 100], [460, 350, 240, 180, 120]];
    let k = kk != null ? interp2(REND, KX, TK, r, kk) : null; if (k != null && (s === 'arena' || s === 'aluvial')) k *= 1.1;
    // Encalado
    const ph = vN('fc_ph'), al = vN('fc_al'), ca = vN('fc_ca'), mg = vN('fc_mg'), na = vN('fc_na') || 0, prof = vN('fc_prof') || 20;
    const kc = kk != null ? kk / 391 : null, cice = (ca != null && mg != null && kc != null) ? ca + mg + kc + na + (al || 0) : null;
    const satAl = cice && al != null ? 100 * al / cice : null;
    let cal = null, calTxt = '';
    if (al != null && al > 0.1) { cal = 1.5 * al * (S.da / 1) * (prof / 20); calTxt = `Cal (CaCO₃) ≈ 1,5 × Al ${nf(al)} cmol/kg × densidad ${nf(S.da)} × (${prof} cm / 20) = ${nf(cal, 1)} t/ha`; }
    else if (ph != null && ph < 5.3) { cal = s === 'rojo' || s === 'aluvial' || s === 'arena' ? 1.5 : 2; calTxt = `Sin dato de aluminio: con pH ${nf(ph, 1)} se sugiere ${cal} t/ha como referencia (mejor medir Al intercambiable).`; }
    // Secundarios y micro
    const ext = [];
    const sb = cice ? cice - (al || 0) : null;
    if (mg != null && (mg < 0.5 || (sb && 100 * mg / sb < 6))) ext.push(['Magnesio', `Mg bajo (${nf(mg)} cmol/kg${sb ? `, ${nf(100 * mg / sb, 0)} % de las bases` : ''}): 50-80 kg/ha de MgO (kieserita, sulfato de magnesio o cal dolomítica en el encalado).`]);
    if (ca != null && sb && 100 * ca / sb < 65) ext.push(['Calcio', `Ca bajo respecto de las bases (${nf(100 * ca / sb, 0)} %): el encalado o el yeso lo corrigen; en papa el Ca mejora la firmeza del tubérculo y baja el corazón hueco.`]);
    const so = vN('fc_so'); if (so != null && so < 10) ext.push(['Azufre', `S bajo (${nf(so, 1)} ppm): 30-40 kg/ha de S (yeso, kieserita o sulfato de potasio).`]);
    const zn = vN('fc_zn'); if (zn != null && zn < 1) ext.push(['Zinc', `Zn bajo (${nf(zn)} ppm): 3-5 kg/ha de Zn al suelo o foliar en emergencia.`]);
    const bb = vN('fc_b'); if (bb != null && bb < 0.5) ext.push(['Boro', `B bajo (${nf(bb)} ppm): 1-1,5 kg/ha de B; no pasarse, el boro es tóxico en exceso.`]);
    if (kk != null && mg != null && kc / mg > 0.3) ext.push(['Equilibrio K/Mg', `K/Mg alto (${nf(kc / mg)}): el exceso de potasio frena la absorción de Mg y Ca; no subas el K sin agregar Mg.`]);
    if (ph != null && ph > 5.8 && dest === 'semilla') ext.push(['pH y sarna común', `pH ${nf(ph, 1)}: sobre 5,8 aumenta la sarna común. No encalar más.`]);
    if (s === 'organico') ext.push(['Cobre', 'En suelos orgánicos suele faltar Cu: considera un análisis de micronutrientes.']);
    const un = vN('fc_un'), up = vN('fc_up'), uk = vN('fc_uk');
    const nPlant = nAj <= 120 ? 1 : (s === 'arena' || s === 'aluvial' || s === 'nadi') ? 0.5 : 0.6;
    const prod = (x, ley) => x != null && ley ? ` → <b>${n0(x / ley * 100)} kg/ha</b> de producto` : '';
    $('#fc_res').innerHTML = `<h3>Resultado</h3>
      <div class="vent"><span><b>Nitrógeno: ${n0(nAj)} kg N/ha</b>${prod(nAj, un)}<br><span class="tiny">${nPlant === 1 ? 'Todo a la plantación (dosis media).' : `${n0(nAj * nPlant)} kg a la plantación y ${n0(nAj * (1 - nPlant))} kg a la aporca${nPlant === 0.5 ? ' (suelo que pierde N: parcializar más)' : ''}.`}</span></span></div>
      ${p != null ? `<div class="vent"><span><b>Fósforo: ${n0(p)} kg P₂O₅/ha</b>${prod(p, up)}<br><span class="tiny">Todo a la plantación, localizado en la línea${S.fP > 1 ? ` · +${Math.round((S.fP - 1) * 100)} % por mayor fijación de este suelo` : S.fP < 1 ? ` · −${Math.round((1 - S.fP) * 100)} % porque fija menos` : ''}.</span></span></div>` : '<div class="tiny">Pon el P Olsen para calcular el fósforo.</div>'}
      ${k != null ? `<div class="vent"><span><b>Potasio: ${n0(k)} kg K₂O/ha</b>${prod(k, uk)}<br><span class="tiny">${s === 'arena' || s === 'aluvial' ? 'Parcializar: mitad a la plantación y mitad a la aporca (+10 % por lavado). ' : ''}Si es muriato (cloruro), aplícalo antes de plantar: el cloro daña la semilla y baja la materia seca.</span></span></div>` : '<div class="tiny">Pon el K para calcular el potasio.</div>'}
      ${cal != null ? `<div class="vent"><span><b>Encalado: ${nf(cal, 1)} t/ha de cal</b><br><span class="tiny">${calTxt}${satAl != null ? ` · saturación de Al actual: ${nf(satAl, 0)} %` : ''}. Incorporar 1 a 2 meses antes de plantar. En papa semilla no subir el pH sobre 5,8 (sarna común).</span></span></div>` : satAl != null ? `<div class="tiny">Saturación de Al: ${nf(satAl, 0)} %: no requiere cal.</div>` : ''}
      ${ext.map(([t, x]) => `<div class="vent"><span><b>${t}</b><br><span class="tiny">${esc(x)}</span></span></div>`).join('')}
      ${A.av ? `<div class="aviso">${esc(A.av)}</div>` : ''}
      ${porque('cálculo', `<div class="sub">Cómo se calculó el nitrógeno</div><ul class="pasos">${pasos.map(x => `<li class="info">${esc(x)}</li>`).join('')}<li class="fin">Resultado: ${n0(nAj)} kg N/ha.</li></ul>
        <div class="sub">Fósforo, potasio y cal</div><div class="small">P y K salen de las tablas INIA interpoladas por rendimiento y análisis (P con la tabla de ${S.tablaP === 'trumao' ? 'trumao' : 'rojo arcilloso'}; K con la de trumao). Los factores por tipo de suelo y la fórmula de cal (1,5 t de CaCO₃ por cada cmol de Al, ajustada por densidad y profundidad) son referencias generales: confírmalas con tu asesor y con el análisis.</div>
        <div class="sub">Fundamento</div>${fundLista([['La dosis es lo que exporta el cultivo menos lo que entrega el suelo: por eso el cultivo anterior, la materia orgánica y el análisis la cambian.', 'manual'], ['En trumaos y ñadis la alofana fija el fósforo: se aplica alto y localizado, y el encalado aumenta su disponibilidad.', 'general'], ['El aluminio intercambiable sobre 10-20 % de saturación daña las raíces; la cal lo neutraliza y aporta calcio.', 'general'], ['El nitrógeno en exceso alarga el ciclo y el follaje: en semilleros complica el secado y aumenta el tizón.', 'general']])}`)}
      <div class="tiny">Base: tablas de Sierra (1993) del manual INIA. Los tipos de suelo, factores y ajustes son referencias generales (no de tus archivos); si me mandas el libro de Luzio (Suelos de Chile), los reemplazo con sus datos por serie.</div>`;
  });
};
G.FICHAS.push({ id: 'suelos-sur', cat: 'manejo', t: 'Suelos del sur de Chile para papa', calc: 'fertCompleto', res: 'Los tipos de suelo más comunes entre La Araucanía y Chiloé, y qué cambian en la fertilización y el manejo de la papa.', sec: Object.values(SUELOS).map(S => ({ h: S.n, p: S.prop.concat([`MO típica ${S.mo} %, pH ${S.ph}, densidad aparente ~${String(S.da).replace('.', ',')}. ${S.ej}.`]) })), fuentes: ['general', 'manual'] });


// =====================================================================
// HOY: lo que hay que hacer, inspecciones y la semana + NOTIFICACIONES PUSH
// =====================================================================
const VAPID_PUB = 'BOFEEIOhoh97wakKWasLzJ4GdjyERsobcOLSWLEW8s6Pb2WDPHgEBoLcJhRwUO6_mFy305gXsoJn4Yl5RaG8Ux4';
function b64aU8(b) { const p = '='.repeat((4 - b.length % 4) % 4), s = atob((b + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...s].map(c => c.charCodeAt(0))); }
async function estadoPush() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return { ok: false, msg: 'Este equipo o navegador no permite notificaciones.' };
  const reg = await navigator.serviceWorker.ready; const sub = await reg.pushManager.getSubscription();
  return { ok: true, sub, perm: Notification.permission };
}
async function activarPush() {
  const perm = await Notification.requestPermission(); if (perm !== 'granted') throw new Error('No diste permiso para notificaciones. Puedes activarlo en los ajustes del teléfono (Apps → AgroClima → Notificaciones).');
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription(); if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64aU8(VAPID_PUB) });
  const j = sub.toJSON();
  await sb('POST', 'ac_push?on_conflict=id', [{ id: j.endpoint.slice(-64), endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, etiqueta: (navigator.userAgent.match(/\(([^)]+)\)/) || [, ''])[1].slice(0, 60), activo: true, created_at: new Date().toISOString() }], 'resolution=merge-duplicates,return=minimal');
  return sub;
}
async function desactivarPush() { const reg = await navigator.serviceWorker.ready; const sub = await reg.pushManager.getSubscription(); if (sub) { const id = sub.endpoint.slice(-64); await sub.unsubscribe(); try { await sb('DELETE', `ac_push?id=eq.${encodeURIComponent(id)}`, null, 'return=minimal'); } catch (e) { } } }
async function pintarPush(sel) {
  const box = $(sel); if (!box) return;
  let e; try { e = await estadoPush(); } catch (er) { e = { ok: false, msg: er.message }; }
  if (!e.ok) { box.innerHTML = `<div class="tiny">${esc(e.msg)}</div>`; return; }
  box.innerHTML = e.sub && e.perm === 'granted' ? `<div class="okmsg" style="margin-top:6px">Notificaciones activadas en este teléfono.</div><div class="row" style="gap:6px;margin-top:6px"><button class="btn sec grow" id="pu_t">Probar ahora</button><button class="btn sec grow" id="pu_off">Desactivar</button></div>` : `<button class="btn blk" id="pu_on" style="margin-top:8px">🔔 Activar notificaciones en este teléfono</button>`;
  const msg = t => box.insertAdjacentHTML('beforeend', `<div class="tiny" style="margin-top:4px">${t}</div>`);
  if ($('#pu_on')) $('#pu_on').onclick = async () => { try { await activarPush(); toast('Notificaciones activadas'); pintarPush(sel); } catch (er) { msg(esc(er.message)); } };
  if ($('#pu_off')) $('#pu_off').onclick = async () => { await desactivarPush(); toast('Notificaciones desactivadas'); pintarPush(sel); };
  if ($('#pu_t')) $('#pu_t').onclick = async () => { const reg = await navigator.serviceWorker.ready; reg.showNotification('AgroClima · prueba', { body: 'Así se verán los avisos. Tócalo para abrir "Hoy".', icon: 'icon-192.png', badge: 'icon-192.png', data: { url: './#hoy' } }); };
}
async function vHoy() {
  const hoy = hoyStr(), lotes = DB.lotes.filter(l => l.activo !== false && loteCompleto(l));
  V().innerHTML = `<div class="card"><h2>${esc(fFechaL(hoy))}</h2><div class="tiny">Resumen de ${lotes.length} lotes activos. Programa de aplicaciones: el elegido en cada lote (por defecto, calendario La Pampa).</div><div id="hoy_push"></div></div>
    <div class="card" id="hoy_ap"><h2>Aplicar hoy y los próximos 2 días</h2><div class="tiny"><span class="spin"></span> Calculando…</div></div>
    <div class="card" id="hoy_afi"><h2>Vuelo de pulgones</h2><div class="tiny"><span class="spin"></span></div></div>
    ${htmlBodegaHoy()}
    <div class="card" id="hoy_fen"><h2>Estado fenológico</h2><div class="tiny"><span class="spin"></span></div></div>
    <div class="card" id="hoy_insp"><h2>Inspecciones SAG que vienen</h2><div class="tiny"><span class="spin"></span></div></div>
    <div class="card" id="hoy_sem"><h2>La semana</h2><div class="tiny"><span class="spin"></span></div></div>`;
  pintarPush('#hoy_push');
  pintarAfidos('#hoy_afi', true);
  if (!lotes.length) { $('#hoy_ap').innerHTML = '<div class="vacio">No hay lotes activos completos.</div>'; return; }
  const filasAp = [], insp = [], decis = [], fen = []; let ref = null;
  const h2 = M.sumarDias(hoy, 2), h7 = M.sumarDias(hoy, -7), h21 = M.sumarDias(hoy, 21);
  for (const l of lotes) {
    let A = null, c = null; try { c = await climaLote(l, false); A = analizarLote(l, c.h); if (!ref) ref = { l, A, h: c.h }; } catch (e) { }
    if (A && A.et && A.hd) fen.push({ l, gd: A.hd.gdAc + (A.et.ajuste || 0), et: A.et, gdProm: A.gdProm });
    if (l.cultivo === 'papa') {
      const ev = CAL.eventos((l.norma || {}).prog || 'lp'); CAL.cruzar(l, ev, DB.apps);
      const prox = ev.filter(e => !e.app && e.fecha >= hoy && e.fecha <= h2), pend = ev.filter(e => !e.app && e.fecha < hoy && e.fecha >= h7);
      if (prox.length || pend.length) filasAp.push({ l, prox, pend, dec: A ? A.dec.global : null, ven: A ? A.ven.lista[0] : null });
      if (A && A.dec.global === 'APLICAR') decis.push({ l, k: condAplicar(A) });
    }
    if (A && l.categoria) {
      const cat = G.catNorma(l.cultivo, l.categoria);
      const ws = l.cultivo === 'papa' ? [['1ª inspección (emergencia a floración)', /Emergencia/, /Floraci/], ['2ª inspección (floración)', /Floraci/, /Desarrollo de tub/]] : [['Inspección (grano lechoso a pastoso)', /Z75/, /Z85/]];
      if (cat && cat !== 'G') ws.forEach(([t, a, b]) => { const fa = fechaParaGD(A, l, gdEtapa(l, a)), fb = fechaParaGD(A, l, gdEtapa(l, b)); if (fa && fb && fb.f >= hoy && fa.f <= h21) insp.push({ l, t, fa, fb, ahora: fa.f <= hoy }); });
    }
  }
  const fv = v => v ? `${fFecha(v.ini)} ${fHora(v.ini)}–${pad(+fHora(v.fin).slice(0, 2) + 1)}:00` : 'sin ventana en 72 h';
  vHoy._ev = [];
  $('#hoy_ap').innerHTML = `<h2>Aplicar hoy y los próximos 2 días</h2>${decis.length ? `<div class="aviso">Tizón en APLICAR:${decis.map(x => `<br><b>${esc(x.l.nombre)}</b>${x.l.numero_control ? ' (N° ' + esc(x.l.numero_control) + ')' : ''}: ${x.k ? (x.k.hay ? 'hay condiciones' : 'no hay condiciones') + ' — ' + esc(x.k.txt) : ''}`).join('')}</div>` : ''}
    ${filasAp.length ? filasAp.map(x => `<div class="vent" data-lote="${x.l.id}" style="align-items:flex-start;cursor:pointer"><span style="flex:1"><b>${esc(x.l.nombre)}</b> <span class="tiny">${M.difDias(x.l.fecha_plantacion, hoy)} DDP${x.dec ? ' · tizón ' + x.dec : ''}</span>
      ${x.pend.map(e => `<br><span class="small hoyEv" data-hev="${vHoy._ev.push({ l: x.l, e }) - 1}" style="color:var(--bad)">Pendiente desde ${fFecha(e.fecha)}: ${esc(e.prod)} · ${esc(e.dosis)}</span>`).join('')}
      ${x.prox.map(e => `<br><span class="small hoyEv" data-hev="${vHoy._ev.push({ l: x.l, e }) - 1}">${e.fecha === hoy ? '<b>Hoy</b>' : fFecha(e.fecha)}: ${esc(e.prod)} · ${esc(e.dosis)} <span class="tag">${TIPOS_AP[e.tipo]}</span></span>`).join('')}
      <br><span class="tiny">Próxima ventana: ${fv(x.ven)}</span></span><span class="tiny">›</span></div>`).join('') : '<div class="okmsg">Nada del calendario para hoy ni los próximos 2 días, y nada pendiente de la última semana.</div>'}${filasAp.length ? '<div class="tiny" style="margin-top:6px">Mantén apretada una aplicación para darle visto bueno o quitarla si no se va a aplicar.</div>' : ''}`;
  const fenCard = $('#hoy_fen'); if (fenCard) {
    const bloque = (tit, g) => { if (!g.length) return ''; g.sort((a, b) => b.gd - a.gd); const ad = g[0], at = g[g.length - 1], prom = g.reduce((t, x) => t + x.gd, 0) / g.length;
      const cult = Object.entries(g.reduce((o, x) => (o[x.l.cultivo] = (o[x.l.cultivo] || 0) + 1, o), {})).sort((a, b) => b[1] - a[1])[0][0], ref = g.find(x => x.l.cultivo === cult), ep = M.etapa(prom, ref.l, CFG, ref.gdProm, hoy, 0);
      const fila = (t, x) => `<div class="vent" data-lote="${x.l.id}" style="cursor:pointer"><span><span class="tiny">${t}</span><br><b>${esc(x.l.nombre)}</b>${x.l.numero_control ? ` <span class="tiny">N° ${esc(x.l.numero_control)}</span>` : ''}</span><span class="small" style="text-align:right">${esc(x.et.actual)}<br><span class="tiny">${n0(x.gd)} GD</span></span></div>`;
      return `<h3>${tit} (${g.length} lotes)</h3><div class="row" style="align-items:center;gap:10px"><div class="dibEt">${dibujoEtapa(cult, ep ? ep.i : 0, 56)}</div><div class="grow"><span class="tiny">Promedio</span><br><b>${ep ? esc(ep.actual) : '—'}</b> <span class="tiny">(${n0(prom)} GD${cult !== 'papa' ? ', referencia ' + (CULTIVOS[cult] || cult).toLowerCase() : ''})</span></div></div>${fila('Más avanzado', ad)}${g.length > 1 ? fila('Más atrasado', at) : ''}`; };
    fenCard.innerHTML = `<h2>Estado fenológico</h2>${bloque('Papa', fen.filter(x => x.l.cultivo === 'papa'))}${bloque('Cereales', fen.filter(x => x.l.cultivo !== 'papa'))}<div class="tiny" style="margin-top:4px">El promedio es el de los grados día acumulados de todos los lotes (con el ajuste de terreno si hay visitas). Toca un lote para abrirlo.</div>`;
  }
  $('#hoy_insp').innerHTML = `<h2>Inspecciones SAG que vienen</h2>${insp.length ? insp.sort((a, b) => a.fa.f < b.fa.f ? -1 : 1).map(x => `<div class="vent" data-lote="${x.l.id}" style="cursor:pointer"><span><b>${esc(x.l.nombre)}</b><br><span class="tiny">${esc(x.t)}: ${ventanaTxt(x.fa, x.fb)}</span></span><span class="tag" ${x.ahora ? 'style="border-color:var(--bad);color:var(--bad)"' : ''}>${x.ahora ? 'AHORA' : 'en ' + M.difDias(hoy, x.fa.f) + ' d'}</span></div>`).join('') : '<div class="tiny">Ninguna en las próximas 3 semanas.</div>'}<div class="tiny" style="margin-top:4px">Antes de cada inspección: depurar y revisar el letrero. Las fechas salen de los grados día de cada lote.</div>`;
  if (!ref) { $('#hoy_sem').innerHTML = '<h2>La semana</h2><div class="error">No pude bajar el pronóstico.</div>'; return; }
  const S = CAL.semana(ref.h, hoy, CFG), vmax = CFG.aplicacion.vientoMax;
  const lst = a => a.length ? a.map(d => fFecha(d.f)).join(', ') : 'ninguno';
  $('#hoy_sem').innerHTML = `<h2>La semana</h2><div class="tiny">Pronóstico del punto de ${esc(ref.l.nombre)} (tus lotes están cerca).</div>
    <div class="grid3"><div class="kpi"><b>${S.secos.length}</b><span>días sin lluvia</span></div><div class="kpi"><b>${S.ventosos.length}</b><span>días con viento ≥ ${vmax} km/h</span></div><div class="kpi"><b>${n1(S.total)}</b><span>mm en 7 días</span></div></div>
    <div class="small" style="margin-top:6px"><b>Sin lluvia:</b> ${lst(S.secos)}<br><b>Viento ≥ ${vmax} km/h (no aplicar):</b> ${lst(S.ventosos)}<br><b>Buenos para recorrer (sin lluvia de día):</b> ${lst(S.recorrer)}<br><b>Mejores ventanas para aplicar:</b> ${ref.A.ven.lista.slice(0, 4).map(fv).join(' · ') || 'ninguna en 72 h'}</div>
    <h3>Lluvia por día</h3>${grafico(S.dias.map(d => ({ x: d.f, y: Math.round(d.pp * 10) / 10 })), { tipo: 'barra', unidad: 'mm', titulo: 'Lluvia por día' })}
    <h3>Viento máximo por día</h3>${grafico(S.dias.map(d => ({ x: d.f, y: Math.round(d.vmax) })), { tipo: 'linea', unidad: 'km/h', titulo: 'Viento máximo', color: '#c2512b', marcas: [{ y: vmax, n: `límite ${vmax} km/h` }] })}
    ${porque('', fundLista([['Sobre 25 km/h de viento la deriva lleva el producto fuera del objetivo: no se aplica.', 'general'], ['Los días sin lluvia en horario de trabajo sirven para recorrer, depurar y muestrear sin dañar el cultivo mojado.', 'general'], ['El calendario dice qué toca por días desde plantación; la alerta de tizón dice si el clima realmente lo exige.', 'programas']]))}`;
  V().querySelectorAll('.hoyEv').forEach(el => { el.style.cursor = 'pointer'; mantener(el, () => { const x = vHoy._ev[+el.dataset.hev]; el.closest('[data-lote]')._largo = true; menuEvento(x.l, x.e, () => vHoy()); }); });
  V().querySelectorAll('[data-lote]').forEach(e => e.onclick = () => { if (e._largo) { e._largo = false; return; } const l = DB.lotes.find(x => x.id === e.dataset.lote); ir(() => vLote(l.id), l.nombre, true); });
}

// ---------- Vista: Clima aquí (GPS actual) ----------
async function vAqui() {
  V().innerHTML = `<div class="card vacio"><span class="spin"></span> Buscando tu ubicación…</div>`;
  let p;
  try { p = await pedirGPS(); }
  catch (e) { V().innerHTML = `<div class="error">${esc(e.message)}</div><button class="btn blk" id="re">Reintentar</button>`; $('#re').onclick = vAqui; return; }
  V().innerHTML = `<div class="card vacio"><span class="spin"></span> Descargando pronóstico…</div>`;
  try {
    const h = await traerClima(p.lat, p.lon, M.sumarDias(hoyStr(), -1), 4);
    const ven = M.ventanas(h, ahoraStr(), CFG, 72);
    const dias = M.diario(h, CFG).filter(d => d.fecha >= hoyStr());
    V().innerHTML = `<div class="card"><div class="small muted">Punto ${p.lat}, ${p.lon} (± ${p.prec} m) · <a href="https://www.google.com/maps?q=${p.lat},${p.lon}" target="_blank" rel="noopener">mapa</a></div>
      <h2 style="margin-top:8px">¿Se puede aplicar aquí?</h2>${htmlAhora(ven)}<h3>Ventanas próximas 72 h</h3>${htmlVentanas(ven)}</div>
      <div class="card"><h2>Pronóstico</h2><table class="tabla"><tr><th>Día</th><th>Mín</th><th>Máx</th><th>mm</th><th>Viento máx</th><th>Ráfagas</th></tr>${dias.map(d => `<tr><td>${fFecha(d.fecha)}</td><td>${n0(d.tmin)}°</td><td>${n0(d.tmax)}°</td><td>${n1(d.pp)}</td><td>${n0(d.viento)}</td><td>${n0(d.rafaga)}</td></tr>`).join('')}</table></div>
      <button class="btn sec blk" id="crear">Crear lote en este punto</button>`;
    $('#crear').onclick = () => { ir(() => { vLoteForm(null); $('#f_lat').value = p.lat; $('#f_lon').value = p.lon; $('#f_lat').oninput(); }, 'Nuevo lote', true); };
  } catch (e) { V().innerHTML = `<div class="error">${esc(e.message)}</div>`; }
}

// ---------- Vista: Ajustes ----------
function campo(ruta, etiqueta, paso) {
  const v = ruta.split('.').reduce((o, k) => o[k], CFG);
  return `<div><label>${etiqueta}</label><input type="number" step="${paso || 1}" data-ruta="${ruta}" value="${v}"></div>`;
}
function vAjustes() {
  V().innerHTML = `<div class="card"><h2>Notificaciones</h2><div class="small">Avisos en este teléfono todos los días temprano (07:13): qué aplicar según el calendario, inspecciones SAG que vienen y cómo viene la semana (lluvia y viento).</div><div id="push_box"></div></div>
    <div class="card"><h2>IA para fotos (gratis)</h2><div class="small">Para que la app interprete las fotos de la planta usa Gemini de Google en su nivel gratuito. Necesitas una clave propia: entra a <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> con tu cuenta Gmail, crea la clave y pégala aquí. No pide tarjeta.</div>
    <label>Clave de Gemini</label><input id="ia_key" value="${esc(IA.key || '')}" placeholder="AIza…" autocomplete="off">
    <label>Modelo</label><input id="ia_mod" value="${esc(IA.modelo || IA_MODELO_DEF)}">
    <div class="tiny">La clave queda solo en este teléfono. En el nivel gratuito Google puede usar las fotos para mejorar sus productos: no envíes fotos con datos privados.</div>
    <button class="btn sec blk" id="ia_ok" style="margin-top:8px">Guardar clave</button><div id="ia_msg"></div></div>
    <div class="card"><h2>Aprendizaje</h2><label class="chk"><input type="checkbox" id="u_ab" ${UI.abrir ? 'checked' : ''}>Mostrar siempre abiertos los "¿Por qué?"</label><div class="tiny">Cada decisión trae el paso a paso con tus datos y el fundamento técnico. Si lo desmarcas, quedan cerrados y los abres al tocar.</div></div>
    <div class="card"><h2>Nube (Supabase)</h2>
    <label>URL del proyecto</label><input id="s_url" value="${esc(SB.url)}">
    <label>Clave pública (anon key)</label><input id="s_key" value="${esc(SB.key)}" placeholder="eyJhbGciOi…">
    <div class="tiny" style="margin-top:4px">Está en Supabase → Project Settings → API → anon public. Es la misma de la app Registro LP.</div>
    <div class="row" style="margin-top:10px"><button class="btn grow" id="s_g">Guardar y probar</button><button class="btn sec grow" id="s_s">Sincronizar</button></div><div id="s_msg"></div></div>

    <div class="card"><h2>Criterios de aplicación</h2><div class="grid2">
    ${campo('aplicacion.vientoMax', 'Viento máximo (km/h)')}${campo('aplicacion.horasSinLluvia', 'Horas sin lluvia después')}
    ${campo('aplicacion.tempMin', 'Temperatura mínima (°C)')}${campo('aplicacion.tempMax', 'Temperatura máxima (°C)')}
    ${campo('aplicacion.horaIni', 'Hora inicio')}${campo('aplicacion.horaFin', 'Hora término')}
    ${campo('aplicacion.horasMinVentana', 'Horas mínimas de ventana')}${campo('aplicacion.lluviaMinima', 'Lluvia que cuenta (mm)', 0.1)}</div></div>

    <div class="card"><h2>Protección de productos</h2><div class="tiny">Días que protege y lluvia acumulada que lo lava (0 = no se lava).</div>
    ${Object.keys(TIPOS).map(t => `<div class="grid2">${campo(`proteccion.${t}.dias`, `${TIPOS[t]}: días`)}${campo(`proteccion.${t}.lavadoMm`, `${TIPOS[t]}: lavado (mm)`)}</div>`).join('')}</div>

    <div class="card"><h2>Tizón tardío</h2><div class="grid2">
    ${campo('tizon.inicioVS', 'Severidad para iniciar programa')}${campo('tizon.inicioDiasLluviosos', 'o días favorables seguidos')}
    ${campo('tizon.intervaloAlto', 'Intervalo riesgo alto (días)')}${campo('tizon.intervaloMedio', 'Intervalo riesgo medio (días)')}</div>
    <label class="chk"><input type="checkbox" id="smith" ${CFG.tizon.usarSmith ? 'checked' : ''}>Usar también el período Smith</label></div>

    <div class="card"><h2>Tizón temprano (Alternaria)</h2><div class="grid2">
    ${campo('alternaria.inicioPdias', 'P-días para iniciar')}${campo('alternaria.fast7Alto', 'FAST 7 días: alto')}${campo('alternaria.fast7Medio', 'FAST 7 días: medio')}</div></div>

    <div class="card"><h2>Botritis</h2><div class="grid2">
    ${campo('botritis.hrMin', 'HR mínima (%)')}${campo('botritis.horasDiaFavorable', 'Horas/día favorables')}
    ${campo('botritis.tMin', 'T mínima (°C)')}${campo('botritis.tMax', 'T máxima (°C)')}${campo('botritis.diasAlto', 'Días favorables = alto')}</div></div>

    <div class="card"><h2>Pulgones de cereales (BYDV)</h2><div class="grid2">
    ${campo('pulgonesCereal.base', 'Temperatura base (°C)', 0.5)}${campo('pulgonesCereal.umbral', 'GD para la segunda generación')}</div></div>

    <div class="card"><h2>Etapas fenológicas (grados día)</h2>
    <select id="e_c">${Object.entries(CULTIVOS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
    <div id="e_box" class="etapas-ed"></div></div>

    <div class="row" style="margin-bottom:12px"><button class="btn grow" id="c_g">Guardar parámetros</button><button class="btn sec" id="c_r">Restaurar</button></div>
    <details class="card"><summary>Cómo calcula la app</summary><div class="small" style="margin-top:8px">
    <p><b>Clima:</b> datos horarios de Open-Meteo para el punto GPS (pasado desde la plantación y pronóstico 7 días). Tu pluviómetro reemplaza la lluvia del día.</p>
    <p><b>Grados día:</b> por hora (método INIFAP), sumando T − base entre la base y el tope, desde la plantación o siembra. Papa: base 2 °C y tope 29 °C; cereales: base 0 °C. Las etapas del sur son estimadas: ajústalas con tus registros.</p>
    <p><b>Pulgones de cereales:</b> 170 GD sobre 3 °C desde la emergencia o la última aplicación (IRAG).</p>
    <p><b>Balance hídrico:</b> lluvia menos ET₀ × Kc (FAO-56).</p>
    <p><b>Tizón tardío:</b> valores de severidad de Wallin (horas con HR ≥ 90 % y su temperatura) y matriz Blitecast con días favorables por lluvia. Se inicia al llegar a 18 de severidad desde emergencia. Además marca el período Smith: 2 días seguidos con mínima ≥ 10 °C y 6 h o más con HR ≥ 90 %.</p>
    <p><b>Tizón temprano:</b> P-días (Sands) desde emergencia; inicia a los 300. Luego mide la severidad FAST de los últimos 7 días.</p>
    <p><b>Botritis:</b> cuenta horas con HR ≥ 90 % y 12–25 °C. Un día es favorable con 10 h o más.</p>
    <p><b>Protección:</b> la última aplicación protege por los días del tipo de producto, salvo que la lluvia acumulada la lave.</p>
    <p><b>Ventana:</b> horas con viento bajo el máximo (25 km/h), sin lluvia en las horas siguientes y temperatura dentro del rango.</p>
    <p class="tiny">Es un apoyo a la decisión, no reemplaza el monitoreo en terreno.</p></div></details>`;
  const pintarEtapas = () => {
    const c = $('#e_c').value, cu = CFG[c];
    $('#e_box').innerHTML = `<div class="grid2"><div><label>Temperatura base (°C)</label><input type="number" step="0.5" id="e_base" value="${cu.base}"></div><div><label>Temperatura tope (°C)</label><input type="number" step="0.5" id="e_tope" value="${cu.tope ?? ''}"></div></div>
      <div class="tiny">Grados día por hora (método INIFAP): suma T − base entre la base y el tope.</div>
      ${c === 'papa' ? '<button class="btn sec blk" id="e_inifap" style="margin-top:8px">Usar etapas INIFAP (Sinaloa, Alpha)</button><button class="btn sec blk" id="e_sur" style="margin-top:8px">Volver a etapas estimadas del sur</button>' : ''}
      <label>Etapas (nombre y GD acumulados)</label>${cu.etapas.map((e, i) => `<div class="row"><input class="grow" data-en="${i}" value="${esc(e.n)}"><input style="width:90px" type="number" data-eg="${i}" value="${e.gd}"></div>`).join('')}
      <div class="row"><button class="btn sec grow" id="e_add">+ Etapa</button><button class="btn sec grow" id="e_del">− Última</button></div>`;
    if (c === 'papa') {
      $('#e_inifap').onclick = () => { cu.base = 2; cu.tope = 29; cu.etapas = clon(M.PRESET_INIFAP_ALPHA); pintarEtapas(); toast('Etapas INIFAP cargadas: recuerda Guardar'); };
      $('#e_sur').onclick = () => { cu.base = M.CONFIG.papa.base; cu.tope = M.CONFIG.papa.tope; cu.etapas = clon(M.CONFIG.papa.etapas); pintarEtapas(); toast('Etapas del sur cargadas: recuerda Guardar'); };
    }
    $('#e_add').onclick = () => { leerEtapas(); cu.etapas.push({ n: 'Nueva etapa', gd: (cu.etapas[cu.etapas.length - 1] || { gd: 0 }).gd + 100 }); pintarEtapas(); };
    $('#e_del').onclick = () => { leerEtapas(); if (cu.etapas.length > 2) cu.etapas.pop(); pintarEtapas(); };
  };
  const leerEtapas = () => {
    const c = $('#e_c').value, cu = CFG[c]; if (!$('#e_base')) return;
    cu.base = +$('#e_base').value; cu.tope = $('#e_tope').value === '' ? null : +$('#e_tope').value;
    cu.etapas = cu.etapas.map((e, i) => ({ n: (document.querySelector(`[data-en="${i}"]`) || {}).value || e.n, gd: +((document.querySelector(`[data-eg="${i}"]`) || {}).value ?? e.gd) })).sort((a, b) => a.gd - b.gd);
  };
  let cAct = 'papa';
  $('#e_c').onchange = () => { const nuevo = $('#e_c').value; $('#e_c').value = cAct; leerEtapas(); $('#e_c').value = nuevo; cAct = nuevo; pintarEtapas(); };
  pintarEtapas();
  $('#s_g').onclick = async () => {
    SB = { url: $('#s_url').value.trim(), key: $('#s_key').value.trim() }; LS.set('ac_sb', SB);
    $('#s_msg').innerHTML = '<div class="tiny"><span class="spin"></span> Probando…</div>';
    try { await sb('GET', 'ac_lotes?select=id&limit=1'); $('#s_msg').innerHTML = '<div class="okmsg">Conectado. Las tablas existen.</div>'; sincronizar(true); }
    catch (e) { $('#s_msg').innerHTML = `<div class="error">${esc(e.message)}<br>Revisa la clave y que hayas corrido el SQL de las tablas.</div>`; }
  };
  $('#s_s').onclick = () => sincronizar();
  $('#ia_ok').onclick = () => { IA = { key: $('#ia_key').value.trim(), modelo: $('#ia_mod').value.trim() || IA_MODELO_DEF }; LS.set('ac_ia', IA); $('#ia_msg').innerHTML = `<div class="okmsg">${IA.key ? 'Clave guardada.' : 'Clave borrada.'}</div>`; };
  pintarPush('#push_box');
  $('#u_ab').onchange = e => { UI.abrir = e.target.checked; LS.set('ac_ui', UI); toast(UI.abrir ? 'Fundamentos abiertos' : 'Fundamentos cerrados'); };
  $('#c_g').onclick = () => {
    leerEtapas();
    V().querySelectorAll('[data-ruta]').forEach(i => { const ks = i.dataset.ruta.split('.'); let o = CFG; ks.slice(0, -1).forEach(k => o = o[k]); o[ks[ks.length - 1]] = +i.value; });
    CFG.tizon.usarSmith = $('#smith').checked; CFG._pend = true; guardarCfg(); sincronizar(true); toast('Parámetros guardados');
  };
  $('#c_r').onclick = () => { if (confirm('¿Volver a los valores originales?')) { CFG = clon(M.CONFIG); CFG._pend = true; guardarCfg(); sincronizar(true); vAjustes(); toast('Valores restaurados'); } };
}

// ---------- Inicio ----------
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js', { scope: './' }).catch(() => { });
estadoNube(nubeLista() ? 'pend' : 'off', nubeLista() ? 'Conectando' : 'Solo local');
if (location.hash === '#hoy') { history.replaceState(null, '', location.pathname); pila = [{ fn: vInicio, titulo: 'AgroClima LP' }]; ir._act = { fn: vHoy, titulo: 'Hoy' }; $('#titulo').textContent = 'Hoy'; $('#btnAtras').style.display = ''; vHoy(); }
else ir(vInicio, 'AgroClima LP');
sincronizar(true).then(() => { if (ir._act && ir._act.fn === vInicio && DB.lotes.length) vInicio(); });
if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.abrir === 'hoy') ir(vHoy, 'Hoy', true); if (e.data && e.data.abrir === 'mensajes') ir(vMensajes, 'Mensajes', true); });
if (location.hash === '#mensajes') { history.replaceState(null, '', location.pathname); pila = [{ fn: vInicio, titulo: 'AgroClima LP' }]; ir._act = { fn: vMensajes, titulo: 'Mensajes' }; $('#titulo').textContent = 'Mensajes'; $('#btnAtras').style.display = ''; vMensajes(); }
window.addEventListener('online', () => sincronizar(true));
$('#estadoNube').onclick = () => { if (!LPClave.tiene()) LPClave.pedir(); };
LPClave.iniciar(() => sincronizar());

