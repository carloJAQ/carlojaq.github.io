// Mide el costo por lectura de Salud Alto en un "teléfono" (CPU ×6 más lenta, pantalla 393×851 @2.75x)
// y la memoria tras 30 min simulados.
// Uso (desde alto-salud):  node pruebas/rendimiento.js [--pagina=otra.html] [--cpu=6] [--n=160] [--sin4h]
const { chromium } = require('playwright');
const path = require('path');
const A = process.argv.slice(2), arg = (k, d) => { const x = A.find(a => a.startsWith('--' + k + '=')); return x ? x.split('=')[1] : d; };
const PAGINA = 'file://' + path.resolve(arg('pagina', path.join(__dirname, '..', 'index.html')));
const CPU = +arg('cpu', 6), N = +arg('n', 160), SIN4H = A.includes('--sin4h');

// funciones que se cronometran (globales de la página o métodos de salud)
const FUN = ['procesar', 'pintarVivo', 'dibujarTodo', 'grafVivo', 'pintarBytes', 'grafByte', 'armarBytes', 'pintarSalud', 'salud.agregar', 'salud.relMed', 'salud.checks'];

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 393, height: 851 }, deviceScaleFactor: 2.75, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(PAGINA);
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Performance.enable');
  const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Runtime.getHeapUsage')).usedSize / 1048576; };

  // generador de lecturas como el Ediag real: corta (46 bytes) y 1 de cada 10 larga (109 bytes), 4 por segundo
  await p.evaluate(FUN => {
    const g = Object.create(demoSim); g.reset(); g.ect = 40;
    let t = 1000, k = 0;
    window.__gen = () => {
      for (let i = 0; i < 5; i++) g.paso(0.05);
      let d = g.bytes(); while (d.length < 109) d.push(0x30 + d.length & 255);
      if (k++ % 10) d = d.slice(0, 46);
      if (k % 20 === 0) volt = g.rpm > 1200 ? 14.1 : 13.9;
      t += 250; return [d, t];
    };
    // cronómetros
    window.__T = {};
    for (const n of FUN) {
      const [o, m] = n.includes('.') ? n.split('.') : [null, n];
      const obj = o ? window[o] || eval(o) : window, f = obj[m];
      if (typeof f !== 'function') continue;
      const T = __T[n] = { ms: 0, n: 0 };
      obj[m] = function () { const a = performance.now(); try { return f.apply(this, arguments); } finally { T.ms += performance.now() - a; T.n++; } };
    }
  }, FUN);
  const reset = () => p.evaluate(() => { for (const k in __T) { __T[k].ms = 0; __T[k].n = 0; } });
  const leerT = () => p.evaluate(() => JSON.parse(JSON.stringify(__T)));

  // ---- 1) 30 minutos de manejo (7200 lecturas) sin limitar CPU: memoria ----
  const h0 = await heap();
  const t30 = await p.evaluate(async () => {
    const a = performance.now();
    for (let i = 0; i < 7200; i++) { const [d, t] = __gen(); procesar(d, t); if (i % 400 === 0) await new Promise(r => setTimeout(r)); }
    return performance.now() - a;
  });
  const h30 = await heap();
  const largos = await p.evaluate(() => ({ vivo: vivo.length, registro: registro.length, hist: BY.hist.length, rel: Object.values(salud.rel).map(a => a.length).join('/'), voltCarga: salud.voltCarga.length }));

  // ---- 2) costo por lectura con CPU ×CPU, una lectura por cuadro, en cada pestaña ----
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  const met = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
  const res = {};
  for (const v of ['vivo', 'bytes', 'salud']) {
    await p.click(`#nav button[data-v=${v}]`);
    if (v === 'bytes') { await p.click('.b[data-i="52"]'); }
    await p.waitForTimeout(300);
    await reset();
    const m0 = await met();
    await p.evaluate(async N => {
      for (let i = 0; i < N; i++) { const [d, t] = __gen(); procesar(d, t); await new Promise(r => requestAnimationFrame(() => setTimeout(r))); }
    }, N);
    const m1 = await met();
    const T = await leerT();
    const d = k => (m1[k] - m0[k]) * 1000 / N;
    res[v] = { task: d('TaskDuration'), script: d('ScriptDuration'), layout: d('LayoutDuration'), style: d('RecalcStyleDuration'), T };
  }
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });

  // ---- 3) hasta el tope del registro (60000 lecturas ≈ 4 h 10 min) ----
  await p.click('#nav button[data-v=vivo]');
  if (!SIN4H) await p.evaluate(async () => { for (let i = 0; i < 52800; i++) { const [d, t] = __gen(); procesar(d, t); if (i % 1000 === 0) await new Promise(r => setTimeout(r)); } });
  const h4 = await heap();
  await b.close();

  const f = x => x.toFixed(2).padStart(7);
  console.log(`Página: ${PAGINA}\nCPU ×${CPU}, ${N} lecturas por pestaña, pantalla 393×851 @2.75\n`);
  console.log(`30 min (7200 lecturas): ${(t30 / 7200).toFixed(3)} ms/lectura sin limitar · heap ${h0.toFixed(1)} → ${h30.toFixed(1)} MB (+${(h30 - h0).toFixed(1)}) · ${JSON.stringify(largos)}`);
  if (!SIN4H) console.log(`Tope registro (60000 lecturas, ~4 h): heap ${h4.toFixed(1)} MB (+${(h4 - h0).toFixed(1)})`);
  console.log('');
  console.log('ms por lectura (CPU ×' + CPU + ')   ' + ['vivo', 'bytes', 'salud'].map(v => v.padStart(7)).join(''));
  for (const k of ['task', 'script', 'layout', 'style']) console.log(('  ' + k + ' (CDP)').padEnd(28) + ['vivo', 'bytes', 'salud'].map(v => f(res[v][k])).join(''));
  for (const n of FUN) {
    if (!res.vivo.T[n]) continue;
    console.log(('  ' + n).padEnd(28) + ['vivo', 'bytes', 'salud'].map(v => f(res[v].T[n].ms / N)).join('') + '   llamadas/lectura ' + ['vivo', 'bytes', 'salud'].map(v => (res[v].T[n].n / N).toFixed(2)).join(' '));
  }
  if (errs.length) console.log('\nERRORES:', errs.slice(0, 5));
})();
