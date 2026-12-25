// Pruebas de Manejar: el Alto en 3D en la ruta y el clima (el servicio del clima va simulado)
// node pruebas/manejar.js [--capturas=carpeta]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const raiz = path.resolve(__dirname, '..'), cap = (process.argv.find(a => a.startsWith('--capturas=')) || '').slice(11);
let ok = 0, mal = 0; const pr = (n, c, d) => { console.log('  ' + (c ? 'PASA' : 'FALLA') + '  ' + n + (d ? '  — ' + d : '')); c ? ok++ : mal++; };
const T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp' };
const srv = http.createServer((q, r) => { const f = path.join(raiz, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(raiz) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const url = 'http://127.0.0.1:' + srv.address().port + '/index.html';
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const cx = await b.newContext({ viewport: { width: 412, height: 892 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block', permissions: ['geolocation'], geolocation: { latitude: -38.73591, longitude: -72.59037 } });
  const pg = await cx.newPage(), errs = [], pedidos = []; pg.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  let resp = { temperature_2m: 12.3, weather_code: 51, is_day: 1 };
  await pg.route('https://api.open-meteo.com/**', r => { pedidos.push(r.request().url()); r.fulfill({ json: { current: resp }, headers: { 'access-control-allow-origin': '*' } }); });
  await pg.goto(url); await pg.evaluate(() => { $('portada').style.display = 'none'; });
  await pg.waitForFunction(() => window.escena3d && (escena3d.listo || escena3d.error), null, { timeout: 60000 });
  const foto = async n => { await pg.waitForTimeout(700); if (cap) await pg.screenshot({ path: path.join(cap, n + '.png') }); };
  const e0 = await pg.evaluate(() => ({ err: escena3d.error, v: escena3d.v }));
  pr('carga el Alto en 3D', !e0.err, e0.err);
  pr('no pide el clima sin permiso', pedidos.length === 0);
  await pg.waitForTimeout(800);
  const q = await pg.evaluate(async () => { const a = escena3d.cuadros; await new Promise(r => setTimeout(r, 900)); return { a, b: escena3d.cuadros, ll: escena3d.llamadas }; });
  pr('detenido y sin lluvia no gasta batería', q.b === q.a, q.ll + ' dibujos por cuadro');
  pr('el auto va juntado por material', q.ll < 200, q.ll + '');
  await foto('1-despejado');
  await pg.click('#mnClima'); await pg.waitForFunction(() => /°C/.test($('mnClima').textContent));
  pr('muestra el clima', await pg.textContent('#mnClima') === 'Llovizna, 12 °C', await pg.textContent('#mnClima'));
  pr('manda la ubicación redondeada, no la exacta', /latitude=-38\.7&longitude=-72\.6&/.test(pedidos[0]), pedidos[0].slice(38, 78));
  const poner = () => pg.evaluate(() => { clearInterval(window.__pi); window.__pi = setInterval(() => { cur = { v: 47, rpm: 2340, g: 4, ect: 87, fuel: 59, volt: 13.8, lh: 2.44, stft: .8, ltft: .8, t: performance.now() }; bnRefrescar(); }, 200); });
  await poner(); await pg.waitForTimeout(700);
  const m = await pg.evaluate(async () => { const x = escena3d.x; await new Promise(r => setTimeout(r, 1200)); return { v: escena3d.v, d: escena3d.x - x }; });
  pr('avanza a la velocidad del auto', m.v === 47 && m.d > 1, m.d.toFixed(1) + ' m en 1,2 s'); await foto('2-llovizna');
  await pg.click('#mnDentro'); await foto('3-por-dentro'); await pg.click('#mnDentro');
  resp = { temperature_2m: 8, weather_code: 0, is_day: 0 }; await pg.evaluate(() => pedirClima()); await foto('4-noche');
  pr('de noche la pantalla es oscura', await pg.evaluate(() => !document.body.classList.contains('claro')));
  await pg.evaluate(() => irA('salud')); await pg.waitForTimeout(300);
  const p = await pg.evaluate(async () => { const a = escena3d.cuadros; await new Promise(r => setTimeout(r, 700)); return escena3d.cuadros - a; });
  pr('en otra pestaña deja de dibujar', p === 0); await foto('5-motor');
  resp = { temperature_2m: 19, weather_code: 2, is_day: 1 }; await pg.evaluate(() => { irA('inicio'); return pedirClima(); }); await pg.setViewportSize({ width: 892, height: 412 }); await foto('6-horizontal');
  await pg.setViewportSize({ width: 412, height: 892 }); await pg.evaluate(() => scrollTo(0, 9999)); await foto('7-abajo');
  pr('ninguna excepción', !errs.length, errs.join(' | '));
  // sin 3D la pantalla tiene que seguir sirviendo
  const p2 = await cx.newPage(); await p2.route('**/modelos/alto-gl2.glb', r => r.abort()); await p2.goto(url); await p2.waitForFunction(() => $('mnEsc').classList.contains('sin3d'), null, { timeout: 20000 });
  pr('sin el modelo, los datos siguen', await p2.evaluate(() => { cur = { v: 30, rpm: 2000, g: 2, ect: 90, t: performance.now() }; bn.t = 0; bnPintar(); return $('bnVelN').textContent === '30'; }));
  console.log('\n' + ok + ' PASA · ' + mal + ' FALLA'); await b.close(); srv.close(); process.exit(mal ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
