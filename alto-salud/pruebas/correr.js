// Banco de pruebas de Salud Alto con un Ediag simulado.
// Uso (desde la carpeta alto-salud):  node pruebas/correr.js  [--solo=principal,noData,...] [--capturas] [--pagina=otra.html]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');

const ARGS = process.argv.slice(2);
const ARG_PAG = (ARGS.find(a => a.startsWith('--pagina=')) || '').slice(9);
const PAGINA = 'file://' + path.resolve(ARG_PAG || path.join(__dirname, '..', 'index.html'));
const SIM = fs.readFileSync(path.join(__dirname, 'ediag-simulado.js'), 'utf8');
const SOLO = (ARGS.find(a => a.startsWith('--solo=')) || '').slice(7).split(',').filter(Boolean);
const CAPTURAS = ARGS.includes('--capturas');
const TELEFONO = { viewport: { width: 393, height: 851 }, deviceScaleFactor: 2.75, isMobile: true, hasTouch: true };
const INIT = ['ATZ', 'ATE0', 'ATL0', 'ATS1', 'ATH1', 'ATCAF1', 'ATSP6', 'ATSH7E0', 'ATFCSH7E0', 'ATFCSD300600', 'ATFCSM1', 'ATAT0', 'ATST10'];

const resultados = [];        // {esc, nombre, ok: true|false|null, det}
const erroresPagina = [];
const T0 = Date.now();
function chk(esc, nombre, ok, det = '') { resultados.push({ esc, nombre, ok, det }); }
function info(esc, nombre, det) { resultados.push({ esc, nombre, ok: null, det }); }
const seg = ms => (ms / 1000).toFixed(1) + ' s';

let browser;
async function pagina(nombre, { sim = true, hash = '' } = {}) {
  const ctx = await browser.newContext(TELEFONO);
  const p = await ctx.newPage();
  p.on('pageerror', e => erroresPagina.push(nombre + ': ' + e.message));
  // abriendo el archivo directo, Chrome no deja leer el modelo 3D: en la web sí carga (ver manejar.js)
  p.on('console', m => { if (m.type() === 'error' && !/alto-gl2\.glb|net::ERR_FAILED|WebGL/.test(m.text())) erroresPagina.push(nombre + ' (console): ' + m.text()); });
  if (sim) await p.addInitScript({ content: SIM });
  await p.goto(PAGINA + hash);
  p._ctx = ctx;
  return p;
}
const lect = p => p.evaluate(() => vivo.length);
const est = p => p.textContent('#estT');
const esperar = (p, fn, arg, ms) => p.waitForFunction(fn, arg, { timeout: ms, polling: 50 }).then(() => true, () => false);
async function conectar(p) {
  const t = Date.now();
  await p.click('#bCon');
  const ok = await esperar(p, () => /lecturas\/s/.test(document.getElementById('estT').textContent), null, 10000);
  return { ok, ms: Date.now() - t };
}
// ¿la app aceptó alguna lectura cuyos bytes no son los que mandó el escáner? (datos corridos)
const corruptas = p => p.evaluate(() => {
  const malas = vivo.filter(s => !__ediag.enviados.has(Math.round(s.rpm * 4) + '|' + s.v + '|' + s.map));
  return { n: malas.length, total: vivo.length, ej: malas.slice(0, 3).map(s => `rpm ${s.rpm} km/h ${s.v} MAP ${s.map} temp ${s.ect}`) };
});
// espera la recuperación: lecturas nuevas + estado «Conectado · x lecturas/s»
async function recuperar(p, ms) {
  const t = Date.now(), n0 = await lect(p);
  const ok = await esperar(p, n0 => vivo.length >= n0 + 3 && /lecturas\/s/.test(document.getElementById('estT').textContent), n0, ms);
  return { ok, ms: Date.now() - t };
}
const cap = async (p, n) => { if (CAPTURAS) await p.screenshot({ path: path.join(__dirname, n + '.png'), fullPage: true }); };

// ======================= Escenarios =======================
const ESC = {};

