/* Ediag Elite BLE (ELM327 v1.4b) simulado para Salud Alto.
 * Se inyecta en la página ANTES de que cargue (page.addInitScript) y reemplaza navigator.bluetooth.
 * También se puede pegar en la consola de Chrome (antes de tocar «Conectar»).
 *
 * Control desde la prueba: window.__ediag
 *   .cfg      { latMin, latMax, latAT, trozoMs, largoDatos, voltOn, voltOff }
 *   .falla    { noData, diag, perder, perderTrozo, basura, basuraSoloLargo, saltoSec, lenta, lentaMs, lentaSoloLargo, cuelgaLargo }
 *             perder/basura/saltoSec/lenta son contadores (cuántas respuestas afectar; se descuentan solos).
 *             perder y saltoSec actúan sobre la próxima lectura LARGA; perderTrozo = índice del trozo de 20 bytes (-1 = el último, el que trae «>»).
 *             cuelgaLargo: con flow control largo el Ediag no contesta nada (como se colgaba antes).
 *   .quieto   true = el auto se queda en ralentí (no arranca solo)
 *   .sim      modelo de motor (Object.create(demoSim) de la página)
 *   .cortarBLE(msSinConexion)   se corta el GATT; vuelve a aceptar conexión después de ms
 *   .desenchufar(ms)            igual que cortarBLE, y además borra el «Diag mode» (reinicio por corriente)
 *   .fc()     block size del flow control vigente (6 = corto, 15 = largo)
 *   .log      comandos recibidos [{t, c}]
 *   .enviados claves "rpm4|kmh|map" de cada bloque 21 00 entregado (para detectar datos corruptos aceptados)
 *   .stats    contadores (respuestas, trozos, largos, cortos, tramasLargo...)
 */
