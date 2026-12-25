// Pruebas de la pantalla Inicio
// node pruebas/inicio.js  (no necesita servidor: abre el archivo directo)
const { chromium } = require('playwright');
let ok = 0, mal = 0;
const pr = (n, c, d) => { console.log('  ' + (c ? 'PASA' : 'FALLA') + '  ' + n + (d ? '  — ' + d : '')); c ? ok++ : mal++; };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2 });
  const errs = [];
  pg.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  const deFileUrl = t => /maplibre-gl\.mjs|net::ERR_FAILED|CORS policy/.test(t);
  pg.on('console', m => { if (m.type() === 'error' && !deFileUrl(m.text())) errs.push('C:' + m.text().slice(0, 160)); });
  await pg.goto('file://' + require('path').resolve(__dirname, '..', 'index.html') + '#demo');
  await pg.waitForFunction(() => typeof bnPintar === 'function', null, { timeout: 30000 });

  console.log('\n■ es la pantalla con que parte la app');
  const ini = await pg.evaluate(() => ({ vista, visible: $('v-inicio').classList.contains('on'),
    botonOn: document.querySelector('#nav button.on').dataset.g,
    primero: document.querySelector('#nav button').dataset.g, nBotones: document.querySelectorAll('#nav button').length }));
  pr('abre en Inicio', ini.vista === 'inicio' && ini.visible && ini.botonOn === 'manejar');
  pr('es el primer botón de la barra', ini.primero === 'manejar' && ini.nBotones === 4, ini.nBotones + ' pestañas');

  console.log('\n■ cada recuadro lleva a su pestaña');
  const r = await pg.evaluate(async () => {
    const out = [];
    for (const [sel, destino] of [['#bnEstado', 'fallas'], ['#mnSeg [data-v=vivo]', 'vivo'], ['.bnViaje', 'ruta']]) {
      irA('inicio');
      document.querySelector(sel).click();
      out.push([destino, vista]);
    }
    irA('inicio');
    return out;
  });
  r.forEach(([q, v]) => pr('el recuadro abre «' + q + '»', q === v, 'llegó a ' + v));

  console.log('\n■ las cuatro pestañas');
  const gr = await pg.evaluate(() => { const todas = [...document.querySelectorAll('.vista')].map(x => x.id.slice(2)), sin = todas.filter(v => !grupoDe(v)), malas = [];
    for (const v of todas) { irA(v); const on = [...document.querySelectorAll('.vista.on')].map(x => x.id); if (on.length !== 1 || on[0] !== 'v-' + v) malas.push(v); }
    irA('fallas'); irA('inicio'); document.querySelector('#nav [data-g=motor]').click(); const recuerda = vista; document.querySelector('#nav [data-g=motor]').click(); const vuelve = vista; irA('inicio');
    return { sin, malas, recuerda, vuelve, n: todas.length }; });
  pr('todas las pantallas siguen a mano', !gr.sin.length && !gr.malas.length, gr.n + ' pantallas');
  pr('vuelve a la última de cada grupo, y otro toque va a la primera', gr.recuerda === 'fallas' && gr.vuelve === 'salud');

  console.log('\n■ con el auto conectado');
  const vivo = await pg.evaluate(() => {
    cur = { v: 47, rpm: 2340, g: 4, ect: 87, fuel: 59, volt: 13.8, lh: 2.44, stft: 0.8, ltft: 0.8, t: performance.now() };
    Object.assign(viaje, { activo: true, id: Date.now() - 900000, dist: 12400, L: 0.65, cutT: 120, movT: 860,
      pend: { L: 0, cut: 0, t: 0, d: 0 }, conAuto: true, bruscas: 1, frenadas: 2, paradas: 3, ralT: 20, ralL: 0.01 });
    bn.t = 0; bnPintar();
    const t = id => $(id).textContent;
    return { vel: t('bnVelN'), marcha: document.querySelector('#mnMar .on').textContent, rpm: t('bnRpmN'), agua: t('bnAgua'), volt: t('bnVolt'),
      fuel: t('bnFuel'), fuelP: t('bnFuelP'), mez: t('bnMez'), mezP: t('bnMezP'), gasto: t('bnGasto'),
      km: t('bnKm'), rend: t('bnRend'), costo: t('bnCosto'), cut: t('bnCut'), velP: t('bnVelP'),
      barra: +$('mnUso').getAttribute('stroke-dasharray').split(' ')[0],
      gastoU: t('bnGastoU') };
  });
  pr('velocidad y marcha', vivo.vel === '47' && vivo.marcha === '4', vivo.vel + ' km/h · ' + vivo.marcha);
  pr('vueltas en el arco', vivo.rpm === '2.340' && Math.abs(vivo.barra / (Math.PI * 168) - 2340 / 6000) < 0.002, vivo.rpm + ' rpm');
  pr('dice si vas en el punto justo', vivo.velP === 'Vas en el punto justo', vivo.velP);
  pr('agua, batería y mezcla', vivo.agua === '87' && vivo.volt === '13,8' && vivo.mez === '+1,6', vivo.agua + ' °C · ' + vivo.volt + ' V · ' + vivo.mez + ' % (' + vivo.mezP + ')');
  pr('rendimiento instantáneo en km/L', vivo.gasto === '19,3' && vivo.gastoU === 'km/L', vivo.gasto + ' ' + vivo.gastoU + ' (2,44 L/h a 47 km/h)');
  pr('bencina con cuánto alcanza', vivo.fuel === '59' && /Alcanza para unos \d+ km/.test(vivo.fuelP), vivo.fuel + ' % · ' + vivo.fuelP);
  pr('resumen del viaje', vivo.km === '12,4' && /km\/L/.test(vivo.rend) && vivo.costo.startsWith('$') && vivo.cut !== '–',
    vivo.km + ' km · ' + vivo.rend + ' · ' + vivo.costo + ' · sin gastar ' + vivo.cut);

  console.log('\n■ detenido y con datos raros');
  const raro = await pg.evaluate(() => {
    cur = { v: 0, rpm: 850, g: 0, ect: 88, fuel: 59, volt: 12.6, lh: 0.73, stft: -100, ltft: -100, t: performance.now() };
    bn.t = 0; bnPintar();
    const a = { gasto: $('bnGasto').textContent, u: $('bnGastoU').textContent, mez: $('bnMez').textContent, mezP: $('bnMezP').textContent, volt: $('bnVoltP').textContent };
    cur = { v: 0, rpm: 0, g: 0, ect: 88, fuel: 59, volt: 12.6, lh: 0, stft: null, ltft: null, t: performance.now() };
    bn.t = 0; bnPintar();
    return { a, voltApagado: $('bnVoltP').textContent };
  });
  pr('detenido muestra litros por hora, no L/100 km', raro.a.gasto === '0,73' && raro.a.u === 'L/h detenido', raro.a.gasto + ' ' + raro.a.u);
  pr('una mezcla imposible no se muestra como número', raro.a.mez === '–' && raro.a.mezP === 'Sin dato de la ECU', raro.a.mez + ' · ' + raro.a.mezP);
  pr('con el motor andando, 12,6 V es carga baja', raro.a.volt === 'El alternador carga poco', raro.a.volt);
  pr('con el motor parado, 12,6 V es batería sana', raro.voltApagado === 'Batería sana', raro.voltApagado);

  console.log('\n■ sin el auto conectado no miente');
  const seco = await pg.evaluate(() => { cur = null; bn.t = 0; bnPintar();
    return { rpm: $('bnRpmN').textContent, agua: $('bnAgua').textContent, pie: $('bnVelP').textContent }; });
  pr('pone rayas en vez de inventar números', seco.rpm === '–' && seco.agua === '–', seco.rpm + ' / ' + seco.agua);
  pr('y dice qué hacer', /escáner/i.test(seco.pie), seco.pie);

  console.log('\n■ los códigos de falla');
  const dtc = await pg.evaluate(() => {
    const leer = () => ({ t: $('bnEstT').textContent, d: $('bnEstD').textContent, cls: $('bnEstado').className });
    guardarAj('dtcUlt', ''); localStorage.removeItem('sa_dtcUlt'); bn.t = 0; bnPintar(); const sin = leer();
    guardarAj('dtcUlt', JSON.stringify({ n: 0, cods: [], t: Date.now() - 120000 })); bn.t = 0; bnPintar(); const bien = leer();
    guardarAj('dtcUlt', JSON.stringify({ n: 2, cods: ['P0171', 'P0301'], t: Date.now() - 3600000 })); bn.t = 0; bnPintar(); const malo = leer();
    localStorage.removeItem('sa_dtcUlt');
    return { sin, bien, malo };
  });
  pr('sin revisar queda en amarillo', /tibio/.test(dtc.sin.cls) && dtc.sin.t === 'Sin revisar', dtc.sin.d);
  pr('sin códigos: «Todo bien» en verde', !/mal|tibio/.test(dtc.bien.cls) && dtc.bien.t === 'Todo bien', dtc.bien.d);
  pr('con códigos: rojo y los nombra', /mal/.test(dtc.malo.cls) && dtc.malo.t === '2 códigos guardados' && dtc.malo.d.includes('P0171'), dtc.malo.d);

  console.log('\n■ el mapa chico');
  const mp = await pg.evaluate(() => {
    viaje.pts = [];
    for (let i = 0; i < 40; i++) viaje.pts.push({ la: -33.44 + i * 0.0003, lo: -70.65 + i * 0.0002, d: 26,
      L: i < 14 ? 0.0025 : i < 27 ? 0.0018 : 0.0012, t: Date.now() });
    bn.mapaUlt = 0; bn.t = 0; bnPintar();
    const c = $('bnMapaC'), x = c.getContext('2d');
    const d = x.getImageData(0, 0, c.width, c.height).data;
    const col = new Set();
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) col.add(d[i] + ',' + d[i + 1] + ',' + d[i + 2]);
    return { alto: Math.round(c.getBoundingClientRect().height), colores: col.size,
      verde: col.has('62,207,110'), amarillo: col.has('255,194,51'), rojo: col.has('255,90,78'),
      titulo: $('bnMapaD').textContent };
  });
  pr('el mapa se dibuja y mantiene su alto', mp.alto === 168, mp.alto + ' px');
  pr('pinta el camino por lo que gastaste', mp.verde && mp.amarillo && mp.rojo, mp.colores + ' colores distintos');

  console.log('\n■ el botón Navegar no se traga el toque del recuadro');
  const nv = await pg.evaluate(() => { $('bnNavegar').click(); const r = { abierto: ng.abierto, vista }; cerrarNaveg(true); return r; });
  pr('abre Navegar sin irse a la pestaña Ruta', nv.abierto === true && nv.vista === 'inicio');

  console.log('\n■ global');
  await pg.evaluate(() => { cur = { v: 47, rpm: 2340, g: 4, ect: 87, fuel: 59, volt: 13.8, lh: 2.44, stft: 0.8, ltft: 0.8, t: performance.now() };
    guardarAj('dtcUlt', JSON.stringify({ n: 0, cods: [], t: Date.now() - 120000 })); bn.t = 0; bn.mapaUlt = 0; bnPintar(); });
  await pg.waitForTimeout(600);
  await pg.screenshot({ path: require('path').resolve(require('os').tmpdir(), 'inicio.png'), fullPage: true });
  pr('ninguna excepción ni error en la página', errs.length === 0, errs.slice(0, 2).join(' | '));

  console.log('\n' + ok + ' PASA · ' + mal + ' FALLA');
  await b.close(); process.exit(mal ? 1 : 0);
})();