// Flujo principal en una sola página: conexión → lecturas → lectura larga → códigos → 0-100 → Salud/Bytes
ESC.principal = async () => {
  const p = await pagina('principal');
  // 1. conexión e init
  let E = 'conexión';
  const c = await conectar(p);
  chk(E, 'llega a «Conectado · lecturas/s»', c.ok, 'primera lectura en ' + seg(c.ms));
  const cmds = await p.evaluate(() => __ediag.log.map(x => x.c));
  chk(E, 'manda el init completo y en orden', JSON.stringify(cmds.slice(0, 13)) === JSON.stringify(INIT), cmds.slice(0, 14).join(' '));
  if (!c.ok) return p._ctx.close();

  // 2. lecturas válidas y tasa
  E = 'lecturas';
  await p.waitForTimeout(1000);
  const n0 = await lect(p), t0 = Date.now();
  await p.waitForTimeout(5000);
  const tasa = (await lect(p) - n0) / ((Date.now() - t0) / 1000);
  chk(E, 'tasa de lecturas entre 3 y 6 por segundo (auto real ≈ 4)', tasa >= 3 && tasa <= 6, tasa.toFixed(2) + ' lecturas/s · estado: ' + await est(p));
  const ui = await p.evaluate(() => ({ rpm: +document.getElementById('xRpm').textContent, ect: document.getElementById('xEct').textContent, volt: document.getElementById('xVolt').textContent, simRpm: __ediag.sim.rpm, simEct: __ediag.sim.ect, vel: document.getElementById('xVel').textContent }));
  chk(E, 'RPM, temperatura y batería en pantalla coinciden con el motor', Math.abs(ui.rpm - ui.simRpm) < 120 && Math.abs(+ui.ect - ui.simEct) <= 1.5 && /^1[34]\.\d$/.test(ui.volt),
    `pantalla ${ui.rpm} rpm ${ui.ect} °C ${ui.volt} V ${ui.vel} km/h · motor ${Math.round(ui.simRpm)} rpm ${ui.simEct.toFixed(1)} °C`);
  let cr = await corruptas(p);
  chk(E, 'ninguna lectura con datos corridos', cr.n === 0, cr.n + ' de ' + cr.total);
  await p.evaluate(() => irA('vivo'));
  await p.waitForTimeout(300);
  const cv = await p.evaluate(() => { const c = document.getElementById('cVivo'); return { css: Math.round(c.getBoundingClientRect().height), px: c.height, dpr: devicePixelRatio, doc: document.documentElement.scrollHeight }; });
  chk(E, 'el gráfico «Últimos 60 s» mantiene su alto (190 px) en pantalla con devicePixelRatio ' + cv.dpr, cv.css === 190 && cv.px <= Math.ceil(190 * cv.dpr), `alto en pantalla ${cv.css} px · lienzo ${cv.px} px · página ${cv.doc} px`);

  // 3. lectura larga (combustible)
  E = 'lectura larga';
  const L = await p.evaluate(() => ({ largos: __ediag.stats.largos, cortos: __ediag.stats.cortos, sec: __ediag.ultTramasLargo, fuel: document.getElementById('xFuel').textContent, log: __ediag.log.map(x => x.c) }));
  const iF = L.log.map((c, i) => c === 'ATFCSD300F00' ? i : -1).filter(i => i >= 0);
  const entre = iF.slice(1).map((i, k) => L.log.slice(iF[k], i).filter(c => c === '2100').length);
  chk(E, 'pide 1 lectura larga cada 10', entre.length >= 1 && entre.every(n => n === 10), `${L.largos} largas / ${L.cortos} cortas · lecturas entre largas: ${entre.join(', ')}`);
  const sec = iF.filter(i => i + 2 < L.log.length).map(i => L.log.slice(i, i + 3).join(' '));
  chk(E, 'secuencia ATFCSD300F00 → 2100 → ATFCSD300600', sec.length > 0 && sec.every(s => s === 'ATFCSD300F00 2100 ATFCSD300600'), sec[0] || '(ninguna)');
  chk(E, 'tramas ISO-TP 10, 21..2F (BS=15 de ATFCSD300F00)', L.sec && L.sec.join(' ') === '10 21 22 23 24 25 26 27 28 29 2A 2B 2C 2D 2E 2F', (L.sec || []).join(' '));
  chk(E, 'muestra combustible (byte 99 → 64 %)', L.fuel === '64', 'pantalla: ' + L.fuel + ' %');

  // 4. códigos de falla
  E = 'códigos de falla';
  await p.evaluate(() => irA('fallas'));
  const nd = await lect(p), td = Date.now();
  await p.click('#bLeerDtc');
  const okD = await esperar(p, () => /P0171/.test(document.getElementById('dtcRes').textContent), null, 10000);
  const txt = await p.textContent('#dtcRes');
  chk(E, 'lee P0171 y P0300 (servicio 18 tras 7F 03 11)', okD && /P0300/.test(txt), seg(Date.now() - td) + ' · ' + txt.replace(/\s+/g, ' ').slice(0, 120));
  const rec = await recuperar(p, 4000);
  const log2 = await p.evaluate(() => __ediag.log.map(x => x.c));
  const i18 = log2.lastIndexOf('1800FF00');
  chk(E, 'vuelve a BS=6 y sigue leyendo después', rec.ok && log2[i18 + 1] === 'ATFCSD300600', 'retoma en ' + seg(rec.ms) + ' · después de 1800FF00: ' + log2.slice(i18 + 1, i18 + 3).join(' '));
  await cap(p, 'fallas');

  // 5. prueba 0-100
  E = '0 a 100';
  await p.evaluate(() => irA('acel'));
  await p.click('#segModo button[data-m="0100"]');
  await p.evaluate(() => { // registro "verdadero" del motor simulado para comparar
    window.__verdad = []; setInterval(() => __ediag.sim && __verdad.push([performance.now(), __ediag.sim.v]), 10);
  });
  await p.click('#bArmar');
  const listo = await esperar(p, () => /acelera/.test(document.getElementById('aAviso').textContent), null, 3000);
  const tIni = Date.now();
  await p.evaluate(() => { __ediag.sim.pedido = '0100'; __ediag.quieto = false; });
  const fin = await esperar(p, () => document.getElementById('cardRes').style.display === 'block', null, 60000);
  const r = await p.evaluate(() => {
    const V = __verdad, a = V.find(x => x[1] > 0), b = V.find(x => x[1] >= 100);
    const tr = [...document.querySelectorAll('#tRes tr')].map(tr => tr.textContent);
    return { verdad: a && b ? (b[0] - a[0]) / 1000 : null, filas: tr, aviso: document.getElementById('aAviso').textContent, hist: document.querySelectorAll('#historial tr').length };
  });
  const f100 = r.filas.find(f => /0 a 100 km\/h/.test(f)) || '';
  const t100 = parseFloat((f100.match(/([\d.]+) s/) || [])[1]);
  chk(E, 'termina sola al llegar a 100', listo && fin && /100 km\/h/.test(r.aviso), r.aviso + ' · ' + seg(Date.now() - tIni) + ' de reloj');
  chk(E, 'tiempo 0-100 dentro de ±0,5 s del real del simulador', Math.abs(t100 - r.verdad) <= 0.5, `app ${t100} s · simulador ${r.verdad && r.verdad.toFixed(2)} s`);
  const hp = parseFloat(((r.filas.find(f => /Potencia/.test(f)) || '').match(/(\d+) HP/) || [])[1]);
  chk(E, 'potencia estimada razonable (25-60 HP) y guardada en historial', hp >= 25 && hp <= 60 && r.hist >= 2, hp + ' HP · filas historial ' + (r.hist - 1));
  await cap(p, 'acel');
  await p.evaluate(() => { __ediag.quieto = true; });

  // 6. Salud y Bytes
  E = 'pestañas';
  await p.evaluate(() => irA('salud'));
  await p.waitForTimeout(300);
  const nChk = await p.evaluate(() => document.querySelectorAll('#checks .chk').length);
  chk(E, 'Salud muestra el chequeo', nChk >= 8, nChk + ' ítems');
  await cap(p, 'salud');
  await p.evaluate(() => irA('bytes'));
  await p.waitForTimeout(300);
  await p.click('.b[data-i="42"]');
  const cuentas = new Set();
  for (let k = 0; k < 30; k++) { cuentas.add(await p.evaluate(() => document.querySelectorAll('#bytes .b').length)); await p.waitForTimeout(100); }
  const bi = await p.textContent('#byteInfo');
  chk(E, 'Bytes: gráfico del byte elegido', /Ahora: \d+/.test(bi), bi.slice(0, 80));
  chk(E, 'Bytes: la grilla no cambia de tamaño entre lectura corta y larga', cuentas.size === 1, 'cantidades vistas: ' + [...cuentas].join(', '));
  await cap(p, 'bytes');
  cr = await corruptas(p);
  chk('lecturas', 'ninguna lectura con datos corridos en toda la sesión', cr.n === 0, cr.n + ' de ' + cr.total);
  await p._ctx.close();
};

