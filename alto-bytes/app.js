// Pruebas guiadas. Cada paso avanza solo cuando el auto cumple la condición el tiempo pedido.
const parado = s => s.v < 2 && s.rpm > 400, ral = s => parado(s) && s.rpm < 1500, cal = s => ral(s) && s.T >= 80, r = (s, a, b) => parado(s) && s.rpm > a && s.rpm < b, a60 = (s, g) => s.v >= 54 && s.v <= 66 && s.g === g;
const PR = [
  { b: 37, n: 'Ralentí que pide el computador', d: 'Motor frío, a primera hora. Unos 10 minutos.', p: [{ t: 'Parte el motor frío y no toques el acelerador', f: 'Espero el motor en ralentí y bajo 50 °C', c: s => ral(s) && s.T < 50, s: 45 }, { t: 'Déjalo calentar en ralentí', f: 'Espero que llegue a 80 °C', c: s => cal(s), s: 2, sube: s => (s.T - 10) / 70 }, { t: 'Sigue en ralentí, ya caliente', f: 'Espero el motor en ralentí y caliente', c: cal, s: 45 }] },
  { b: 58, n: 'Válvula de ralentí', d: 'Detenido y caliente. Unos 3 minutos.', p: [['Todo apagado: luces y ventilador', 0], ['Prende el ventilador al máximo', 6], ['Apaga el ventilador', 6], ['Prende las luces altas', 6], ['Apaga las luces', 6]].map(x => ({ t: x[0], pre: x[1], f: 'Espero el motor en ralentí y sobre 80 °C', c: cal, s: 20 })) },
  { b: 59, n: 'Acelerador: posición', d: 'Resuelto con tus viajes. En reposo marca 44.', listo: 1, p: [{ t: 'Ralentí, sin acelerar', f: 'Espero el motor en ralentí', c: ral, s: 15 }, { t: 'Acelera suave y mantén 2.000 rpm', f: 'Busca entre 1.800 y 2.300 rpm', c: s => r(s, 1800, 2300), s: 15 }, { t: 'Ahora mantén 3.000 rpm', f: 'Busca entre 2.700 y 3.300 rpm', c: s => r(s, 2700, 3300), s: 15 }, { t: 'Suelta y vuelve a ralentí', f: 'Espero el motor en ralentí', c: ral, s: 10 }] },
  { b: 64, n: 'Acelerador: cuánto se abre', d: 'Resuelto con tus viajes. Suelto marca 0.', listo: 1, m: 1, p: [{ t: 'Maneja a 60 en tercera', f: 'Busca 60 km/h en 3ª', c: s => a60(s, 3), s: 15 }, { t: 'Pasa a quinta y sigue a 60', f: 'Busca 60 km/h en 5ª', c: s => a60(s, 5), s: 15 }] },
  { b: 45, n: 'Válvula de vapores de bencina', d: 'Manejando, con el motor caliente. Hazla antes y después de cargar.', m: 1, p: [{ t: 'Detenido, en ralentí', f: 'Espero el motor en ralentí y sobre 80 °C', c: cal, s: 15 }, { t: 'Maneja normal, entre 50 y 90', f: 'Cuenta solo entre 50 y 90 km/h', c: s => s.v >= 50 && s.v <= 90, s: 180 }] },
  { b: 44, n: 'Presión del ambiente', d: 'Subiendo un cerro, 250 metros o más.', m: 1, alt: 1, p: [{ t: 'Abajo, detenido', f: 'Espero que estés detenido', c: s => s.v < 2, s: 15 }, { t: 'Sube el cerro y detente arriba', f: 'Cuando estés arriba y detenido, toca el botón', boton: 'Ya estoy arriba', c: s => s.v < 2, s: 15 }] }
];
// ---- Guardado: base propia, para no llenar la de Salud Alto ----
const db = new Promise((ok, mal) => { const q = indexedDB.open('alto-bytes', 1); q.onupgradeneeded = () => q.result.createObjectStore('pruebas', { keyPath: 'id' }); q.onsuccess = () => ok(q.result); q.onerror = () => mal(q.error); });
const guardar = async x => { const t = (await db).transaction('pruebas', 'readwrite'); t.objectStore('pruebas').put(x); return new Promise((ok, mal) => { t.oncomplete = ok; t.onerror = () => mal(t.error); }); };
const todas = async () => { const q = (await db).transaction('pruebas').objectStore('pruebas').getAll(); return new Promise((ok, mal) => { q.onsuccess = () => ok(q.result); q.onerror = () => mal(q.error); }); };
const hex = d => Array.from(d, b => b.toString(16).padStart(2, '0')).join('');
let P = null, altura = null, verB = 58;
const voz = t => { try { const u = new SpeechSynthesisUtterance(t); u.lang = 'es-CL'; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {} }, vibra = x => { try { navigator.vibrate(x); } catch (e) {} };
async function lista() {
  const T = await todas(); $('pru').innerHTML = PR.map((x, i) => { const h = T.filter(y => y.byte === x.b && y.completa).pop(); return '<div class="it"><div><b>Byte ' + x.b + ' · ' + x.n + '</b><small>' + x.d + (h ? ' <span class="ya">Hecha el ' + new Date(h.id).toLocaleDateString('es-CL', { day: 'numeric', month: 'short' }) + '</span>' : '') + '</small></div>' + (x.listo ? '<span class="ya">Listo</span></div>' : '<button data-i="' + i + '">' + (h ? 'Repetir' : 'Empezar') + '</button></div>'); }).join('');
}
$('pru').onclick = e => { const b = e.target.closest('button'); if (b) empezar(PR[b.dataset.i]); };
function modo(on) { $('cor').hidden = !on; $('lis').hidden = $('blq').hidden = $('ent').hidden = on; if (on) { $('res').hidden = true; scrollTo(0, 0); } }
function empezar(pr) {
  if (!conectado) { estado('Primero toca Conectar'); scrollTo(0, 0); return; }
  P = { pr, i: -1, id: Date.now(), F: [], gps: null }; verB = pr.b; $('vBn').textContent = 'byte ' + pr.b; $('tit').textContent = 'Byte ' + pr.b + ' · ' + pr.n; altura = null;
  if (pr.alt && navigator.geolocation) P.gps = navigator.geolocation.watchPosition(x => { altura = x.coords.altitude; }, () => {}, { enableHighAccuracy: true });      // solo se guarda la altura, nunca el lugar
  modo(true); paso();
}
function paso() { P.i++; const k = P.pr.p[P.i]; if (!k) return terminar(true); P.lleva = 0; P.ult = 0; P.desde = Date.now() + (k.pre || 0) * 1000; P.toco = !k.boton; $('paso').textContent = k.t; $('dice').textContent = k.f; $('bar').style.width = '0'; $('cual').textContent = 'Paso ' + (P.i + 1) + ' de ' + P.pr.p.length + (P.pr.m ? '. No mires el teléfono: te aviso por voz.' : ''); $('bot').hidden = !k.boton; $('bot').textContent = k.boton || ''; vibra(P.i ? [80, 60, 80] : 60); voz(k.t); }
$('bot').onclick = () => { P.toco = true; $('bot').hidden = true; };
alLeer = (s, d, t) => {
  $('vivo').hidden = false; $('vR').textContent = Math.round(s.rpm); $('vV').textContent = s.v; $('vT').textContent = s.T; $('vB').textContent = d[verB]; if (!P || !P.pr) return;
  const k = P.pr.p[P.i], va = P.toco && t >= P.desde && k.c(s); P.F.push([t - P.id, P.i, va ? 1 : 0, altura == null ? null : Math.round(altura), hex(d)]);
  if (va && P.ult) P.lleva += Math.min(3, (t - P.ult) / 1000); P.ult = va ? t : 0;
  $('dice').textContent = va ? 'Bien, mantén así' : t < P.desde ? 'Hazlo ahora' : k.f; $('bar').style.width = Math.min(100, 100 * (k.sube && !va ? Math.max(0, k.sube(s)) : P.lleva / k.s)) + '%'; if (P.lleva >= k.s) paso();
};
function resumir(F, pr) { return pr.p.map((k, i) => { const V = F.filter(f => f[1] === i && f[2]).map(f => { const d = f[4].match(/../g).map(h => parseInt(h, 16)); return { b: d[pr.b], ...decodificar(d), al: f[3] }; }); const B = V.map(x => x.b); return V.length ? { paso: k.t, n: V.length, med: med(B), min: Math.min(...B), max: Math.max(...B), rpm: Math.round(med(V.map(x => x.rpm))), kmh: med(V.map(x => x.v)), T: med(V.map(x => x.T)), alt: med(V.map(x => x.al).filter(x => x != null)) } : null; }).filter(Boolean); }
async function terminar(ok) {
  const p = P; P = null; if (p.gps != null) navigator.geolocation.clearWatch(p.gps); modo(false); const R = resumir(p.F, p.pr); if (!R.length) return;
  await guardar({ id: p.id, byte: p.pr.b, completa: ok, pasos: R, filas: p.F, subido: false }); vibra([150, 80, 150]); if (ok) voz('Prueba terminada');
  $('res').hidden = false; $('res').innerHTML = '<h2>' + (ok ? 'Prueba terminada' : 'Prueba cortada, guardé lo que alcanzó') + '</h2><table><tr><th>Byte ' + p.pr.b + '</th><th>valor</th><th>mín–máx</th><th>rpm</th></tr>' + R.map(x => '<tr><td>' + x.paso + '</td><td><b>' + Math.round(x.med) + '</b></td><td>' + x.min + '–' + x.max + '</td><td>' + x.rpm + '</td></tr>').join('') + '</table>'; lista(); subir();
}
$('can').onclick = () => { if (P && P.pr) terminar(false); else if (P) P.para = true; };
// ---- Búsqueda de bloques: 21 01 a 21 FF, de a 16, volviendo entremedio a la lectura normal ----
async function preguntar(i, F = 1) { const h = i.toString(16).toUpperCase().padStart(2, '0'); let m = null; for (let k = 0; k <= F; k++) { const x = await enviar('21' + h, 2500); if (/Diag mode/i.test(x)) throw new Error('El escáner quedó en modo Ediag: desenchúfalo 10 segundos'); m = mensajes(x).pop(); if (m && m.d[0] === 0x7F) return { no: m.d[2] }; if (m && m.d[0] === 0x61 && m.d[1] === i) { if (m.ok || m.sano) return { d: m.d.slice(2), n: m.n ? m.n - 2 : m.d.length - 2, corto: !m.ok }; } else return { nada: 1 }; } return { d: m.d.slice(2), malo: 1 }; }
$('bus').onclick = async () => {
  if (!conectado) { estado('Primero toca Conectar'); scrollTo(0, 0); return; }
  const id = Date.now(), H = {}, NO = {}; let nada = 0, fallas = 0, fin = 0; const q = P = { para: false }; verB = 58; modo(true); $('bot').hidden = true; $('tit').textContent = 'Buscar bloques nuevos'; $('paso').textContent = 'Preguntando… no te muevas'; $('cual').textContent = 'Deja la pantalla encendida y el auto detenido.';
  let s0 = null; const antes = alLeer; alLeer = (s, d, t) => { s0 = s; antes(s, d, t); }; const vigila = () => { if (q.para) throw new Error('Búsqueda cancelada'); if (s0 && s0.v > 3) throw new Error('El auto se movió: haz la búsqueda detenido'); };
  const leer = async (F, i0, n) => enCola(async () => { await enviar('ATFCSD300F00'); await enviar('ATST19'); for (let k = i0; k < i0 + n; k++) await F(k); });
  let error = ''; try {
    for (let i = 1; i < 256; i += 16) { vigila(); await leer(async k => { if (k > 255) return; try { const x = await preguntar(k); fallas = 0; if (x.d) H[k] = { malo: x.malo, corto: x.corto, n: x.n, L: [hex(x.d)] }; else if (x.no != null) NO[x.no] = (NO[x.no] || 0) + 1; else nada++; } catch (e) { if (/Ediag/.test(e.message)) throw e; nada++; if (++fallas >= 5) throw new Error('El escáner dejó de contestar'); } fin = k; }, i, 16); $('bar').style.width = i / 2.56 + '%'; $('dice').textContent = 'Van ' + fin + ' de 255. Encontrados: ' + Object.keys(H).length; await sleep(700); }
    const B = Object.keys(H).map(Number).slice(0, 16);
    if (B.length) for (const [t, c, m] of [['Déjalo en ralentí', ral, 'ralenti'], ['Acelera suave y mantén 2.500 rpm', s => r(s, 2200, 2900), 'acelerado']]) {
      $('paso').textContent = t; voz(t); const t0 = Date.now(); s0 = null; let bien = 0; while (bien < 3 && Date.now() - t0 < 60000) { vigila(); await sleep(400); $('dice').textContent = s0 && c(s0) ? 'Bien, mantén así' : 'Espero que el motor esté así'; if (s0 && c(s0)) bien++; else bien = 0; } if (bien < 3) continue;
      for (let v = 0; v < 5; v++) { vigila(); await leer(async j => { try { const x = await preguntar(B[j], 0); if (x.d && !x.malo) (H[B[j]][m] = H[B[j]][m] || []).push(hex(x.d)); } catch (e) {} }, 0, B.length); $('bar').style.width = (v + 1) * 20 + '%'; await sleep(400); }
    }
  } catch (e) { error = e.message; }
  alLeer = antes; P = null; modo(false); const L = Object.keys(H); await guardar({ id, byte: 'bloques', completa: fin === 255, pasos: [{ hasta: fin, encontrados: L.length, nada, no: NO, largo00 }], bloques: H, error, subido: false, reg: REG.slice(-60) }); vibra([150, 80, 150]);
  $('res').hidden = false; $('res').innerHTML = '<h2>' + (error || (L.length ? 'Encontré ' + L.length + (L.length === 1 ? ' bloque nuevo' : ' bloques nuevos') : 'El auto no tiene otros bloques')) + '</h2><p>' + (L.length ? 'Contestan: ' + L.map(k => (+k).toString(16).toUpperCase().padStart(2, '0') + ' (' + H[k].L[0].length / 2 + ' bytes)').join(', ') + '.' : 'Revisé hasta el ' + fin + ' de 255.') + (largo00 > 109 ? ' El bloque 00 tiene ' + (largo00 - 109) + ' bytes que aún no vemos: usa «Leer el final».' : '') + '</p>'; voz('Búsqueda terminada'); subir();
};
// ---- El final del bloque 00: ralentí y acelerado, para ver cuáles de esos bytes cambian ----
$('fin').onclick = async () => {
  if (!conectado) { estado('Primero toca Conectar'); scrollTo(0, 0); return; }
  const id = Date.now(), q = P = { para: false }, R = []; let s0 = null, error = ''; const antes = alLeer; alLeer = (s, d, t) => { s0 = s; antes(s, d, t); };
  modo(true); $('bot').hidden = true; $('tit').textContent = 'Final del bloque 00'; $('cual').textContent = 'Detenido, en neutro y con freno de mano.';
  try {
    for (const [k, t, c] of [[0, 'Déjalo en ralentí', ral], [1, 'Acelera suave y mantén 2.500 rpm', s => r(s, 2200, 2900)]]) {
      $('paso').textContent = t; voz(t); $('bar').style.width = k * 50 + '%'; const t0 = Date.now(); let bien = 0; s0 = null;
      while (bien < 3) { if (q.para) throw new Error('Lectura cancelada'); if (Date.now() - t0 > 60000) throw new Error('No llegó a las vueltas pedidas'); await sleep(400); if (s0 && c(s0)) bien++; else bien = 0; $('dice').textContent = bien ? 'Bien, mantén así' : 'Espero que el motor esté así'; }
      const x = await enCola(() => leerEntero(5)); R.push({ paso: t, ...x }); if (!x.L.length) break;
    }
  } catch (e) { error = e.message; }
  alLeer = antes; P = null; modo(false); const L = R.length && R[0].L[0], bien = !!L; if (!R.length && !error) error = 'No pude leer';
  await guardar({ id, byte: 'final00', completa: bien && !error, pasos: [{ largo00, ritmo: R[0] && R[0].ritmo, leidos: R.map(x => x.L.length), final: bien ? L.slice(218) : null }], partes: R, error, reg: REG.slice(-60), subido: false }); vibra([150, 80, 150]);
  let h = ''; if (bien) for (let i = 109; i < L.length / 2; i++) { const v = R.map(x => med(x.L.map(y => parseInt(y.substr(i * 2, 2), 16)))); if (v.some(y => y !== 255)) h += '<tr><td>Byte ' + i + '</td>' + [0, 1].map(k => '<td>' + (v[k] == null ? '–' : Math.round(v[k])) + '</td>').join('') + '</tr>'; }
  $('res').hidden = false; $('res').innerHTML = '<h2>' + (bien ? 'Leí el bloque entero: ' + L.length / 2 + ' bytes' : error || 'El escáner no pudo con el bloque entero') + '</h2>' + (bien ? h ? '<table><tr><th>Los nuevos</th><th>ralentí</th><th>2.500</th></tr>' + h + '</table>' : '<p>Los bytes del final vienen todos vacíos.</p>' : '<p>Quedó anotado lo que contestó, para revisarlo.</p>'); voz('Lectura terminada'); subir();
};
// ---- Nube: la misma clave y el mismo teléfono de Salud Alto ----
const NB = 'https://gdrnstimuliiyxsmvujq.supabase.co/rest/v1/rpc/alto_subir', PUB = 'sb_publishable_3Ox4PASAN0vgxZdWrUWz9Q_Yt0akP5X', aj = (k, v) => { try { if (v === undefined) return localStorage.getItem('sa_' + k) || ''; localStorage.setItem('sa_' + k, v); } catch (e) { return ''; } }; let subiendo = false;
function equipo() { let e = aj('nubeEquipo'); if (!e) { e = 'tel-' + hex(crypto.getRandomValues(new Uint8Array(4))); aj('nubeEquipo', e); } return e; }
async function gz(t) { if (typeof CompressionStream === 'undefined') return t; const u = new Uint8Array(await new Response(new Blob([t]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); }
async function subir() {
  if (subiendo) return; subiendo = true; let m = '';
  try {
    const L = (await todas()).filter(x => !x.subido); if (!aj('nubeClave')) m = L.length ? L.length + ' sin subir. Escribe la clave de la nube, la misma de Salud Alto:' : 'Escribe la clave de la nube, la misma de Salud Alto:';
    else { for (const x of L) { $('nub').textContent = 'Subiendo…'; const q = await fetch(NB, { method: 'POST', headers: { apikey: PUB, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_clave: aj('nubeClave'), p_equipo: equipo(), p_tipo: 'prueba', p_id: x.id, p_resumen: { byte: x.byte, completa: x.completa, pasos: x.pasos }, p_datos: await gz(JSON.stringify(x)) }) });
      if (!q.ok) { const e = await q.json().catch(() => ({})); if (e.code === '28000') { aj('nubeClave', ''); throw new Error('La clave no es correcta. Escríbela de nuevo:'); } throw new Error('No se pudo subir. Lo intento de nuevo solo.'); } x.subido = true; await guardar(x); }
      const n = (await todas()).length; m = n ? 'Todo subido: ' + n + (n === 1 ? ' resultado.' : ' resultados.') : 'Lista. Cada resultado sube solo.'; }
  } catch (e) { m = /Failed to fetch|NetworkError/.test(e.message) ? 'Sin internet. Guardado en el teléfono; sube cuando vuelva.' : e.message; }
  subiendo = false; $('nub').textContent = m; $('nubC').hidden = !!aj('nubeClave');
}
$('nubOk').onclick = () => { const k = $('cla').value.trim().toLowerCase().replace(/[\s-]+/g, '').replace(/(.{4})(?=.)/g, '$1-'); if (k.length !== 19) { $('nub').textContent = 'La clave tiene 16 letras y números.'; return; } aj('nubeClave', k); subir(); };
addEventListener('online', subir); setInterval(subir, 60000); lista(); subir();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