(() => {
  if (window.__ediag) return;
  const E = window.__ediag = {
    cfg: { latMin: 60, latMax: 120, latAT: 12, trozoMs: 9, largoDatos: 110, voltOn: 14.2, voltRal: 13.9, voltOff: 12.5 },
    falla: { noData: false, diag: false, perder: 0, perderTrozo: 2, basura: 0, basuraSoloLargo: false, saltoSec: 0, lenta: 0, lentaMs: 5000, lentaSoloLargo: false, cuelgaLargo: false },
    quieto: true, sim: null, log: [], enviados: new Set(), ultTramas: [],
    stats: { respuestas: 0, trozos: 0, largos: 0, cortos: 0, noData: 0, perdidas: 0, basura: 0, saltos: 0, lentas: 0, colgadas: 0, stopped: 0, conexiones: 0 },
  };
  const hex = b => b.toString(16).toUpperCase().padStart(2, '0');
  const rnd = (a, b) => a + Math.random() * (b - a);

  // ---------- modelo de motor ----------
  let tSim = 0;
  function motor() {
    if (!E.sim) {
      if (typeof demoSim === 'undefined') throw new Error('demoSim no existe todavía');
      E.sim = Object.create(demoSim); E.sim.reset(); E.sim.ect = 88; tSim = performance.now();
    }
    const now = performance.now(), dt = Math.min(2, (now - tSim) / 1000); tSim = now;
    for (let k = 0; k < 5; k++) {
      if (E.quieto && E.sim.fase === 'ralenti' && !E.sim.pedido) E.sim.tf = 0;   // no arranca solo
      E.sim.paso(dt / 5);
    }
    const d = E.sim.bytes();
    while (d.length < E.cfg.largoDatos) d.push((0x30 + d.length) & 255);       // bytes extra fijos (el bloque real es >100)
    return d;
  }

  // ---------- ISO-TP: tramas tal como las imprime el ELM con ATH1 ATS1 ATCAF1 ----------
  // bs = tramas de continuación que la ECU manda antes de esperar otro flow control (0 = todas)
  function tramas(payload, bs) {
    const L = payload.length, out = [];
    if (L <= 7) { out.push(['7E8', hex(L), ...payload.map(hex), ...Array(7 - L).fill('55')].join(' ')); return out; }
    out.push(['7E8', '1' + ((L >> 8) & 15).toString(16).toUpperCase(), hex(L & 255), ...payload.slice(0, 6).map(hex)].join(' '));
    let i = 6, sn = 1;
    while (i < L && (!bs || sn <= bs)) {
      const p = payload.slice(i, i + 7);
      out.push(['7E8', '2' + (sn & 15).toString(16).toUpperCase(), ...p.map(hex), ...Array(7 - p.length).fill('55')].join(' '));
      i += 7; sn++;
    }
    return out;
  }

  // ---------- estado del ELM ----------
  let fcBS = 0;            // block size del flow control: ATFCSD300600 -> 6, ATFCSD300F00 -> 15, ATFCSD300000 -> 0 (sin límite)
  let headers = true, espacios = true;
  let ocupado = null;      // timers de la respuesta en curso
  let linea = '';

  // ---------- GATT ----------
  let disponibleDesde = 0;
  class Car extends EventTarget {}
  let chN = null, chW = null;
  const dev = new EventTarget();
  dev.name = '9TBC-EDIAG'; dev.id = 'sim-ediag';
  dev.gatt = {
    connected: false, device: dev,
    async connect() {
      await new Promise(r => setTimeout(r, 80));
      if (performance.now() < disponibleDesde) throw Object.assign(new Error('Connection attempt failed.'), { name: 'NetworkError' });
      E.stats.intentos = (E.stats.intentos || 0) + 1; this.connected = true; E.stats.conexiones++;
      return servidor();
    },
    disconnect() { cortar(); }
  };
  function cortar() {
    if (!dev.gatt.connected) return;
    dev.gatt.connected = false; cancelar(); linea = '';
    if (chN) chN._vivo = false;
    dev.dispatchEvent(new Event('gattserverdisconnected'));
  }
  E.cortarBLE = (ms = 500) => { disponibleDesde = performance.now() + ms; cortar(); };
  E.desenchufar = (ms = 4000) => { E.cortarBLE(ms); setTimeout(() => { E.falla.diag = false; fcBS = 0; headers = true; }, ms); };
  E.dev = dev;
  E.fc = () => fcBS;       // block size vigente en el «ELM»

  function servidor() {
    // objetos nuevos en cada conexión, como Chrome (el mapa de atributos se borra al desconectar)
    const n = new Car(); n.uuid = '49535343-1e4d-4bd9-ba61-23c647249616'; n.properties = { notify: true, read: false, write: false, writeWithoutResponse: false };
    n._vivo = false; n.value = null;
    n.startNotifications = async () => { if (!dev.gatt.connected) throw new Error('GATT desconectado'); n._vivo = true; return n; };
    const w = new Car(); w.uuid = '49535343-8841-43f4-a8d4-ecbe34729bb3'; w.properties = { notify: false, write: true, writeWithoutResponse: true };
    w.writeValueWithoutResponse = async d => recibir(d);
    w.writeValue = async d => recibir(d);
    chN = n; chW = w;
    const sv = { uuid: '49535343-fe7d-4ae5-8fa9-9fafd205e455', getCharacteristics: async () => [n, w] };
    return { connected: true, device: dev, getPrimaryServices: async () => { if (E.falla.mudoGatt > 0) { E.falla.mudoGatt--; await new Promise(() => {}); } return [sv]; }, getPrimaryService: async () => sv };
  }

  // notificación BLE (máx 20 bytes)
  function notificar(bytes) {
    if (!dev.gatt.connected || !chN || !chN._vivo) return;
    E.stats.trozos++;
    chN.value = new DataView(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
    chN.dispatchEvent(new Event('characteristicvaluechanged'));
  }
  function cancelar() { if (ocupado) { ocupado.forEach(clearTimeout); ocupado = null; } }
  // manda el texto partido en trozos de 20 bytes; demora = latencia antes del primer trozo
  function responder(txt, demora, opc = {}) {
    let enc = typeof txt === 'string' ? new TextEncoder().encode(txt + (opc.sinPrompt ? '' : opc.espera ? '\r' : '\r\r>')) : txt;
    const timers = [];
    let t = demora, k = 0;
    for (let i = 0; i < enc.length; i += 20, k++) {
      const trozo = enc.slice(i, i + 20), ultimo = !opc.espera && i + 20 >= enc.length;
      const perder = opc.perderTrozo != null && (k === opc.perderTrozo || (opc.perderTrozo < 0 && ultimo));
      timers.push(setTimeout(() => { if (ultimo) ocupado = null; if (!perder) notificar(trozo); }, t));   // el ELM queda libre al mandar «>»
      t += E.cfg.trozoMs;
    }
    // el ELM va mandando las tramas y recién cierra con «>» cuando se le acaba la espera (ATST)
    if (opc.espera) timers.push(setTimeout(() => { ocupado = null; notificar(new TextEncoder().encode('\r>')); }, t - E.cfg.trozoMs + opc.espera));
    ocupado = timers;
    E.stats.respuestas++;
  }

  function recibir(d) {
    if (!dev.gatt.connected) return Promise.reject(Object.assign(new Error('GATT Server is disconnected.'), { name: 'NetworkError' }));
    if (d.length > 20) return Promise.reject(new Error('escritura > 20 bytes'));
    const txt = new TextDecoder().decode(d);
    for (const ch of txt) {
      if (ch === '\r') { const c = linea.trim().toUpperCase().replace(/\s+/g, ''); linea = ''; comando(c); }
      else {
        // como el ELM real: un carácter que llega mientras responde interrumpe la respuesta
        if (ocupado && !linea) { cancelar(); E.stats.stopped++; responder('STOPPED', 2); }
        linea += ch;
      }
    }
    return Promise.resolve();
  }

  function comando(c) {
    if (!c) return;
    E.log.push({ t: performance.now(), c });
    const F = E.falla, lat = () => rnd(E.cfg.latMin, E.cfg.latMax);
    if (F.diag) return responder('Tip: Diag mode', E.cfg.latAT);
    if (c === 'ATZ') { fcBS = 0; headers = true; espacios = true; return responder('\r\rELM327 v1.4b', 300); }
    if (c === 'ATRV') {
      const rpm = E.sim ? E.sim.rpm : 0;
      const v = F.noData ? E.cfg.voltOff : rpm > 1200 ? E.cfg.voltOn : E.cfg.voltRal;
      return responder((v + rnd(-0.05, 0.05)).toFixed(1) + 'V', E.cfg.latAT);
    }
    if (c === 'ATI') return responder('ELM327 v1.4b', E.cfg.latAT);
    if (c.startsWith('ATFCSD')) { const bs = parseInt(c.slice(8, 10), 16); fcBS = isNaN(bs) ? 0 : bs; return responder('OK', E.cfg.latAT); }   // FC = 30 BS ST
    if (c === 'ATS0') espacios = false; if (c === 'ATS1') espacios = true;
    if (c === 'ATH1') headers = true; if (c === 'ATH0') headers = false;
    if (c.startsWith('AT')) return responder('OK', E.cfg.latAT);
    if (!/^[0-9A-F]+$/.test(c) || (c.length % 2 && !(c === '21007' && E.cfg.cuenta))) return responder('?', E.cfg.latAT);
    if (F.noData) { E.stats.noData++; return responder('NO DATA', 64 + 20); }

    if (c === '2100' || (c === '21007' && E.cfg.cuenta)) {      // 21007: pide 7 tramas y contesta sin esperar el ATST
      const largo = fcBS === 0 || fcBS > 6;
      if (largo && F.cuelgaLargo) { E.stats.colgadas++; return; }   // nunca contesta (ni «>»)
      if (F.basura > 0 && (!F.basuraSoloLargo || largo)) {
        F.basura--; E.stats.basura++;
        const b = new Uint8Array(60).map(() => (Math.random() * 256) | 0);
        b[59] = 0x3E; return responder(b, lat());
      }
      const d = motor(), payload = [0x61, 0x00, ...d];
      let fr = tramas(payload, fcBS);
      if (largo) { E.stats.largos++; E.ultTramasLargo = fr.map(l => l.split(' ')[1]); } else E.stats.cortos++;
      if (F.saltoSec > 0 && largo) { F.saltoSec--; E.stats.saltos++; fr.splice(4, 1); }   // se pierde la trama 24
      E.enviados.add(((d[35] << 8) | d[36]) + '|' + d[40] + '|' + d[41]);
      E.ultTramas = fr;
      const txt = (headers ? fr : fr.map(l => l.split(' ').slice(1).join(' '))).map(l => espacios ? l : l.replace(/ /g, '')).join('\r');
      const opc = {};
      if (F.perder > 0 && largo) { F.perder--; E.stats.perdidas++; opc.perderTrozo = F.perderTrozo; }
      if ((E.cfg.maxTexto && txt.length > E.cfg.maxTexto) || (E.cfg.maxTramas && fr.length > E.cfg.maxTramas)) return responder('\u0001\u0002basura', lat());      // el escáner de verdad se atora con respuestas largas
      let demora = lat(); if (!largo && c !== '21007') opc.espera = 64;   // con BS=6 el ELM espera ATST (64 ms) a la trama que nunca llega
      if (F.lenta > 0 && (!F.lentaSoloLargo || largo)) { F.lenta--; E.stats.lentas++; demora = F.lentaMs; }
      return responder(txt, demora, opc);
    }
    if (E.bloques && /^21[0-9A-F]{2}$/.test(c)) {      // otros bloques: E.bloques = { 5: () => [bytes] }; los demás los rechaza, como una ECU de verdad
      const i = parseInt(c.slice(2), 16), f = E.bloques[i]; return responder(f ? tramas([0x61, i, ...f()], fcBS).join('\r') : '7E8 03 7F 21 12 55 55 55 55', 30);
    }
    if (c === '03') return responder('7E8 03 7F 03 11 55 55 55 55', lat());
    if (c === '1800FF00') {
      const p = [0x58, 0x02, 0x01, 0x71, 0xE0, 0x03, 0x00, 0x60];
      return responder(tramas(p, fcBS).join('\r'), lat());
    }
    if (c === '14FF00') return responder('7E8 03 54 FF 00 55 55 55 55', lat());
    return responder('NO DATA', 80);
  }

  const bt = {
    requestDevice: async () => { await new Promise(r => setTimeout(r, 50)); return dev; },
    getAvailability: async () => true,
  };
  try { Object.defineProperty(navigator, 'bluetooth', { value: bt, configurable: true }); } catch (e) { navigator.bluetooth = bt; }
})();