// ---------- modos de falla (cada uno en su propia página, en paralelo) ----------
async function conectada(nombre) {
  const p = await pagina(nombre);
  const c = await conectar(p);
  if (!c.ok) { chk(nombre, 'conecta', false, await est(p)); await p._ctx.close(); return null; }
  await p.waitForTimeout(1500);
  return p;
}

ESC.noData = async () => {
  const E = 'motor apagado (NO DATA)', p = await conectada(E); if (!p) return;
  await p.evaluate(() => { __ediag.falla.noData = true; });
  const t = Date.now();
  const ok = await esperar(p, () => /Sin datos/.test(document.getElementById('estT').textContent), null, 8000);
  chk(E, 'avisa «Sin datos de la ECU»', ok, seg(Date.now() - t) + ' · ' + await est(p));
  const okV = await esperar(p, () => document.getElementById('xVolt').textContent === '12.5', null, 16000);
  chk(E, 'muestra la batería con motor apagado (12,5 V)', okV, 'a los ' + seg(Date.now() - t) + ' · pantalla ' + await p.textContent('#xVolt') + ' V');
  await p.evaluate(() => { __ediag.falla.noData = false; });
  const r = await recuperar(p, 4000);
  chk(E, 'retoma al encender el motor (< 4 s)', r.ok, seg(r.ms));
  await p._ctx.close();
};

