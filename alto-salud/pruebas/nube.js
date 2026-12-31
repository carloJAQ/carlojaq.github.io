// Nube: sube lo guardado y lo nuevo, sin la ubicación de partida ni llegada. La nube es simulada, salvo con --real=clave
// node pruebas/nube.js [--capturas=carpeta]
const { chromium } = require('playwright'), path = require('path'), zlib = require('zlib'), http = require('http'), fs = require('fs');
const arg = n => (process.argv.find(a => a.startsWith('--' + n + '=')) || '').slice(n.length + 3), cap = arg('capturas'), REAL = arg('real'), CLAVE = REAL || 'abcd-efgh-jkmn-pqrs';
let ok = 0, mal = 0; const pr = (n, c, d) => { console.log('  ' + (c ? 'PASA' : 'FALLA') + '  ' + n + (d != null ? '  — ' + d : '')); c ? ok++ : mal++; };
const RAIZ = path.resolve(__dirname, '..'), TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TIPO[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const b = await chromium.launch(), cx = await b.newContext({ viewport: { width: 393, height: 851 }, deviceScaleFactor: 2, locale: 'es-CL', timezoneId: 'America/Santiago', serviceWorkers: 'block' }), p = await cx.newPage(), errs = [], R = []; let falla = 0;
  p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.route(/supabase\.co/, async q => { const fn = q.request().url().split('/').pop(), c = q.request().postDataJSON(); R.push({ fn, c }); if (REAL && !falla) return q.continue();
    if (falla) { falla--; return q.abort(); } if (c.p_clave !== CLAVE) return q.fulfill({ status: 403, json: { code: '28000', message: 'clave incorrecta' } }); q.fulfill({ json: fn === 'alto_borrar' ? 3 : true }); });
  await p.goto('http://127.0.0.1:' + srv.address().port + '/index.html'); await p.evaluate(() => { $('portada').style.display = 'none'; });
  // dos grabaciones y un viaje ya guardados: 6 km hacia el norte y vuelta a la misma casa (la llegada pasa por la partida)
  await p.evaluate(async () => { const H = Date.now() - 5 * 3600e3, C = [-40, -73], fila = (i, n) => { const x = Math.min(i, n - i) / (n / 2) * 3000, raw = new Uint8Array(109).fill(7); return { s: { t: 5000 + i * 1000, rpm: 2400, v: 60, g: 4, ect: 85, map: 50, baro: 100, purga: 0, adv: 20, load: 100, pw: 4, volt: 13.7, fuel: 40, lh: 3, la: C[0] + x / 111195, lo: C[1], al: 77 }, raw }; };
    const gr = async (id, n) => { await DB.poner('lecturas', { id: [id, 0], filas: Array.from({ length: n }, (_, i) => fila(i, n)) }); await DB.poner('sesiones', { id, fin: id + n * 1000, km: 6, seg: n }); }; await gr(H, 400); await gr(H + 36e5, 400);
    await DB.poner('viajes', { id: H, f: H, enCurso: false, km: 6, L: .3, ruta: 'secreta', nombre: 'Casa', movT: 390, pts: Array.from({ length: 200 }, (_, i) => { const s = fila(i, 199).s; return { la: s.la, lo: s.lo, al: 77, d: 30, tt: 2, rpm: 2400, pw: 4, t: H + i * 2000 }; }) });
    await DB.poner('viajes', { id: H + 1, f: H + 1, enCurso: true, km: 1, pts: [] }); irA('ruta'); $('nbCaja').scrollIntoView({ block: 'center' }); });
  await p.evaluate(() => nbSubir()); await p.waitForTimeout(300); pr('apagada no manda nada', R.length === 0 && /Apagada/.test(await p.textContent('#nbEst')));
  if (cap) await p.screenshot({ path: path.join(cap, 'nube-1.png') });
  await p.fill('#nbClave', 'zzzz-zzzz-zzzz-zzzz'); await p.click('#nbOk'); await p.waitForFunction(() => /no es correcta/.test($('nbEst').textContent), null, { timeout: 15000 }); pr('una clave mala se avisa y no queda activada', await p.evaluate(() => !nbClave() && !Object.keys(NB.hechos).length)); R.length = 0;
  falla = 1; await p.fill('#nbClave', ' ' + CLAVE.toUpperCase().replace(/-/g, ' ')); await p.click('#nbOk'); await p.waitForFunction(() => /No se pudo subir/.test($('nbEst').textContent), null, { timeout: 15000 }); R.length = 0;
  await p.evaluate(() => dispatchEvent(new Event('online'))); await p.waitForFunction(() => /al día: 3/.test($('nbEst').textContent), null, { timeout: 30000 });
  pr('sin señal espera, y al volver sube todo lo que ya estaba guardado', R.length === 3 && R.filter(x => x.c.p_tipo === 'grabacion').length === 2, R.map(x => x.c.p_tipo).join(', '));
  if (cap) await p.screenshot({ path: path.join(cap, 'nube-2.png') });
  const T = R.map(x => zlib.gunzipSync(Buffer.from(x.c.p_datos, 'base64')).toString()), dist = la => Math.abs(la + 40) * 111195, V = JSON.parse(T[R.findIndex(x => x.c.p_tipo === 'viaje')]);
  const csv = T[R.findIndex(x => x.c.p_tipo === 'grabacion')].trim().split('\n').map(l => l.split(';')), k = csv[0].indexOf('lat'), L = csv.slice(1).filter(f => f[k]).map(f => dist(+f[k].replace(',', '.'))), L2 = V.pts.filter(q => q.la != null).map(q => dist(q.la));
  pr('nada a menos de 500 m de la casa', Math.min(...L, ...L2) > 500 && L.length > 200 && L2.length > 90, 'lo más cerca: ' + Math.round(Math.min(...L, ...L2)) + ' m'); pr('tampoco la altura de ahí', csv.slice(1).every(f => !!f[k] === !!f[k + 2]) && V.pts.every(q => (q.al != null) === (q.la != null)));
  pr('los datos del motor van completos', csv.length === 401 && csv.slice(1).every(f => f[2] === '2400' && f[f.length - 1].split(' ').length === 109)); pr('sin nombres de rutas', !/secreta|Casa/.test(T.join('')) && R.every(x => !['la', 'lo', 'ruta', 'nombre'].some(q => q in x.c.p_resumen)));
  const loc = await p.evaluate(async () => (await DB.todos('lecturas'))[0].filas[0].s.la); pr('en el teléfono la grabación queda intacta', loc === -40);
  R.length = 0; await p.evaluate(() => nbSubir()); pr('no repite lo ya subido', R.length === 0);
  await p.evaluate(async () => { const id = Date.now() - 200000; await DB.poner('lecturas', { id: [id, 0], filas: (await DB.todos('lecturas'))[0].filas.slice(0, 60) }); await DB.poner('sesiones', { id, fin: Date.now() - 1000, km: 1, seg: 60 }); await nbSubir(); }); const enCurso = R.length;
  await p.evaluate(async () => { const x = (await DB.todos('sesiones')).pop(); x.fin -= 120000; await DB.poner('sesiones', x); await nbSubir(); }); pr('la que se está grabando espera a terminar', enCurso === 0 && R.length === 1);
  if (REAL && arg('dejar')) { console.log('equipo', await p.evaluate(() => nbEquipo()), 'ids', R.map(x => x.c.p_id).join()); await new Promise(r => setTimeout(r, 14000)); }
  await p.click('#nbBor'); await p.waitForFunction(() => /Apagada/.test($('nbEst').textContent), null, { timeout: 15000 }); pr('borrar lo subido limpia la nube y la apaga', R.at(-1).fn === 'alto_borrar' && await p.evaluate(() => !nbClave() && !Object.keys(NB.hechos).length));
  pr('la clave no está en el archivo publicado', !/p_clave:\s*'/.test(fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8'))); pr('ninguna excepción', !errs.length, errs.join(' | '));
  console.log('\n' + ok + ' pasan, ' + mal + ' fallan'); await b.close(); srv.close(); process.exit(mal ? 1 : 0);
})().catch(e => { console.log('  FALLA  ' + e.message.slice(0, 400)); process.exit(1); });
