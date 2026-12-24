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
let ok = 0, mal = 0;
const pr = (n, c, det) => { console.log('  ' + (c ? 'PASA' : 'FALLA') + '  ' + n + (det ? '  — ' + det : '')); c ? ok++ : mal++; };

(async () => {
  await new Promise(res => srv.listen(0, '127.0.0.1', res));
  const PUERTO = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2 });
  const errs = [];
  pg.on('pageerror', e => errs.push((String(e) + ' @@ ' + String(e.stack || '')).slice(0, 420)));
  pg.on('console', m => { if (m.type() === 'error') errs.push('C:' + m.text().slice(0, 200)); });
  pg.on('requestfailed', r => { if (!/openfreemap|eox\.at/.test(r.url())) errs.push('REQ ' + r.failure().errorText + ' ' + r.url().slice(0, 100)); });
  await pg.goto('http://127.0.0.1:' + PUERTO + '/index.html#demo');
  await pg.waitForFunction(() => typeof ng === 'object' && typeof abrirNaveg === 'function', null, { timeout: 30000 });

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
    tb.g.yaw = 0; viaje.hd = 0;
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
    Object.assign(viaje, { activo: true, id: Date.now(), dist: 500, distDet: 0, L: 0.03, cutT: 0, enrT: 0, movT: 60,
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
    return { cx: r.left + r.width / 2, w: r.width, foco: { x: innerWidth * 0.5, y: innerHeight * 0.74 },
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
    return { cx: r.left + r.width / 2, w: r.width, esperado: innerWidth * 0.52, mapaX: q.x, mapaY: q.y, focoY: innerHeight * 0.80,
      tachoIzq: t.left < innerWidth / 2, veloIzq: v.left < 60, pieDer: p.right > innerWidth - 60, pitch: ng.map.getPitch() };
  });
  pr('el Alto se corre a la izquierda del centro', Math.abs(apa.cx - apa.esperado) < 3, apa.cx.toFixed(0) + ' vs ' + apa.esperado.toFixed(0));
  pr('y el mapa lo sigue en apaisado', Math.abs(apa.mapaX - apa.esperado) < 3 && Math.abs(apa.mapaY - apa.focoY) < 3,
    '(' + apa.mapaX.toFixed(0) + ',' + apa.mapaY.toFixed(0) + ')');
  pr('el Alto se achica (54 px en vez de 64)', Math.abs(apa.w - 54) < 1.5, apa.w.toFixed(0) + ' px');
  pr('velocímetro y tacómetro a la izquierda, resumen a la derecha', apa.veloIzq && apa.tachoIzq && apa.pieDer);
  pr('se inclina más la cámara en apaisado (52°)', Math.abs(apa.pitch - 52) < 0.5, apa.pitch.toFixed(0) + '°');
  await pg.screenshot({ path: require('path').resolve(require('os').tmpdir(), 'app-apaisado.png') });

  console.log('\n■ las tres vistas del mapa');
  const v1 = await pg.evaluate(() => ng.vista);
  await pg.evaluate(() => ngCambiarVista());
  await pg.waitForTimeout(2500);
  const v2 = await pg.evaluate(() => ({ v: ng.vista, guardado: leerAj('ngVista'), boton: $('ngVista').textContent }));
  pr('cambia de vista y la deja guardada', v2.v !== v1 && v2.guardado === v2.v, v1 + ' → ' + v2.v + ' (botón: ' + v2.boton + ')');
  await pg.evaluate(async () => { while (ng.vista !== 'dia') { await ngCambiarVista(); await new Promise(r => setTimeout(r, 1200)); } });
  await pg.waitForFunction(() => ng.listo === true, null, { timeout: 60000 }).catch(() => {});
  await pg.waitForTimeout(1500);
  const dia = await pg.evaluate(() => ({ clase: $('naveg').classList.contains('dia'),
    veloOculto: getComputedStyle($('ngVelo')).display === 'none',
    capas: !!ng.map.getLayer('ngAtras') }));
  pr('en vista de día saca el velo oscuro', dia.clase && dia.veloOculto);
  pr('y la ruta sigue dibujada después de cambiar de estilo', dia.capas);
  await pg.screenshot({ path: path.resolve(require('os').tmpdir(), 'app-dia.png') });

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
  await pg.setViewportSize({ width: 412, height: 915 });
  await pg.evaluate(() => cerrarNaveg(false));
  await pg.waitForTimeout(400);
  pr('se cierra y deja de consumir', await pg.evaluate(() => !$('naveg').classList.contains('on') && ng.abierto === false));

  console.log('\n■ global');
  pr('ninguna excepción ni error en la página', errs.length === 0, errs.slice(0, 3).join(' | '));

  console.log('\n' + ok + ' PASA · ' + mal + ' FALLA');
  await b.close(); srv.close(); process.exit(mal ? 1 : 0);
})();
