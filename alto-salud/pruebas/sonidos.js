// Pruebas de los sonidos de motor
// node pruebas/sonidos.js [--capturas=carpeta]
const { chromium } = require('playwright'), path = require('path'), http = require('http'), fs = require('fs');
const { MOTORES, MotorDSP } = require('../motores.js');
const cap = (process.argv.find(a => a.startsWith('--capturas=')) || '').slice(11);
let ok = 0, mal = 0; const pr = (n, c, d) => { console.log('  ' + (c ? 'PASA' : 'FALLA') + '  ' + n + (d ? '  — ' + d : '')); c ? ok++ : mal++; };
const SR = 44100;
function oir(m, rpm, gas, seg = 1.6) { const d = new MotorDSP(SR, m.id), n = Math.round(SR * seg), L = new Float32Array(n), R = new Float32Array(n); d.objetivo({ rpm, gas, on: true }); for (let i = 0; i < n; i += 128) { const k = Math.min(128, n - i); d.bloque(L.subarray(i, i + k), R.subarray(i, i + k), k); } return L.map((v, i) => (v + R[i]) / 2); }
const fuerza = (x, f) => { let a = 0, b = 0; const n = SR, o = x.length - n; for (let i = 0; i < n; i++) { const w = .5 - .5 * Math.cos(2 * Math.PI * i / n); a += x[o + i] * w * Math.cos(2 * Math.PI * f * i / SR); b += x[o + i] * w * Math.sin(2 * Math.PI * f * i / SR); } return Math.hypot(a, b); };
(async () => {
  console.log('\n■ cada motor suena sano y a sus vueltas');
  for (const m of MOTORES.filter(m => !m.solo)) {
    let malo = 0, pico = 0, cont = 0, rms = [];
    for (const [k, g] of [[0, 0], [.6, 1], [1, 1], [.7, 0]]) { const x = oir(m, m.idle + k * (m.max - m.idle), g); let s = 0, q = 0; for (const v of x) { if (!Number.isFinite(v)) malo++; pico = Math.max(pico, Math.abs(v)); q += v * v; s += v; } cont = Math.max(cont, Math.abs(s / x.length)); rms.push(Math.sqrt(q / x.length)); }
    // la nota de las explosiones tiene que estar donde corresponde: rpm / 120 x cilindros
    const rpm = m.idle + .6 * (m.max - m.idle), x = oir(m, rpm, 1), f = rpm / 120 * m.cil, ciclo = rpm / 120; let en = 0, fuera = 0;
    for (let k = 1; k <= 12; k++) { en = Math.max(en, fuerza(x, f), fuerza(x, ciclo * k)); fuera = Math.max(fuera, fuerza(x, ciclo * (k + .5))); }
    pr(m.nom, !malo && pico < .97 && cont < .02 && Math.min(...rms) > .05 && rms[1] > rms[0] * 1.4 && en > fuera * 3, 'pico ' + pico.toFixed(2) + ', a fondo ' + (rms[1] / rms[0]).toFixed(1) + ' veces el ralentí, nota ' + Math.round(f) + ' Hz');
  }
  // por tramos: [segundos, gas inicial, gas final] a unas rpm; devuelve la fuerza en cada tramo
  const tramos = (id, k, T) => { const m = MOTORES.find(x => x.id === id), d = new MotorDSP(SR, id), sal = []; for (const [seg, g0, g1] of T) { const n = Math.round(SR * seg / 128) * 128, L = new Float32Array(n), R = new Float32Array(n); let q = 0; for (let i = 0; i < n; i += 128) { d.objetivo({ rpm: m.idle + k * (m.max - m.idle), gas: g0 + (g1 - g0) * i / n, on: true }); d.bloque(L.subarray(i, i + 128), R.subarray(i, i + 128), 128); } for (const v of L) q += v * v; sal.push(Math.sqrt(q / n)); } sal.d = d; return sal; };
  console.log('\n■ solo blow-off, camión y tractor');
  // por tramos: [segundos, gas inicial, gas final]; anota lo más que sopla la descarga y la wastegate en cada uno
  const turbo = (k, T) => { const m = MOTORES.find(x => x.id === 'blow'), d = new MotorDSP(SR, 'blow'), B = new Float32Array(128), C = new Float32Array(128); return T.map(([seg, g0, g1]) => { let bov = 0, wg = 0, q = 0; const n = Math.round(SR * seg / 128); for (let i = 0; i < n; i++) { d.objetivo({ rpm: m.idle + k * (m.max - m.idle), gas: g0 + (g1 - g0) * i / n, on: true }); d.bloque(B, C, 128); bov = Math.max(bov, d.bV); wg = Math.max(wg, d.wg); for (const v of B) q += v * v; } return { bov, wg, r: Math.sqrt(q / n / 128) }; }); };
  const tf = turbo(.5, [[1.8, 1, 1], [.4, 0, 0], [1.5, 0, 0]]), ts = turbo(.3, [[1.8, .45, .45], [.4, 0, 0]]), tc = turbo(.4, [[1.5, .5, .5], [.3, .5, .36], [.6, .36, .5], [.3, .5, .4], [.5, .4, .4]]), tl = turbo(.5, [[1.8, 1, 1], [.27, 1, 0], [.4, 0, 0]]);
  pr('a fondo abre la wastegate, y al soltar cierra y descarga', tf[0].wg > .6 && tf[0].bov === 0 && tf[1].bov > .8 && tf[2].wg < .01, JSON.stringify(tf.map(x => [+x.wg.toFixed(2), +x.bov.toFixed(2)])));
  const sw = (() => { const v = q => { const d = new MotorDSP(SR, 'blow'), B = new Float32Array(128), C = new Float32Array(128); if (q) d.m = Object.assign({}, d.m, { waste: 0 }); d.objetivo({ rpm: 3500, gas: 1, on: true }); const w = 2 * Math.PI * 1900 / SR, p = .96; let s = 0, u = 0, y1 = 0, y2 = 0; for (let i = 0; i < 1500; i++) { d.bloque(B, C, 128); for (const x of B) { const y = 2 * p * Math.cos(w) * y1 - p * p * y2 + x - u; u = x; y2 = y1; y1 = y; if (i > 750) s += y * y; } } return Math.sqrt(s); }; return v(0) / v(1); })();
  pr('la wastegate de verdad se escucha', sw > 1.15, 'su zona (1,9 kHz) sube ' + sw.toFixed(2) + ' veces');      // va suave a propósito: acompaña al motor
  pr('a medio pie no abre la wastegate y sopla menos', ts[0].wg < .01 && ts[1].bov > .2 && tf[1].bov > ts[1].bov * 1.4);
  pr('no sopla por mover un poco el pie', tc.every(x => x.bov === 0));
  pr('sopla igual con lecturas lentas del escáner', Math.max(tl[1].bov, tl[2].bov) > .6);
  { const d = new MotorDSP(SR, 'blow'), B = new Float32Array(128), C = new Float32Array(128), oye = (rpm, gas, s) => { let q = 0, n = Math.round(SR * s / 128); for (let i = 0; i < n; i++) { d.objetivo({ rpm, gas, on: true }); d.bloque(B, C, 128); for (const v of B) q += v * v; } return Math.sqrt(q / n / 128); };
    const a = oye(4350, .5, 2), l0 = d.lvO; const b = oye(4600, .5, .4), l1 = d.lvO; oye(4300, .5, .3); const l2 = d.lvO; oye(4100, .5, .3); const l3 = d.lvO; oye(5500, 0, .4);
    pr('golpe VTEC a las 4.500, sin tiritar en el límite', !l0 && l1 && l2 && !l3 && !d.lvO && b > a * 1.15, (b / a).toFixed(1) + ' veces más fuerte'); }
  { const d = new MotorDSP(SR, 'doble'), B = new Float32Array(128), C = new Float32Array(128), va = (rpm, gas, s) => { let q = 0; const n = Math.round(SR * s / 128); for (let i = 0; i < n; i++) { d.objetivo({ rpm, gas, on: true }); d.bloque(B, C, 128); if (i > n / 2) for (const v of B) q += v * v; } return { sc: d.sc, b: d.boost, lv: d.lvO, q }; };
    const a = va(2200, 1, 2), b = va(5000, 1, 3), c = va(2200, 0, 1), e = va(2200, 1, 2), g = va(2200, .25, 2);
    pr('compresor abajo, turbo y VTEC arriba', a.sc > .8 && a.b < .1 && b.sc < .01 && b.b > .9 && b.lv === 1 && e.sc > .8, [a, b].map(x => x.sc.toFixed(2) + '/' + x.b.toFixed(2)).join(' → '));
    // caja recta: fuerza del tono de cada marcha, medida justo en su frecuencia
    const tono = (mar, dien) => { const d = new MotorDSP(SR, 'doble'), X = []; for (let i = 0; i < 700; i++) { d.objetivo({ rpm: 4000, gas: .8, mar, on: true }); d.bloque(B, C, 128); if (i > 350) X.push(...B); } let m = 0; for (let k = -6; k <= 6; k++) { const w = 2 * Math.PI * 4000 / 60 * dien * (1 + k * .002) / SR; let c = 0, s = 0; X.forEach((x, i) => { c += x * Math.cos(w * i); s += x * Math.sin(w * i); }); m = Math.max(m, Math.hypot(c, s) / X.length); } return m; };
    const K = MOTORES.find(x => x.id === 'doble').caja, t2 = [tono(2, K.dien[1]), tono(4, K.dien[1])], t4 = [tono(4, K.dien[3] * 2), tono(2, K.dien[3] * 2)], tn = tono(0, K.dien[1]);
    pr('la caja recta canta distinto en cada marcha y calla en neutro', t2[0] > t2[1] * 2 && t4[0] > t4[1] * 2 && t2[0] > tn * 2, [t2, t4].map(x => (x[0] / x[1]).toFixed(1)).join(' y ') + ' veces; neutro ' + (t2[0] / tn).toFixed(1));
    // el chillido no puede ser un tono perfecto: tiembla, y el aire entra antes que él
    { const q = new MotorDSP(SR, 'doble'), W = []; for (let i = 0; i < 1400; i++) { q.objetivo({ rpm: 2800, gas: 1, on: true }); q.bloque(B, C, 128); if (i > 400) W.push(q.scG[0]); } const m = W.reduce((x, y) => x + y) / W.length, de = Math.sqrt(W.reduce((x, y) => x + (y - m) ** 2, 0) / W.length) / m;
      q.objetivo({ rpm: 2800, gas: 0, on: true }); for (let i = 0; i < 300; i++) q.bloque(B, C, 128); q.objetivo({ rpm: 2800, gas: 1, on: true }); for (let i = 0; i < 17; i++) q.bloque(B, C, 128);
      pr('el compresor tiembla y sopla antes de chillar', de > .15 && de < .5 && q.scA > q.sc * 1.3, 'tiembla ' + de.toFixed(2) + ', a los 50 ms aire ' + q.scA.toFixed(2) + ' y tono ' + q.sc.toFixed(2)); }
    pr('el compresor sigue al pie y se calla al soltar', c.sc < .08 && g.sc > .2 && g.sc < .6 && [a, b, c, e, g].every(x => Number.isFinite(x.q)), 'suelto ' + c.sc.toFixed(2) + ', un cuarto de pie ' + g.sc.toFixed(2)); }
  console.log('\n■ reacciona al manejo');
  { const corre = (id, T) => { const m = MOTORES.find(x => x.id === id), d = new MotorDSP(SR, id), B = new Float32Array(128), C = new Float32Array(128), P = []; const pe = d.popea.bind(d); let t = 0; d.popea = f => { P.push(t); pe(f); };
      const R = T.map(o => { if (o.cambio) d.cambio(o.cambio); const n = Math.round(SR * o.s / 128), e = []; for (let i = 0; i < n; i++) { d.objetivo(Object.assign({ on: true }, o, { rpm: m.idle + o.k * (m.max - m.idle) })); d.bloque(B, C, 128); t += 128 / SR; let q = 0; for (const v of B) q += v * v; e.push(Math.sqrt(q / 128)); } return e; }); return { R, P }; };
    const med = e => e.reduce((a, b) => a + b, 0) / e.length, finito = x => x.R.every(e => e.every(Number.isFinite));
    const a = corre('v8', [{ s: 3, k: .8, gas: 1 }, { s: 3, k: .6, gas: 0 }]), b = corre('v8', [{ s: 3, k: .15, gas: .3 }, { s: 3, k: .12, gas: 0 }]), ts = a.P.filter(t => t > 3), es = ts.slice(1).map((t, i) => t - ts[i]);
    pr('explosiones al soltar de arriba, disparejas; ninguna paseando', ts.length >= 4 && Math.max(...es) > 2.5 * Math.min(...es) && !b.P.length && finito(a), ts.map(t => (t - 3).toFixed(2)).join(' '));
    const c = corre('blow', [{ s: 2, k: .4, gas: .8 }, { s: .5, k: .4, gas: .8, cambio: 1 }].map(o => o)); const n0 = med(c.R[0].slice(-60)); pr('el cambio corta y golpea', Math.min(...c.R[1].slice(3, 16)) < n0 * .6 && Math.max(...c.R[1].slice(16, 60)) > n0 * 1.25, 'golpe ' + (Math.max(...c.R[1].slice(16, 60)) / n0).toFixed(1));
    // vaivén entre ciclos completos del motor (dos vueltas), para que no cuente el golpeteo normal
    const vr = e => { const w = Math.round(120 / (m6.idle + .05 * (m6.max - m6.idle)) * SR / 128), x = []; for (let i = 300; i + w <= e.length; i += w) x.push(med(e.slice(i, i + w))); const m = med(x); return Math.sqrt(med(x.map(v => (v - m) ** 2))) / m; }, m6 = MOTORES.find(x => x.id === 'v6'), f0 = corre('v6', [{ s: 6, k: .05, gas: 0 }]), f1 = corre('v6', [{ s: 6, k: .05, gas: 0, frio: 1 }]), z0 = corre('v6', [{ s: 3, k: .15, gas: .9 }]), z1 = corre('v6', [{ s: 3, k: .15, gas: .9, forz: 1 }]);
    pr('frío y forzado suenan sin romperse', finito(f1) && finito(z1) && vr(f1.R[0]) > vr(f0.R[0]) * 1.2 && med(z1.R[0].slice(-300)) > med(z0.R[0].slice(-300)) * 1.03, 'forzado ' + (med(z1.R[0].slice(-300)) / med(z0.R[0].slice(-300))).toFixed(2) + ', vaivén en frío ' + (vr(f1.R[0]) / vr(f0.R[0])).toFixed(2)); }
  // sincronía: un motor que acelera, suelta y retoma, leído cada 160 ms y con 100 ms de viaje, como el Alto de verdad
  { const P = [[0, 1500, .1], [1, 1500, .1], [1.1, 1500, .9], [3.6, 4300, .95], [3.65, 4280, 0], [5.4, 2500, 0], [5.5, 2500, .5], [7.5, 3500, .5], [7.55, 3500, 0], [9.5, 1800, 0]], real = t => { let j = 0; while (P[j + 2] && P[j + 1][0] < t) j++; const a = P[j], b = P[j + 1], u = Math.min(1, (t - a[0]) / (b[0] - a[0])); return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; };
    const d = new MotorDSP(SR, 'v6'), B = new Float32Array(128), C = new Float32Array(128), X = [], G = []; let sig = 0, col = []; for (let t = 0; t < 9.4; t += 128 / SR) { if (t >= sig) { const [r, g] = real(t); col.push([t + .1, r, g]); sig = t + .16; } while (col.length && col[0][0] <= t) { const s = col.shift(); d.objetivo({ rpm: s[1], gas: s[2], on: true, med: true, edad: .1, dt: .16 }); } d.bloque(B, C, 128); X.push([t, d.rpm]); G.push([t, d.gas]); }
    const er = k => Math.sqrt(X.filter(x => x[0] > 1).reduce((a, [t, r]) => a + (r - real(t - k)[0]) ** 2, 0) / X.length); let be = [1e9]; for (let k = -.05; k < .4; k += .01) if (er(k) < be[0]) be = [er(k), k];
    pr('el sonido sigue al motor con menos atraso que el propio escáner', be[1] <= .17 && er(0) < 200, Math.round(be[1] * 1000) + ' ms, error ' + Math.round(er(0)) + ' rpm');
    const so = Math.max(...X.filter(x => x[0] > 3.65 && x[0] < 5).map(x => x[1])) - 4300, ba = X.filter(x => x[0] > 4 && x[0] < 5.3).every((x, i, a) => !i || x[1] <= a[i - 1][1] + 12); pr('al soltar no sigue subiendo: cae y no vuelve', so < 330 && ba, '+' + Math.round(so) + ' rpm antes de enterarse');
    // el 29-12-2026 cada lectura corregía el tono de golpe y se oía a tirones: el cambio de velocidad del tono no puede dar saltos
    let tir = 0; { let v0 = 0; for (let i = 200; i < X.length; i++) { const v = (X[i][1] - X[i - 1][1]) * SR / 128; if (i > 200) tir = Math.max(tir, Math.abs(v - v0)); v0 = v; } } pr('el tono no va a tirones entre lecturas', tir < 1500, 'mayor salto ' + Math.round(tir));
    // acelerada pareja con lecturas disparejas: el tono tiene que subir parejo, no a saltos
    { const d = new MotorDSP(SR, 'v6'), V = []; let sig = 0, k = 0, r0 = 0, col = []; const z = t => 1500 + 1100 * Math.max(0, t - 1); for (let t = 0; t < 4.8; t += 128 / SR) { if (t >= sig) { col.push([t + .1, z(t) + (k % 2 ? 6 : -6)]); sig = t + [.15, .17, .16, .25, .15, .18][k++ % 6]; } while (col.length && col[0][0] <= t) d.objetivo({ rpm: col.shift()[1], gas: .95, on: true, med: true, edad: .1, dt: .17 }); d.bloque(B, C, 128); if (t > 2) V.push((d.rpm - r0) * SR / 128); r0 = d.rpm; }
      const m = V.reduce((a, b) => a + b) / V.length, te = Math.sqrt(V.reduce((a, v) => a + (v - m) ** 2, 0) / V.length) / m; pr('al acelerar el tono sube parejo', te < .25 && Math.abs(m - 1100) < 80, 'tiembla ' + Math.round(te * 100) + ' %'); }
    d.objetivo({ rpm: 3000, gas: .5, on: true, med: true, edad: .1, dt: .16 }); d.objetivo({ rpm: 3200, gas: .5, on: true, med: true, edad: .1, dt: .16 }); for (let i = 0; i < SR; i += 128) d.bloque(B, C, 128); const fin = d.rpm; for (let i = 0; i < SR; i += 128) d.bloque(B, C, 128); pr('si el escáner se calla, no inventa', Math.abs(d.rpm - fin) < 5);
    const paso = (a, b) => { let q = [0, 0]; for (let k = 0; k < 5; k++) { const d = new MotorDSP(SR, 'v8'); d.s = 900 + k * 7717; const o = g => d.objetivo({ rpm: 3000, gas: g, on: true, med: true, dt: .16 }), e = s => { let z = 0; for (let i = 0; i < s * SR; i += 128) { d.bloque(B, C, 128); for (const v of B) z += v * v; } return z / s; }; o(a); e(1.5); q[0] += e(.5); o(b); e(.02); q[1] += e(.13); } return 10 * Math.log10(q[1] / q[0]); }, chico = paso(.25, .32), todo = paso(0, 1), su = paso(1, 0);
    pr('un poquito de pie se nota, y a fondo mucho más', chico > 1.3 && todo > chico * 3 && su < -5, 'poquito +' + chico.toFixed(1) + ' dB, a fondo +' + todo.toFixed(1) + ', soltar ' + su.toFixed(1)); }
  { const m = MOTORES.find(x => x.id === 'l3v'), d = new MotorDSP(SR, 'l3v'), B = new Float32Array(128), C = new Float32Array(128), mide = (rpm, gas, s = .8) => { d.objetivo({ rpm, gas, on: true, en: .1 }); let e = 0, h = 0, p = 0, k = 0; for (let t = 0; t < s; t += 128 / SR) { d.bloque(B, C, 128); if (t > s * .4) for (const v of B) { e += v * v; h += (v - p) ** 2; p = v; k++; } } return { v: Math.sqrt(e / k), h: Math.sqrt(h / k), lv: d.lv }; };
    const a = mide(3850, 1), b = mide(4150, 1), c = mide(3800, 1), e = mide(3500, 1), f = mide(5000, .1), g = mide(6000, 1);
    pr('VTEC de 3 cilindros: entra a las 4.000 del Alto, sólo pisando', m.idle === 850 && m.max === 6300 && a.lv < .01 && b.lv > .95 && c.lv > .95 && e.lv < .05 && f.lv < .05 && b.v > a.v * 1.12 && b.h > a.h * 1.25 && g.lv > .95, 'al entrar ' + (b.v / a.v).toFixed(2) + ' veces más fuerte y ' + (b.h / a.h).toFixed(2) + ' más filoso'); }
  { const m = MOTORES.find(x => x.id === 'jz'), d = new MotorDSP(SR, 'jz'), B = new Float32Array(128), C = new Float32Array(128), G = [], corre = (s, rpm, gas) => { for (let t = 0; t < s; t += 128 / SR) { d.objetivo({ rpm, gas, on: true, en: .02 }); const i = d.tuI; d.bloque(B, C, 128); if (d.tuI > i) G.push(t); } }; corre(2.5, 5500, 1); const antes = G.length; corre(1.6, 4500, 0); const n = G.length, sep = G.slice(1).map((v, i) => v - G[i]); corre(1.5, 5500, 1); corre(.1, 5400, 0); const q0 = G.length; corre(1, 5500, 1);
    const ms = sep.map(v => v * 1000), raro = Math.max(...ms.map((v, i) => i ? Math.abs(v - ms[i - 1]) : 0));
    pr('el tipo 1JZ hace sututú al soltar: soplidos parejos, unos 12 por segundo a fondo', antes === 0 && n >= 16 && G[0] < .1 && ms.every(v => v > 58 && v < 100) && raro < 13, n + ' soplidos, cada ' + Math.round(ms[0]) + ' → ' + Math.round(ms[ms.length - 1]) + ' ms');
    const pie = g => { const d = new MotorDSP(SR, 'jz'), G = []; for (let t = 0; t < 5.5; t += 128 / SR) { d.objetivo({ rpm: 5000, gas: t < 2.5 ? g : 0, on: true }); const i = d.tuI; d.bloque(B, C, 128); if (d.tuI > i && t > 2.5) G.push(t); } return { n: G.length, ms: (G[G.length - 1] - G[0]) / (G.length - 1) * 1000 }; }, po = pie(.35), me = pie(.65), fo = pie(1);
    pr('con poco pie el sututú va más rápido y corto; a fondo, más lento y separado', po.ms < me.ms - 4 && me.ms < fo.ms - 4 && po.n < me.n && me.n < fo.n, [po, me, fo].map(x => x.n + ' cada ' + Math.round(x.ms) + ' ms').join(', '));
    pr('y se calla al volver a pisar', G.length <= q0 + 1);
    const x = oir(m, 5500, 1, 2.4), f = 5500 / 120, tres = fuerza(x, f * 6); pr('y suena a 6 en línea: una nota limpia, sin retumbo de 3 cilindros', fuerza(x, f * 3) < tres * .12 && fuerza(x, f) < tres * .12 && fuerza(x, f * 12) > tres * .12, 'retumbo ' + (20 * Math.log10(fuerza(x, f * 3) / tres)).toFixed(0) + ' dB'); }
  { const m = MOTORES.find(x => x.id === 'rot'), ral = k => { const d = new MotorDSP(SR, 'rot'), B = new Float32Array(128), C = new Float32Array(128), E = []; d.objetivo({ rpm: m.idle + k * (m.max - m.idle), gas: k ? .6 : 0, on: true }); for (let i = 0; i < SR * 4 / 128; i++) { d.bloque(B, C, 128); if (i > SR / 128) E.push(Math.sqrt(B.reduce((a, v) => a + v * v, 0) / 128)); } const F = E.map((_, i) => E.slice(Math.max(0, i - 4), i + 5).reduce((a, b) => a + b) / 9), me = F.reduce((a, b) => a + b) / F.length; return Math.sqrt(F.reduce((a, v) => a + (v - me) ** 2, 0) / F.length) / me; }, r0 = ral(0), r1 = ral(.6);
    pr('el rotativo hace brap-brap en ralentí y arriba zumba parejo', r0 > .22 && r1 < r0 * .5, 'vaivén ' + r0.toFixed(2) + ' abajo, ' + r1.toFixed(2) + ' arriba'); }
  const ca = tramos('camion', .8, [[1, 1, 1], [.15, 0, 0], [.4, 0, 0], [1, 0, 0]]), cr = tramos('camion', 0, [[1, 0, 0]]); pr('el camión frena con el motor al soltar', ca.d.jk > .8 && ca[3] > cr[0] * 1.8 && cr.d.jk < .01, (ca[3] / cr[0]).toFixed(1) + ' veces el ralentí');
  // la falla del 26-12-2026: al soltar largo el acelerador quedaba en -1e-17, el cálculo daba NaN y el sonido moría
  let muertos = 0; for (let k = 0; k < 60; k++) { const d = new MotorDSP(22050, k % 2 ? 'v8' : 'l6t'), B = new Float32Array(128), C = new Float32Array(128); let q = 0;
    for (const [g, en, seg] of [[0, 0, .2], [.13 + k * .0137, .23 + k * .001, .5], [0, .23 + k * .001, 2.5], [.6, .2, .6]]) { d.objetivo({ rpm: 3000, gas: g, on: true, en }); for (let i = 0; i < seg * 22050; i += 128) { q = 0; d.bloque(B, C, 128); for (const v of B) q += Math.abs(v); } } if (!(q > 1) || d.revivio) muertos++; }
  pr('no se corta después de soltar largo', !muertos, muertos + ' de 60');
  const rv = new MotorDSP(22050, 'v8'), rb = new Float32Array(128), rc = new Float32Array(128); rv.objetivo({ rpm: 3000, gas: .5, on: true }); rv.boost = NaN; rv.gas = NaN; rv.nivel = NaN; let rq = 0; for (let i = 0; i < 120; i++) { rq = 0; rv.bloque(rb, rc, 128); for (const v of rb) rq += Math.abs(v); } pr('si algo se rompe, revive solo', rq > 1);
  const srv = http.createServer((q, r) => { const f = path.join(__dirname, '..', decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css' }[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 393, height: 851 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto('http://127.0.0.1:' + srv.address().port + '/index.html'); await pg.waitForFunction(() => typeof snPintar === 'function');
  await pg.evaluate(() => { irA('sonidos'); const o = snArmar; window.nivel = () => { if (!SN.an) { SN.an = audioCtx.createAnalyser(); SN.an.fftSize = 8192; } SN.gan.connect(SN.an); const d = new Float32Array(8192); SN.an.getFloatTimeDomainData(d); return Math.sqrt(d.reduce((a, v) => a + v * v, 0) / 8192); }; });
  const E = ms => pg.waitForTimeout(ms);
  console.log('\n■ probar sin el auto');
  if (cap) await pg.screenshot({ path: cap + '/son-0.png' });
  await pg.tap('#snModo [data-k=probar]'); await pg.tap('#snOn'); await E(700); await pg.evaluate(() => nivel()); await E(400);
  const q = await pg.evaluate(() => ({ t: SN.tipo, n: nivel(), rpm: SN.rpm, idle: snM().idle }));
  pr('suena en ralentí, en su propio hilo', q.t === 'hilo' && q.n > .01 && Math.abs(q.rpm - q.idle) < 30, 'nivel ' + q.n.toFixed(3));
  await pg.evaluate(() => $('snPedal').dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1 }))); await E(1500);
  if (cap) await pg.screenshot({ path: cap + '/son-1.png' });
  const f = await pg.evaluate(() => ({ n: nivel(), rpm: SN.rpm, max: snM().max, c: SN.corta })); pr('el pedal lo lleva al corte', f.rpm === f.max && f.c && f.n > q.n * 1.3, Math.round(f.rpm) + ' rpm');
  await pg.evaluate(() => $('snPedal').dispatchEvent(new PointerEvent('pointerup', { pointerId: 1 }))); await E(1200);
  pr('al soltar cae', (await pg.evaluate(() => SN.rpm)) < f.max * .6);
  await pg.tap('#snPasada'); await E(1700); const g = await pg.evaluate(() => SN.sim.pas && SN.sim.pas.g); pr('la pasada pone los cambios', g === 1, 'va en ' + (g + 1) + 'ª');
  await pg.evaluate(() => snElegir('l5t')); await E(300); pr('cambia de motor sin apagarse', await pg.evaluate(() => SN.on && nivel() > .01 && $('snNom').textContent === '5 en línea turbo'));
  await pg.evaluate(() => snBajar(1500)); await E(700); const ba = await pg.evaluate(() => SN.gan.gain.value); pr('baja cuando la app habla', ba < .15, ba.toFixed(2));

  console.log('\n■ con el auto (lecturas del escáner)');
  const r = await pg.evaluate(async () => {
    const z = ms => new Promise(r => setTimeout(r, ms)), lee = (rpm, map, pw) => { const d = new Uint8Array(100); d[35] = rpm * 4 >> 8; d[36] = rpm * 4 & 255; d[41] = map; d[44] = 100; d[42] = 128; d[23] = pw * 1000 >> 8; d[24] = pw * 1000 & 255; d[45] = 60; procesar(d); };
    document.querySelector('#snModo [data-k=auto]').click(); await z(200); const sin = SN.rpm; conectado = true; const o = { sin };
    for (let i = 0; i < 6; i++) { lee(850, 34, 2.3); await z(120); } o.ral = [SN.rpm, SN.gas, nivel()];
    for (let i = 0; i < 10; i++) { lee(2000 + i * 400, 97, 7); await z(120); } o.fondo = [SN.rpm, SN.gas, nivel()];
    lee(5000, 22, 0); o.suelta = SN.gas; await z(100); lee(5000, 60, 0.0); o.corte = SN.gas;
    lee(200, 95, 3); o.arr = SN.rpm; await z(100); lee(0, 100, 0); o.det = SN.rpm;
    lee(3000, 60, 4); irA('inicio'); await z(150); o.sigue = SN.on && SN.rpm > 0; irA('sonidos'); lee(3000, 60, 4); return o; });
  if (cap) await pg.screenshot({ path: cap + '/son-2.png', fullPage: true });
  pr('sin escáner queda callado', r.sin === 0);
  pr('ralentí del Alto = ralentí del motor', Math.abs(r.ral[0] - 850) < 60 && r.ral[1] < .05 && r.ral[2] > .01, Math.round(r.ral[0]) + ' rpm, nivel ' + r.ral[2].toFixed(3));
  pr('a fondo sube y se pone bravo', r.fondo[0] > 6500 && r.fondo[1] > .95 && r.fondo[2] > r.ral[2] * 1.3, Math.round(r.fondo[0]) + ' rpm');
  pr('al soltar se nota al tiro', r.suelta === 0 && r.corte === 0);
  pr('se oye la partida y calla al apagar', r.arr === 260 && r.det === 0);
  pr('sigue sonando en las otras pantallas', r.sigue);
  const dg = await pg.evaluate(async () => { const z = ms => new Promise(r => setTimeout(r, ms)); $('sdCaja').open = true; await z(200); const lee = (rpm, map, pw) => { const d = new Uint8Array(100); d[35] = rpm * 4 >> 8; d[36] = rpm * 4 & 255; d[41] = map; d[44] = 100; d[42] = 128; d[23] = pw * 1000 >> 8; d[24] = pw * 1000 & 255; procesar(d); };
    for (let i = 0; i < 16; i++) { lee(2400, 60, 4); await z(110); } const o = Object.fromEntries([...document.querySelectorAll('#sdDatos div')].map(e => [e.querySelector('small').textContent, e.querySelector('b').textContent])); o.pix = $('sdGraf').getContext('2d').getImageData(0, 0, $('sdGraf').width, $('sdGraf').height).data.some(v => v); return o; });
  pr('el diagnóstico muestra motor y sonido a la vez', dg.pix && dg['Rpm recibidas'] === '2400' && Math.abs(+dg['Rpm que suenan'] - 2400) < 40 && Math.abs(parseInt(dg['Pie']) - parseInt(dg['Pie que suena'])) <= 2 && /sonando/.test(dg.Audio) && /ms/.test(dg['Atraso estimado']), JSON.stringify(dg));
  if (cap) await pg.locator('#sdCaja').screenshot({ path: cap + '/son-diag.png' }); await pg.evaluate(() => { $('sdCaja').open = false; });
  await E(5200); pr('si se corta el escáner, calla', (await pg.evaluate(() => SN.rpm)) === 0);
  await pg.tap('#snOn'); await E(700); pr('se apaga', await pg.evaluate(() => !SN.on && !SN.nodo));
  await pg.evaluate(() => { conectado = false; }); await pg.tap('#snLista [data-id=f1]'); await E(400); pr('vuelve a encender al tocar un motor', await pg.evaluate(() => SN.on && !!SN.nodo && SN.id === 'f1'));
  const cam = await pg.evaluate(async () => { const z = ms => new Promise(r => setTimeout(r, ms)); let n = 0; const o = snAire; snElegir('camion'); $('snModo').querySelector('[data-k=probar]').click(); snAire = v => { n++; o(v); }; $('snPasada').click(); let g = 0, fr = 0; const t = performance.now(); while (SN.sim.pas && performance.now() - t < 25000) { g = Math.max(g, SN.sim.pas.g); fr = fr || SN.sim.pas.f === 'frena'; await z(60); } snAire = o; return { n, g, fr, fin: !SN.sim.pas }; });
  pr('la pasada del camión: 6 marchas, aire y freno de motor', cam.fin && cam.g === 5 && cam.fr && cam.n === 8, JSON.stringify(cam));
  const vig = await pg.evaluate(async () => { const z = ms => new Promise(r => setTimeout(r, ms)), o = {}; if (SN.modo !== 'probar') $('snModo').querySelector('[data-k=probar]').click(); await audioCtx.suspend(); await z(2200); o.dormido = audioCtx.state;
    const n0 = SN.nodo; n0.port.postMessage({ fin: true }); n0.port.onmessage = null; SN.lat = -1e9; await z(2600); o.nuevo = SN.nodo !== n0 && !!SN.nodo; nivel(); await z(900); o.nivel = nivel(); return o; });
  pr('si el teléfono duerme el audio, vuelve', vig.dormido === 'running'); pr('si el hilo de audio muere, se rearma', vig.nuevo && vig.nivel > .005, 'nivel ' + vig.nivel.toFixed(3));
  const col = await pg.evaluate(async () => { const z = ms => new Promise(r => setTimeout(r, ms)), v = audioCtx, s0 = snSalida(); localStorage.removeItem('sa_snCol'); await snColchon(); SN.an = null; await z(1500); nivel(); await z(500); const o = { otro: audioCtx !== v, on: SN.on, n: nivel(), g: leerAj('snCol'), s0, s1: snSalida() }; localStorage.removeItem('sa_snCol'); return o; });
  pr('si se traba, agranda el colchón y sigue sonando', col.otro && col.on && col.n > .005 && col.g === '1' && col.s1 > col.s0, Math.round(col.s0 * 1000) + ' → ' + Math.round(col.s1 * 1000) + ' ms');
  pr('sin errores en la página', !errs.length, errs[0]);
  await b.close(); srv.close(); console.log('\n' + ok + ' pasan, ' + mal + ' fallan'); process.exit(mal ? 1 : 0);
})();
