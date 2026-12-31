// Potencia y torque: el cálculo, el tablero, los viajes guardados (nuevos y antiguos) y los archivos
// node pruebas/potencia.js [--capturas=carpeta]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const raiz = path.resolve(__dirname, '..'), cap = (process.argv.find(a => a.startsWith('--capturas=')) || '').slice(11);
let ok = 0, mal = 0; const pr = (n, c, d) => { console.log('  ' + (c ? 'PASA' : 'FALLA') + '  ' + n + (d != null ? '  — ' + d : '')); c ? ok++ : mal++; };
const T = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp' };
const srv = http.createServer((q, r) => { const f = path.join(raiz, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(raiz) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const cx = await b.newContext({ viewport: { width: 393, height: 851 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block', acceptDownloads: true, timezoneId: 'America/Santiago', locale: 'es-CL' });
  const pg = await cx.newPage(), errs = []; pg.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  const foto = async (n, el) => { if (cap) await (el ? pg.locator(el) : pg).screenshot({ path: path.join(cap, n + '.png') }); };
  await pg.goto('http://127.0.0.1:' + srv.address().port + '/index.html'); await pg.evaluate(() => { $('portada').style.display = 'none'; });
  const f = await pg.evaluate(() => ({ cru: fuerzaMotor(3.7, 2600, 70), fondo: fuerzaMotor(7.8, 5100, 90), tq: fuerzaMotor(7.8, 3300, 60), tope: fuerzaMotor(9, 6000, 90), corte: fuerzaMotor(0, 2600, 70), ral: fuerzaMotor(2.1, 900, 0), off: fuerzaMotor(3, 0, 0) }));
  pr('a 70 km/h parejo usa unos pocos caballos', f.cru.hp > 5 && f.cru.hp < 11, f.cru.hp.toFixed(1) + ' HP');
  pr('a fondo llega cerca de lo de fábrica (47 HP, 69 Nm)', f.fondo.hp > 40 && f.fondo.hp <= 47.5 && Math.abs(f.tq.nm - 69) < 1 && f.tope.hp <= 47.6, f.fondo.hp.toFixed(0) + ' HP, ' + f.tq.nm.toFixed(0) + ' Nm');
  pr('sin inyectar, detenido o apagado: cero', !f.corte.hp && !f.ral.hp && !f.off.hp);
  // lecturas simuladas: 20 s acelerando a fondo en 3ª
  await pg.evaluate(() => { let n = 0; window.__li = () => { const d = new Uint8Array(100).fill(0), k = Math.min(1, n++ / 60), rpm = 2000 + 3000 * k, p = 6800 + 700 * k; d[35] = rpm * 4 >> 8; d[36] = rpm * 4 & 255; d[40] = rpm / 60; d[42] = 125; d[41] = 95; d[44] = 100; d[43] = 60; d[23] = p >> 8; d[24] = p & 255; d[27] = 170; d[34] = 190; d[15] = 2; d[17] = 128; d[18] = 133; d[21] = 133; d[99] = 120; volt = 13.7; procesar(d); }; window.__iv = setInterval(__li, 100); });
  await pg.waitForFunction(() => FZ.hp > 41 && +$('bnHp').textContent > 40, null, { timeout: 40000 });
  const h = await pg.evaluate(() => { const a = $('mnFz').getBoundingClientRect(), o = [...document.querySelectorAll('.mnF')].filter(e => e.id !== 'mnFz').map(e => e.getBoundingClientRect()); return { hp: +$('bnHp').textContent, nm: +$('bnNm').textContent, libre: o.every(r => r.right <= a.left || r.left >= a.right), max: FZ.hpM }; });
  pr('el tablero de inicio muestra los dos', h.hp > 35 && h.hp < 52 && h.nm > 55 && h.nm < 72, h.hp + ' HP · ' + h.nm + ' Nm'); pr('sin tapar Motor ni Batería', h.libre); await foto('1-inicio');
  await pg.evaluate(() => irA('vivo')); await pg.waitForTimeout(500); pr('En vivo tiene potencia y torque', Math.abs(+(await pg.textContent('#xHp')) - h.hp) <= 2 && /máx\. \d+ de 47/.test(await pg.textContent('#xHpS'))); await pg.evaluate(() => $('tHp').scrollIntoView({ block: 'center' })); await foto('2-vivo');
  await pg.setViewportSize({ width: 851, height: 393 }); await pg.evaluate(() => { abrirTablero(); $('tbPag').click(); $('tbPag').click(); }); await pg.waitForTimeout(900);
  const t = await pg.evaluate(() => { const p3 = document.querySelector('.tbP3'), S = $('tbScr').getBoundingClientRect(), E = [...p3.querySelectorAll('b,span')].filter(e => e.textContent.trim()).map(e => e.getBoundingClientRect()); return { ver: getComputedStyle(p3).display === 'block' && getComputedStyle(document.querySelector('.tbP1')).display === 'none', hp: p3.querySelector('[data-tb=hp]').textContent, dentro: E.every(r => r.left >= S.left - 1 && r.right <= S.right + 1 && r.bottom <= S.bottom + 2) }; });
  pr('tablero horizontal: tercera pantalla con la potencia', t.ver && Math.abs(+t.hp - h.hp) <= 2, t.hp); pr('nada se sale de la pantalla', t.dentro); await foto('3-tablero');
  await pg.evaluate(() => $('tbPag').click()); pr('y vuelve a la primera', await pg.evaluate(() => tb.pag === 1 && getComputedStyle(document.querySelector('.tbP3')).display === 'none'));
  await pg.evaluate(() => cerrarTablero(false)); await pg.setViewportSize({ width: 393, height: 851 }); await pg.waitForTimeout(400);
  // viajes guardados: uno nuevo (con hp y nm en cada punto) y uno antiguo (solo inyección y rpm)
  const ids = await pg.evaluate(async () => {
    const hacer = (id, nuevo) => { const pts = []; for (let i = 0; i < 160; i++) { const pw = 3.6 + 2.6 * Math.max(0, Math.sin(i / 9)), rpm = 2500 + 500 * Math.sin(i / 9), p = { la: -40.5 - i * .0009, lo: -73.1 + i * .0002, al: 90 + 8 * Math.sin(i / 20), d: 100, L: .0045, cut: 0, tt: 5, v: 70, g: 5, t: id + i * 5000, rpm, purga: 0, map: 60, ect: 86, adv: 25, load: 100, pw, lh: 3, volt: 13.7, fuel: 60, baro: 100 }; if (nuevo) { const f = fuerzaMotor(pw, rpm, 70); p.hp = f.hp; p.nm = f.nm; } pts.push(p); } const v = { id, f: id, enCurso: false, km: 16, L: .72, conAuto: true, movT: 800, cutT: 0, enrT: 0, min: 14, ralT: 0, ralL: 0, bruscas: 0, frenadas: 0, paradas: 0, pts }; if (nuevo) { v.hpM = 31; v.nmM = 58; } return v; };
    const a = hacer(Date.now() - 9e6, true), z = hacer(Date.now() - 9e8, false); await DB.poner('viajes', a); await DB.poner('viajes', z); return [a.id, z.id]; });
  await pg.evaluate(() => irA('ruta')); await pg.waitForTimeout(700);
  const ver = id => pg.evaluate(async id => { verViaje((await DB.todos('viajes')).find(v => v.id === id)); await new Promise(r => setTimeout(r, 500)); const c = $('cFz'), D = datosViaje((await DB.todos('viajes')).find(v => v.id === id)); return { txt: $('mapaDet').innerText, gr: !!c && c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some(x => x > 200), hp: D.puntos[10].potencia_hp, nm: D.puntos[10].torque_nm }; }, id);
  const n = await ver(ids[0]), o = await ver(ids[1]);
  pr('el viaje guardado muestra máximos y gráfico', /31\s*HP/.test(n.txt) && /58\s*Nm/.test(n.txt) && n.gr); await pg.evaluate(() => $('cFz').scrollIntoView({ block: 'center' })); await foto('4-viaje');
  pr('los viajes antiguos también, calculados', /\d+\s*HP/.test(o.txt) && o.gr && Math.abs(o.hp - n.hp) < .2 && o.nm > 0, o.hp + ' HP · ' + o.nm + ' Nm');
  // grabación: fecha del viaje en el nombre y en cada fila; el REC lleva a la lista
  await pg.evaluate(async () => { clearInterval(__iv); irA('inicio'); await grabarBajar(); }); await pg.waitForTimeout(400); await pg.click('#mnRec'); await pg.waitForTimeout(1300);
  pr('tocar REC abre la lista de grabaciones', await pg.evaluate(() => { const r = $('grCaja').getBoundingClientRect(); return vista === 'ruta' && r.top < innerHeight - 60 && r.bottom > 0; }));
  const viejo = await pg.evaluate(async () => { const id = Date.UTC(2026, 11, 7, 21, 44), t = await DB.todos('lecturas'); await DB.poner('lecturas', { id: [id, 0], filas: t[0].filas.concat(t[1] ? t[1].filas : []) }); await DB.poner('sesiones', { id, fin: id, km: 1, seg: 60 }); await grabarListar(); return id; });
  const [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('button[data-gr="' + viejo + '"]')]), csv = fs.readFileSync(await dl.path(), 'utf8').split('\n'), c = csv[0].split(';'), fi = csv[1].split(';'), ul = csv.slice(1, -1).map(l => +(l.split(';')[c.indexOf('torque_nm')] || 0));
  pr('el archivo lleva la fecha del viaje, no la de la descarga', dl.suggestedFilename() === 'alto-grabado-2026-12-07-18-44.csv' && fi[c.indexOf('hora')] === '2026-12-07 18:44:00', dl.suggestedFilename());
  pr('y trae potencia y torque', c.length === fi.length && Math.max(...ul) > 50, 'hasta ' + Math.max(...ul) + ' Nm');
  // el 3D abre la misma base de datos que la app (pedía una versión anterior y no abría); los visores 3D vienen de internet, aquí basta con que lea el viaje
  const p3 = await cx.newPage(); await p3.goto(pg.url().replace(/index\.html.*/, 'viaje3d.html?id=' + ids[1])); const v3 = await p3.waitForFunction(() => typeof VIAJE !== 'undefined' && VIAJE && VIAJE.pts && VIAJE.pts.length, null, { timeout: 20000 }).then(() => true, () => false);
  pr('el viaje en 3D encuentra el viaje guardado', v3, v3 ? '' : (await p3.innerText('body')).slice(0, 120)); await p3.close();
  pr('ninguna excepción', !errs.length, errs.join(' | '));
  console.log('\n' + ok + ' pasan, ' + mal + ' fallan'); await b.close(); srv.close(); process.exit(mal ? 1 : 0);
})();
