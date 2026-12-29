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
  let luz = { no: false, tarde: 0, el: 45, az: 0, t: [1, 1, 1] };
  function mirarSol(v) {
    const p = (typeof ngPos === 'function' && ngPos()) || { la: -40.33, lo: -72.95 }, [el, az] = X.sol(p.la, p.lo, X.fecha), no = v === 'noche', tarde = no || el < -2 ? 0 : lim((16 - el) / 14, 0, 1);
    luz = { no, tarde, el: el < 3 ? (tarde ? 9 : 40) : Math.max(9, el), az: el < -2 ? 320 : az, t: no ? [.27, .32, .44] : [1, 1 - .13 * tarde, 1 - .36 * tarde] };
  }
  const tin = c => c.map((x, i) => lim(x * luz.t[i], 0, 255)), css = c => 'rgb(' + tin(c).map(Math.round).join(',') + ')';

  // ---------------- texturas que calzan por los bordes ----------------
  function ruido(n, s) {      // ruido suave de n×n celdas, cerrado sobre sí mismo
    const v = (i, j) => azar(((i % n) + n) % n, ((j % n) + n) % n, s), k = t => t * t * (3 - 2 * t);
    return (x, y) => { x *= n; y *= n; const i = Math.floor(x), j = Math.floor(y), a = k(x - i), b = k(y - j); return (v(i, j) * (1 - a) + v(i + 1, j) * a) * (1 - b) + (v(i, j + 1) * (1 - a) + v(i + 1, j + 1) * a) * b; };
  }
  function pinta(w, h, f) { const d = new Uint8ClampedArray(w * h * 4); for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k += 4) { const c = tin(f(x / w, y / h, x, y)); d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255; } return new ImageData(d, w, h); }
  const lienzo = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); f(x, w, h); return x; };
  const mez = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
  function piedras(nx, ny, s) {      // piedritas: distancia a la más cercana, con su luz
    return (u, v) => { const x = u * nx, y = v * ny, i = Math.floor(x), j = Math.floor(y); let m = 9, m2 = 9, q = 0, lx = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const I = (i + a + nx) % nx, J = (j + b + ny) % ny, dx = i + a + azar(I, J, s) - x, dy = j + b + azar(I, J, s + 1) - y, d = dx * dx + dy * dy; if (d < m) { m2 = m; m = d; q = azar(I, J, s + 2); lx = dx + dy; } else if (d < m2) m2 = d; } return [Math.min(1, (Math.sqrt(m2) - Math.sqrt(m)) * 3), q, lx]; };
  }
  function pastoTx(a, b, c, s, largo) {      // hojitas pintadas una a una sobre manchas suaves
    const n1 = ruido(4, s), n2 = ruido(11, s + 1), N = 512, x = lienzo(N, N, c0 => c0.putImageData(pinta(N, N, (u, v) => mez(mez(a, b, n1(u, v)), c, n2(u, v) * .45)), 0, 0));
    for (let i = 0; i < 7000; i++) { const p = azar(i, 1, s) * N, q = azar(i, 2, s) * N, k = azar(i, 3, s), l = largo * (.5 + azar(i, 4, s)), g = (azar(i, 5, s) - .5) * l; x.strokeStyle = css(mez(k > .5 ? b : a, k > .5 ? [235, 225, 150] : [20, 34, 12], .1 + .34 * azar(i, 6, s))); x.lineWidth = 1.2; for (const ox of [0, p < l ? N : p > N - l ? -N : 0]) for (const oy of [0, q < l ? N : 0]) { x.beginPath(); x.moveTo(p + ox, q + oy); x.lineTo(p + ox + g, q + oy - l); x.stroke(); if (!ox && !oy) continue; } }
    return x.getImageData(0, 0, N, N);
  }
  const TX = {
    'pz-pasto': () => pastoTx([92, 116, 52], [142, 148, 72], [112, 104, 60], 3, 9),
    'pz-prado': () => pastoTx([100, 134, 62], [136, 160, 82], [118, 140, 70], 23, 6),
    'pz-bosque': () => pastoTx([44, 62, 30], [78, 84, 42], [86, 66, 38], 13, 7),
    'pz-campo': () => { const n = ruido(5, 41), f = ruido(60, 43); return pinta(512, 512, (u, v) => { const o = .5 + .5 * Math.sin((v + .012 * Math.sin(u * 12.566)) * Math.PI * 48); return mez(mez([150, 138, 72], [196, 172, 96], n(u, v)), [98, 104, 48], o * .55 + f(u, v) * .2); }); },
    'pz-barrio': () => { const n = ruido(6, 51), f = ruido(90, 53); return pinta(512, 512, (u, v) => { const g = lim(n(u, v) * 2.4 - .7, 0, 1); return mez([170, 160, 134], [128, 142, 82], g).map(c => c * (.9 + f(u, v) * .2)); }); },
    'pz-agua': () => { const n = ruido(5, 61), a = ruido(16, 63), b = ruido(38, 65); return pinta(512, 512, (u, v) => { const o = a(u, v * 2 % 1) * .6 + b(u, v) * .4, br = Math.pow(lim(o * 1.65 - .55, 0, 1), 5); return mez(mez([38, 84, 104], [84, 134, 152], n(u, v) * .75 + o * .25), [232, 240, 238], br * .75); }); },
    'pz-ripio': () => { const p = piedras(64, 32, 71), n = ruido(8, 73); return pinta(512, 256, (u, v) => { const [b, q, l] = p(u, v), hu = Math.exp(-(((v - .3) / .09) ** 2)) + Math.exp(-(((v - .7) / .09) ** 2)), c = mez(mez([150, 126, 92], [204, 184, 150], q), [104, 82, 56], (1 - b) * .6); return mez(c, [182, 158, 118], hu * .6).map(z => z * (.86 + n(u, v) * .24 - l * .1)); }); },
    'pz-asfalto': () => { const n = ruido(7, 81), f = ruido(128, 83); return pinta(512, 256, (u, v) => { const hu = [.17, .36, .64, .83].reduce((s, q) => s + Math.exp(-(((v - q) / .05) ** 2)), 0), g = 74 + n(u, v) * 14 + (f(u, v) - .5) * 26 - hu * 9; return [g, g + 1, g + 4]; }); },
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
  X.imagen = (mapa, id) => { const b = id.replace(/@.*/, ''); if (!TX[b] || mapa.hasImage(id)) return; mapa.addImage(id, TX[b](), { pixelRatio: 2 }); };

  // la textura del fondo el mapa no la pide sola: hay que ponerla al cargar el estilo
  X.fondo = mapa => { const c = mapa.getLayer('pzSuelo') && mapa.getPaintProperty('pzSuelo', 'background-pattern'); if (c) { X.imagen(mapa, c.name || String(c)); mapa.triggerRepaint(); } };

  // ---------------- el estilo ----------------
  const RIP = ['any', ['==', ['get', 'surface'], 'unpaved'], ['==', ['get', 'class'], 'track']];
  X.pintar = (st, v) => {
    mirarSol(v); const no = luz.no, k = '@' + v + Math.round(luz.tarde * 5), im = n => 'pz-' + n + k, S = [], fuente = (st.layers.find(c => c['source-layer'] === 'transportation') || {}).source; if (!fuente) return st;
    const rell = (id, capa, f, tx, mas) => ({ id, type: 'fill', source: fuente, 'source-layer': capa, filter: f, paint: { 'fill-antialias': false, 'fill-pattern': im(tx), ...mas } }), es = (...c) => ['match', ['get', 'class'], c, true, false];
    for (const c of st.layers) {
      const id = c.id, p = c.paint = c.paint || {}, sl = c['source-layer'];
      if (c.type === 'background') { c.paint = { 'background-color': css([124, 138, 70]) }; S.push(c, { id: 'pzSuelo', type: 'background', minzoom: 12, paint: { 'background-pattern': im('pasto') } });
        S.push(rell('pzCampo', 'landcover', es('farmland'), 'campo', { 'fill-opacity': .75 }), rell('pzPrado', 'landcover', es('grass'), 'prado'), rell('pzBarrio', 'landuse', es('residential', 'commercial', 'industrial', 'retail', 'school', 'hospital'), 'barrio', { 'fill-opacity': .8 }), rell('pzBosque', 'landcover', es('wood'), 'bosque')); continue; }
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
        S.push({ id: 'pzSombraCasa', type: 'fill', source: fuente, 'source-layer': 'building', minzoom: 15, paint: { 'fill-color': '#0c140a', 'fill-opacity': no ? .3 : .42, 'fill-translate': ['interpolate', ['exponential', 2], ['zoom'], 14, ['literal', q(14)], 21, ['literal', q(21)]], 'fill-translate-anchor': 'map' } });
        p['fill-extrusion-color'] = ['match', ['%', ['floor', ['/', ['to-number', ['id'], 0], 10]], 6], 0, T[0], 1, T[1], 2, T[2], 3, T[3], 4, T[4], T[5]]; p['fill-extrusion-opacity'] = 1; p['fill-extrusion-vertical-gradient'] = true; S.push(c); continue;
      }
      if (c.type === 'hillshade') { p['hillshade-shadow-color'] = no ? '#000' : '#26301a'; p['hillshade-highlight-color'] = no ? '#3a4654' : '#fff3cf'; p['hillshade-accent-color'] = '#1c2414'; p['hillshade-exaggeration'] = .45; p['hillshade-illumination-direction'] = Math.round(luz.az) % 360; p['hillshade-illumination-anchor'] = 'map'; }
      if (c.type === 'symbol' && !/shield/.test(id)) { p['text-color'] = no ? '#d5dbe0' : '#fff'; p['text-halo-color'] = 'rgba(16,22,18,.88)'; p['text-halo-width'] = 1.7; p['text-halo-blur'] = .3; }
      S.push(c);
    }
    st.sources.pzPlantas = { type: 'geojson', data: X.sin ? vacio : ult || vacio };
    const m = (a, z0) => { const f = 2 ** z0 / 59700 * a; return ['interpolate', ['exponential', 1.7], ['zoom'], z0, ['*', f, ['get', 'a']], 20, ['*', f * 1.7 ** (20 - z0), ['get', 'a']]]; }, base = { 'icon-overlap': 'always', 'icon-ignore-placement': true, 'icon-padding': 0 }, noEs = (...t) => ['match', ['get', 't'], t, false, true];
    const i = S.findIndex(c => c.type === 'symbol');
    S.splice(i < 0 ? S.length : i, 0,
      { id: 'pzSombra', type: 'symbol', source: 'pzPlantas', minzoom: 15, filter: noEs('mata', 'poste'), layout: { ...base, 'icon-image': im('sombra'), 'icon-anchor': 'bottom', 'icon-rotate': (luz.az + 180) % 360, 'icon-rotation-alignment': 'map', 'icon-pitch-alignment': 'map', 'icon-size': m(.23 + .16 * luz.tarde, 15) }, paint: { 'icon-opacity': no ? .5 : .8 } },
      { id: 'pzPlanta', type: 'symbol', source: 'pzPlantas', minzoom: 14.5, layout: { ...base, 'icon-image': ['concat', 'pz-', ['get', 't'], k], 'icon-anchor': 'bottom', 'icon-rotation-alignment': 'viewport', 'icon-pitch-alignment': 'viewport', 'symbol-z-order': 'viewport-y', 'icon-size': m(.17, 15) } });
    st.layers = S; st.light = { anchor: 'map', position: [1.5, luz.az, 90 - Math.max(20, luz.el)], color: css([255, 250, 238]), intensity: no ? .25 : .45 };
    if (luz.tarde > .2) Object.assign(st.sky, { 'sky-color': '#8fa6c0', 'horizon-color': '#f6c48c', 'fog-color': '#e8c8a0' });
    return st;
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
      for (const f of F('landcover')) { const k = f.properties.class; if (k === 'wood') tr(f.geometry, '#0f0'); else if (k === 'farmland') tr(f.geometry, '#000070'); } for (const f of F('landuse')) if (/residential|industrial|commercial|school|hospital|retail/.test(f.properties.class)) tr(f.geometry, '#0000ff'); for (const f of F('water')) tr(f.geometry, '#f00', 8); for (const f of F('building')) tr(f.geometry, '#f00', 9);
      x.strokeStyle = '#f00'; for (const [l, an] of via.map(f => [f, /path|rail|transit/.test(f.properties.class) ? 7 : 19]).concat(F('waterway').map(f => [f, 9]))) { x.lineWidth = an; for (const r of lin(l.geometry)) { x.beginPath(); r.forEach((q, i) => { const w = pon(q); i ? x.lineTo(w[0], w[1]) : x.moveTo(w[0], w[1]); }); x.stroke(); } }
    }), d = c.getImageData(0, 0, N, N).data, mira = (x, y) => { const i = Math.floor((x - cx + RM) / PM), j = Math.floor((y - cy + RM) / PM); if (i < 0 || j < 0 || i >= N || j >= N) return null; const k = (j * N + i) * 4; return [d[k], d[k + 1], d[k + 2]]; };
    const L = [], mes = (X.fecha || new Date()).getMonth(), oto = mes > 1 && mes < 6 ? .55 : .13, poner = (x, y, t, a) => L.push({ type: 'Feature', properties: { t, a: Math.round(a * 100) / 100 }, geometry: { type: 'Point', coordinates: [x / kx, -y / ky] } });
    const C = 15; for (let i = Math.floor((cx - RM) / C); i * C < cx + RM; i++) for (let j = Math.floor((cy - RM) / C); j * C < cy + RM; j++) {
      const x = (i + .1 + .8 * azar(i, j, 1)) * C, y = (j + .1 + .8 * azar(i, j, 2)) * C, q = mira(x, y); if (!q || q[0] > 90) continue; const bos = q[1] > 90, bar = q[2] > 180, cam = q[2] > 60; if (azar(i, j, 3) > (bos ? .82 : bar ? .11 : cam ? .035 : .1)) continue;
      const k = azar(i, j, 4), t = k < (bos ? .5 : .2) ? 'pino' + (k * 40 & 1) : azar(i, j, 5) < oto ? 'otono' : 'arbol' + (k * 60 & 1); poner(x, y, t, (.75 + .6 * azar(i, j, 6)) * (bar ? .75 : 1)); }
    if (cerca) {
      const M = 5, R = 170; for (let i = Math.floor((cx - R) / M); i * M < cx + R; i++) for (let j = Math.floor((cy - R) / M); j * M < cy + R; j++) { const x = (i + azar(i, j, 11)) * M, y = (j + azar(i, j, 12)) * M, q = mira(x, y); if (!q || q[0] > 90 || azar(i, j, 13) > (q[2] > 180 ? .06 : .4)) continue; poner(x, y, 'mata', .32 + .3 * azar(i, j, 14)); }
      for (const f of via) if (/trunk|primary|secondary|tertiary|minor/.test(f.properties.class)) for (const r of lin(f.geometry)) { let s = 0; for (let n = 1; n < r.length; n++) { const A = pon(r[n - 1]), B = pon(r[n]), l = Math.hypot(B[0] - A[0], B[1] - A[1]); while (s < l) { const u = s / l, o = 6.2, nx = -(B[1] - A[1]) / l, ny = (B[0] - A[0]) / l; for (const g of [-1, 1]) { const x = A[0] + (B[0] - A[0]) * u + nx * o * g, y = A[1] + (B[1] - A[1]) * u + ny * o * g, q = Math.hypot(x - cx, y - cy) < 260 && mira(x, y), q2 = q && mira(x + nx * 9 * g, y + ny * 9 * g); if (q2 && q2[0] < 90 && q2[2] < 180) poner(x, y, 'poste', .28); } s += 34; } s -= l; } }
    }
    en = { x: cx, y: cy, cerca, lleno: mapa.areTilesLoaded() }; ult = { type: 'FeatureCollection', features: L }; X.n = L.length; mapa.getSource('pzPlantas').setData(ult); return true;
  };
  X.info = () => ({ n: X.n || 0, luz, ult });
  X.aliviar = mapa => { if (X.sin) return false; X.sin = true; ult = null; if (mapa.getSource('pzPlantas')) mapa.getSource('pzPlantas').setData(vacio); return true; };
})();
