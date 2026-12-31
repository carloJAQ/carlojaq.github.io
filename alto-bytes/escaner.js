// Conexión con el Ediag por Bluetooth: la misma secuencia que ya funciona en Salud Alto, sin nada más.
const $ = id => document.getElementById(id), sleep = ms => new Promise(r => setTimeout(r, ms));
const med = a => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
let dev = null, chN = null, chW = null, rx = '', pend = null, conectado = false, vuelta = 0, sucio = 0, tarea = null, alLeer = () => {};
const REG = [], reg = t => { REG.push((performance.now() / 1000).toFixed(1) + ' ' + String(t).replace(/[\r\n]+/g, '|').slice(0, 400)); if (REG.length > 300) REG.shift(); };
const estado = t => { $('est').textContent = t; };
const dec = new TextDecoder(), limpia = r => r.replace(/[\r\n>]+/g, ' ').replace(/\s+/g, ' ').trim(), conTiempo = (p, ms, m) => Promise.race([p, sleep(ms).then(() => { throw new Error(m); })]);
function llega(e) { rx += dec.decode(e.target.value, { stream: true }); const k = rx.indexOf('>'); if (k < 0) { if (rx.length > 9000) rx = rx.slice(-4000); return; } const r = rx.slice(0, k + 1); rx = rx.slice(k + 1); if (pend) { const p = pend; pend = null; p(r); } else sucio = 0; }
async function enviar(cmd, ms = 2500) {
  // Solo se pueden mandar ajustes del escáner y lecturas del servicio 21: nada que escriba o mueva algo del auto
  if (!/^(AT(Z|E0|L0|S[01]|H1|CAF1|SP6|SH7E0|FCSH7E0|FCSD30[0-9A-F]{4}|FCSM1|AT0|ST[0-9A-F]{2}|I|RV)|21[0-9A-F]{2})$/.test(cmd)) throw new Error('comando no permitido: ' + cmd);
  if (sucio) { const t = performance.now(); while (sucio && performance.now() - t < 1200) await sleep(30); sucio = 0; }
  if (!conectado && !chW) throw new Error('sin conexión');
  return new Promise((ok, mal) => {
    const t = setTimeout(() => { pend = null; sucio = 1; reg('! sin respuesta a ' + cmd + ' ' + rx.slice(0, 60)); mal(new Error('sin respuesta a ' + cmd)); }, ms);
    rx = ''; pend = r => { clearTimeout(t); ok(r); }; const d = new TextEncoder().encode(cmd + '\r');
    (chW.properties.writeWithoutResponse ? chW.writeValueWithoutResponse(d) : chW.writeValue(d)).catch(e => { clearTimeout(t); pend = null; mal(e); });
  });
}
// Junta las tramas CAN de la respuesta y revisa que no falte ninguna
function mensajes(t) {
  const M = []; let m = null;
  for (let l of t.split(/[\r\n>]+/)) {
    l = l.replace(/\s+/g, '').toUpperCase(); if (!/^7E8(?:[0-9A-F]{2}){1,8}$/.test(l)) continue; const b = l.slice(3).match(/../g).map(h => parseInt(h, 16)), k = b[0] >> 4;
    if (k === 0) { const L = b[0] & 15; M.push({ d: b.slice(1, 1 + L), ok: L > 0 && L < b.length }); m = null; }
    else if (k === 1) { m = { d: b.slice(2), n: ((b[0] & 15) << 8) + b[1], sn: 1, ok: true }; M.push(m); }
    else if (k === 2 && m && m.ok) { if ((b[0] & 15) !== (m.sn & 15)) { m.ok = false; continue; } m.d.push(...b.slice(1)); m.sn++; }
  }
  for (const x of M) if (x.n) { x.sano = x.ok; if (x.d.length < x.n) x.ok = false; x.d = x.d.slice(0, x.n); }      // sano = sin tramas perdidas, aunque el escáner haya cortado antes del final
  return M.filter(x => !(x.d[0] === 0x7F && x.d[2] === 0x78));
}
const K = [0, 160, 89, 60, 43, 35.6];
function decodificar(d) {
  const rpm = (d[35] * 256 + d[36]) / 4, v = d[40]; let g = 0; if (v > 8) for (let i = 1; i < 6; i++) if (Math.abs(rpm / v / K[i] - 1) < .08) g = i;
  return { rpm, v, g, T: d[42] - 40, map: d[41], baro: d[44], iny: (d[23] * 256 + d[24]) / 1000 };
}
async function preparar() {
  let ok = 0; for (const c of ['ATZ', 'ATE0', 'ATL0', 'ATS1', 'ATH1', 'ATCAF1', 'ATSP6', 'ATSH7E0', 'ATFCSH7E0', 'ATFCSD300600', 'ATFCSM1', 'ATAT0', 'ATST10']) {
    let r = ''; try { r = await enviar(c, c === 'ATZ' ? 8000 : 2500); ok++; } catch (e) {} if (/Diag mode/i.test(r)) throw new Error('El escáner quedó en modo Ediag: desenchúfalo 10 segundos y vuelve a conectar'); if (c === 'ATZ') await sleep(300); if (!conectado) return false; }
  if (ok < 3) throw new Error('El escáner no contesta: desenchúfalo 10 segundos'); return true;
}
let largo00 = 0;      // cuántos bytes dice el auto que tiene el bloque 00; con 15 tramas llegan 109
async function leerTodo() {
  await enviar('ATFCSD300F00', 2000); let r; try { r = await enviar('2100', 3000); } finally { try { await enviar('ATFCSD300600', 2000); } catch (e) {} }
  const m = mensajes(r).pop(); if (!m || !m.sano || m.d[0] !== 0x61 || m.d.length < 102) { reg('? ' + limpia(r)); return null; } largo00 = m.n - 2; const d = m.d.slice(2, 111), s = decodificar(d); return s.rpm > 8000 || s.v > 200 || s.map > 120 ? null : { d, s };
}
// Bloque 00 entero. Con espacios, 21 tramas pasan de 512 letras y el escáner se atora; sin espacios caben. Se prueban varios ritmos y queda anotado qué contestó cada uno
const RITMOS = [['140A', '32'], ['1414', '32'], ['1400', '19'], ['0014', '32'], ['1432', '64']]; let ritmo = 0;
async function leerEntero(veces) {
  const L = [], C = []; let mejor = null;
  try {
    await enviar('ATS0');
    for (let k = 0; k < RITMOS.length && L.length < veces; k++) {
      const j = (ritmo + k) % RITMOS.length, [fc, st] = RITMOS[j];
      try {
        await enviar('ATFCSD30' + fc); await enviar('ATST' + st);
        for (let v = 0; v < veces; v++) { const x = await enviar('2100', 6000), m = mensajes(x).pop(); if (!(m && m.ok && m.d[0] === 0x61)) { C.push({ fc, st, x: limpia(x).slice(0, 700) }); if (m && m.sano && (!mejor || m.d.length > mejor.length)) mejor = m.d; if (!L.length) break; continue; } ritmo = j; L.push(hex(m.d.slice(2))); }
      } catch (e) { C.push({ fc, st, x: e.message }); await sleep(600); }
    }
  } finally { for (const c of ['ATS1', 'ATFCSD300600', 'ATST10']) try { await enviar(c); } catch (e) {} }
  return { L, C, ritmo: L.length ? RITMOS[ritmo].join('/') : null, parcial: mejor && !L.length ? hex(mejor.slice(2)) : null };
}
async function bucle() {
  const mi = ++vuelta; let mal = 0;
  try { estado('Preparando el escáner…'); if (!await preparar()) return; } catch (e) { estado(e.message); return; }
  while (mi === vuelta && conectado) {
    if (tarea) { const t = tarea; tarea = null; try { t.ok(await t.f()); } catch (e) { t.mal(e); } try { await enviar('ATFCSD300600'); await enviar('ATST10'); } catch (e) {} continue; }
    let x = null; try { x = await leerTodo(); } catch (e) { reg('! ' + e.message); }
    if (mi !== vuelta) return;
    if (x) { mal = 0; estado('Conectado y leyendo'); alLeer(x.s, x.d, Date.now()); await sleep(200); continue; }
    if (++mal > 2) estado('Sin datos del auto. ¿Contacto puesto?'); await sleep(Math.min(3000, 400 * mal)); if (mal % 8 === 0) { try { await preparar(); } catch (e) { estado(e.message); } }
  }
}
const enCola = f => conectado ? new Promise((ok, mal) => { tarea = { f, ok, mal }; }) : Promise.reject(new Error('Primero conecta el escáner'));
const UN = '49535343-1e4d-4bd9-ba61-23c647249616', UW = '49535343-8841-43f4-a8d4-ecbe34729bb3';
async function abrir() {
  estado('Conectando…'); const sv = await conTiempo(dev.gatt.connect(), 20000, 'El escáner no contestó'); let n = null, w = null, n2 = null, w2 = null;
  for (const s of await conTiempo(sv.getPrimaryServices(), 9000, 'El escáner no contestó')) for (const c of await conTiempo(s.getCharacteristics(), 6000, 'El escáner no contestó')) { const p = c.properties; if (c.uuid === UN) n = c; if (c.uuid === UW) w = c; if (!n2 && (p.notify || p.indicate)) n2 = c; if (!w2 && (p.write || p.writeWithoutResponse)) w2 = c; }
  if (chN) chN.removeEventListener('characteristicvaluechanged', llega); chN = n || n2; chW = w || w2; if (!chN || !chW) throw new Error('No encontré los datos del escáner');
  chN.addEventListener('characteristicvaluechanged', llega); await conTiempo(chN.startNotifications(), 6000, 'El escáner no quiso mandar datos'); rx = ''; pend = null; sucio = 0; conectado = true; $('con').textContent = 'Conectado'; $('con').disabled = true;
  try { await navigator.wakeLock.request('screen'); } catch (e) {} bucle();
}
async function abrirDos() { for (let k = 1; ; k++) try { return await abrir(); } catch (e) { reg('! ' + e.message); try { dev.gatt.disconnect(); } catch (_) {} if (k > 1) throw e; estado('No contestó. Pruebo otra vez…'); await sleep(1300); } }
function corte() { if (!conectado) return; conectado = false; vuelta++; chW = null; if (tarea) { tarea.mal(new Error('Se cortó el Bluetooth')); tarea = null; } $('con').disabled = false; $('con').textContent = 'Conectar'; estado('Se cortó el Bluetooth. Reconectando…'); setTimeout(() => { if (!conectado) abrirDos().catch(() => estado('No pude reconectar. Toca Conectar')); }, 1500); }
$('con').onclick = async () => {
  if (!navigator.bluetooth) { estado('Este navegador no tiene Bluetooth. Abre la página con Google Chrome en Android.'); return; } $('con').disabled = true;
  try { if (!dev) { dev = await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: ['49535343-fe7d-4ae5-8fa9-9fafd205e455', 0xfff0, 0xffe0, 0x18f0, 0xffe5, 0xfff1, 'e7810a71-73ae-499d-8c15-faa9aef0c3f2'] }); dev.addEventListener('gattserverdisconnected', corte); } await abrirDos(); }
  catch (e) { $('con').disabled = false; estado(e.name === 'NotFoundError' ? 'No elegiste escáner' : e.message + '. Cierra Salud Alto, revisa el Bluetooth y toca Conectar.'); }
};
