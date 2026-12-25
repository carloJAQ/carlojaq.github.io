// Sonido del Alto, calculado en el teléfono (no usa grabaciones).
// El F8D tiene tres cilindros: una explosión cada 240° de cigüeñal, tres por ciclo de dos vueltas.
// Se arman ciclos completos a varias vueltas, con el pie y sin el pie, y se mezclan según lo que haga el motor.
window.armarSonido = function (ac, salida) {
  const sr = ac.sampleRate, azar = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647 * 2 - 1; })();
  const VUELTAS = [800, 1100, 1500, 2050, 2800, 3800, 5000, 6500], CIL = [1, .7, 1.22], LARGO = [1, 1.3, .82];
  const ciclo = (rpm, carga) => {
    const T = 120 / rpm, n = Math.max(6, Math.round(.9 / T)), N = Math.round(n * T * sr), x = new Float32Array(N), adm = new Float32Array(N), y = new Float32Array(N), paso = N / (3 * n);
    const cae = sr * Math.min(.0042, T * .085), sube = sr * .00035, suelto = rpm < 1200 ? .1 : .045;
    for (let i = 0; i < 3 * n; i++) { const t0 = Math.round((i + azar() * .012) * paso), a = CIL[i % 3] * (1 + azar() * suelto) * (carga ? 1 : .55);
      for (let k = 0, L = Math.min(N, Math.round(paso * 1.6)); k < L; k++) { const e = (1 - Math.exp(-k / sube)) * Math.exp(-k / (cae * LARGO[i % 3])), j = (t0 + k + N) % N; x[j] += a * (e * (1 + azar() * (carga ? .5 : .3)) - .3 * Math.exp(-Math.pow((k - paso * .5) / (paso * .2), 2))); }
      // aspiración: ruido de aire entre explosión y explosión
      for (let k = 0; k < paso; k++) adm[(t0 + k + N) % N] += azar() * Math.pow(Math.sin(Math.PI * k / paso), 2) * (carga ? .3 : .07);
      for (const f of [.2, .7]) { const v0 = t0 + Math.round(paso * f), L = Math.round(sr * .0016); for (let k = 0; k < L; k++) adm[(v0 + k + N) % N] += azar() * (1 - k / L) * .16; } }   // válvulas
    // tubo de escape (largo y corto) con sus rebotes; dos pasadas para que el final calce con el principio
    const d1 = Math.round(sr / 176), d2 = Math.round(sr / 430), a1 = new Float32Array(d1), a2 = new Float32Array(d2); let l1 = 0, l2 = 0, l3 = 0, l4 = 0, hp = 0, b1 = 0, b2 = 0, c1 = 0, c2 = 0, i1 = 0, i2 = 0;
    const corte = 1 - Math.exp(-2 * Math.PI * (carga ? 1500 + rpm * .28 : 1450 + rpm * .16) / sr), res = (f, q) => { const w = 2 * Math.PI * f / sr, r = 1 - w / (2 * q); return [2 * r * Math.cos(w), -r * r, 1 - r]; }, R = res(330, 2.2), P = res(1050, 1.6);
    for (let v = 0; v < 2; v++) for (let i = 0; i < N; i++) {
      l1 += (a1[i1] - l1) * .32; let s = x[i] - l1 * .6; a1[i1] = s; i1 = (i1 + 1) % d1; l2 += (a2[i2] - l2) * .45; s -= l2 * .38; a2[i2] = s; i2 = (i2 + 1) % d2;
      const e = s + adm[i], r = R[0] * b1 + R[1] * b2 + R[2] * e; b2 = b1; b1 = r; const p = P[0] * c1 + P[1] * c2 + P[2] * e; c2 = c1; c1 = p;
      l3 += (s * .7 + r * 1.5 - l3) * corte; l4 += (l3 - l4) * Math.min(1, corte * 1.6); const o = l4 + p * (carga ? 1.5 : 1.3) + adm[i] * .06; hp += (o - hp) * .006; y[i] = Math.tanh((o - hp) * (carga ? 1.5 : .9)); }
    let m = 0; for (const q of y) m += q * q; m = (carga ? .2 : .15) / Math.sqrt(m / N); const b = ac.createBuffer(1, N, sr), d = b.getChannelData(0); for (let i = 0; i < N; i++) d[i] = y[i] * m; return b; };

  const gan = (v, a) => { const g = ac.createGain(); g.gain.value = v; g.connect(a); return g; }, filtro = (t, f, q, a) => { const o = ac.createBiquadFilter(); o.type = t; o.frequency.value = f; o.Q.value = q; o.connect(a); return o; };
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.connect(salida || ac.destination); const todo = gan(.95, comp);
  const cab = filtro('lowpass', 9000, .5, todo), gC = gan(1, cab), gM = gan(0, gC), voz = [0, 1].map(c => VUELTAS.map(r => { const s = ac.createBufferSource(), g = gan(0, gM); s.buffer = ciclo(r, c); s.loop = true; s.connect(g); s.start(); return { s, g, r }; }));
  const ruido = ac.createBuffer(1, sr * 2, sr), grava = ac.createBuffer(1, sr * 2, sr); { const d = ruido.getChannelData(0), g = grava.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = azar(); for (let k = 0; k < 900; k++) { const p = Math.floor((azar() + 1) / 2 * g.length), a = Math.pow((azar() + 1) / 2, 2), L = 60 + (azar() + 1) * 170; for (let i = 0; i < L; i++) g[(p + i) % g.length] += azar() * a * Math.exp(-i / L * 4); } }
  const capa = (buf, tipo, f, q, a = cab) => { const s = ac.createBufferSource(), g = gan(0, a), k = filtro(tipo, f, q, g); s.buffer = buf; s.loop = true; s.connect(k); s.start(0, (azar() + 1) * .9); return { g: g.gain, f: k.frequency, r: s.playbackRate }; };
  const viento = capa(ruido, 'bandpass', 420, .6), rueda = capa(ruido, 'lowpass', 380, .4), piedra = capa(grava, 'highpass', 500, .3), agua = capa(ruido, 'highpass', 2600, .3, todo), chi = [760, 1130, 1690].map(f => capa(ruido, 'bandpass', f, 26));
  const pan = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); pan.connect(cab); const otro = capa(ruido, 'bandpass', 480, .7, pan), otroM = ac.createOscillator(), gO = gan(0, pan); otroM.type = 'sawtooth'; otroM.frequency.value = 62; otroM.connect(filtro('lowpass', 420, .5, gO)); otroM.start();
  const boc = gan(0, filtro('lowpass', 2600, .8, todo)); for (const f of [418, 497]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(boc); o.start(); }
  const ir = (p, v, t, c) => p.setTargetAtTime(v, t, c); let parte = -9, bate = 0, prox = 0, cortando = false;
  const soplo = (t, dur, tipo, f, q, v, rate = 1) => { const s = ac.createBufferSource(), g = ac.createGain(), k = filtro(tipo, f, q, g); g.connect(todo); s.buffer = ruido; s.playbackRate.value = rate; s.connect(k); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.start(t, (azar() + 1) * .9, dur + .05); };
  const tono = (t, dur, tipo, a, b, v) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = tipo; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + dur); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g).connect(todo); o.start(t); o.stop(t + dur + .02); };
  return {
    // e: rpm, gas, corta (limitador), v (m/s), on, dentro, pav, ripio, lluvia, der (0 a 1 cuánto patina), otro {d, lado, v}
    pon(e, t = ac.currentTime) {
      const on = e.on && t > parte + .62, dt = .035; bate += (azar() - bate) * .2; const rpm = Math.max(650, e.rpm + bate * (e.rpm < 1200 ? 55 : 12));
      let i = 0; while (i < VUELTAS.length - 2 && rpm > VUELTAS[i + 1]) i++; const u = Math.max(0, Math.min(1, Math.log(rpm / VUELTAS[i]) / Math.log(VUELTAS[i + 1] / VUELTAS[i]))), w = u * u * (3 - 2 * u), carga = Math.min(1, e.gas * 1.35);
      voz.forEach((l, c) => { const kc = Math.sin((c ? carga : 1 - carga) * Math.PI / 2); l.forEach((o, k) => { const kv = k === i ? Math.cos(w * Math.PI / 2) : k === i + 1 ? Math.sin(w * Math.PI / 2) : 0; ir(o.g.gain, kv * kc, t, dt); if (kv) ir(o.s.playbackRate, rpm / o.r, t, .02); }); });
      ir(gM.gain, on ? .62 + .55 * e.gas + rpm / 16000 : 0, t, .05);
      // limitador: la inyección corta y vuelve nueve veces por segundo (ta ta ta ta), marcado con el reloj del audio
      if (on && e.corta) { if (!cortando) { cortando = true; prox = t; } if (prox < t - .1) prox = t; while (prox < t + .12) { ir(gC.gain, .05, prox, .005); ir(gC.gain, 1.12, prox + .058, .003); soplo(prox + .058, .045, 'bandpass', 1250 + azar() * 200, 1.1, .75); tono(prox + .058, .05, 'triangle', 210, 95, .35); prox += .11; } }
      else if (cortando) { cortando = false; gC.gain.cancelScheduledValues(t); ir(gC.gain, 1, t, .01); } ir(cab.frequency, e.dentro ? 1500 : 9000, t, .08);
      const v = Math.abs(e.v), s = e.on ? 1 : 0; ir(viento.g, s * Math.min(.34, v * v * .00026), t, .15); ir(viento.f, 300 + v * 17, t, .15); ir(rueda.g, s * Math.min(.3, v * (e.pav && !e.ripio ? .011 : .017)), t, .1); ir(rueda.f, 220 + v * 16, t, .1); ir(piedra.g, s * (e.ripio || !e.pav ? Math.min(.75, v * .07) : 0), t, .06); ir(piedra.r, .6 + v * .05, t, .1);
      ir(agua.g, s * (e.lluvia ? .05 + Math.min(.06, v * .004) : 0), t, .3); const d = s * (e.pav && !e.ripio && !e.lluvia ? e.der : e.der * .15), k = 1 + Math.min(.16, v * .008); chi.forEach((c, j) => { ir(c.g, d * [1.5, 1.9, .8][j], t, d ? .04 : .07); ir(c.f, [760, 1130, 1690][j] * k * (1 + azar() * .012), t, .03); });
      const o = e.otro, g = s && o ? Math.min(1, 9 / (o.d * o.d)) : 0; ir(otro.g, g * Math.min(.5, o ? o.v * .03 : 0), t, .06); ir(gO.gain, g * .16, t, .08); if (o && pan.pan) ir(pan.pan, Math.max(-.9, Math.min(.9, o.lado)), t, .06); },
    // motor de partida y arranque
    partir(t = ac.currentTime) { parte = t; for (let k = 0; k < 5; k++) { soplo(t + k * .115, .1, 'bandpass', 700 + k * 30, 1.2, .4); tono(t + k * .115, .11, 'sawtooth', 145 + k * 6, 96, .13); } soplo(t + .6, .25, 'lowpass', 900, .6, .4); },
    cambio(t = ac.currentTime) { soplo(t, .035, 'bandpass', 1900, 2, .3); tono(t + .05, .07, 'triangle', 190, 90, .2); soplo(t + .07, .05, 'bandpass', 900, 2, .28); },
    golpe(f, t = ac.currentTime) { tono(t, .28, 'triangle', 135, 36, .7 * f); soplo(t, .22, 'lowpass', 1500, .5, .8 * f); for (const h of [523, 871, 1460]) tono(t, .16 + azar() * .05, 'square', h, h * .82, .05 * f); if (f > .5) for (let k = 0; k < 6; k++) soplo(t + .08 + k * .05, .07, 'bandpass', 3800 + azar() * 1500, 7, .3 * f); },
    bocina(si, t = ac.currentTime) { ir(boc.gain, si ? .17 : 0, t, .012); },
    listo(t = ac.currentTime) { tono(t, .5, 'triangle', 660, 660, .2); tono(t + .14, .6, 'triangle', 990, 990, .2); }
  };
};