ESC.diag = async () => {
  const E = 'Tip: Diag mode', p = await conectada(E); if (!p) return;
  await p.evaluate(() => { __ediag.falla.diag = true; });
  const ok = await esperar(p, () => /modo Ediag/.test(document.getElementById('estT').textContent), null, 4000);
  chk(E, 'avisa que hay que desenchufar 10 s', ok, await est(p));
  const boton = await p.evaluate(() => ({ dis: document.getElementById('bCon').disabled, t: document.getElementById('bCon').textContent }));
  info(E, 'botón Conectar mientras tanto', `${boton.t}${boton.dis ? ' (deshabilitado: el usuario no puede reintentar sin desenchufar)' : ''}`);
  await p.evaluate(() => __ediag.desenchufar(10000));
  const r = await recuperar(p, 20000);
  chk(E, 'se recupera sola al desenchufar 10 s y volver a enchufar', r.ok, (r.ok ? 'lee de nuevo a los ' : 'no, a los ') + seg(r.ms) + ' · estado: ' + await est(p));
  await p._ctx.close();
};

ESC.diagInicio = async () => {
  const E = 'Diag mode al conectar', p = await pagina(E);
  await p.evaluate(() => { __ediag.falla.diag = true; });
  await p.click('#bCon');
  const ok = await esperar(p, () => /modo Ediag/.test(document.getElementById('estT').textContent), null, 4000);
  const n = await p.evaluate(() => __ediag.log.length);
  chk(E, 'lo detecta en el init y no sigue mandando comandos', ok && n <= 2, `${n} comandos enviados · ${await est(p)}`);
  await p._ctx.close();
};

ESC.cortaBLE = async () => {
  const E = 'corte de Bluetooth (GATT)', p = await conectada(E); if (!p) return;
  await p.evaluate(() => __ediag.cortarBLE(800));
  const ok = await esperar(p, () => /Reconectando/.test(document.getElementById('estT').textContent), null, 2000);
  chk(E, 'avisa «Reconectando»', ok, await est(p));
  const r = await recuperar(p, 15000);
  chk(E, 'reconecta y vuelve a leer en < 6 s', r.ok && r.ms < 6000, seg(r.ms));
  const log = await p.evaluate(() => __ediag.log.map(x => x.c));
  const iz = log.lastIndexOf('ATZ');
  info(E, 'init tras reconectar', log.slice(iz, iz + 16).join(' '));
  const cr = await corruptas(p);
  chk(E, 'ninguna lectura con datos corridos', cr.n === 0, cr.n + ' de ' + cr.total);
  // segundo corte durante una lectura larga
  await esperar(p, () => __ediag.log.length && __ediag.log[__ediag.log.length - 1].c === 'ATFCSD300F00', null, 4000);
  await p.evaluate(() => __ediag.cortarBLE(800));
  const r2 = await recuperar(p, 15000);
  chk(E, 'segundo corte (justo en lectura larga): vuelve a leer en < 6 s', r2.ok && r2.ms < 6000, seg(r2.ms));
  await p._ctx.close();
};

