// Pruebas de la pantalla Navegar: mapa real, rumbo con giroscopio, tacómetro y el Alto.
// node pruebas/navegar.js  (levanta solo un servidor: el mapa es un modulo ESM y no carga por file://)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const RAIZ = path.resolve(__dirname, '..');
const TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => {
  const f = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TIPO[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(r);
});
const cap = (process.argv.find(a => a.startsWith('--capturas=')) || '').slice(11);
let ok = 0, mal = 0;
const pr = (n, c, det) => { console.log('  ' + (c ? 'PASA' : 'FALLA') + '  ' + n + (det ? '  — ' + det : '')); c ? ok++ : mal++; };

(async () => {
  await new Promise(res => srv.listen(0, '127.0.0.1', res));
  const PUERTO = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2 });
  const errs = [], pedidos = [];
  // buscador y ruta simulados: una vuelta de 1 km al norte y 500 m al este
  await pg.route(/photon\.komoot\.io/, q => { pedidos.push(q.request().url()); q.fulfill({ json: { features: [
    { properties: { name: 'Plaza de prueba', city: 'Santiago', state: 'Región Metropolitana', countrycode: 'CL' }, geometry: { coordinates: [-70.6546, -33.416] } },
    { properties: { name: 'Otro país', countrycode: 'AR' }, geometry: { coordinates: [-68, -33] } }] } }); });
  await pg.route(/router\.project-osrm\.org/, q => { pedidos.push(q.request().url()); q.fulfill({ json: { code: 'Ok', routes: [{ distance: 1500, duration: 150,
    geometry: { coordinates: [[-70.66, -33.425], [-70.66, -33.42], [-70.66, -33.416], [-70.6546, -33.416]] },
    legs: [{ steps: [{ distance: 1000, name: 'Uno', maneuver: { type: 'depart' } }, { distance: 500, name: 'Calle Dos', maneuver: { type: 'turn', modifier: 'right' } }, { distance: 0, name: '', maneuver: { type: 'arrive' } }] }] }] } }); });
  pg.on('pageerror', e => errs.push((String(e) + ' @@ ' + String(e.stack || '')).slice(0, 420)));
  pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('C:' + m.text().slice(0, 200)); });
  pg.on('requestfailed', r => { if (!/openfreemap|eox\.at|elevation-tiles|openstreetmap\.org/.test(r.url())) errs.push('REQ ' + r.failure().errorText + ' ' + r.url().slice(0, 100)); });
  await pg.goto('http://127.0.0.1:' + PUERTO + '/index.html#demo');
  await pg.waitForFunction(() => typeof ng === 'object' && typeof abrirNaveg === 'function', null, { timeout: 30000 });
  await pg.evaluate(() => { window.ngCielo = () => ng.man ? ng.man.v : 'dia'; window.pedirClima = async () => {}; });      // siempre de día y sin clima: el mapa se oscurece solo de noche

  console.log('\n■ el tacómetro analógico');
  const tac = await pg.evaluate(() => {
    const leer = r => {
      const sv = ngDibujarTacho(r);
      const m = sv.match(/<line x1="([\d.-]+)" y1="([\d.-]+)" x2="([\d.-]+)" y2="([\d.-]+)" stroke="#ff4a4a"/);
      if (!m) return null;
      const ang = Math.atan2(+m[4] - 55, +m[3] - 55) * 180 / Math.PI;
      return { ang: (ang + 360) % 360, texto: (sv.match(/>([\d.]+)<\/text><text[^>]*>RPM/) || [])[1] };
    };
    return { r0: leer(0), r3500: leer(3500), r7000: leer(7000), r2340: leer(2340),
      verde: ngDibujarTacho(2340).includes('#3ecf6e'), rojo: ngDibujarTacho(2340).includes('#ff5a4e') };
  });
  pr('la aguja parte en 150° con el motor apagado', Math.abs(tac.r0.ang - 150) < 1.5, tac.r0.ang.toFixed(1) + '°');
  pr('a media escala (3.500) queda a 270°', Math.abs(tac.r3500.ang - 270) < 1.5, tac.r3500.ang.toFixed(1) + '°');
  pr('a 7.000 llega al tope (30°)', Math.abs(((tac.r7000.ang + 180) % 360) - 210) < 1.5, tac.r7000.ang.toFixed(1) + '°');
  pr('muestra el número de vueltas', tac.r2340.texto === '2.340', tac.r2340.texto);
  pr('marca la zona verde y la roja', tac.verde && tac.rojo);

  console.log('\n■ el rumbo: giroscopio + GPS');
  const rum = await pg.evaluate(async () => {
    const out = {};
    ng.rumbo = 0; ng.rumboOk = true;
    viaje.ult = { la: -33.42, lo: -70.66, acc: 8, vg: 50, t: Date.now() };
    viaje.hd = null; cur = { v: 50, rpm: 2300, g: 4, t: performance.now() };
    tb.g.yaw = 20 * Math.PI / 180;                 // 20°/s a la derecha
    for (let i = 0; i < 10; i++) ngRumboPaso(0.1);  // 1 segundo
    out.giro = ng.rumbo;
    // ahora el GPS dice 0° y debe corregir de a poco, no de un salto
    tb.g.yaw = 0; tb.g.tY = performance.now(); viaje.hd = 0;      // con el sensor vivo
    const antes = ng.rumbo;
    ngRumboPaso(0.1); out.unPaso = ng.rumbo;
    for (let i = 0; i < 200; i++) ngRumboPaso(0.1);
    out.corregido = ng.rumbo; out.antes = antes;
    // detenido: el GPS da basura y el giroscopio no debe mover el mapa
    ng.rumbo = 90; viaje.hd = null; cur = { v: 1, rpm: 850, g: 0, t: performance.now() };
    tb.g.yaw = 50 * Math.PI / 180;
    for (let i = 0; i < 20; i++) ngRumboPaso(0.1);
    out.quieto = ng.rumbo;
    return out;
  });
  pr('el giroscopio gira el mapa al instante (20°/s → 20° en 1 s)', Math.abs(rum.giro - 20) < 0.5, rum.giro.toFixed(1) + '°');
  pr('el GPS corrige suave, sin saltos (< 1° por lectura)', Math.abs(rum.unPaso - rum.antes) < 1, (rum.unPaso - rum.antes).toFixed(2) + '°');
  pr('y termina pegado al rumbo del GPS', Math.abs(rum.corregido) < 1.5, rum.corregido.toFixed(2) + '°');
  pr('detenido no se mueve solo', Math.abs(rum.quieto - 90) < 0.01, rum.quieto.toFixed(2) + '°');

  console.log('\n■ el giro con otros sensores');
  const gir = await pg.evaluate(async () => {
    const G = tb.g, V = { cur, act: viaje.activo, hd: viaje.hd, gps: ng.gps, ult: viaje.ult }, out = {}, esp = ms => new Promise(r => setTimeout(r, ms));
    cur = null; viaje.activo = false; viaje.hd = null; ng.gps = null; viaje.ult = null; ng.hd = null;
    // gira el teléfono 30°/s a la derecha durante 1 s, en distintas posturas del soporte
    // con reloj propio: así no depende de lo rápido que ande el computador ni del modo demo
    const real = performance.now;
    const gira = (inclina, sinGiro) => {
      Object.assign(G, { yaw: 0, tY: null, tGiro: null, oM: null, oT: 0, up: null }); ng.rumbo = 100; cur = null; let T = real.call(performance); performance.now = () => T;
      for (let t = 0; t <= 1000; t += 20) { T += 20; if (sinGiro === 'cero') alMovimiento({ accelerationIncludingGravity: { x: 0, y: 9, z: 3 }, rotationRate: { alpha: 0, beta: 0, gamma: 0 } });
        alOrientacion({ alpha: (3600 - t * .03) % 360, beta: inclina, gamma: 0 }); ngRumboPaso(.02); }
      out.dg = G.de; const g = ng.rumbo; T += 700; ngRumboPaso(.1); out.callado = ng.rumbo - g; performance.now = real; ng.rumbo = g;
      return ng.rumbo - 100; };
    out.plano = gira(0); out.parado = gira(80); out.cero = gira(60, 'cero'); out.de = out.dg;
    // giroscopio normal: la orientación no se suma encima
    Object.assign(G, { yaw: 0, tY: null, oM: null, up: [0, 0, 9.8] }); for (let i = 0; i < 40; i++) { alMovimiento({ accelerationIncludingGravity: { x: 0, y: 0, z: 9.8 }, rotationRate: { alpha: -30, beta: 0, gamma: 0 } }); alOrientacion({ alpha: 90, beta: 0, gamma: 0 }); await esp(5); }
    out.normal = G.yaw * 180 / Math.PI; out.deN = G.de;
    const A = { la: -33.42, lo: -70.66, acc: 5, vg: null, t: 0 }; out.vel = ngVelDe(A, { la: -33.42 + 10 / 110950, lo: -70.66, acc: 5, vg: null, t: 1000 }); out.quieto = ngVelDe(A, { la: -33.42 + 1.5 / 110950, lo: -70.66, acc: 5, vg: null, t: 1000 });
    Object.assign(G, { yaw: 0, tY: null, tGiro: null, oM: null }); cur = V.cur; viaje.activo = V.act; viaje.hd = V.hd; ng.gps = V.gps; viaje.ult = V.ult; return out;
  });
  const cerca = (x, o, e) => Math.abs(x - o) < e;
  pr('sin giroscopio gira con la orientación, teléfono acostado', cerca(gir.plano, 28, 5), gir.plano.toFixed(1) + '° de 30°');
  pr('y con el teléfono parado en el soporte', cerca(gir.parado, 28, 5), gir.parado.toFixed(1) + '° de 30°');
  pr('un giroscopio que manda puros ceros no lo bloquea', cerca(gir.cero, 28, 5) && gir.de === 'orientación', gir.cero.toFixed(1) + '°');
  pr('si el sensor se calla, deja de girar', gir.callado === 0, gir.callado + '°');
  pr('con giroscopio bueno manda el giroscopio', cerca(gir.normal, 30, 1) && gir.deN === 'giroscopio', gir.normal.toFixed(1) + '°/s');
  pr('sin velocidad del GPS la calcula de las posiciones', cerca(gir.vel, 36, 1.5) && gir.quieto === 0, gir.vel.toFixed(1) + ' km/h · quieto ' + gir.quieto);

  console.log('\n■ la ruta pintada por lo que gastas');
  const col = await pg.evaluate(() => {
    viaje.pts = [
      { la: -33.420, lo: -70.660, d: 100, L: 0.005 },   // 5,0 L/100 → verde
      { la: -33.421, lo: -70.660, d: 100, L: 0.005 },
      { la: -33.422, lo: -70.660, d: 100, L: 0.0065 },  // 6,5 → amarillo
      { la: -33.423, lo: -70.660, d: 100, L: 0.011 },   // 11 → rojo
      { la: -33.424, lo: -70.660, d: 100, L: 0.011 }
    ];
    viaje.ult = { la: -33.425, lo: -70.660, acc: 8, t: Date.now() };
    const g = ngGeoAtras();
    return { n: g.features.length, cols: g.features.map(f => f.properties.c),
      col5: ngColorGasto(5), col6_5: ngColorGasto(6.5), col11: ngColorGasto(11), colNull: ngColorGasto(null) };
  });
  pr('5 L/100 sale verde', col.col5 === '#3ecf6e', col.col5);
  pr('6,5 L/100 sale amarillo', col.col6_5 === '#ffc233', col.col6_5);
  pr('11 L/100 sale rojo', col.col11 === '#ff5a4e', col.col11);
  pr('un tramo sin dato sale gris', col.colNull === '#8d96a3', col.colNull);
  pr('junta los tramos del mismo color en uno solo', col.n === 3, col.n + ' tramos: ' + col.cols.join(' '));

  console.log('\n■ abrir el mapa de verdad');
  await pg.evaluate(() => {
    // el viaje arranca como lo deja iniciarViaje(), sin pedirle el GPS al navegador
    Object.assign(viaje, nuevoViaje(true), { pts: viaje.pts, ult: viaje.ult, activo: true, id: Date.now(), dist: 500, distDet: 0, L: 0.03, cutT: 0, enrT: 0, movT: 60,
      pend: { L: 0, cut: 0, t: 0, d: 0 }, prevAuto: null, conAuto: true, bruscas: 0, frenadas: 0, paradas: 0, ralT: 0, ralL: 0, fixes: 5 });
    abrirNaveg();
  });
  const abierto = await pg.evaluate(() => $('naveg').classList.contains('on'));
  pr('se abre la pantalla', abierto);
  const cargo = await pg.waitForFunction(() => ng.listo === true, null, { timeout: 90000 }).then(() => true).catch(() => false);
  pr('el mapa real carga (MapLibre + OpenFreeMap)', cargo, await pg.evaluate(() => $('ngEstado').textContent));
  const capas = await pg.evaluate(() => ({
    fuentes: ['ngAtras', 'ngAdelante'].map(k => !!ng.map.getSource(k)),
    capas: ['ngAtras', 'ngAtrasBorde', 'ngAdelante'].map(k => !!ng.map.getLayer(k)),
    trozos: ngGeoAtras().features.length }));
  pr('pone la ruta sobre el mapa', capas.fuentes.every(Boolean) && capas.capas.every(Boolean), capas.trozos + ' tramos dibujados');

  console.log('\n■ dónde queda el Alto en la pantalla');
  const vert = await pg.evaluate(() => {
    ng.siguiendo = true; ngCamara(); ngPonerAuto();
    const im = $('ngAuto'), r = im.getBoundingClientRect();
    const q = ng.map.project([viaje.ult.lo, viaje.ult.la]);
    return { cx: r.left + r.width / 2, w: r.width, foco: { x: ngFoco().W * 0.5, y: ngFoco().H * 0.62 },
      mapa: { x: q.x, y: q.y }, src: im.getAttribute('src'), nat: im.naturalWidth };
  });
  pr('el Alto está centrado a lo ancho', Math.abs(vert.cx - vert.foco.x) < 2, vert.cx.toFixed(1) + ' vs ' + vert.foco.x);
  pr('el mapa pone tu posición justo donde está el Alto', Math.abs(vert.mapa.x - vert.foco.x) < 3 && Math.abs(vert.mapa.y - vert.foco.y) < 3,
    'mapa (' + vert.mapa.x.toFixed(0) + ',' + vert.mapa.y.toFixed(0) + ') · foco (' + vert.foco.x.toFixed(0) + ',' + vert.foco.y.toFixed(0) + ')');
  pr('usa el modelo tuyo, no un ícono', vert.src === 'modelos/alto-mapa.webp' && vert.nat === 280, vert.src + ' · ' + vert.nat + ' px de ancho');

  console.log('\n■ apaisado');
  await pg.evaluate(() => document.fullscreenElement && document.exitFullscreen().catch(() => {}));
  await pg.waitForTimeout(500);
  await pg.setViewportSize({ width: 915, height: 412 });
  await pg.waitForTimeout(600);
  const apa = await pg.evaluate(() => {
    ngCamara(); ngPonerAuto();
    const r = $('ngAuto').getBoundingClientRect(), q = ng.map.project([viaje.ult.lo, viaje.ult.la]);
    const t = $('ngTacho').getBoundingClientRect(), v = $('ngVbox').getBoundingClientRect(), p = $('ngPie').getBoundingClientRect();
    return { cx: r.left + r.width / 2, w: r.width, esperado: innerWidth * 0.52, mapaX: q.x, mapaY: q.y, focoY: innerHeight * 0.7,
      tachoIzq: $('ngFichas').getBoundingClientRect().left < innerWidth / 2, veloIzq: v.left < 60, pieDer: p.right > innerWidth - 60, pitch: ng.map.getPitch() };
  });
  pr('el Alto se corre a la izquierda del centro', Math.abs(apa.cx - apa.esperado) < 3, apa.cx.toFixed(0) + ' vs ' + apa.esperado.toFixed(0));
  pr('y el mapa lo sigue en apaisado', Math.abs(apa.mapaX - apa.esperado) < 3 && Math.abs(apa.mapaY - apa.focoY) < 3,
    '(' + apa.mapaX.toFixed(0) + ',' + apa.mapaY.toFixed(0) + ')');
  pr('el Alto se achica (36 px en vez de 40)', Math.abs(apa.w - 36) < 1.5, apa.w.toFixed(0) + ' px');
  pr('velocidad y fichas a la izquierda, resumen a la derecha', apa.veloIzq && apa.tachoIzq && apa.pieDer);
  pr('se inclina más la cámara en apaisado (52°)', Math.abs(apa.pitch - 52) < 0.5, apa.pitch.toFixed(0) + '°');
  await pg.screenshot({ path: require('path').resolve(require('os').tmpdir(), 'app-apaisado.png') });

  console.log('\n■ día, noche, satélite y relieve');
  const listo = () => pg.waitForFunction(() => ng.listo && ng.map.getLayer('ngAtras'), null, { timeout: 60000 });
  const inicial = await pg.evaluate(() => ({ v: ng.vista, rel: !!ng.map.getLayer('ngSombra') }));
  pr('parte de día y con el relieve de los cerros', inicial.v === 'dia' && inicial.rel);
  for (const [b, v] of [['ngVista', 'noche'], ['ngCapas', 'sat'], ['ngCapas', 'dia']]) {
    await pg.evaluate(b => $(b).click(), b); await pg.waitForTimeout(1500); await listo();
    const e = await pg.evaluate(() => ({ v: ng.vista, g: leerAj('ngMapa'), ruta: !!ng.map.getLayer('ngAtras') }));
    pr('cambia a ' + v + ', lo guarda y la ruta sigue dibujada', e.v === v && e.g === v && e.ruta);
  }
  const borde = await pg.evaluate(() => ({ velo: getComputedStyle($('ngVelo')).display !== 'none' && +getComputedStyle($('ngVelo')).zIndex,
    cajas: ['ngIzq', 'ngPie', 'ngBusca', 'ngBotones'].map(k => +getComputedStyle($(k)).zIndex) }));
  pr('los bordes se funden a negro por debajo de las cajas', borde.velo > 0 && borde.cajas.every(z => z > borde.velo), borde.velo + ' < ' + borde.cajas);

  console.log('\n■ ¿a dónde vas?');
  pr('sin buscar nada no sale tu ubicación a ningún lado', pedidos.length === 0);
  await pg.setViewportSize({ width: 412, height: 915 }); await pg.waitForTimeout(400);
  await pg.evaluate(() => { viaje.hd = 0; ng.rumbo = 0; viaje.ult = { la: -33.425, lo: -70.66, acc: 8, vg: 40, t: 1 }; });
  await pg.fill('#ngQ', 'plaza'); await pg.press('#ngQ', 'Enter');
  await pg.waitForSelector('#ngRes button');
  pr('muestra solo lugares de Chile', await pg.evaluate(() => document.querySelectorAll('#ngRes button').length) === 1);
  pr('al buscar manda la ubicación solo aproximada', /lat=-33\.4&lon=-70\.7$/.test(pedidos[0]), pedidos[0].split('?')[1]);
  await pg.click('#ngRes button'); await pg.waitForFunction(() => ng.dest, null, { timeout: 8000 });
  const giro = await pg.evaluate(() => [$('ngGiT').textContent, $('ngGiD').textContent, ngGeoDestino().features.length]);
  pr('traza la ruta y avisa el primer giro', /En 1(,0)? km: Dobla a la derecha en Calle Dos/.test(giro[0]) && giro[2] === 1, giro[0] + ' · ' + giro[1]);
  const av = await pg.evaluate(() => { viaje.ult = { la: -33.4175, lo: -70.66, acc: 8, vg: 40, t: 2 }; ngSeguirDestino(); const a = $('ngGiT').textContent;
    viaje.ult = { la: -33.416, lo: -70.657, acc: 8, vg: 40, t: 3 }; ngSeguirDestino(); const b = $('ngGiT').textContent;
    viaje.ult = { la: -33.416, lo: -70.6547, acc: 8, vg: 40, t: 4 }; ngSeguirDestino(); return [a, b, !!ng.dest, $('ngBusca').style.display]; });
  pr('la distancia al giro baja al avanzar', /En 1[67]0 m/.test(av[0]), av[0]);
  pr('después del giro anuncia la llegada', /Llegas a tu destino/.test(av[1]), av[1]);
  pr('al llegar cierra la ruta y vuelve el buscador', av[2] === false && av[3] === '');

  console.log('\n■ mover el mapa y las cajas');
  const mov = await pg.evaluate(() => { cur = { v: 40, rpm: 2300, g: 4, fuel: 50, ect: 88, lh: 2, t: performance.now() }; ng.siguiendo = false; ng.map.panBy([60, 40], { duration: 0 }); ngPonerAuto(); ngNumeros();
    const q = ng.map.project([viaje.ult.lo, viaje.ult.la]), r = $('ngAuto').getBoundingClientRect(), a = $('ngPildora').classList.contains('on'), dx = Math.abs(r.left + r.width / 2 - q.x);
    $('ngPildora').click(); return { dx, a, b: $('ngPildora').classList.contains('on'), sig: ng.siguiendo, fuel: document.querySelector('#ngPie [data-ng=fuel]').textContent }; });
  pr('si mueves el mapa el Alto queda en su calle y aparece Centrar', mov.a && mov.dx < 40, mov.dx.toFixed(0) + ' px');
  pr('Centrar vuelve a seguirte', mov.sig && !mov.b);
  pr('la bencina sale en litros (50 % del medidor son 17,5 L)', /^1[78]$/.test(mov.fuel), mov.fuel + ' L');
  for (const [w, h] of [[412, 915], [360, 640], [915, 412], [740, 360]]) {
    await pg.setViewportSize({ width: w, height: h }); await pg.waitForTimeout(400);
    const c = await pg.evaluate(() => { $('ngPildora').classList.add('on'); const k = ['ngBusca', 'ngVbox', 'ngFichas', 'ngPie', 'ngBotones', 'ngSalir', 'ngEsc', 'ngAtr', 'ngPildora'].map(i => [i, (i === 'ngAtr' ? document.querySelector('.maplibregl-ctrl-attrib') : $(i)).getBoundingClientRect()]).filter(x => x[1].width), mal = [], L = $('naveg').getBoundingClientRect();
      k.forEach(([a, r], i) => { if (r.left < -1 || r.right > L.right + 1 || r.top < -1 || r.bottom > L.bottom + 1) mal.push(a + ' fuera'); k.slice(i + 1).forEach(([b, q]) => { if (r.left < q.right - 1 && q.left < r.right - 1 && r.top < q.bottom - 1 && q.top < r.bottom - 1) mal.push(a + '+' + b); }); });
      document.querySelectorAll('#ngPie .n,#ngFichas .n,#ngVbox .n').forEach(e => { if (e.offsetWidth && e.scrollWidth > e.offsetWidth + 1) mal.push('corta ' + e.textContent); });
      return { mal, nav: innerWidth > innerHeight || $('nav').getBoundingClientRect().top >= L.bottom - 1 }; });
    if (cap) { await pg.evaluate(() => { cur = { v: 72, rpm: 3100, g: 4, fuel: 50, ect: 88, lh: 4, hp: 27.2, nm: 62, t: performance.now() }; ngNumeros(); }); await pg.screenshot({ path: path.join(cap, 'mapa-' + w + '.png') }); }
    pr('nada se tapa en ' + w + '×' + h, !c.mal.length && c.nav, c.mal.join(', '));
  }

  const fz = await pg.evaluate(() => { cur = { v: 40, rpm: 3000, g: 3, fuel: 50, ect: 88, lh: 2, hp: 23.5, nm: 56, t: performance.now() }; ngNumeros(); const a = [$('ngHp').textContent, $('ngNm').textContent, $('ngHpB').style.width], r = $('ngFz').getBoundingClientRect(), q = $('ngVbox').getBoundingClientRect(); cur = null; ngNumeros(); return { a, d: r.height > 0 && r.bottom <= q.bottom, b: [$('ngHp').textContent, $('ngHpB').style.width] }; });
  pr('potencia y torque con su rayita, en el cuadro de la velocidad', fz.a.join() === '24,56,50%' && fz.d, fz.a.join(' · ')); pr('sin escáner no inventa potencia', fz.b[0] === '–' && parseFloat(fz.b[1]) === 0);

  console.log('\n■ las vueltas en barra (lo elegido)');
  const bar = await pg.evaluate(() => {
    const leer = r => {
      const v = ngRpmBarraSvg(r), W = 182;
      const mk = v.match(/<rect x="([\d.-]+)" y="16" width="4"/);
      const num = (v.match(/font-size="17" font-weight="800" fill="(#[0-9a-f]{6})">([\d.]+)</) || []);
      return { x: mk ? +mk[1] + 2 : null, frac: mk ? (+mk[1] + 2) / W : null, color: num[1], texto: num[2],
        verde: v.includes('fill="#3ecf6e"'), rojo: v.includes('fill="#ff5a4e"') };
    };
    const antes = $('ngRpm').value;
    ngPonerModoRpm('barra');
    const dentro = $('ngVbox').contains($('ngRpmBarra')) && getComputedStyle($('ngRpmBarra')).display !== 'none';
    const sinReloj = getComputedStyle($('ngTacho')).display === 'none';
    return { r0: leer(0), r2340: leer(2340), r7000: leer(7000), r6000: leer(6000), dentro, sinReloj, antes,
      porDefecto: $('ngRpm').options[0].value };
  });
  pr('la barra va dentro del panel de velocidad y saca el reloj', bar.dentro && bar.sinReloj);
  pr('el marcador parte en cero', Math.abs(bar.r0.frac) < 0.02, (bar.r0.frac * 100).toFixed(1) + '%');
  pr('a 2.340 queda a un tercio de la barra', Math.abs(bar.r2340.frac - 2340 / 7000) < 0.01, (bar.r2340.frac * 100).toFixed(1) + '%');
  pr('a 7.000 llega al final', Math.abs(bar.r7000.frac - 1) < 0.02, (bar.r7000.frac * 100).toFixed(1) + '%');
  pr('la zona verde y la roja se siguen viendo con el motor arriba', bar.r6000.verde && bar.r6000.rojo);
  pr('el número toma el color de la zona', bar.r2340.color === '#3ecf6e' && bar.r6000.color === '#ff5a4e', '2.340 ' + bar.r2340.color + ' · 6.000 ' + bar.r6000.color);
  pr('la barra es la opción por defecto en Ajustes', bar.porDefecto === 'barra', bar.porDefecto);

  console.log('\n■ volver atrás');
  const sub = await pg.evaluate(() => { irA('ruta'); const a = [ng.abierto, vista]; document.querySelector('#nav [data-g=viaje]').click(); return a.concat(ng.abierto, document.querySelector('#nav .on').dataset.g); });
  pr('desde el mapa se pasa a Rutas y viajes, y Viaje vuelve al mapa', sub[0] === false && sub[1] === 'ruta' && sub[2] === true && sub[3] === 'viaje', sub.join(' '));
  await pg.setViewportSize({ width: 412, height: 915 });
  await pg.evaluate(() => cerrarNaveg(false));
  await pg.waitForTimeout(400);
  pr('se cierra y deja de consumir', await pg.evaluate(() => !$('naveg').classList.contains('on') && ng.abierto === false));

  console.log('\n■ global');
  pr('ninguna excepción ni error en la página', errs.length === 0, errs.slice(0, 3).join(' | '));

  console.log('\n' + ok + ' PASA · ' + mal + ' FALLA');
  await b.close(); srv.close(); process.exit(mal ? 1 : 0);
})();
