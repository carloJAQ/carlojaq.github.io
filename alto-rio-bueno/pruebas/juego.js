// Pruebas del juego: la ciudad, la mecánica y los encargos, con un piloto automático
// node pruebas/juego.js [--capturas=carpeta]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const raiz = path.resolve(__dirname, '..'), cap = (process.argv.find(a => a.startsWith('--capturas=')) || '').slice(11);
let ok = 0, mal = 0; const pr = (n, c, d) => { console.log('  ' + (c ? 'PASA' : 'FALLA') + '  ' + n + (d !== undefined ? '  — ' + d : '')); c ? ok++ : mal++; };
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp' };
const srv = http.createServer((q, r) => { let f = path.join(raiz, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; if (!f.startsWith(raiz) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const url = 'http://127.0.0.1:' + srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const cx = await b.newContext({ viewport: { width: 412, height: 892 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const pg = await cx.newPage(), errs = []; pg.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await pg.goto(url + '/index.html'); const f = pg;
  await f.waitForFunction(() => window.juego && (juego.listo || juego.error), null, { timeout: 60000 });
  const e = await f.evaluate(() => ({ e: juego.error, t: juego.C.tramos.length, l: juego.lugares.length, tri: juego.tri, d: juego.llamadas }));
  pr('carga la ciudad y el auto', !e.e, e.e || e.t + ' tramos, ' + e.l + ' lugares');
  if (cap) await pg.screenshot({ path: path.join(cap, 'menu.png') });
  // mecánica, sin dibujar y sin tránsito (quedaría congelado en medio de la calle): se avanza a mano
  const rec = await f.evaluate(() => { const A = juego.auto; juego.jugando = false; juego.traf.forEach(q => { q.x = q.z = 9999; }); let m = null, t = juego.C.tramos.filter(t => !t.ripio && !t.puente && t.k !== 'service').sort((a, b) => b.l - a.l)[0];
    // en el aire: recta larga simulada volviendo al mismo punto
    const [x, z] = juego.C.en(t, t.l / 2); juego.ponerEn(x, z); const x0 = A.x, z0 = A.z, th = A.th; let s = 0, d = 0, cien = 0, mar = new Set(); A.gas = 1; A.fre = 0; A.vol = 0; while (s < 90) { juego.andar(.02); s += .02; mar.add(A.g); if (!cien && A.v * 3.6 >= 100) cien = s; A.x = x0; A.z = z0; A.th = th; } const max = A.v * 3.6; A.gas = 0; A.fre = 1; let fr = 0; A.v = 50 / 3.6; while (A.v > 0 && fr < 60) { fr += A.v * .02; juego.andar(.02); A.x = x0; A.z = z0; } return { cien, max, mar: [...mar].sort().join(''), fr }; });
  pr('acelera como un Alto', rec.cien > 14 && rec.cien < 26, '0 a 100 en ' + rec.cien.toFixed(1) + ' s');
  pr('velocidad máxima creíble', rec.max > 118 && rec.max < 150, rec.max.toFixed(0) + ' km/h · marchas ' + rec.mar);
  pr('frena de 50 a 0 en menos de 20 m', rec.fr > 8 && rec.fr < 20, rec.fr.toFixed(1) + ' m');
  // piloto: sigue la ruta de cada encargo mirando unos metros adelante
  const via = await f.evaluate(() => { const A = juego.auto, res = []; const maneja = l => { juego.ponerEn(-60, 0); const r = juego.ruta(A.x, A.z, l.m); if (!r) return { n: l.n, sin: 1 }; let i = 0, s = 0; const g0 = A.golpes; let gp = null; A.lts = A.km = 0; const p = r.p; while (s < r.l / 4 + 60) { while (i < p.length - 1 && Math.hypot(p[i][0] - A.x, p[i][1] - A.z) < 5 + A.v * .55) i++; let a = Math.atan2(-(p[i][1] - A.z), p[i][0] - A.x) - A.th; a = Math.atan2(Math.sin(a), Math.cos(a)); A.vol = Math.max(-1, Math.min(1, -a * 2.2 * (1 + A.v / 14))); const q = p[Math.min(p.length - 1, i + 4)], a2 = Math.atan2(-(q[1] - A.z), q[0] - A.x) - A.th, vira = Math.abs(Math.atan2(Math.sin(a2), Math.cos(a2))), ob = vira > .35 || Math.abs(a) > .25 ? 4.5 : 12.5; A.gas = A.v < ob ? .55 : 0; A.fre = A.v > ob + 1 ? .6 : 0; juego.andar(.02); s += .02; if (A.golpes > g0 && !gp) gp = [Math.round(A.x), Math.round(A.z), juego.C.cercaDe(A.x, A.z).map(o => o.t).join('')]; if (Math.hypot(A.x - p[p.length - 1][0], A.z - p[p.length - 1][1]) < 9) return { n: l.n, l: r.l, s, k: A.km / A.lts, g: A.golpes - g0, en: gp }; } return { n: l.n, no: 1, l: r.l, x: Math.round(A.x), z: Math.round(A.z), g: A.golpes - g0 }; }; for (const l of juego.lugares) res.push(maneja(l)); return res; });
  const malos = via.filter(v => v.no || v.sin), buenos = via.filter(v => v.s), k = buenos.reduce((s, v) => s + v.k, 0) / buenos.length;
  pr('se llega manejando a todos los lugares', !malos.length, buenos.length + ' de ' + via.length + (malos.length ? ' ' + JSON.stringify(malos) : ''));
  pr('sin chocar por culpa del mapa', buenos.reduce((s, v) => s + v.g, 0) <= 3, buenos.reduce((s, v) => s + v.g, 0) + ' golpes ' + buenos.filter(v => v.g).map(v => v.n + ' en ' + v.en));
  pr('el tiempo de los encargos alcanza', buenos.every(v => v.s < v.l / 5.8 + 45), buenos.filter(v => v.s < v.l / 5.8 + 45).length + ' de ' + buenos.length + ' a tiempo sin pasar de 45 km/h');
  pr('gasto creíble en ciudad', k > 11 && k < 24, k.toFixed(1) + ' km/L');
  const ext = await f.evaluate(() => { const A = juego.auto, p = juego.C.tramos.filter(t => t.puente && t.l > 60).map(t => { const [x, z] = juego.C.en(t, t.l / 2); return juego.C.alt(x, z) - juego.C.D.rio; }); juego.ponerEn(-60, 0); A.x = -600; A.z = -435; juego.andar(.02); const rio = juego.C.suelo(A.x, A.z) > juego.C.D.rio + .5; const h = juego.C.D.casas[1500]; A.x = h[0]; A.z = h[1]; A.v = 5; juego.andar(.02); juego.andar(.02); return { p, rio, casa: Math.hypot(A.x - h[0], A.z - h[1]) }; });
  pr('los puentes pasan sobre el agua', ext.p.length === 2 && ext.p.every(v => v > 1.5), ext.p.map(v => v.toFixed(1) + ' m').join(' y '));
  pr('si cae al río vuelve a la calle', ext.rio); pr('no atraviesa las casas', ext.casa > 2, ext.casa.toFixed(1) + ' m del centro');
  // como lo usa una persona: encargo, pedal, volante
  await f.click('#jEnc'); const n = await f.evaluate(() => document.querySelectorAll('#lista button').length); pr('lista de encargos', n > 30, n + '');
  await f.evaluate(() => { document.documentElement.requestFullscreen = null; juego.ponerEn(-60, 0); juego.auto.v = 0; [...document.querySelectorAll('#lista button')].find(b => b.textContent.startsWith('Hospital')).click(); }); await pg.waitForTimeout(300);
  await f.dispatchEvent('#gas', 'pointerdown', { pointerId: 1 }).catch(() => {}); await f.evaluate(() => { dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowUp' })); }); await pg.waitForTimeout(3500);
  const an = await f.evaluate(() => { const v = juego.auto.v; dispatchEvent(new KeyboardEvent('keyup', { code: 'ArrowUp' })); return { v: v * 3.6, e: document.getElementById('enc').style.display, d: document.getElementById('eD').textContent, c: juego.cuadros }; });
  pr('acelera con el pedal y cuenta el encargo', an.v > 5 && an.e === 'block' && /faltan/.test(an.d), an.v.toFixed(0) + ' km/h · ' + an.d); if (cap) await pg.screenshot({ path: path.join(cap, 'vertical.png') });
  await f.evaluate(() => { const l = juego.lugares.find(l => l.n.startsWith('Hospital')), [x, z] = juego.C.en(l.m.t, l.m.s); juego.auto.x = x; juego.auto.z = z; juego.auto.v = 0; }); await f.waitForSelector('#fin.on', { timeout: 15000 }); const fi = await f.evaluate(() => document.getElementById('fin').innerText.replace(/\n+/g, ' ')); pr('al llegar muestra el resultado', /Puntos \d+/.test(fi) && !/NaN/.test(fi), fi.slice(0, 110)); if (cap) await pg.screenshot({ path: path.join(cap, 'final.png') });
  pr('dibujo liviano', e.tri < 400000 && e.d < 260 || !e.d, await f.evaluate(() => juego.llamadas + ' dibujos, ' + juego.tri + ' triángulos'));
  // instalada: el service worker guarda todo y abre sin señal
  const lista = [...fs.readFileSync(path.join(raiz, 'sw.js'), 'utf8').matchAll(/'\.\/([^']+\.\w+)'/g)].map(m => m[1]), man = JSON.parse(fs.readFileSync(path.join(raiz, 'manifest.json'))); pr('todo lo que guarda para jugar sin señal existe', lista.length > 12 && lista.concat(man.icons.map(i => i.src)).every(a => fs.existsSync(path.join(raiz, a))), lista.length + ' archivos');
  const c2 = await b.newContext(), p2 = await c2.newPage(); await p2.goto(url + '/index.html'); await p2.evaluate(async () => { await navigator.serviceWorker.register('sw.js', { scope: './' }); await navigator.serviceWorker.ready; }); await p2.waitForTimeout(800); await c2.setOffline(true); srv.closeAllConnections(); srv.close(); await p2.reload(); await p2.waitForFunction(() => window.juego && (juego.listo || juego.error), null, { timeout: 40000 }); pr('abre sin señal', await p2.evaluate(() => juego.listo && !juego.error));
  pr('ninguna excepción', !errs.length, errs.join(' | ')); console.log('\n' + ok + ' PASA · ' + mal + ' FALLA'); await b.close(); process.exit(mal ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
