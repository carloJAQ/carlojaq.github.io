// Relojes de aguja de los 90, los mismos de Salud Alto: vueltas, velocidad y la palanca con el cambio puesto
window.pintaRelojes = (() => {
const MN = { vel: [], rpm: [] };
{ // dígito de siete segmentos: a arriba, b c derecha, d abajo, e f izquierda, g al medio
  const dig = (x, y, w, h, t, lista) => { const g = t * .08, m = h / 2, H = (px, py) => 'M' + (px + g + t / 2) + ',' + py + 'l' + t / 2 + ',' + -t / 2 + 'H' + (px + w - g - t) + 'l' + t / 2 + ',' + t / 2 + 'l' + -t / 2 + ',' + t / 2 + 'H' + (px + g + t) + 'z',
      V = (px, py, l) => 'M' + px + ',' + (py + g) + 'l' + t / 2 + ',' + t / 2 + 'V' + (py + l - g - t / 2) + 'l' + -t / 2 + ',' + t / 2 + 'l' + -t / 2 + ',' + -t / 2 + 'V' + (py + g + t / 2) + 'z', z = t / 2;
    lista.push(lista.length); return '<g transform="translate(' + x + ',' + y + ') skewX(-7)">' + [H(0, z), V(w - z, z, m - z), V(w - z, m, m - z), H(0, h - z), V(z, m, m - z), V(z, z, m - z), H(0, m)].map(d => '<path class="s" d="' + d + '"/>').join('') + '</g>'; };
  const P = (cx, cy, r, u) => { const a = (135 + 270 * u) * Math.PI / 180; return (cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * Math.sin(a)).toFixed(1); };
  const arco = (cx, cy, r, a, b, c, w) => '<path d="M' + P(cx, cy, r, a) + 'A' + r + ',' + r + ' 0 ' + (b - a > 2 / 3 ? 1 : 0) + ' 1 ' + P(cx, cy, r, b) + '" fill="none" stroke="' + c + '" stroke-width="' + w + '"/>';
  // esfera con n marcas; cada «paso» marcas lleva una larga y su número
  const esfera = (cx, cy, r, n, paso, num, fs, extra) => { let t = '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" class="cara"/>' + extra;
    for (let i = 0; i <= n; i++) { const g = i % paso === 0, u = i / n; t += '<path d="M' + P(cx, cy, r - 7, u) + 'L' + P(cx, cy, r - (g ? 20 : 13), u) + '" class="mk" stroke-width="' + (g ? 2.8 : 1.3) + '"/>';
      if (g) { const [x, y] = P(cx, cy, r - 20 - fs * .85, u).split(','); t += '<text x="' + x + '" y="' + (+y + fs * .36).toFixed(1) + '" font-size="' + fs + '" text-anchor="middle">' + num(i) + '</text>'; } }
    return t; };
  // la aguja se dibuja apuntando al cero y gira hasta 270°
  const aguja = (id, cx, cy, l, w) => { const p = P(0, 0, l, 0), q = P(0, 0, -l * .2, 0); return '<g transform="translate(' + cx + ',' + cy + ')"><g class="ag" id="' + id + '"><path d="M' + q + 'L' + p + '" stroke-width="' + w + '" stroke-linecap="round"/></g><circle r="' + w * 2.9 + '" class="eje"/></g>'; };
  const lcd = (x, y, w, h) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="3" class="lcd"/>';
  const T = [84, 106, 76], V = [276, 142, 115];
  let h = '', k = '';
  h += esfera(...T, 14, 2, i => i / 2, 15, arco(T[0], T[1], 66, 1800 / 7000, 2700 / 7000, 'var(--mnV)', 6) + arco(T[0], T[1], 66, 5500 / 7000, 1, 'var(--mnX)', 6)) + '<text x="84" y="88" font-size="8.500" text-anchor="middle" class="t2">RPM ×1000</text>';
  k += esfera(...V, 32, 4, i => i * 5, 18, '') + '<text x="276" y="108" font-size="13" text-anchor="middle" font-style="italic" class="t2">km/h</text>';
  h += lcd(61, 145, 46, 18) + '<g id="mnRpm">' + [0, 1, 2, 3].map(i => dig(66 + i * 10, 148, 7.5, 12, 1.9, MN.rpm)).join('') + '</g>';
  k += lcd(238, 192, 76, 42) + '<g id="mnVel">' + [0, 1, 2].map(i => dig(247 + i * 22, 197, 17, 32, 4.2, MN.vel)).join('') + '</g>';
  h += aguja('mnAgR', T[0], T[1], 56, 3); k += aguja('mnAgV', V[0], V[1], 94, 4);
  // los cambios como van en la perilla de la palanca
  h += '<g transform="translate(143,-90)"><path d="M42,201V247M84,201V247M126,201V247M42,224H126" class="pal"/><g id="mnMar">' + [['N', 84, 224], [1, 42, 201], [2, 42, 247], [3, 84, 201], [4, 84, 247], [5, 126, 201], ['R', 126, 247]].map(([t, x, y]) => '<g><circle cx="' + x + '" cy="' + y + '" r="' + (t === 'N' ? 9.500 : 11.500) + '"/><text x="' + x + '" y="' + (y + (t === 'N' ? 4 : 5)) + '" font-size="' + (t === 'N' ? 11 : 14) + '" text-anchor="middle">' + t + '</text></g>').join('') + '</g></g>';
  document.getElementById('mnSvgR').innerHTML = h; document.getElementById('mnSvgV').innerHTML = k;
  const G = q => [...document.querySelectorAll(q)].map(g => [...g.children]); MN.vel = G('#mnVel>g'); MN.rpm = G('#mnRpm>g'); }
const MN_SEG = { 0: 63, 1: 6, 2: 91, 3: 79, 4: 102, 5: 109, 6: 125, 7: 7, 8: 127, 9: 111, N: 84, '-': 64, ' ': 0 };
function mnDigitos(l, t) { t = String(t).padStart(l.length).slice(-l.length); l.forEach((d, i) => d.forEach((p, k) => p.classList.toggle('on', !!(MN_SEG[t[i]] >> k & 1)))); }
const ag = ['mnAgV', 'mnAgR'].map(i => document.getElementById(i)), mar = [...document.getElementById('mnMar').children], gira = (e, u) => { e.style.transform = 'rotate(' + (270 * Math.max(0, Math.min(1, u))).toFixed(1) + 'deg)'; };
let ant = '';
return (v, rpm, g) => { gira(ag[0], v / 160); gira(ag[1], rpm / 7000); const t = Math.round(v) + '|' + Math.round(rpm / 50) * 50 + '|' + g; if (t === ant) return; ant = t; mnDigitos(MN.vel, Math.round(v)); mnDigitos(MN.rpm, Math.round(rpm / 50) * 50); mar.forEach((b, i) => b.classList.toggle('on', i === (g < 0 ? 6 : g))); };
})();
