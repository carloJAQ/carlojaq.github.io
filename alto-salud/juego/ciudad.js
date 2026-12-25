// Río Bueno en 3D: calles, río, relieve y edificios de OpenStreetMap; el color del campo viene del satélite.
// Las casas sin mapear se rellenan con casas típicas del sur: el plano es real, las fachadas no.
window.armarCiudad = function (D, esc, ren, satelite) {
  const C = { D }, H = D.h, P = D.paso, G = 2 * H / P + 1, CH = 250, NC = 2 * H / CH;
  let az = 11; const rnd = () => (az = az * 16807 % 2147483647) / 2147483647;
  const ANCHO = { motorway: 8, primary: 8, secondary: 8, tertiary: 8, minor: 6.6, service: 4.6, track: 3.6 };
  // ---- altura: la misma triangulación de la malla, para que nada flote ni se entierre
  const A = (i, j) => D.alt[j * G + i] / 10;
  const suelo = C.suelo = (x, z) => {
    const u = Math.max(0, Math.min(G - 1.001, (x + H) / P)), v = Math.max(0, Math.min(G - 1.001, (z + H) / P)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
    const p = A(i, j), q = A(i + 1, j), r = A(i, j + 1), s = A(i + 1, j + 1);
    return a + b <= 1 ? p + (q - p) * a + (r - p) * b : s + (r - s) * (1 - a) + (q - s) * (1 - b); };
  // ---- calles
  const T = C.tramos = D.tramos.map((t, id) => { const p = []; for (let i = 0; i < t[7].length; i += 2) p.push([t[7][i], t[7][i + 1]]);
    const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    return { id, a: t[0], b: t[1], k: t[2], una: t[3], puente: t[4], ripio: t[5], n: D.nombres[t[6]], p, s, l: s[s.length - 1], w: ANCHO[t[2]] }; });
  const nodo = i => [D.nodos[i * 2], D.nodos[i * 2 + 1]], sale = C.sale = Array.from({ length: D.nodos.length / 2 }, () => []);
  C.nodo = nodo; T.forEach(t => { sale[t.a].push(t); sale[t.b].push(t); });
  C.en = (t, s) => { s = Math.max(0, Math.min(t.l, s)); let i = 1; while (i < t.s.length - 1 && t.s[i] < s) i++; const a = t.p[i - 1], b = t.p[i], l = t.s[i] - t.s[i - 1] || 1, f = (s - t.s[i - 1]) / l; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, (b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  // tablero de cada puente: recto entre sus dos entradas
  const puentes = T.filter(t => t.puente);
  puentes.forEach(t => { t.ya = suelo(...t.p[0]); t.yb = suelo(...t.p[t.p.length - 1]); });
  const cerca = (t, x, z) => { let m = [1e9]; for (let i = 1; i < t.p.length; i++) { const a = t.p[i - 1], b = t.p[i], dx = b[0] - a[0], dz = b[1] - a[1], q = dx * dx + dz * dz || 1, f = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / q)), d = Math.hypot(x - a[0] - dx * f, z - a[1] - dz * f); if (d < m[0]) { const l = Math.sqrt(q); m = [d, t.s[i - 1] + l * f, dx / l, dz / l]; } } return m; };
  C.enPuente = (x, z) => { for (const t of puentes) { const [d, s] = cerca(t, x, z); if (d < t.w / 2 + 1.2 && s > .01 && s < t.l - .01) return t.ya + (t.yb - t.ya) * s / t.l; } return null; };
  C.alt = (x, z) => { const y = C.enPuente(x, z); return y === null ? suelo(x, z) : y; };
  // rejilla para encontrar la calle más cercana
  const RJ = 40, rej = new Map(), cl = (x, z) => Math.floor(x / RJ) * 1000 + Math.floor(z / RJ);
  T.forEach(t => { for (let s = 0; s <= t.l; s += 12) { const [x, z] = C.en(t, s); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const k = cl(x + i * RJ, z + j * RJ); let g = rej.get(k); if (!g) rej.set(k, g = new Set()); g.add(t); } } });
  C.calle = (x, z, f) => { let m = null; for (const t of rej.get(cl(x, z)) || []) { if (f && !f(t)) continue; const c = cerca(t, x, z); const e = c[0] - (t.k === 'service' || t.k === 'track' ? 0 : 1); if (!m || e < m.e) m = { e, d: c[0], s: c[1], dx: c[2], dz: c[3], t }; } return m; };

  // ---- todo se junta por material y por cuadro de 250 m: pocos dibujos y lo lejano no se dibuja
  const lienzo = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(8, ren.capabilities.getMaxAnisotropy()); t.encoding = THREE.sRGBEncoding; return t; };
  C.lienzo = lienzo;
  const grano = (x, n, col, l = 512, r = 2) => { for (let i = 0; i < n; i++) { x.fillStyle = col[Math.floor(rnd() * col.length)]; x.fillRect(rnd() * l, rnd() * l, r, r); } };
  const L = (o, off) => new THREE.MeshLambertMaterial(Object.assign({ vertexColors: true }, off ? { polygonOffset: true, polygonOffsetFactor: -off, polygonOffsetUnits: -off * 8 } : {}, o));
  const mat = C.mat = {
    vereda: L({ map: lienzo(256, 256, x => { x.fillStyle = '#d8d6cf'; x.fillRect(0, 0, 256, 256); grano(x, 2600, ['#cbc9c1', '#e2e0d9'], 256); x.strokeStyle = '#aeaca4'; x.lineWidth = 3; x.strokeRect(0, 0, 256, 256); x.strokeRect(128, 0, 0, 256); x.strokeRect(0, 128, 256, 0); }) }, 1),
    asfalto: L({ map: lienzo(512, 512, x => { x.fillStyle = '#74767a'; x.fillRect(0, 0, 512, 512); grano(x, 15000, ['#7f8185', '#6a6c70', '#8a8c8f', '#626468']); x.strokeStyle = 'rgba(40,40,44,.45)'; x.lineWidth = 2; for (let i = 0; i < 5; i++) { let a = rnd() * 512, b = rnd() * 512; x.beginPath(); x.moveTo(a, b); for (let k = 0; k < 7; k++) x.lineTo(a += rnd() * 70 - 35, b += rnd() * 60 - 20); x.stroke(); } }) }, 2),
    ripio: L({ map: lienzo(256, 256, x => { x.fillStyle = '#a89c88'; x.fillRect(0, 0, 256, 256); grano(x, 9000, ['#b9ad99', '#978b77', '#c7bca9', '#867b69'], 256, 3); }) }, 2),
    pintura: L({}, 4),
    muro: L({ side: THREE.DoubleSide, map: lienzo(64, 64, x => { x.fillStyle = '#f4f4f4'; x.fillRect(0, 0, 64, 64); for (let i = 0; i < 8; i++) { x.fillStyle = '#c4c4c4'; x.fillRect(0, i * 8, 64, 1.5); x.fillStyle = '#e2e2e2'; x.fillRect(0, i * 8 + 1.5, 64, 1.5); } }) }),
    techo: L({ side: THREE.DoubleSide, map: lienzo(64, 64, x => { x.fillStyle = '#eee'; x.fillRect(0, 0, 64, 64); for (let i = 0; i < 8; i++) { x.fillStyle = '#bdbdbd'; x.fillRect(i * 8, 0, 2.5, 64); } }) }),
    liso: L({ side: THREE.DoubleSide }), hoja: L({ flatShading: true }), vidrio: new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }) };
  const cub = {}, lin = v => Math.pow(v, 2.2), COL = {}; const rgb = h => COL[h] || (COL[h] = [lin((h >> 16 & 255) / 255), lin((h >> 8 & 255) / 255), lin((h & 255) / 255)]);
  const cubo = (m, x, z) => { const i = Math.max(0, Math.min(NC - 1, Math.floor((x + H) / CH))), j = Math.max(0, Math.min(NC - 1, Math.floor((z + H) / CH))), k = m + '|' + i + '|' + j; return cub[k] || (cub[k] = { m, i, j, p: [], n: [], u: [], c: [], ix: [] }); };
  // cuadrilátero (o triángulo) con normal propia; uv en metros
  const cara = (B, pts, col, uv) => { const b = B.p.length / 3, [a, q, r] = pts, ux = q[0] - a[0], uy = q[1] - a[1], uz = q[2] - a[2], vx = r[0] - a[0], vy = r[1] - a[1], vz = r[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1;
    pts.forEach((p, i) => { B.p.push(p[0], p[1], p[2]); B.n.push(nx / l, ny / l, nz / l); B.c.push(col[0], col[1], col[2]); B.u.push(uv ? uv[i][0] : 0, uv ? uv[i][1] : 0); });
    for (let i = 2; i < pts.length; i++) B.ix.push(b, b + i - 1, b + i); };
  const GRIS = [1, 1, 1];
  // cinta pegada al suelo entre dos distancias del eje
  const cinta = (m, t, o0, o1, s0, s1, sube, col, esc2) => {
    const n = Math.max(1, Math.ceil((s1 - s0) / 7)), ss = [s0, s1]; for (let i = 1; i < n; i++) ss.push(s0 + (s1 - s0) * i / n); t.s.forEach(s => { if (s > s0 + .3 && s < s1 - .3) ss.push(s); }); ss.sort((a, b) => a - b);
    let ant = null; for (const s of ss) { const a = C.en(t, Math.max(0, s - .4)), b = C.en(t, Math.min(t.l, s + .4)), c = C.en(t, s); let dx = a[2] + b[2], dz = a[3] + b[3]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const k = 1 / Math.max(.6, dx * c[2] + dz * c[3]);
      const y = (x, z) => (t.puente ? t.ya + (t.yb - t.ya) * s / t.l : suelo(x, z)) + sube, pt = o => { const x = c[0] - dz * o * k, z = c[1] + dx * o * k; return [x, y(x, z), z]; };
      const e = [pt(o0), pt(o1)]; if (ant) { const B = cubo(m, c[0], c[1]), q = [ant[0], ant[1], e[1], e[0]]; cara(B, q, col, q.map(p => [p[0] / esc2, p[2] / esc2])); } ant = e; } };
  const disco = (m, x, z, r, sube, col, e2) => { const B = cubo(m, x, z), q = []; for (let i = 0; i < 14; i++) { const a = -i / 14 * 6.2832, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; q.push([px, suelo(px, pz) + sube, pz]); } cara(B, q, col, q.map(p => [p[0] / e2, p[2] / e2])); };
  const BL = rgb(0xf2f2ec), AM = rgb(0xe8c84a), GR = rgb(0xd9d9d9);
  const VIA = { primary: 1, secondary: 1, tertiary: 1, minor: 1, motorway: 1 };
  const cruce = i => sale[i].filter(t => VIA[t.k] && t.l > 14).length > 2;
  const centro = C.centro = (x, z) => Math.hypot(x + 60, z) < 420;
  for (const t of T) {
    const m = t.ripio ? 'ripio' : 'asfalto', w = t.w / 2, urb = VIA[t.k] && !t.ripio && t.p.every(p => p[1] > -560);
    const ve = urb && centro(...C.en(t, t.l / 2)) ? 3.2 : 1.8; if (urb) cinta('vereda', t, -w - ve, w + ve, 0, t.l, .05, GRIS, 2); else if (t.puente) cinta('vereda', t, -w - 1.5, w + 1.5, 0, t.l, .05, GRIS, 2);
    cinta(m, t, -w, w, 0, t.l, .07, GRIS, t.ripio ? 3 : 6);
    if (t.ripio || !VIA[t.k]) continue;
    const c0 = cruce(t.a) ? 7 : 0, c1 = cruce(t.b) ? 7 : 0, a = c0, b = t.l - c1; if (b - a < 6) continue;
    if (!t.una) { const camino = !urb || t.k === 'secondary'; for (let s = a + 1; s < b - 1; s += camino ? 9 : 6) cinta('pintura', t, -.07, .07, s, Math.min(b, s + (camino ? 4 : 2.6)), .08, camino ? AM : BL, 1); }
    if (!urb || t.k === 'primary') for (const l of [-1, 1]) cinta('pintura', t, l * (w - .35) - .06, l * (w - .35) + .06, a, b, .08, BL, 1);
    if (t.una && t.l > 40) for (let s = t.l * .5; s < b - 8; s += 70) for (const [o0, o1, s0, s1] of [[-.09, .09, 0, 2.2], [-.5, .5, 2.2, 2.45], [-.34, .34, 2.45, 2.8], [-.16, .16, 2.8, 3.2]]) cinta('pintura', t, o0, o1, s + s0, s + s1, .08, BL, 1);
    if (t.l > 34) for (const [lado, n] of [[0, t.a], [1, t.b]]) if (cruce(n)) { const [x, z] = nodo(n); if (!centro(x, z) && t.k === 'minor') continue; const s = lado ? t.l - 9.5 : 7; for (let o = -w + .5; o < w - .3; o += 1) cinta('pintura', t, o, o + .5, s, s + 2.5, .08, BL, 1); }
  }
  sale.forEach((s, i) => { const v = s.filter(t => !t.puente); if (v.length < 2 && s.length < 2) return; const [x, z] = nodo(i), r = Math.max(...s.map(t => t.w)) / 2, pav = s.some(t => !t.ripio); if (s.some(t => t.puente)) return; if (pav && s.some(t => VIA[t.k]) && z > -560) disco('vereda', x, z, r + 1.8, .05, GRIS, 2); disco(pav ? 'asfalto' : 'ripio', x, z, r + .02, .07, GRIS, pav ? 6 : 3); });
  // caminitos de las plazas
  for (const q of D.senderos) { const p = []; for (let i = 0; i < q.length; i += 2) p.push([q[i], q[i + 1]]); const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const t = { p, s, l: s[s.length - 1] }; if (t.l > 1) cinta('vereda', t, -1.3, 1.3, 0, t.l, .05, GRIS, 2); }

  // ---- casas y edificios
  const choca = C.choca = new Map(), KC = 12, ck = (x, z) => Math.floor(x / KC) * 1000 + Math.floor(z / KC);
  const solido = (o, x, z, r) => { for (let i = Math.floor((x - r) / KC); i <= Math.floor((x + r) / KC); i++) for (let j = Math.floor((z - r) / KC); j <= Math.floor((z + r) / KC); j++) { const k = i * 1000 + j; let g = choca.get(k); if (!g) choca.set(k, g = []); g.push(o); } };
  C.cercaDe = (x, z) => choca.get(ck(x, z)) || [];
  const MUROS = [0xf1ead9, 0xe6d3a8, 0xd9b26f, 0xb9c7b0, 0x9db4bd, 0xc98f74, 0xeeeeea, 0xa8b38a, 0xd8c6b2, 0x8fa3a8, 0xe9d9c0, 0xb56b55, 0xdfe4e2, 0x7f8f6d].map(rgb), TECHOS = [0x8f9599, 0x8f9599, 0x7a3b33, 0x9b4a3c, 0x4e6a58, 0x6d7378, 0xa3a8aa, 0x5a4a44].map(rgb), LETR = [0xb5302a, 0x2a5c9c, 0xe0b13a, 0x2f7a4d, 0xf0f0ec, 0x39424a].map(rgb), VID = rgb(0x46545f), MARCO = rgb(0xf0f0ea), PTA = [0x6b4a33, 0x7d2f28, 0x3c5a4a, 0xe5e0d5].map(rgb), ZOC = rgb(0x8d8a84);
  C.ventanas = [];
  for (const [x, z, a, f, d, tipo] of D.casas) {
    const c = Math.cos(a), s = Math.sin(a), W = (u, y, v) => [x + u * c - v * s, y, z + u * s + v * c], F = f / 2, R = d / 2, esq = [[-F, -R], [F, -R], [F, R], [-F, R]].map(([u, v]) => W(u, 0, v)), ys = esq.map(p => suelo(p[0], p[2])), y0 = Math.min(...ys) - .4, y = Math.max(...ys) + .15;
    const h = y + (tipo === 2 ? 5.8 : tipo === 3 ? 4.6 : tipo === 1 ? 3.5 : 2.6), col = MUROS[Math.floor(rnd() * MUROS.length)], te = TECHOS[Math.floor(rnd() * TECHOS.length)], M = cubo('muro', x, z), Te = cubo('techo', x, z), V = cubo('vidrio', x, z), Li = cubo('liso', x, z);
    esq.forEach((p, i) => { const q = esq[(i + 1) % 4], l = i % 2 ? d : f; cara(M, [[q[0], y0, q[2]], [p[0], y0, p[2]], [p[0], h, p[2]], [q[0], h, q[2]]], col, [[l / 2, y0], [0, y0], [0, h], [l / 2, h]]); });
    const e = .45, sube = tipo === 3 ? d * .42 : tipo === 1 || tipo === 2 ? d * .17 : d * .24, cu = h + sube;   // cumbrera paralela a la calle
    const q = (u, yy, v) => W(u, yy, v), k = sube / R * e;
    for (const l of [-1, 1]) cara(Te, l < 0 ? [q(F + e, h - k, -R - e), q(-F - e, h - k, -R - e), q(-F - e, cu, 0), q(F + e, cu, 0)] : [q(-F - e, h - k, R + e), q(F + e, h - k, R + e), q(F + e, cu, 0), q(-F - e, cu, 0)], te, [[0, 0], [f / 1.6, 0], [f / 1.6, 1], [0, 1]]);
    for (const l of [-1, 1]) cara(M, l < 0 ? [q(-F, h, -R), q(-F, h, R), q(-F, cu, 0)] : [q(F, h, R), q(F, h, -R), q(F, cu, 0)], col, [[0, 0], [d / 2, 0], [d / 4, sube]]);
    const hueco = (u, v0, w, al, co, B = V, fuera = .03) => cara(B, [W(u + w / 2, v0, -R - fuera), W(u - w / 2, v0, -R - fuera), W(u - w / 2, v0 + al, -R - fuera), W(u + w / 2, v0 + al, -R - fuera)], co);
    const vent = (u, v0, w, al) => { hueco(u, v0 - .08, w + .18, al + .16, MARCO, V, .02); hueco(u, v0, w, al, VID, V, .05); };
    if (tipo === 1 || tipo === 2) { const n = Math.max(1, Math.round(f / 5)), pu = Math.floor(rnd() * n); for (let i = 0; i < n; i++) { const u = -F + f * (i + .5) / n; i === pu ? (hueco(u - .9, y - .1, 1, 2.2, PTA[Math.floor(rnd() * 4)]), hueco(u + .9, y + .5, 1.8, 1.7, VID)) : hueco(u, y + .5, f / n - 1.2, 1.7, VID); }
      if (rnd() < .75) { const co = LETR[Math.floor(rnd() * 6)]; cara(Li, [W(F * .92, y + 2.45, -R - .12), W(-F * .92, y + 2.45, -R - .12), W(-F * .92, y + 3.05, -R - .12), W(F * .92, y + 3.05, -R - .12)], co); }
      if (tipo === 2) for (let i = 0; i < n * 2; i++) vent(-F + f * (i + .5) / n / 2, y + 3.9, 1.1, 1.2);
    } else { hueco(-F * .1, y - .1, .9, 2.05, PTA[Math.floor(rnd() * 4)]); vent(-F * .6, y + .95, 1.4, 1.05); vent(F * .52, y + .95, 1.5, 1.05); if (tipo === 3) { vent(-F * .45, y + 3.05, 1.1, 1); vent(F * .4, y + 3.05, 1.1, 1); } }
    solido({ t: 0, x, z, c, s, F, R }, x, z, Math.hypot(F, R) + 1);
  }
  const BE = [0xe9e4d8, 0xd9d3c4, 0xc9cfd2, 0xe3d2b0, 0xdedede, 0xc7a58c].map(rgb);
  for (const q of D.edificios) {
    const p = []; for (let i = 0; i < q.length; i += 2) p.push([q[i], q[i + 1]]); let ar = 0, mx = 0, mz = 0; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; ar += a[0] * b[1] - b[0] * a[1]; mx += a[0] / p.length; mz += a[1] / p.length; }); if (ar < 0) p.reverse(); ar = Math.abs(ar) / 2;
    const ys = p.map(a => suelo(a[0], a[1])), y0 = Math.min(...ys) - .4, y = Math.max(...ys), igl = Math.hypot(mx + 261, mz + 51) < 26, h = y + (igl ? 8 : ar > 700 ? 7 : ar > 250 ? 5.6 : 3.4), col = igl ? rgb(0xeee9dc) : BE[Math.floor(rnd() * BE.length)];
    p.forEach((a, i) => { const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .3) return; const M = cubo('muro', mx, mz), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l;
      cara(M, [[b[0], y0, b[1]], [a[0], y0, a[1]], [a[0], h, a[1]], [b[0], h, b[1]]], col, [[0, .02], [0, .02], [0, .02], [0, .02]].map(() => [.5, .06]));
      const n = Math.floor(l / 3.2), V = cubo('vidrio', mx, mz); for (let pi = y + 1; pi + 1.6 < h; pi += 3) for (let k = 0; k < n; k++) { const s = l * (k + .5) / n, w = .8, f = .04, X = u => a[0] + ux * u + uz * f, Z = u => a[1] + uz * u - ux * f; cara(V, [[X(s + w), pi, Z(s + w)], [X(s - w), pi, Z(s - w)], [X(s - w), pi + 1.3, Z(s - w)], [X(s + w), pi + 1.3, Z(s + w)]], VID); }
      solido({ t: 1, a, b, ux, uz, l }, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, l / 2 + 1); });
    const Te = cubo('techo', mx, mz), te = TECHOS[Math.floor(rnd() * TECHOS.length)]; for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(p.map(a => new THREE.Vector2(a[0], a[1])), [])) cara(Te, [c, b, a].map(i => [p[i][0], h + .02, p[i][1]]), te, [c, b, a].map(i => [p[i][0] / 1.6, p[i][1] / 1.6]));
  }
  // cajón simple para mástiles, torre, bombas…
  const caja = C.caja = (m, x, y, z, w, h, d, col, r = 0) => { const B = cubo(m, x, z), c = Math.cos(r), s = Math.sin(r), q = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([u, v]) => [x + (u * c - v * s) / 2, z + (u * s + v * c) / 2]); q.forEach((a, i) => { const b = q[(i + 1) % 4]; cara(B, [[b[0], y, b[1]], [a[0], y, a[1]], [a[0], y + h, a[1]], [b[0], y + h, b[1]]], col, [[.5, .06], [.5, .06], [.5, .06], [.5, .06]]); }); cara(B, [3, 2, 1, 0].map(i => [q[i][0], y + h, q[i][1]]), col); };
  { // torre de la parroquia, frente a la plaza
    const x = -248, z = -51, y = suelo(x, z); caja('muro', x, y - .5, z, 5, 15, 5, rgb(0xeee9dc)); const B = cubo('techo', x, z), q = [[-3, -3], [3, -3], [3, 3], [-3, 3]]; q.forEach((a, i) => { const b = q[(i + 1) % 4]; cara(B, [[x + b[0], y + 14.5, z + b[1]], [x + a[0], y + 14.5, z + a[1]], [x, y + 21, z]], rgb(0x7a3b33), [[0, 0], [1, 0], [.5, 1]]); }); caja('liso', x, y + 21, z, .15, 1.6, .15, BL); caja('liso', x, y + 21.9, z, .15, .15, .9, BL); solido({ t: 0, x, z, c: 1, s: 0, F: 2.5, R: 2.5 }, x, z, 4); }
  { // Fuerte San José: muro bajo de piedra en cuadro con baluartes (forma simplificada)
    const x = 152, z = -537, PI2 = rgb(0x8b8577); for (const [a, b, w, d] of [[0, -14, 30, 1.6], [-14, 0, 1.6, 26], [14, 0, 1.6, 26], [-9, 14, 11, 1.6], [9, 14, 11, 1.6], [-15, -15, 6, 6], [15, -15, 6, 6]]) { caja('liso', x + a, suelo(x + a, z + b) - .6, z + b, w, 2.6, d, PI2); solido({ t: 0, x: x + a, z: z + b, c: 1, s: 0, F: w / 2, R: d / 2 }, x + a, z + b, Math.max(w, d) / 2 + 1); } }
  for (const [n, c, x, z] of D.lugares) if (c === 'fuel') { const y = suelo(x, z) + .1; caja('liso', x, y + 4.4, z, 13, .7, 8, BL); caja('liso', x, y + 4.55, z, 13.1, .3, 8.1, rgb(0xb5302a)); for (const u of [-4.5, 4.5]) { caja('liso', x + u, y - 1, z, .35, 5.4, .35, GR); caja('liso', x + u + 1, y, z, .8, 1.7, .5, rgb(0xb5302a)); solido({ t: 2, x: x + u + .5, z, r: .9 }, x + u, z, 2); } }

  // ---- barandas de los puentes, postes con cables y árboles
  const cab = {}, faroles = C.faroles = [], POS = rgb(0xa29c92);
  for (const t of puentes) { const w = t.w / 2 + 1.35; for (const l of [-w, w]) { for (const y of [.45, .95]) { let an = null; for (let s = 0; s <= t.l + .01; s += t.l / Math.ceil(t.l / 8)) { const [x, z, dx, dz] = C.en(t, s), p = [x - dz * l, t.ya + (t.yb - t.ya) * s / t.l + y, z + dx * l]; if (an) for (const g of [1, -1]) { const q = [an, p, [p[0], p[1] + .12, p[2]], [an[0], an[1] + .12, an[2]]]; cara(cubo('liso', p[0], p[2]), g > 0 ? q : q.reverse(), GR); } an = p; } } for (let s = 1; s < t.l; s += 3) { const [x, z, dx, dz] = C.en(t, s); caja('liso', x - dz * l, t.ya + (t.yb - t.ya) * s / t.l - .4, z + dx * l, .14, 1.5, .14, GR); } }
    for (let s = 14; s < t.l - 8; s += 26) { const [x, z, dx, dz] = C.en(t, s), y = t.ya + (t.yb - t.ya) * s / t.l; caja('liso', x, D.rio - 4, z, 1.6, y - D.rio + 3.4, t.w - 1, rgb(0x9a978f), Math.atan2(dz, dx)); }
    for (const l of [-1, 1]) { let an = null; const w2 = t.w / 2 + 1.5; for (let s = 0; s <= t.l + .01; s += t.l / 10) { const [x, z, dx, dz] = C.en(t, s), y = t.ya + (t.yb - t.ya) * s / t.l, p = [x - dz * l * w2, y + .05, z + dx * l * w2]; if (an) { const q = [an, p, [p[0], p[1] - 1.1, p[2]], [an[0], an[1] - 1.1, an[2]]]; cara(cubo('liso', p[0], p[2]), l > 0 ? q.reverse() : q, rgb(0xb0ada5)); } an = p; } } }
  for (const t of T) { if (!VIA[t.k] || t.puente || t.l < 30) continue; let an = null; const o = -(t.w / 2 + 1.35); for (let s = 14; s < t.l - 9; s += 34) { const [x, z, dx, dz] = C.en(t, s), px = x - dz * o, pz = z + dx * o, y = suelo(px, pz); const r = C.calle(px, pz); if (r && r.t !== t && r.d < r.t.w / 2 + .4) { an = null; continue; }
      const g = Math.atan2(dz, dx); caja('liso', px, y - .3, pz, .24, 8.3, .24, POS, g); caja('liso', px, y + 7.5, pz, .12, .12, 1.6, POS, g); caja('liso', px + dz * .8, y + 6.6, pz - dx * .8, .16, .12, 1.7, GR, g); faroles.push(px + dz * 1.5, y + 6.55, pz - dx * 1.5); solido({ t: 2, x: px, z: pz, r: .18 }, px, pz, 1);
      const p = [px, y + 7.6, pz, dx, dz]; if (an) { const k = Math.floor((px + H) / CH) + '|' + Math.floor((pz + H) / CH), q = cab[k] || (cab[k] = []); for (const d of [-.7, 0, .7]) { const A2 = [an[0] - an[4] * d, an[1], an[2] + an[3] * d], B2 = [p[0] - dz * d, p[1], p[2] + dx * d], M2 = [(A2[0] + B2[0]) / 2, (A2[1] + B2[1]) / 2 - .55, (A2[2] + B2[2]) / 2]; q.push(...A2, ...M2, ...M2, ...B2); } } an = p; } }
  const ico = new THREE.IcosahedronGeometry(1, 0), ip = ico.attributes.position, VE = [0x4c6b34, 0x5d7a3c, 0x3f5d33, 0x6d8543].map(rgb), PI = [0x2f4a33, 0x37543a, 0x2a4430].map(rgb), TR = rgb(0x5d4a3a);
  for (const [x, z, k] of D.arboles) { const y = suelo(x, z), e = .75 + rnd() * .7, B = cubo('hoja', x, z); if (k === 0 && y < D.rio + 1.3) continue; caja('hoja', x, y - .3, z, .28 * e, 2.4 * e, .28 * e, TR);
    if (k === 0 && rnd() < .5) { const c = PI[Math.floor(rnd() * 3)]; for (const [r, b, h] of [[2, 1.4, 4.2], [1.4, 3.8, 3.8]]) for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, b2 = (i + 1) / 6 * 6.283; cara(B, [[x + Math.cos(b2) * r * e, y + b * e, z + Math.sin(b2) * r * e], [x + Math.cos(a) * r * e, y + b * e, z + Math.sin(a) * r * e], [x, y + (b + h) * e, z]], c); } }
    else { const c = VE[Math.floor(rnd() * 4)], rx = (k ? 1.7 : 2.4) * e, ry = (k ? 1.6 : 2.5) * e, cy = y + (k ? 3.2 : 4.1) * e, g = rnd() * 6; for (let i = 0; i < ip.count; i += 3) cara(B, [0, 1, 2].map(j => { const X = ip.getX(i + j), Y = ip.getY(i + j), Z = ip.getZ(i + j); return [x + (X * Math.cos(g) - Z * Math.sin(g)) * rx, cy + Y * ry, z + (X * Math.sin(g) + Z * Math.cos(g)) * rx]; }), c); }
    if (k !== 0 || rnd() < .4) solido({ t: 2, x, z, r: .22 * e }, x, z, 1); }
  // canchas
  for (const q of D.canchas) { const p = []; for (let i = 0; i < q.length; i += 2) p.push(new THREE.Vector2(q[i], q[i + 1])); for (const f of THREE.ShapeUtils.triangulateShape(p, [])) { const t = f.map(i => [p[i].x, suelo(p[i].x, p[i].y) + .04, p[i].y]), nx = (t[1][2] - t[0][2]) * (t[2][0] - t[0][0]) - (t[1][0] - t[0][0]) * (t[2][2] - t[0][2]); cara(cubo('pintura', t[0][0], t[0][2]), nx < 0 ? t.reverse() : t, rgb(0x6f9150)); } }

  C.trozos = Object.values(cub).map(b => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); if (mat[b.m].map) g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); g.setIndex(b.ix); const m = new THREE.Mesh(g, mat[b.m]); m.matrixAutoUpdate = false; m.userData = { x: b.i * CH - H + CH / 2, z: b.j * CH - H + CH / 2 }; m.renderOrder = { vereda: 1, asfalto: 2, ripio: 2, pintura: 3 }[b.m] || 0; esc.add(m); C.tri = (C.tri || 0) + b.ix.length / 3; return m; });
  const mCab = new THREE.LineBasicMaterial({ color: 0x15171a, transparent: true, opacity: .55 }); for (const k in cab) { const [i, j] = k.split('|'), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(cab[k], 3)); const m = new THREE.LineSegments(g, mCab); m.userData = { x: i * CH - H + CH / 2, z: j * CH - H + CH / 2, cerca: 1 }; esc.add(m); C.trozos.push(m); }

  // ---- terreno con la foto satelital encima y grano de pasto de cerca
  { const g = new THREE.BufferGeometry(), p = [], u = [], ix = []; for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { p.push(i * P - H, A(i, j), j * P - H); u.push(i / (G - 1), 1 - j / (G - 1)); if (i < G - 1 && j < G - 1) { const a = j * G + i; ix.push(a, a + G, a + 1, a + 1, a + G, a + G + 1); } }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals();
    const det = lienzo(256, 256, x => { x.fillStyle = '#c4c4c4'; x.fillRect(0, 0, 256, 256); grano(x, 9000, ['#a6a6a6', '#dedede', '#989898', '#d0d0d0'], 256); }); det.encoding = THREE.LinearEncoding;
    const m = mat.terreno = new THREE.MeshLambertMaterial({ map: satelite }); m.onBeforeCompile = s => { s.uniforms.det = { value: det }; s.fragmentShader = 'uniform sampler2D det;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n float lu=dot(diffuseColor.rgb,vec3(.3,.6,.1)); diffuseColor.rgb=mix(vec3(lu),diffuseColor.rgb,1.25)*2.1; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.19,.055),.5); diffuseColor.rgb*=texture2D(det,vUv*420.).r*1.35;'); };
    esc.add(new THREE.Mesh(g, m)); }
  { const a = C.agua = new THREE.Mesh(new THREE.PlaneGeometry(2 * H, 2 * H), new THREE.MeshStandardMaterial({ color: 0x2f4d50, roughness: .22, metalness: .1, envMapIntensity: .45 })); a.rotation.x = -Math.PI / 2; a.position.y = D.rio; esc.add(a); }
  return C;
};