ESC.perdida = async () => {
  const E = 'notificación BLE perdida', p = await conectada(E); if (!p) return;
  // a) se pierde un trozo del medio de la lectura larga
  await p.evaluate(() => { __ediag.falla.perder = 1; __ediag.falla.perderTrozo = 2; });
  await esperar(p, () => __ediag.stats.perdidas >= 1, null, 5000);
  await p.waitForTimeout(800);
  let cr = await corruptas(p);
  chk(E, 'trozo del medio perdido: descarta la lectura (no muestra datos corridos)', cr.n === 0, cr.n ? 'aceptó: ' + cr.ej.join(' ; ') : 'ok');
  const fuel = await p.textContent('#xFuel');
  chk(E, 'combustible sigue correcto', fuel === '64', fuel + ' %');
  // b) se pierde el último trozo (el que trae «>»)
  await p.evaluate(() => { __ediag.falla.perder = 1; __ediag.falla.perderTrozo = -1; });
  await esperar(p, () => __ediag.stats.perdidas >= 2, null, 5000);
  const t = Date.now();
  const r = await recuperar(p, 12000);
  chk(E, 'último trozo perdido: se recupera tras el timeout (< 8 s)', r.ok && r.ms < 8000, seg(r.ms));
  await p.waitForTimeout(500);
  const s = await p.evaluate(() => ({ fc: __ediag.fc(), ult: __ediag.log.slice(-8).map(x => x.c).join(' ') }));
  chk(E, 'después del timeout vuelve a BS=6 (no sigue pidiendo bloques largos)', s.fc === 6, `BS vigente ${s.fc} · últimos: ${s.ult}`);
  await p._ctx.close();
};

ESC.basura = async () => {
  const E = 'basura binaria', p = await conectada(E); if (!p) return;
  await p.evaluate(() => { __ediag.falla.basura = 1; });
  const ok = await esperar(p, () => /Respuesta rara/.test(document.getElementById('estT').textContent), null, 4000);
  chk(E, 'la detecta («Respuesta rara»)', ok);
  const r = await recuperar(p, 8000);
  chk(E, 'se recupera en < 5 s', r.ok && r.ms < 5000, seg(r.ms));
  // basura justo en una lectura larga
  await p.evaluate(() => { __ediag.falla.basura = 1; __ediag.falla.basuraSoloLargo = true; });
  await esperar(p, () => __ediag.falla.basura === 0, null, 5000);
  await recuperar(p, 8000);
  const l0 = await p.evaluate(() => __ediag.stats.largos);
  await p.waitForTimeout(6000);
  const l1 = await p.evaluate(() => __ediag.stats.largos);
  info(E, 'tras basura en una lectura larga', l1 > l0 ? 'sigue pidiendo lecturas largas' : 'deja de pedir lecturas largas el resto de la sesión (combustible congelado)');
  const cr = await corruptas(p);
  chk(E, 'ninguna lectura con datos corridos', cr.n === 0, cr.n + ' de ' + cr.total);
  await p._ctx.close();
};

ESC.salto = async () => {
  const E = 'trama con secuencia saltada', p = await conectada(E); if (!p) return;
  await p.evaluate(() => { __ediag.falla.saltoSec = 1; });
  await esperar(p, () => __ediag.stats.saltos >= 1, null, 5000);
  await p.waitForTimeout(800);
  const cr = await corruptas(p);
  chk(E, 'descarta la lectura con la trama 24 faltante', cr.n === 0, cr.n ? 'aceptó datos corridos: ' + cr.ej.join(' ; ') : 'ok');
  const fuel = await p.textContent('#xFuel');
  chk(E, 'combustible sigue correcto', fuel === '64', fuel + ' %');
  await p._ctx.close();
};

ESC.lenta = async () => {
  const E = 'respuesta lenta (> timeout)', p = await conectada(E); if (!p) return;
  await p.evaluate(() => { __ediag.falla.lenta = 1; __ediag.falla.lentaMs = 5000; });
  const ok = await esperar(p, () => /sin respuesta/.test(document.getElementById('estT').textContent), null, 7000);
  chk(E, 'avisa el error', ok, await est(p));
  const r = await recuperar(p, 8000);
  chk(E, 'se recupera en < 5 s desde el aviso', r.ok && r.ms < 5000, seg(r.ms));
  await p.waitForTimeout(2000);
  const cr = await corruptas(p);
  chk(E, 'la respuesta atrasada no se mezcla con la siguiente', cr.n === 0, cr.n + ' de ' + cr.total);
  // lenta justo en la lectura larga
  await p.evaluate(() => { __ediag.falla.lenta = 1; __ediag.falla.lentaSoloLargo = true; });
  await esperar(p, () => __ediag.falla.lenta === 0, null, 5000);
  const l0 = await p.evaluate(() => __ediag.stats.largos);
  await recuperar(p, 9000);
  await p.waitForTimeout(1000);
  const s = await p.evaluate(l0 => ({ fc: __ediag.fc(), largos: __ediag.stats.largos - l0, ult: __ediag.log.slice(-8).map(x => x.c).join(' ') }), l0);
  chk(E, 'tras timeout en lectura larga vuelve a BS=6', s.fc === 6, `BS vigente ${s.fc} · ${s.largos} lecturas largas seguidas sin pedirlas · últimos: ${s.ult}`);
  await p._ctx.close();
};

