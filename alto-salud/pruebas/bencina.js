// Medidor de bencina: nivel parejo, y ajuste con cargas reales encontradas en las grabaciones
// node pruebas/bencina.js [--capturas=carpeta]
const { chromium } = require('playwright'), path = require('path');
const cap = (process.argv.find(a => a.startsWith('--capturas=')) || '').slice(11);
let ok = 0, mal = 0; const pr = (n, c, d) => { console.log('  ' + (c ? 'PASA' : 'FALLA') + '  ' + n + (d != null ? '  — ' + d : '')); c ? ok++ : mal++; };
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 393, height: 851 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'es-CL', timezoneId: 'America/Santiago' })).newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto('file://' + path.resolve(__dirname, '..', 'index.html')); await p.evaluate(() => { $('portada').style.display = 'none'; });
  const n = await p.evaluate(() => { let t = 0, mx = 0, a; const az = i => Math.sin(i * 7.3) * 5; a = nivelParejo(40, 0); for (let i = 1; i < 400; i++) { t += 1000; const v = nivelParejo(40 + az(i), t); if (i > 60) mx = Math.max(mx, Math.abs(v - 40)); } const an = NV.v; for (let i = 0; i < 40; i++) { t += 1000; nivelParejo(62 + az(i) / 3, t); } return { a, mx, an, tras: NV.v }; });
  pr('el oleaje del estanque (±5 %) no mueve el número', n.a === 40 && n.mx < 1, 'se mueve ' + n.mx.toFixed(1) + ' %'); pr('una carga con el motor andando se ve al rato', Math.abs(n.tras - 62) < 3, n.tras.toFixed(0) + ' %');
  // tres grabaciones: baja de 17 a 12 %, se carga, parte en 31 % y sigue; con oleaje y con el nivel cada 1 o cada 30 s
  const H = await p.evaluate(async () => { const H = Date.now() - 6 * 3600e3, gr = async (id, min, de, a, cada) => { const filas = []; for (let i = 0; i < min * 60; i++) { const raw = new Uint8Array(i % cada ? 46 : 109); if (raw.length > 99) raw[99] = Math.round((de + (a - de) * i / min / 60 + Math.sin(i * 1.7) * 4) * 2.55); filas.push({ s: { t: 5000 + i * 1000, rpm: 2400, v: 70 }, raw }); } for (let k = 0; k * 300 < filas.length; k++) await DB.poner('lecturas', { id: [id, k], filas: filas.slice(k * 300, k * 300 + 300) }); await DB.poner('sesiones', { id, fin: id + min * 60000, km: 10, seg: min * 60 }); };
    await gr(H, 48, 17, 12, 4); await gr(H + 90 * 60000, 12, 31, 30, 40); await gr(H + 120 * 60000, 14, 30, 29, 40); return H; });
  // carga con el motor en ralentí, sin apagarlo ni cortar la grabación; y un semáforo largo donde no pasa nada
  const R = await p.evaluate(() => { const F = [], nivel = i => i < 700 ? 9 : 26.5; for (let i = 0; i < 1300; i++) { const v = i > 200 && i < 260 || i > 600 && i < 760 ? 0 : 50, raw = new Uint8Array(i % 4 ? 46 : 109); if (raw.length > 99) raw[99] = Math.round((nivel(i) + Math.sin(i) * 2) * 2.55); F.push({ s: { t: i * 1000, rpm: v ? 2400 : 1000, v }, raw }); } const m = cgResumir(0, F); return m.map(x => [x[0], Math.round(x[1]), x[2]]); });
  const pq = R.filter(x => x[2]), an = R.filter(x => x[0] < 600).map(x => x[1]), de = R.filter(x => x[0] > 700).map(x => x[1]); pr('ve una carga con el motor andando', pq.length === 2 && Math.max(...an) <= 11 && Math.min(...de) >= 24, Math.max(...an) + ' → ' + Math.min(...de) + ' %');
  const antes = await p.evaluate(() => litrosDe(50)); await p.evaluate(() => irA('ahorro')); await p.waitForSelector('[data-cgg]', { timeout: 15000 });
  const v = await p.evaluate(() => CG.ver.map(c => ({ ...c }))); pr('encuentra la carga en las grabaciones, y sólo esa', v.length === 1 && Math.abs(v[0].a - 12) <= 2 && Math.abs(v[0].b - 31) <= 2 && v[0].t >= H + 89 * 60000, JSON.stringify(v.map(x => x.a + '→' + x.b)));
  await p.fill('[data-cgl="0"]', '62'); await p.click('[data-cgg="0"]'); await p.waitForTimeout(300); pr('unos litros imposibles no lo desajustan', await p.evaluate(() => tanqueL() === 35));
  if (cap) await p.screenshot({ path: path.join(cap, 'bencina-1.png') });
  await p.fill('[data-cgl="0"]', '6,2'); await p.click('[data-cgg="0"]'); await p.waitForFunction(() => /Ajustado con una carga/.test($('cgEst').textContent), null, { timeout: 8000 });
  const d = await p.evaluate(() => ({ sube: litrosDe(CG.ver[0].b) - litrosDe(CG.ver[0].a), t: tanqueL() })); pr('al anotar 6,2 L el medidor marca que subió 6,2 L', Math.abs(d.sube - 6.2) < .05, d.sube.toFixed(2) + ' L · 100 % = ' + d.t.toFixed(1) + ' L (antes ' + (antes * 2) + ')');
  if (cap) await p.screenshot({ path: path.join(cap, 'bencina-2.png') });
  await p.evaluate(() => { irA('inicio'); cur = { v: 47, rpm: 2340, g: 4, ect: 87, fuel: 50, volt: 13.8, lh: 2.44, stft: .8, ltft: .8, t: performance.now() }; bnRefrescar(); }); const q = await p.textContent('#bnFuelP'); pr('Inicio muestra los litros ajustados', q.includes('Unos ' + (d.t / 2).toLocaleString('es-CL', { maximumFractionDigits: 1 }) + ' L'), q);
  await p.reload(); await p.evaluate(() => { $('portada').style.display = 'none'; irA('ahorro'); }); await p.waitForSelector('[data-cgb]', { timeout: 15000 }); pr('se acuerda al volver a abrir', await p.evaluate(t => Math.abs(tanqueL() - t) < .02, d.t));
  await p.click('[data-cgb]'); await p.waitForSelector('[data-cgg]'); pr('y se puede borrar', await p.evaluate(() => tanqueL() === 35));
  await p.click('#cgCaja summary'); await p.fill('#cgA', '20'); await p.fill('#cgB', '40'); await p.fill('#cgL', '6'); await p.click('#cgOk'); await p.waitForTimeout(500); pr('también a mano', await p.evaluate(() => Math.abs(tanqueL() - 30) < .01));
  pr('ninguna excepción', !errs.length, errs.join(' | ')); console.log('\n' + ok + ' pasan, ' + mal + ' fallan'); await b.close(); process.exit(mal ? 1 : 0);
})();
