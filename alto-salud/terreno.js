// El mapa de Viajes con suelo de verdad: pasto, ripio, asfalto, agua, bosques y sombras según el sol.
// Las calles, casas, ríos y bosques son del mapa; las texturas y cada árbol los inventa la app.
(() => {
  'use strict';
  const X = window.terreno = { fecha: null, sin: false }, RAD = Math.PI / 180, lim = (x, a, b) => Math.max(a, Math.min(b, x));
  const azar = (a, b, c) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const px = m => ['interpolate', ['exponential', 2], ['zoom'], 13, m * 2 ** 13 / 59700, 21, m * 2 ** 21 / 59700];      // metros → pixeles, a la latitud de Chile
  // dónde está el sol: [altura, rumbo] en grados
  X.sol = (la, lo, f) => {
    const d = (+(f || new Date()) / 864e5) - 10957.5, g = (357.529 + .98560028 * d) * RAD, q = 280.459 + .98564736 * d, L = (q + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * RAD, e = 23.439 * RAD;
    const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), de = Math.asin(Math.sin(e) * Math.sin(L)), H = ((18.697374558 + 24.06570982441908 * d) * 15 + lo) * RAD - ra, a = la * RAD;
    return [Math.asin(Math.sin(a) * Math.sin(de) + Math.cos(a) * Math.cos(de) * Math.cos(H)) / RAD, (Math.atan2(-Math.sin(H), Math.tan(de) * Math.cos(a) - Math.sin(a) * Math.cos(H)) / RAD + 360) % 360];
  };
  X.esNoche = (la, lo) => X.sol(la, lo, X.fecha)[0] < -5;
  let luz = { no: false, tarde: 0, el: 45, az: 0, gris: 0, moj: 0, nie: 0, t: [1, 1, 1] };
  function mirarSol(v) {
    const p = (typeof ngPos === 'function' && ngPos()) || { la: -40.33, lo: -72.95 }, [el, az] = X.sol(p.la, p.lo, X.fecha), no = v === 'noche', c = X.clima || 'despejado', moj = c === 'lluvia' ? 1 : c === 'llovizna' ? .6 : 0, gris = moj ? 1 : c === 'despejado' ? 0 : .75, tarde = no || gris || el < -2 ? 0 : lim((16 - el) / 14, 0, 1);
    const g = moj ? [.74, .8, .86] : gris ? [.88, .92, .96] : [1, 1, 1]; luz = { no, tarde, gris, moj, nie: c === 'nieve' ? .62 : 0, el: el < 3 ? (tarde ? 9 : 40) : Math.max(9, el), az: el < -2 ? 320 : az, t: (no ? [.27, .32, .44] : [1, 1 - .13 * tarde, 1 - .36 * tarde]).map((x, i) => x * g[i]) };
  }
  const tin = c => c.map((x, i) => lim((x + (238 - x) * luz.nie) * luz.t[i], 0, 255)), css = c => 'rgb(' + tin(c).map(Math.round).join(',') + ')';

  // ---------------- texturas que calzan por los bordes ----------------
  function ruido(n, s) {      // ruido suave de n×n celdas, cerrado sobre sí mismo
    const v = (i, j) => azar(((i % n) + n) % n, ((j % n) + n) % n, s), k = t => t * t * (3 - 2 * t);
    return (x, y) => { x *= n; y *= n; const i = Math.floor(x), j = Math.floor(y), a = k(x - i), b = k(y - j); return (v(i, j) * (1 - a) + v(i + 1, j) * a) * (1 - b) + (v(i, j + 1) * (1 - a) + v(i + 1, j + 1) * a) * b; };
  }
  function pinta(w, h, f) { const d = new Uint8ClampedArray(w * h * 4); for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k += 4) { const c = tin(f(x / w, y / h, x, y)); d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255; } return new ImageData(d, w, h); }
  // Relieve: de una altura con ruido sale la inclinación de cada punto (el "normal map") y de ella cuánta luz le llega del sol
  const fbm = (n, s) => { const a = ruido(n, s), b = ruido(n * 3 - 1, s + 1), c = ruido(n * 8 + 3, s + 2), d = ruido(n * 20 + 1, s + 3); return (u, v) => a(u, v) + b(u, v) * .42 + c(u, v) * .2 + d(u, v) * .09; };
  function relieve(im, alt, f, brillo) {
    const w = im.width, h = im.height, d = im.data, H = new Float32Array(w * h), a = luz.az * RAD, e = Math.max(22, Math.min(55, luz.el)) * RAD, lx = Math.sin(a) * Math.cos(e), ly = -Math.cos(a) * Math.cos(e), lz = Math.sin(e), su = 1 - .55 * luz.gris; f *= 9;
    for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k++) H[k] = alt(x / w, y / h, x, y);
    for (let y = 0, k = 0; y < h; y++) { const y0 = ((y + h - 1) % h) * w, y1 = ((y + 1) % h) * w; for (let x = 0; x < w; x++, k++) {
      const nx = -(H[y * w + (x + 1) % w] - H[y * w + (x + w - 1) % w]) * f, ny = -(H[y1 + x] - H[y0 + x]) * f, q = 1 / Math.sqrt(nx * nx + ny * ny + 1), l = lim((nx * lx + ny * ly + lz) * q / lz, .35, 1.75), m = 1 + (l - 1) * su, j = k * 4;
      const b = brillo ? Math.pow(Math.max(0, (nx * lx + ny * ly + lz + 1) * q / Math.sqrt(2 + 2 * lz)), 60) * brillo * (luz.no ? 40 : 150) * su : 0; d[j] = d[j] * m + b; d[j + 1] = d[j + 1] * m + b; d[j + 2] = d[j + 2] * m + b; } }
    return im;
  }
  // charcos: con lluvia los hoyos se llenan y reflejan el cielo
  const charco = (c, hoyo, f) => { if (!luz.moj) return c; const k = lim((hoyo - f) * 9, 0, 1) * luz.moj; return mez(c.map(z => z * (1 - .34 * luz.moj)), [150, 164, 176], k * .8); };
  const lienzo = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); f(x, w, h); return x; };
  const mez = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
  function piedras(nx, ny, s) {      // piedritas: distancia a la más cercana, con su luz
    return (u, v) => { const x = u * nx, y = v * ny, i = Math.floor(x), j = Math.floor(y); let m = 9, m2 = 9, q = 0, lx = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const I = (i + a + nx) % nx, J = (j + b + ny) % ny, dx = i + a + azar(I, J, s) - x, dy = j + b + azar(I, J, s + 1) - y, d = dx * dx + dy * dy; if (d < m) { m2 = m; m = d; q = azar(I, J, s + 2); lx = dx + dy; } else if (d < m2) m2 = d; } return [Math.min(1, (Math.sqrt(m2) - Math.sqrt(m)) * 3), q, lx]; };
  }
  function pastoTx(a, b, c, s, largo, alto) {      // hojitas pintadas una a una sobre manchas suaves
    const n1 = ruido(4, s), n2 = ruido(11, s + 1), N = 512, x = lienzo(N, N, c0 => c0.putImageData(pinta(N, N, (u, v) => mez(mez(a, b, n1(u, v)), c, n2(u, v) * .45)), 0, 0));
    for (let i = 0; i < 7000; i++) { const p = azar(i, 1, s) * N, q = azar(i, 2, s) * N, k = azar(i, 3, s), l = largo * (.5 + azar(i, 4, s)), g = (azar(i, 5, s) - .5) * l; x.strokeStyle = css(mez(k > .5 ? b : a, k > .5 ? [235, 225, 150] : [20, 34, 12], .1 + .34 * azar(i, 6, s))); x.lineWidth = 1.2; for (const ox of [0, p < l ? N : p > N - l ? -N : 0]) for (const oy of [0, q < l ? N : 0]) { x.beginPath(); x.moveTo(p + ox, q + oy); x.lineTo(p + ox + g, q + oy - l); x.stroke(); if (!ox && !oy) continue; } }
    return relieve(x.getImageData(0, 0, N, N), fbm(5, s + 7), alto);
  }
  const TX = {
    'pz-pasto': () => pastoTx([92, 116, 52], [142, 148, 72], [112, 104, 60], 3, 9, .7),
    'pz-prado': () => pastoTx([100, 134, 62], [136, 160, 82], [118, 140, 70], 23, 6, .5),
    'pz-bosque': () => pastoTx([44, 62, 30], [78, 84, 42], [86, 66, 38], 13, 7, 1.7),
    'pz-campo': () => { const n = ruido(5, 41), f = ruido(60, 43), S = (u, v) => .5 + .5 * Math.sin((v + .012 * Math.sin(u * 12.566)) * Math.PI * 48); return relieve(pinta(512, 512, (u, v) => mez(mez([150, 138, 72], [196, 172, 96], n(u, v)), [98, 104, 48], S(u, v) * .4 + f(u, v) * .2)), (u, v) => S(u, v) * .35 + f(u, v) * .2 + n(u, v), .8); },
    'pz-cancha': () => { const n = fbm(5, 45); return relieve(pinta(512, 256, (u, v) => { const o = Math.min(v, 1 - v), k = Math.floor(v * 8) % 2; return o < .035 && (u * 8) % 1 < .3 ? [238, 236, 226] : mez(mez([128, 146, 70], [150, 164, 88], k), [168, 154, 104], lim(n(u, v) - .75, 0, 1) * .8 + .35 * Math.exp(-(((v - .5) / .16) ** 2))); }), n, .5); },
    'pz-barrio': () => { const n = ruido(6, 51), f = ruido(90, 53); return relieve(pinta(512, 512, (u, v) => { const g = lim(n(u, v) * 2.4 - .7, 0, 1); return charco(mez([170, 160, 134], [128, 142, 82], g).map(c => c * (.9 + f(u, v) * .2)), 1 - n(u, v), .72); }), fbm(7, 55), .45); },
    'pz-agua': () => { const n = ruido(5, 61), o = fbm(9, 63); return relieve(pinta(512, 512, (u, v) => mez([34, 78, 98], luz.gris ? [104, 124, 134] : [76, 128, 150], n(u, v) * .75 + .15)), o, .8, 1); },
    'pz-ripio': () => { const p = piedras(64, 32, 71), n = ruido(8, 73), q0 = new Float32Array(512 * 256); return relieve(pinta(512, 256, (u, v, x, y) => { const [b, q] = p(u, v), hu = Math.exp(-(((v - .3) / .09) ** 2)) + Math.exp(-(((v - .7) / .09) ** 2)), c = mez(mez([150, 126, 92], [204, 184, 150], q), [104, 82, 56], (1 - b) * .6); q0[y * 512 + x] = b * .3 * (1 - hu * .6) - hu * .5 + n(u, v) * .5; return charco(mez(c, [182, 158, 118], hu * .6).map(z => z * (.86 + n(u, v) * .24)), hu * .5 + (1 - n(u, v)) * .5, .62); }), (u, v, x, y) => q0[y * 512 + x], .55); },
    'pz-asfalto': () => { const n = ruido(7, 81), f = ruido(128, 83), h = ruido(5, 85); return relieve(pinta(512, 256, (u, v) => { const hu = [.17, .36, .64, .83].reduce((s, q) => s + Math.exp(-(((v - q) / .05) ** 2)), 0), g = 78 + n(u, v) * 14 + (f(u, v) - .5) * 26 - hu * 9; return charco([g, g + 1, g + 4], h(u, v) * .7 + hu * .25, .62); }), (u, v) => f(u, v) * .16 + n(u, v), .5); },
    'pz-luz': () => lienzo(128, 128, (c, w) => { const g = c.createRadialGradient(64, 64, 2, 64, 64, 62); g.addColorStop(0, 'rgba(255,226,160,.95)'); g.addColorStop(.12, 'rgba(255,196,110,.6)'); g.addColorStop(.5, 'rgba(255,170,80,.2)'); g.addColorStop(1, 'rgba(255,160,70,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); }).getImageData(0, 0, 128, 128),
    'pz-sombra': () => lienzo(64, 128, (c, w, h) => { c.filter = 'blur(5px)'; c.fillStyle = 'rgba(12,20,10,.62)'; c.beginPath(); c.ellipse(w / 2, h * .5, w * .3, h * .36, 0, 0, 7); c.fill(); c.fillRect(w / 2 - 3, h * .7, 6, h * .26); }).getImageData(0, 0, 64, 128),
    'pz-pino0': () => pino([30, 58, 30], [96, 128, 62], 5), 'pz-pino1': () => pino([24, 52, 36], [76, 118, 72], 9),
    'pz-arbol0': () => arbol([38, 62, 22], [156, 182, 74], 5), 'pz-arbol1': () => arbol([50, 72, 26], [186, 194, 88], 8), 'pz-otono': () => arbol([112, 54, 14], [246, 174, 58], 7),
    'pz-mata': () => lienzo(96, 72, (c, w, h) => { for (let i = 0; i < 70; i++) { const a = azar(i, 1, 5), x = w * (.3 + .4 * a), k = azar(i, 3, 5); c.strokeStyle = css(mez([74, 92, 34], [206, 188, 100], k)); c.lineWidth = 2; c.beginPath(); c.moveTo(x, h - 1); c.quadraticCurveTo(x, h * .5, x + (a - .5) * w * .9, h * (.08 + .4 * azar(i, 2, 5))); c.stroke(); } }).getImageData(0, 0, 96, 72),
    'pz-poste': () => lienzo(16, 72, (c, w, h) => { for (let i = 0; i < 5; i++) { c.fillStyle = css(i % 2 ? [236, 234, 226] : [196, 32, 28]); c.fillRect(4, h - (i + 1) * 14, 8, 14); } c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(9, h - 70, 3, 70); }).getImageData(0, 0, 16, 72)
  };
  // Los árboles se pintan por montoncitos de hojas: abajo y al fondo oscuro, arriba y al sol claro
  function arbol(osc, cla, s) {
    return lienzo(192, 240, (c, w, h) => {
      c.strokeStyle = css([86, 66, 46]); c.lineCap = 'round'; for (const [x, y, g] of [[.5, .45, 11], [.34, .42, 5], [.67, .4, 5]]) { c.lineWidth = g; c.beginPath(); c.moveTo(w * .5, h - 3); c.quadraticCurveTo(w * .5, h * .7, w * x, h * y); c.stroke(); }
      const B = []; for (let i = 0; i < 9; i++) { const a = i * 2.4 + s, r = i ? .27 : 0; B.push([w * (.5 + r * Math.cos(a)), h * (.37 + r * .8 * Math.sin(a)), w * (.17 + .07 * azar(i, 1, s))]); }
      const H = []; for (let i = 0; i < 1500; i++) { const b = B[i % 9], a = azar(i, 2, s) * 6.283, r = Math.sqrt(azar(i, 3, s)) * b[2], x = Math.cos(a) * r, y = Math.sin(a) * r; H.push([b[0] + x, b[1] + y, lim(.5 - (x * .5 + y) / b[2] * .42 - (b[1] + y - h * .37) / h * .8 + (azar(i, 4, s) - .5) * .35, 0, 1), azar(i, 5, s)]); }
      H.sort((p, q) => p[2] - q[2]); for (const [x, y, l, k] of H) { c.fillStyle = css(mez(osc, cla, l)); c.beginPath(); c.ellipse(x, y, 3 + k * 4, 2 + k * 2.6, k * 6.3, 0, 7); c.fill(); }
    }).getImageData(0, 0, 192, 240);
  }
  function pino(osc, cla, s) {
    return lienzo(144, 280, (c, w, h) => {
      c.fillStyle = css([78, 58, 40]); c.fillRect(w / 2 - 4, h * .85, 8, h * .15 - 2); c.lineCap = 'round';
      for (let n = 0; n < 24; n++) { const t = 1 - n / 24, y = h * (.03 + .84 * t), an = w * (.03 + .45 * t) * (.86 + .2 * azar(n, 1, s)); for (let i = 0; i < 46; i++) { const u = (i / 45) * 2 - 1, k = azar(n, i, s + 2), l = lim(.42 - u * .34 + (k - .5) * .5 + (1 - t) * .12, 0, 1), x = w / 2 + u * an, yy = y + Math.abs(u) * h * .05 + k * 5; c.strokeStyle = css(mez(osc, cla, l)); c.lineWidth = 2 + k * 2; c.beginPath(); c.moveTo(x - u * 9, yy - 8); c.lineTo(x + u * 4, yy + 5 + k * 6); c.stroke(); } }
    }).getImageData(0, 0, 144, 280);
  }
  const IM = new Map();
  X.imagen = (mapa, id) => { const b = id.replace(/@.*/, ''); if (!TX[b] || mapa.hasImage(id)) return; if (!IM.has(id)) { if (IM.size > 40) IM.clear(); IM.set(id, TX[b]()); } mapa.addImage(id, IM.get(id), { pixelRatio: 2 }); };

  // la textura del fondo el mapa no la pide sola: hay que ponerla al cargar el estilo
  X.fondo = mapa => { const c = mapa.getLayer('pzSuelo') && mapa.getPaintProperty('pzSuelo', 'background-pattern'); if (c) { X.imagen(mapa, c.name || String(c)); mapa.triggerRepaint(); } };

  // ---------------- el estilo ----------------
  const RIP = ['any', ['==', ['get', 'surface'], 'unpaved'], ['==', ['get', 'class'], 'track']];
  X.pintar = (st, v) => {
    mirarSol(v); const no = luz.no, k = '@' + [v, Math.round(luz.tarde * 5), X.clima || 'despejado', Math.round(luz.az / 22.5) % 16, Math.round(luz.el / 15)].join('.'), im = n => 'pz-' + n + k, S = [], fuente = (st.layers.find(c => c['source-layer'] === 'transportation') || {}).source; if (!fuente) return st;
    const rell = (id, capa, f, tx, mas) => ({ id, type: 'fill', source: fuente, 'source-layer': capa, filter: f, paint: { 'fill-antialias': false, 'fill-pattern': im(tx), ...mas } }), es = (...c) => ['match', ['get', 'class'], c, true, false];
    for (const c of st.layers) {
      const id = c.id, p = c.paint = c.paint || {}, sl = c['source-layer'];
      if (c.type === 'background') { c.paint = { 'background-color': css([124, 138, 70]) }; S.push(c, { id: 'pzSuelo', type: 'background', minzoom: 12, paint: { 'background-pattern': im('pasto') } });
        S.push(rell('pzCampo', 'landcover', es('farmland'), 'campo', { 'fill-opacity': .75 }), rell('pzPrado', 'landcover', es('grass'), 'prado'), rell('pzBarrio', 'landuse', es('residential', 'commercial', 'industrial', 'retail', 'school', 'hospital'), 'barrio', { 'fill-opacity': .8 }), rell('pzBosque', 'landcover', es('wood'), 'bosque'), { id: 'pzPatio', type: 'fill', source: 'pzCasas', minzoom: 13, filter: ['==', ['get', 't'], 'p'], paint: { 'fill-antialias': false, 'fill-pattern': im('barrio') } });
        const an = ['interpolate', ['exponential', 2], ['zoom'], 11, ['*', 2 ** 11 / 59700, ['get', 'a']], 21, ['*', 2 ** 21 / 59700, ['get', 'a']]], tx = ['match', ['get', 't'], 'pasto', ['image', im('cancha')], 'ripio', ['image', im('ripio')], ['image', im('asfalto')]];
        S.push({ id: 'pzAero', type: 'fill', source: 'pzAero', filter: ['==', ['get', 't'], 'campo'], paint: { 'fill-antialias': false, 'fill-pattern': im('prado') } }, { id: 'pzPista', type: 'line', source: 'pzAero', filter: ['!=', ['get', 't'], 'campo'], paint: { 'line-width': an, 'line-pattern': tx } }, { id: 'pzPistaEje', type: 'line', source: 'pzAero', minzoom: 14, filter: ['==', ['get', 't'], 'asfalto'], paint: { 'line-color': css([240, 240, 234]), 'line-width': px(.9), 'line-dasharray': [30, 22] } }); continue; }
      if (id === 'natural_earth' || /^(park|landcover_(wood|grass)|landuse_(residential|school|hospital|cemetery))/.test(id)) { if (id === 'park') S.push(rell('pzParque', 'park', c.filter, 'prado')); continue; }
      if (id === 'landuse_pitch' || id === 'landuse_track') p['fill-color'] = css([112, 150, 78]);
      if (/^waterway/.test(id) && c.type === 'line') { p['line-color'] = css([58, 104, 120]); }
      if (id === 'water') {
        S.push({ id: 'pzPlaya', type: 'line', source: fuente, 'source-layer': 'water', minzoom: 14, layout: { 'line-join': 'round' }, paint: { 'line-color': css([176, 158, 120]), 'line-width': px(7), 'line-blur': px(1.5) } });
        c.paint = { 'fill-color': css([58, 104, 122]) }; S.push(c, rell('pzAgua', 'water', c.filter, 'agua'), { id: 'pzReflejo', type: 'line', source: fuente, 'source-layer': 'water', minzoom: 14, layout: { 'line-join': 'round' }, paint: { 'line-color': css([26, 48, 34]), 'line-opacity': .5, 'line-width': px(9), 'line-offset': px(4.5), 'line-blur': px(6) } }); continue; }
      if (sl === 'transportation' && c.type === 'line' && !/rail|path/.test(id)) {
        if (/casing/.test(id)) { p['line-color'] = css([168, 150, 116]); S.push(c); continue; }
        p['line-color'] = ['case', RIP, css([176, 154, 118]), css([82, 84, 88])]; S.push(c);
        if (/^(road|bridge)_(minor|street|service_track|secondary_tertiary|trunk_primary|motorway|link|motorway_link)$/.test(id)) S.push({ ...c, id: id + '_pz', minzoom: 15, layout: { ...c.layout, 'line-cap': 'butt' }, paint: { 'line-width': p['line-width'], 'line-pattern': ['case', RIP, ['image', im('ripio')], ['image', im('asfalto')]] } });
        if (/^(road|bridge)_(secondary_tertiary|trunk_primary)$/.test(id)) { const f = ['all', c.filter, ['!', RIP], ['!=', ['get', 'oneway'], 1]], b = css([238, 236, 224]), a = /trunk/.test(id) ? 10 : 9; S.push({ id: id + '_eje', type: 'line', source: fuente, 'source-layer': sl, filter: f, minzoom: 16, paint: { 'line-color': b, 'line-width': px(.32), 'line-dasharray': [10, 14] } }, { id: id + '_orilla', type: 'line', source: fuente, 'source-layer': sl, filter: f, minzoom: 16.5, paint: { 'line-color': b, 'line-width': px(.2), 'line-gap-width': px(a - 1.2), 'line-opacity': .85 } }); }
        continue;
      }
      if (/path/.test(id) && sl === 'transportation' && c.type === 'line') p['line-color'] = css([196, 178, 140]);
      if (sl === 'building') {
        const T = [[150, 74, 56], [128, 132, 134], [96, 118, 104], [178, 160, 128], [112, 88, 74], [164, 168, 166]].map(css);
        if (c.type === 'fill') { c.paint = { 'fill-color': T[1] }; S.push(c); continue; }
        const l = Math.min(12, 5 / Math.tan(luz.el * RAD)), q = z => { const e = 2 ** z / 59700 * l, a = (luz.az + 180) * RAD; return [Math.sin(a) * e, -Math.cos(a) * e]; };
        const som = { type: 'fill', minzoom: 15, paint: { 'fill-color': '#0c140a', 'fill-opacity': luz.gris ? .16 : no ? .3 : .42, 'fill-translate': ['interpolate', ['exponential', 2], ['zoom'], 14, ['literal', q(14)], 21, ['literal', q(21)]], 'fill-translate-anchor': 'map' } }, MU = [[226, 214, 190], [206, 176, 140], [186, 204, 206], [236, 234, 226], [198, 190, 158]].map(css); if (no) { MU[0] = '#e2ac58'; MU[3] = '#a98850'; }      // de noche, algunas casas con la luz prendida
        S.push({ id: 'pzSombraCasa2', source: 'pzCasas', filter: ['all', ['!=', ['get', 't'], 'p'], ['==', ['get', 'b'], 0]], ...som }, { id: 'pzCasa', type: 'fill-extrusion', source: 'pzCasas', minzoom: 13.8, filter: ['!=', ['get', 't'], 'p'], paint: { 'fill-extrusion-base': ['get', 'b'], 'fill-extrusion-height': ['get', 'h'], 'fill-extrusion-vertical-gradient': true, 'fill-extrusion-color': ['case', ['==', ['get', 't'], 'm'], ['match', ['get', 'c'], 0, MU[0], 1, MU[1], 2, MU[2], 3, MU[3], MU[4]], ['match', ['get', 'c'], 0, T[0], 1, T[1], 2, T[2], 3, T[3], 4, T[4], T[5]]] } });
        S.push({ id: 'pzSombraCasa', type: 'fill', source: fuente, 'source-layer': 'building', minzoom: 15, paint: { 'fill-color': '#0c140a', 'fill-opacity': luz.gris ? .16 : no ? .3 : .42, 'fill-translate': ['interpolate', ['exponential', 2], ['zoom'], 14, ['literal', q(14)], 21, ['literal', q(21)]], 'fill-translate-anchor': 'map' } });
        p['fill-extrusion-color'] = ['match', ['%', ['floor', ['/', ['to-number', ['id'], 0], 10]], 6], 0, T[0], 1, T[1], 2, T[2], 3, T[3], 4, T[4], T[5]]; p['fill-extrusion-opacity'] = 1; p['fill-extrusion-vertical-gradient'] = true; S.push(c); continue;
      }
      if (sl === 'aeroway' && c.type === 'line') continue; if (id === 'aeroway_fill') c.filter = ['all', c.filter, ['match', ['get', 'class'], ['aerodrome', 'runway'], false, true]], p['fill-color'] = css([120, 122, 124]), p['fill-opacity'] = 1;
      if (c.type === 'hillshade') { p['hillshade-shadow-color'] = no ? '#000' : '#26301a'; p['hillshade-highlight-color'] = no ? '#3a4654' : '#fff3cf'; p['hillshade-accent-color'] = '#1c2414'; p['hillshade-exaggeration'] = .45; p['hillshade-illumination-direction'] = Math.round(luz.az) % 360; p['hillshade-illumination-anchor'] = 'map'; }
      if (c.type === 'symbol' && !/shield/.test(id)) { p['text-color'] = no ? '#d5dbe0' : '#fff'; p['text-halo-color'] = 'rgba(16,22,18,.88)'; p['text-halo-width'] = 1.7; p['text-halo-blur'] = .3; }
      S.push(c);
    }
    en = null; st.sources.pzAero = { type: 'geojson', data: aero || vacio };
    st.sources.pzCasas = { type: 'geojson', data: cas || vacio, attribution: 'Overture, Google, Microsoft' };
    st.sources.pzPlantas = { type: 'geojson', data: X.sin ? vacio : ult || vacio };
    const m = (a, z0) => { const f = 2 ** z0 / 59700 * a; return ['interpolate', ['exponential', 1.7], ['zoom'], z0, ['*', f, ['get', 'a']], 20, ['*', f * 1.7 ** (20 - z0), ['get', 'a']]]; }, base = { 'icon-overlap': 'always', 'icon-ignore-placement': true, 'icon-padding': 0 }, noEs = (...t) => ['match', ['get', 't'], t, false, true];
    const i = S.findIndex(c => c.type === 'symbol');
    S.splice(i < 0 ? S.length : i, 0,
      { id: 'pzSombra', type: 'symbol', source: 'pzPlantas', minzoom: 15, filter: noEs('mata', 'poste', 'luz'), layout: { ...base, 'icon-image': im('sombra'), 'icon-anchor': 'bottom', 'icon-rotate': (luz.az + 180) % 360, 'icon-rotation-alignment': 'map', 'icon-pitch-alignment': 'map', 'icon-size': m(.23 + .16 * luz.tarde, 15) }, paint: { 'icon-opacity': luz.gris ? .3 : no ? .5 : .8 } },
      { id: 'pzLuz', type: 'symbol', source: 'pzPlantas', minzoom: 14.5, filter: ['==', ['get', 't'], 'luz'], layout: { ...base, 'icon-image': im('luz'), 'icon-rotation-alignment': 'map', 'icon-pitch-alignment': 'map', 'icon-size': m(.45, 15) } },
      { id: 'pzPlanta', type: 'symbol', source: 'pzPlantas', minzoom: 14.5, filter: noEs('luz'), layout: { ...base, 'icon-image': ['concat', 'pz-', ['get', 't'], k], 'icon-anchor': 'bottom', 'icon-rotation-alignment': 'viewport', 'icon-pitch-alignment': 'viewport', 'symbol-z-order': 'viewport-y', 'icon-size': m(.17, 15) } });
    st.layers = S; st.light = { anchor: 'map', position: [1.5, luz.az, 90 - Math.max(20, luz.el)], color: no ? '#cfdcff' : luz.tarde > .3 ? '#ffd9a8' : '#fffaf0', intensity: no ? .4 : luz.gris ? .3 : .45 };
    if (luz.gris) Object.assign(st.sky, no ? {} : { 'sky-color': '#8d99a3', 'horizon-color': '#b9c1c6', 'fog-color': '#b4bcc0' }, { 'fog-ground-blend': X.clima === 'niebla' ? .1 : luz.moj ? .3 : .5 });
    if (luz.tarde > .2) Object.assign(st.sky, { 'sky-color': '#8fa6c0', 'horizon-color': '#f6c48c', 'fog-color': '#e8c8a0' });
    return st;
  };

  let aero = null; X.aero = () => aero;
  X.aerodromos = mapa => { if (aero || X.pAero) return; X.pAero = true; fetch('casas/pistas.json').then(r => r.json()).then(d => { aero = d; en = null; if (mapa.getSource('pzAero')) mapa.getSource('pzAero').setData(d); if (X.llego) X.llego(); }).catch(() => { X.pAero = false; }); };

  // ---------------- casas detectadas en fotos satelitales (Overture: Google y Microsoft) ----------------
  // Un archivo por cada 0,1°: posición, largo, ancho y giro. La altura no viene: se estima por el tamaño
  const CEL = new Map();
  function celda(i, j) {
    const k = i + '_' + j, c = CEL.get(k); if (c && (c.d || Date.now() - c.t < 20000)) return c.d;
    CEL.set(k, { t: Date.now(), d: null }); fetch('casas/' + k + '.bin').then(async r => { if (r.status === 404) return new DataView(new ArrayBuffer(8)); const b = await r.arrayBuffer(); if (!r.ok || String.fromCharCode(...new Uint8Array(b, 0, 8)) !== 'CASAS001') throw 0; return new DataView(b); }).then(d => { CEL.set(k, { d }); if (CEL.size > 24) CEL.delete(CEL.keys().next().value); if (X.llego) X.llego(); }).catch(() => {}); return null;
  }
  // esquinas de una casa agrandada en m metros; an achica el ancho (para la cumbrera)
  const esq = (o, m, an) => { const c = Math.cos(o.g), s = Math.sin(o.g), a = o.l / 2 + m, b = o.w / 2 * (an || 1) + m, K = 111320 * Math.cos(o.la * RAD), q = [[-a, -b], [a, -b], [a, b], [-a, b], [-a, -b]]; return [q.map(([x, y]) => [o.lo + (x * c - y * s) / K, o.la + (x * s + y * c) / 110950])]; };
  X.casasEn = (la, lo, R) => {      // lista de casas a menos de R metros; .falta si algún archivo aún no llega
    const L = [], dx = R / (111320 * Math.cos(la * RAD)), dy = R / 110950; for (let i = Math.floor((lo - dx) * 10); i <= Math.floor((lo + dx) * 10); i++) for (let j = Math.floor((la - dy) * 10); j <= Math.floor((la + dy) * 10); j++) {
      const d = celda(i, j); if (!d) { L.falta = true; continue; } for (let n = 8; n + 8 <= d.byteLength; n += 8) { const x = (i + d.getUint16(n, true) / 65536) / 10, y = (j + d.getUint16(n + 2, true) / 65536) / 10; if (((x - lo) / dx) ** 2 + ((y - la) / dy) ** 2 > 1) continue; const l = (d.getUint8(n + 4) / 255) ** 2 * 160, w = (d.getUint8(n + 5) / 255) ** 2 * 160, k = azar(d.getUint16(n, true), d.getUint16(n + 2, true), 7); L.push({ lo: x, la: y, l, w, g: d.getUint8(n + 6) / 256 * Math.PI, k, h: l * w > 420 ? 6 : l * w > 70 && k > .72 ? 5 : 2.8 }); } }
    return L;
  };
  X.esquinas = esq;
  let cas = null, enC = null;
  X.construir = (mapa, p) => {
    const f = mapa.getSource('pzCasas'), z = mapa.getZoom(); X.aerodromos(mapa); if (!f || z < 12.8) return false; const R = z < 15.4 ? 2400 : 950, K = 111320 * Math.cos(p.la * RAD), x = p.lo * K, y = p.la * 110950;
    if (enC && enC.R === R && !enC.falta && Math.hypot(enC.x - x, enC.y - y) < R / 6) return false; const L = X.casasEn(p.la, p.lo, R); if (enC && enC.falta && L.falta && enC.n === L.length) return false;
    const F = [], pon = (t, a, q) => F.push({ type: 'Feature', properties: { t, ...q }, geometry: { type: 'Polygon', coordinates: a } });
    for (const o of L) { const c = Math.floor(o.k * 6), d = Math.hypot((o.lo - p.lo) * K, (o.la - p.la) * 110950); pon('p', esq(o, 8)); if (R > 1000) { pon('e', esq(o, 0), { c, b: 0, h: o.h }); continue; } if (d > (X.sin ? 120 : 480)) { pon('e', esq(o, 0), { c, b: 0, h: o.h + .8 }); continue; } pon('m', esq(o, 0), { c: Math.floor(o.k * 997) % 5, b: 0, h: o.h }); const gr = o.l * o.w > 420; pon('e', esq(o, .4), { c, b: o.h, h: o.h + .45 }); if (!gr) { pon('e', esq(o, .2, .66), { c, b: o.h + .45, h: o.h + .95 }); pon('e', esq(o, .1, .3), { c, b: o.h + .95, h: o.h + 1.45 }); } }
    enC = { x, y, R, falta: !!L.falta, n: L.length, L }; en = null; cas = { type: 'FeatureCollection', features: F }; f.setData(cas); return true;
  };

  // ---------------- plantas: siempre las mismas en el mismo lugar ----------------
  const vacio = { type: 'FeatureCollection', features: [] }, RM = 640, PM = 2; let ult = null, en = null;
  const lin = g => g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : [], pol = g => g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
  X.plantar = (mapa, p) => {
    if (!mapa.getSource('pzPlantas')) return false; const z = mapa.getZoom(), cerca = z > 17.2; if (z < 14.4 || X.sin) return false;
    const la0 = Math.round(p.la), kx = 111320 * Math.cos(la0 * RAD), ky = 110950, cx = p.lo * kx, cy = -p.la * ky;
    if (en && en.cerca === cerca && en.lleno && Math.hypot(en.x - cx, en.y - cy) < (cerca ? 60 : 160)) return false;
    const F = c => mapa.querySourceFeatures('openmaptiles', { sourceLayer: c }), via = F('transportation'), N = RM * 2 / PM; if (!via.length && !F('landcover').length) return false;
    const pon = q => [q[0] * kx, -q[1] * ky], c = lienzo(N, N, x => {
      x.globalCompositeOperation = 'lighter'; x.scale(1 / PM, 1 / PM); x.translate(RM - cx, RM - cy); x.lineJoin = 'round';
      const tr = (g, col, borde) => { x.fillStyle = x.strokeStyle = col; for (const a of pol(g)) { x.beginPath(); for (const r of a) { r.forEach((q, i) => { const w = pon(q); i ? x.lineTo(w[0], w[1]) : x.moveTo(w[0], w[1]); }); x.closePath(); } x.fill('evenodd'); if (borde) { x.lineWidth = borde; x.stroke(); } } };
      for (const f of F('landcover')) { const k = f.properties.class; if (k === 'wood') tr(f.geometry, '#0f0'); else if (k === 'farmland') tr(f.geometry, '#000070'); } for (const f of F('landuse')) if (/residential|industrial|commercial|school|hospital|retail/.test(f.properties.class)) tr(f.geometry, '#0000ff'); for (const f of F('water')) tr(f.geometry, '#f00', 8); for (const f of F('building')) tr(f.geometry, '#f00', 9); for (const o of enC ? enC.L : []) { tr({ type: 'Polygon', coordinates: esq(o, 14) }, '#0000ff'); tr({ type: 'Polygon', coordinates: esq(o, 3) }, '#f00'); }
      for (const f of F('landuse')) if (/pitch|track|stadium|cemetery|playground|railway/.test(f.properties.class)) tr(f.geometry, '#f00');
      // aeródromo: ni un árbol en el recinto ni 45 m a cada lado de la pista
      for (const f of F('aeroway')) tr(f.geometry, '#f00', 12); if (aero) for (const f of aero.features) { const q = f.geometry.coordinates.flat(f.properties.t === 'campo' ? 1 : 0)[0], w = pon(q); if (Math.hypot(w[0] - cx, w[1] - cy) > 5000) continue; if (f.properties.t === 'campo') tr(f.geometry, '#f00', 16); else { x.strokeStyle = '#f00'; x.lineWidth = f.properties.a + 90; x.lineCap = 'square'; x.beginPath(); f.geometry.coordinates.forEach((c, i) => { const w = pon(c); i ? x.lineTo(w[0], w[1]) : x.moveTo(w[0], w[1]); }); x.stroke(); x.lineCap = 'butt'; } }
      x.strokeStyle = '#f00'; for (const [l, an] of via.map(f => [f, /path|rail|transit/.test(f.properties.class) ? 7 : 19]).concat(F('waterway').map(f => [f, 9]))) { x.lineWidth = an; for (const r of lin(l.geometry)) { x.beginPath(); r.forEach((q, i) => { const w = pon(q); i ? x.lineTo(w[0], w[1]) : x.moveTo(w[0], w[1]); }); x.stroke(); } }
    }), d = c.getImageData(0, 0, N, N).data, mira = (x, y) => { const i = Math.floor((x - cx + RM) / PM), j = Math.floor((y - cy + RM) / PM); if (i < 0 || j < 0 || i >= N || j >= N) return null; const k = (j * N + i) * 4; return [d[k], d[k + 1], d[k + 2]]; };
    const L = [], mes = (X.fecha || new Date()).getMonth(), oto = mes > 1 && mes < 6 ? .55 : .13, poner = (x, y, t, a) => L.push({ type: 'Feature', properties: { t, a: Math.round(a * 100) / 100 }, geometry: { type: 'Point', coordinates: [x / kx, -y / ky] } });
    const C = 15; for (let i = Math.floor((cx - RM) / C); i * C < cx + RM; i++) for (let j = Math.floor((cy - RM) / C); j * C < cy + RM; j++) {
      const x = (i + .1 + .8 * azar(i, j, 1)) * C, y = (j + .1 + .8 * azar(i, j, 2)) * C, q = mira(x, y); if (!q || q[0] > 90) continue; const bos = q[1] > 90, bar = q[2] > 180, cam = q[2] > 60; if (azar(i, j, 3) > (bos ? .82 : bar ? .11 : cam ? .02 : .045)) continue;
      const k = azar(i, j, 4), t = k < (bos ? .5 : .2) ? 'pino' + (k * 40 & 1) : azar(i, j, 5) < oto ? 'otono' : 'arbol' + (k * 60 & 1); poner(x, y, t, (.75 + .6 * azar(i, j, 6)) * (bar ? .75 : 1)); }
    if (luz.no) { const ya = new Set(); for (const f of via) if (/trunk|primary|secondary|tertiary|minor/.test(f.properties.class)) for (const r of lin(f.geometry)) { let s = 12; for (let n = 1; n < r.length; n++) { const A = pon(r[n - 1]), B = pon(r[n]), l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1; for (; s < l; s += 42) { const x = A[0] + (B[0] - A[0]) * s / l, y = A[1] + (B[1] - A[1]) * s / l, h = Math.round(x / 20) + '_' + Math.round(y / 20); if (ya.has(h) || Math.hypot(x - cx, y - cy) > 520) continue; const q = mira(x, y); if (!q || q[2] < 180) continue; ya.add(h); poner(x, y, 'luz', 1); } s -= l; } } }
    if (cerca) {
      const M = 5, R = 170; for (let i = Math.floor((cx - R) / M); i * M < cx + R; i++) for (let j = Math.floor((cy - R) / M); j * M < cy + R; j++) { const x = (i + azar(i, j, 11)) * M, y = (j + azar(i, j, 12)) * M, q = mira(x, y); if (!q || q[0] > 90 || azar(i, j, 13) > (q[2] > 180 ? .06 : .4)) continue; poner(x, y, 'mata', .32 + .3 * azar(i, j, 14)); }
      for (const f of via) if (/trunk|primary|secondary|tertiary|minor/.test(f.properties.class)) for (const r of lin(f.geometry)) { let s = 0; for (let n = 1; n < r.length; n++) { const A = pon(r[n - 1]), B = pon(r[n]), l = Math.hypot(B[0] - A[0], B[1] - A[1]); while (s < l) { const u = s / l, o = 6.2, nx = -(B[1] - A[1]) / l, ny = (B[0] - A[0]) / l; for (const g of [-1, 1]) { const x = A[0] + (B[0] - A[0]) * u + nx * o * g, y = A[1] + (B[1] - A[1]) * u + ny * o * g, q = Math.hypot(x - cx, y - cy) < 260 && mira(x, y), q2 = q && mira(x + nx * 9 * g, y + ny * 9 * g); if (q2 && q2[0] < 90 && q2[2] < 180) poner(x, y, 'poste', .28); } s += 34; } s -= l; } }
    }
    en = { x: cx, y: cy, cerca, lleno: mapa.areTilesLoaded() }; ult = { type: 'FeatureCollection', features: L }; X.n = L.length; mapa.getSource('pzPlantas').setData(ult); return true;
  };
  X.info = () => ({ n: X.n || 0, luz, ult, casas: enC });
  X.aliviar = mapa => { if (X.sin) return false; X.sin = true; ult = null; enC = null; if (mapa.getSource('pzPlantas')) mapa.getSource('pzPlantas').setData(vacio); return true; };
})();