ESC.cuelgaLargo = async () => {
  const E = 'Ediag se cuelga en lectura larga', p = await conectada(E); if (!p) return;
  await p.evaluate(() => { __ediag.falla.cuelgaLargo = true; });
  await p.waitForTimeout(16000);
  const a = await p.evaluate(() => ({ c: __ediag.stats.colgadas, n: vivo.length })), t = Date.now();
  await p.waitForTimeout(5000);
  const b = await p.evaluate(() => ({ c: __ediag.stats.colgadas, n: vivo.length }));
  const tasa = (b.n - a.n) / ((Date.now() - t) / 1000);
  chk(E, 'deja de pedir la lectura larga (máx. 2 cuelgues)', b.c <= 2 && b.c === a.c, `${b.c} cuelgues en 21 s · estado: ${await est(p)}`);
  chk(E, 'después sigue leyendo ≥ 3 lecturas/s', tasa >= 3, tasa.toFixed(2) + ' lecturas/s');
  await p._ctx.close();
};

ESC.demo = async () => {
  const E = 'modo demo', p = await pagina(E, { sim: false });
  await p.click('#bAj'); await p.click('#bDemo');
  const n0 = await lect(p);
  await p.waitForTimeout(3000);
  const n1 = await lect(p);
  chk(E, 'corre sin escáner (~4 lecturas/s)', /demo/i.test(await est(p)) && (n1 - n0) / 3 >= 3, `${((n1 - n0) / 3).toFixed(1)} lecturas/s · ${await est(p)} · ${await p.textContent('#xRpm')} rpm`);
  await p.evaluate(() => irA('fallas')); await p.click('#bLeerDtc');
  chk(E, 'códigos de ejemplo', /P0171/.test(await p.textContent('#dtcRes')));
  await p.click('#bAj'); await p.click('#bDemo');
  const n2 = await lect(p); await p.waitForTimeout(600);
  chk(E, 'se detiene', (await lect(p)) === n2 && /Sin conexión/.test(await est(p)), await est(p));
  await p._ctx.close();
};

// ======================= main =======================
(async () => {
  browser = await chromium.launch({ args: ['--disable-3d-apis'] });   // sin 3D: acá se miden tiempos del escáner y el dibujo por software se come el procesador
  const nombres = Object.keys(ESC).filter(n => !SOLO.length || SOLO.includes(n));
  await Promise.all(nombres.map(n => ESC[n]().catch(e => chk(n, 'el escenario terminó sin excepción del runner', false, e.message.split('\n')[0]))));
  chk('global', 'ninguna excepción ni console.error en la página', erroresPagina.length === 0, erroresPagina.slice(0, 5).join(' | '));
  await browser.close();

  const orden = ['conexión', 'lecturas', 'lectura larga', 'códigos de falla', '0 a 100', 'pestañas'];
  const grupos = [...new Set(resultados.map(r => r.esc))].sort((a, b) => { const ia = orden.indexOf(a), ib = orden.indexOf(b); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || (a === 'global') - (b === 'global'); });
  resultados.sort((a, b) => grupos.indexOf(a.esc) - grupos.indexOf(b.esc));
  let esc = '', pasa = 0, falla = 0;
  for (const r of resultados) {
    if (r.esc !== esc) { esc = r.esc; console.log('\n■ ' + esc); }
    const tag = r.ok === true ? '  PASA ' : r.ok === false ? '  FALLA' : '  INFO ';
    if (r.ok === true) pasa++; if (r.ok === false) falla++;
    console.log(tag + ' ' + r.nombre + (r.det ? '  — ' + r.det : ''));
  }
  console.log(`\n${pasa} PASA · ${falla} FALLA · ${seg(Date.now() - T0)} · ${PAGINA}`);
  process.exitCode = falla ? 1 : 0;
})();
