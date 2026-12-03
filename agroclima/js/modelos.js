// ================= MODELOS AGROCLIMÁTICOS =================
// Funciones puras: no tocan pantalla ni red. Se pueden probar aparte.
const M = (() => {
  const r1 = x => Math.round(x * 10) / 10;

  // ---- Fechas (cadenas YYYY-MM-DD) ----
  const fd = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  const difDias = (a, b) => Math.round((fd(b) - fd(a)) / 86400000); // b - a
  const sumarDias = (s, n) => { const t = new Date(fd(s) + n * 86400000); return t.toISOString().slice(0, 10); };

  // ---- Configuración por defecto (todo editable en la app) ----
  const CONFIG = {
    version: 2,
    papa: {
      base: 2, tope: 29, // método INIFAP (Sifuentes 2020), grados día por hora
      etapas: [
        { n: 'Plantación', gd: 0 },
        { n: 'Emergencia', gd: 250 },
        { n: 'Inicio de estolonización', gd: 350 },
        { n: 'Inicio de tuberización', gd: 450 },
        { n: 'Floración', gd: 620 },
        { n: 'Desarrollo de tubérculos (3-5 cm)', gd: 800 },
        { n: 'Tubérculos desarrollados (>5 cm)', gd: 1100 },
        { n: 'Senescencia', gd: 1450 },
        { n: 'Madurez', gd: 1700 }
      ],
      kc: [[0, 0.5], [250, 0.5], [620, 1.15], [1450, 1.15], [1700, 0.75]] // FAO-56
    },
    trigo: {
      base: 0, tope: 30,
      etapas: [
        { n: 'Siembra', gd: 0 },
        { n: 'Emergencia (Z10)', gd: 140 },
        { n: 'Tres hojas (Z13)', gd: 300 },
        { n: 'Inicio macolla (Z21)', gd: 400 },
        { n: 'Encañado (Z31)', gd: 800 },
        { n: 'Hoja bandera (Z39)', gd: 1050 },
        { n: 'Espigadura (Z55)', gd: 1250 },
        { n: 'Antesis (Z65)', gd: 1400 },
        { n: 'Grano lechoso (Z75)', gd: 1650 },
        { n: 'Grano pastoso (Z85)', gd: 1900 },
        { n: 'Madurez fisiológica (Z89)', gd: 2100 }
      ],
      kc: [[0, 0.4], [400, 0.4], [1050, 1.15], [1650, 1.15], [2100, 0.3]]
    },
    avena: {
      base: 0, tope: 30,
      etapas: [
        { n: 'Siembra', gd: 0 },
        { n: 'Emergencia (Z10)', gd: 140 },
        { n: 'Tres hojas (Z13)', gd: 300 },
        { n: 'Inicio macolla (Z21)', gd: 400 },
        { n: 'Encañado (Z31)', gd: 800 },
        { n: 'Hoja bandera (Z39)', gd: 1050 },
        { n: 'Panojamiento (Z55)', gd: 1250 },
        { n: 'Antesis (Z65)', gd: 1400 },
        { n: 'Grano lechoso (Z75)', gd: 1650 },
        { n: 'Grano pastoso (Z85)', gd: 1900 },
        { n: 'Madurez fisiológica (Z89)', gd: 2100 }
      ],
      kc: [[0, 0.4], [400, 0.4], [1050, 1.15], [1650, 1.15], [2100, 0.3]]
    },
    cebada: {
      base: 0, tope: 30,
      etapas: [
        { n: 'Siembra', gd: 0 },
        { n: 'Emergencia (Z10)', gd: 130 },
        { n: 'Tres hojas (Z13)', gd: 280 },
        { n: 'Inicio macolla (Z21)', gd: 370 },
        { n: 'Encañado (Z31)', gd: 720 },
        { n: 'Hoja bandera (Z39)', gd: 950 },
        { n: 'Espigadura (Z55)', gd: 1120 },
        { n: 'Antesis (Z65)', gd: 1250 },
        { n: 'Grano lechoso (Z75)', gd: 1480 },
        { n: 'Grano pastoso (Z85)', gd: 1700 },
        { n: 'Madurez fisiológica (Z89)', gd: 1900 }
      ],
      kc: [[0, 0.3], [370, 0.3], [950, 1.15], [1480, 1.15], [1900, 0.25]]
    },
    pulgonesCereal: { base: 3, umbral: 170 }, // IRAG: 170 GD sobre 3 °C para la segunda generación
    aplicacion: {
      vientoMax: 25,        // km/h — sobre esto NO se aplica
      horasSinLluvia: 3,    // sin lluvia desde la hora de aplicación hasta X horas después
      lluviaMinima: 0.2,    // mm/h que se considera lluvia
      tempMin: 3,
      tempMax: 28,
      horaIni: 7,
      horaFin: 20,
      horasMinVentana: 2
    },
    proteccion: {          // días que protege cada tipo de producto y lluvia que lo lava
      contacto: { dias: 7, lavadoMm: 25 },
      translaminar: { dias: 8, lavadoMm: 40 },
      sistemico: { dias: 10, lavadoMm: 0 } // 0 = no se lava
    },
    tizon: {
      inicioVS: 18,          // Blitecast: severidad acumulada desde emergencia para iniciar programa
      inicioDiasLluviosos: 10, // o 10 días favorables por lluvia seguidos
      intervaloAlto: 5,      // días entre aplicaciones con riesgo alto
      intervaloMedio: 7,
      ajusteResistente: -1,  // baja un nivel el riesgo en variedades resistentes
      usarSmith: true
    },
    alternaria: {
      inicioPdias: 300,      // P-días desde emergencia para iniciar
      fast7Alto: 6,          // suma 7 días severidad FAST
      fast7Medio: 3
    },
    botritis: {
      hrMin: 90, tMin: 12, tMax: 25,
      horasDiaFavorable: 10, // horas/día con HR alta y T favorable
      diasAlto: 2            // días favorables en ventana de 5 días (3 pasados + 2 pronóstico)
    },
    hr90: 90
  };

  // Etapas de referencia de INIFAP (Valle del Fuerte, Sinaloa), variedad Alpha, base 2 / 29 °C
  const PRESET_INIFAP_ALPHA = [
    { n: 'Plantación', gd: 0 }, { n: 'Brotación', gd: 344 }, { n: 'Emergencia', gd: 529 }, { n: 'Inicio de estolonización', gd: 903 },
    { n: 'Elongación de estolones', gd: 1032 }, { n: 'Inicio de tuberización', gd: 1188 }, { n: 'Desarrollo de tubérculos (3-5 cm)', gd: 1452 },
    { n: 'Tubérculos desarrollados (>5 cm)', gd: 1656 }, { n: 'Desvare', gd: 1835 }, { n: 'Cosecha', gd: 2258 }
  ];

  // ---- Horario -> diario ----
  // h = {time:[], t:[], rh:[], pp:[], ws:[], wg:[]} en hora local
  function diario(h, cfg) {
    const c = cfg || CONFIG;
    const dias = []; const idx = {};
    for (let i = 0; i < h.time.length; i++) {
      const t = h.t[i]; if (t == null) continue;
      const f = h.time[i].slice(0, 10);
      let d = idx[f];
      if (!d) { d = idx[f] = { fecha: f, n: 0, ts: 0, tmax: -99, tmin: 99, pp: 0, rhs: 0, nrh: 0, ws: 0, wg: 0, h90: 0, t90s: 0, hbot: 0, th: [], et0: 0, net0: 0 }; dias.push(d); }
      const rh = h.rh[i], pp = h.pp[i] || 0, ws = h.ws[i] || 0, wg = h.wg ? (h.wg[i] || 0) : 0;
      d.th.push(t); if (h.et0 && h.et0[i] != null) { d.et0 += h.et0[i]; d.net0++; }
      d.n++; d.ts += t; d.tmax = Math.max(d.tmax, t); d.tmin = Math.min(d.tmin, t); d.pp += pp;
      if (rh != null) { d.rhs += rh; d.nrh++; }
      d.ws = Math.max(d.ws, ws); d.wg = Math.max(d.wg, wg);
      if (rh != null && rh >= c.hr90) { d.h90++; d.t90s += t; }
      if (rh != null && rh >= c.botritis.hrMin && t >= c.botritis.tMin && t <= c.botritis.tMax) d.hbot++;
    }
    return dias.map(d => ({
      fecha: d.fecha,
      horas: d.n,
      tmax: r1(d.tmax), tmin: r1(d.tmin), tmed: r1(d.ts / d.n),
      pp: r1(d.pp),
      hr: d.nrh ? Math.round(d.rhs / d.nrh) : null,
      viento: r1(d.ws), rafaga: r1(d.wg),
      h90: d.h90, t90: d.h90 ? r1(d.t90s / d.h90) : null,
      hbot: d.hbot,
      th: d.th, et0: d.net0 ? r1(d.et0) : null
    }));
  }

  // ---- Grados día ----
  const gd = (tmax, tmin, base) => Math.max(0, (tmax + tmin) / 2 - base);
  // Método INIFAP: por hora, suma T − base entre base y tope; sobre el tope suma tope − base
  function gdHorario(th, base, tope) {
    if (!th || !th.length) return null;
    const tp = tope == null ? 99 : tope;
    let s = 0; for (const t of th) s += Math.max(0, Math.min(t, tp) - base);
    return s / th.length;
  }
  function kcEn(gdAc, pts) {
    if (!pts || !pts.length) return 1;
    if (gdAc <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) if (gdAc <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + (y1 - y0) * (gdAc - x0) / (x1 - x0); }
    return pts[pts.length - 1][1];
  }

  // ---- P-días (Sands et al. 1979), papa: Tmin 7, Topt 21, Tmax 30 ----
  function pT(T) {
    if (T < 7) return 0;
    if (T < 21) return 10 * (1 - Math.pow(T - 21, 2) / Math.pow(21 - 7, 2));
    if (T < 30) return 10 * (1 - Math.pow(T - 21, 2) / Math.pow(30 - 21, 2));
    return 0;
  }
  const pdia = (tmax, tmin) => (5 * pT(tmin) + 8 * pT((2 * tmin + tmax) / 3) + 8 * pT((tmin + 2 * tmax) / 3) + 3 * pT(tmax)) / 24;

  // ---- Tizón tardío: valores de severidad de Wallin (0–4) ----
  function wallin(h90, t90) {
    if (!h90 || t90 == null) return 0;
    let tb;
    if (t90 >= 7.2 && t90 < 11.7) tb = [16, 19, 22, 25];
    else if (t90 >= 11.7 && t90 < 15.1) tb = [13, 16, 19, 22];
    else if (t90 >= 15.1 && t90 <= 26.6) tb = [10, 13, 16, 19];
    else return 0;
    return tb.filter(x => h90 >= x).length;
  }

  // ---- Tizón temprano (Alternaria): severidad diaria FAST (Madden et al. 1978), simplificada ----
  function fast(h90, t90) {
    if (!h90 || t90 == null) return 0;
    let tb;
    if (t90 >= 13 && t90 < 18) tb = [7, 16, 21];
    else if (t90 >= 18 && t90 < 21) tb = [4, 9, 16, 23];
    else if (t90 >= 21 && t90 < 26) tb = [3, 6, 13, 21];
    else if (t90 >= 26 && t90 <= 29) tb = [4, 9, 16, 23];
    else return 0;
    return tb.filter(x => h90 >= x).length;
  }

  // ---- Matriz Blitecast (Krause, Massie y Hyre 1975) ----
  // -1 sin riesgo, 0 alerta, 1 intervalo normal, 2 intervalo corto
  function blitecast(vs7, dll7) {
    const col = vs7 <= 3 ? 0 : vs7 === 4 ? 1 : vs7 === 5 ? 2 : vs7 === 6 ? 3 : 4;
    const fila = dll7 < 5 ? [-1, -1, 0, 1, 2] : [-1, 0, 1, 2, 2];
    return fila[col];
  }

  // ---- Serie completa de un lote ----
  // dias: salida de diario() (ya con observaciones manuales mezcladas), ordenada
  function serie(dias, lote, cfg) {
    const c = cfg || CONFIG;
    const cult = c[lote.cultivo] || c.papa;
    const out = [];
    let gdA = 0, ppA = 0, pdA = 0, vsA = 0, etcA = 0;
    let fEm = lote.fecha_emergencia || null;
    const umbralEm = (cult.etapas[1] || { gd: 0 }).gd;
    for (let i = 0; i < dias.length; i++) {
      const d = Object.assign({}, dias[i]);
      if (d.fecha < lote.fecha_plantacion) continue;
      const gh = d.manualT ? null : gdHorario(d.th, cult.base, cult.tope);
      d.gd = r1(gh != null ? gh : gd(Math.min(d.tmax, cult.tope == null ? 99 : cult.tope), d.tmin, cult.base));
      gdA += d.gd; ppA += d.pp;
      d.kc = r1(kcEn(gdA, cult.kc) * 100) / 100;
      d.etc = d.et0 != null ? r1(d.et0 * d.kc) : null;
      etcA += d.etc || 0; d.etcAc = r1(etcA);
      d.t3 = r1(Math.max(0, d.tmed - c.pulgonesCereal.base));
      d.gdAc = r1(gdA); d.ppAc = r1(ppA);
      if (!fEm && gdA >= umbralEm) { fEm = d.fecha; d.emergeEstimada = true; }
      d.emergido = !!fEm && d.fecha >= fEm;
      d.vs = lote.cultivo === 'papa' ? wallin(d.h90, d.t90) : 0;
      d.fast = lote.cultivo === 'papa' ? fast(d.h90, d.t90) : 0;
      d.pd = lote.cultivo === 'papa' ? r1(pdia(d.tmax, d.tmin)) : 0;
      if (d.emergido) { pdA += d.pd; vsA += d.vs; }
      d.pdAc = r1(pdA); d.vsAc = vsA;
      d.botFav = d.hbot >= c.botritis.horasDiaFavorable;
      out.push(d);
    }
    // Días favorables por lluvia (Hyre): T media 5 días < 25,5 °C y lluvia 10 días >= 30 mm
    for (let i = 0; i < out.length; i++) {
      const a5 = out.slice(Math.max(0, i - 4), i + 1), a10 = out.slice(Math.max(0, i - 9), i + 1);
      const t5 = a5.reduce((s, x) => s + x.tmed, 0) / a5.length;
      const p10 = a10.reduce((s, x) => s + x.pp, 0);
      out[i].dll = t5 < 25.5 && p10 >= 30;
      // Período Smith (criterio Hutton): 2 días seguidos con Tmín >= 10 °C y >= 6 h con HR >= 90 %
      const ok = x => x && x.tmin >= 10 && x.h90 >= 6;
      out[i].smith = ok(out[i]) && ok(out[i - 1]);
    }
    return { dias: out, fechaEmergencia: fEm, emergenciaEstimada: !lote.fecha_emergencia && !!fEm };
  }

  // ---- Etapa fenológica ----
  function etapa(gdAc, lote, cfg, gdDiaProm, hoy, ajuste) {
    const c = cfg || CONFIG; const gdModelo = gdAc; gdAc = gdAc + (ajuste || 0);
    const et = (c[lote.cultivo] || c.papa).etapas;
    let i = 0; for (let k = 0; k < et.length; k++) if (gdAc >= et[k].gd) i = k;
    const sig = et[i + 1] || null;
    let fechaSig = null;
    if (sig && gdDiaProm > 0.3) fechaSig = sumarDias(hoy, Math.ceil((sig.gd - gdAc) / gdDiaProm));
    const pct = sig ? Math.round(100 * (gdAc - et[i].gd) / (sig.gd - et[i].gd)) : 100;
    let im = 0; for (let k = 0; k < et.length; k++) if (gdModelo >= et[k].gd) im = k;
    return { actual: et[i].n, i, siguiente: sig ? sig.n : null, faltan: sig ? r1(sig.gd - gdAc) : 0, fechaSig, pct, ajuste: ajuste || 0, gdAjustado: r1(gdAc), actualModelo: et[im].n };
  }

  // ---- Protección de la última aplicación ----
  function proteccion(apps, enf, s, hoy, cfg) {
    const c = cfg || CONFIG;
    const lista = (apps || []).filter(a => (a.objetivo || '').split(',').includes(enf) && a.fecha <= hoy).sort((a, b) => a.fecha < b.fecha ? 1 : -1);
    const a = lista[0];
    if (!a) return { hay: false, protegido: false };
    const p = c.proteccion[a.tipo] || c.proteccion.contacto;
    const dias = difDias(a.fecha, hoy);
    const ppDesde = r1(s.filter(d => d.fecha > a.fecha && d.fecha <= hoy).reduce((t, d) => t + d.pp, 0));
    const lavado = p.lavadoMm > 0 && ppDesde >= p.lavadoMm;
    const protegido = dias < p.dias && !lavado;
    return { hay: true, app: a, dias, ppDesde, lavado, protegido, hasta: sumarDias(a.fecha, p.dias), lavadoMm: p.lavadoMm };
  }

  const ORDEN = { 'APLICAR': 4, 'VIGILAR': 3, 'PROTEGIDO': 2, 'NO APLICAR': 1, 'SOLO CLIMA': 0 };

  // Cada evaluación devuelve "pasos": el razonamiento con los números del lote, para aprender del modelo.
  const P = (t, est) => ({ t, est: est || '' }); // est: 'si' (se cumple), 'no', 'info'
  const fl = s => { const [y, m, d] = s.split('-'); return `${d}-${m}`; };
  function pasosProteccion(prot, lavMm) {
    if (!prot.hay) return [P('No hay aplicaciones registradas para esta enfermedad: el cultivo no está protegido.', 'no')];
    const r = [P(`Última aplicación: ${fl(prot.app.fecha)} (${prot.app.producto || 'producto'}, ${prot.app.tipo || 'contacto'}), hace ${prot.dias} días. Protege hasta el ${fl(prot.hasta)}.`, 'info')];
    if (prot.lavadoMm > 0) r.push(P(`Llovieron ${prot.ppDesde} mm desde la aplicación; con ${prot.lavadoMm} mm o más se considera lavada.`, prot.lavado ? 'no' : 'si'));
    else r.push(P(`Llovieron ${prot.ppDesde} mm desde la aplicación; un producto ${prot.app.tipo} ya absorbido no se lava.`, 'info'));
    r.push(P(prot.protegido ? 'Sigue protegido.' : 'Ya no protege.', prot.protegido ? 'si' : 'no'));
    return r;
  }

  // ---- Tizón tardío ----
  function evalTizon(s, lote, apps, hoy, cfg) {
    const c = cfg || CONFIG, T = c.tizon;
    const pas = s.filter(d => d.fecha <= hoy), fut = s.filter(d => d.fecha > hoy);
    const hd = pas[pas.length - 1];
    if (!hd || !hd.emergido) return { decision: 'NO APLICAR', motivo: 'El cultivo aún no emerge.', datos: {}, pasos: [P('Sin follaje no hay tejido que el tizón pueda infectar.', 'info')] };
    const ult7 = pas.slice(-7);
    const vs7 = ult7.filter(d => d.emergido).reduce((t, d) => t + d.vs, 0);
    const dll7 = ult7.filter(d => d.dll).length;
    let consec = 0, maxConsec = 0; for (const d of pas) { consec = d.dll ? consec + 1 : 0; maxConsec = Math.max(maxConsec, consec); }
    const smithDia = T.usarSmith ? pas.slice(-3).find(d => d.smith) : null;
    const smith = !!smithDia;
    const smithPronDia = T.usarSmith ? fut.slice(0, 3).find(d => d.smith) : null;
    const smithPron = !!smithPronDia;
    const prot = proteccion(apps, 'tizon', s, hoy, c);
    const iniciado = hd.vsAc >= T.inicioVS || maxConsec >= T.inicioDiasLluviosos || prot.hay;
    const nivelBase = blitecast(vs7, dll7);
    let nivel = nivelBase;
    if (lote.susceptibilidad === 'resistente') nivel = Math.max(-1, nivel + T.ajusteResistente);
    if (smith) nivel = Math.max(nivel, 1);
    const vsPron = fut.slice(0, 3).reduce((t, d) => t + d.vs, 0);
    const NIV = ['sin riesgo', 'alerta', 'riesgo medio', 'riesgo alto'];
    const dias7 = ult7.map(d => `${fl(d.fecha)}: ${d.h90} h HR≥90 a ${d.t90 != null ? d.t90 + ' °C' : '—'} → ${d.vs}`).join('; ');
    const pasos = [
      P(`1. Inicio del programa (Blitecast): se acumulan ${hd.vsAc} valores de severidad desde la emergencia (umbral ${T.inicioVS}), hubo ${maxConsec} días seguidos favorables por lluvia (umbral ${T.inicioDiasLluviosos})${prot.hay ? ' y ya hay aplicaciones registradas' : ''}.`, iniciado ? 'si' : 'no'),
      P(`2. Severidad de Wallin de los últimos 7 días: ${vs7}. Detalle: ${dias7}.`, 'info'),
      P(`3. Días favorables por lluvia en 7 días: ${dll7} (cuenta si la media de 5 días es < 25,5 °C y la lluvia de 10 días ≥ 30 mm).`, 'info'),
      P(`4. Matriz Blitecast con severidad ${vs7} y ${dll7} días lluviosos: ${NIV[nivelBase + 1]}.${lote.susceptibilidad === 'resistente' ? ` Variedad resistente: baja a ${NIV[Math.max(-1, nivelBase + T.ajusteResistente) + 1]}.` : ''}`, nivelBase >= 1 ? 'si' : 'no'),
      P(T.usarSmith ? (smith ? `5. Período Hutton/Smith el ${fl(smithDia.fecha)} (mínima ≥ 10 °C y ≥ 6 h con HR ≥ 90 % dos días seguidos): sube al menos a riesgo medio.` : '5. Sin período Hutton/Smith en los últimos 3 días.') : '5. El período Smith está desactivado en Ajustes.', smith ? 'si' : 'no'),
      P(`6. Pronóstico de 3 días: severidad ${vsPron}${smithPron ? ` y período Smith el ${fl(smithPronDia.fecha)}` : ''}.`, vsPron >= 3 || smithPron ? 'si' : 'no'),
      ...pasosProteccion(prot)
    ];
    const datos = { vs7, dll7, vsAc: hd.vsAc, smith, smithPron, vsPron, nivel, prot };
    let decision, motivo;
    if (!iniciado && !smith) {
      decision = nivel >= 0 || vsPron >= 3 ? 'VIGILAR' : 'NO APLICAR';
      motivo = `Programa aún no inicia: ${hd.vsAc} de ${T.inicioVS} valores de severidad desde emergencia.`;
    } else if (nivel >= 1) {
      const intervalo = nivel === 2 ? T.intervaloAlto : T.intervaloMedio;
      datos.intervalo = intervalo;
      pasos.push(P(`7. Con ${NIV[nivel + 1]} el intervalo entre aplicaciones es de ${intervalo} días.`, 'info'));
      if (prot.protegido && prot.dias < intervalo) { decision = 'PROTEGIDO'; motivo = `Riesgo ${nivel === 2 ? 'alto' : 'medio'}, pero la aplicación del ${prot.app.fecha} aún protege (${prot.dias} de ${intervalo} días).`; }
      else { decision = 'APLICAR'; motivo = smith ? 'Período Smith en los últimos 3 días: condiciones de infección.' : `Riesgo ${nivel === 2 ? 'alto' : 'medio'} (Blitecast): aplicar con intervalo de ${intervalo} días.`; if (prot.lavado) motivo += ` La lluvia (${prot.ppDesde} mm) lavó la aplicación anterior.`; }
    } else if (nivel === 0 || vsPron >= 3 || smithPron) {
      decision = prot.protegido ? 'PROTEGIDO' : 'VIGILAR';
      motivo = smithPron ? 'El pronóstico muestra un período Smith en los próximos 3 días.' : vsPron >= 3 ? `El pronóstico suma ${vsPron} valores de severidad en 3 días.` : 'Condiciones empiezan a ser favorables.';
    } else { decision = 'NO APLICAR'; motivo = 'Condiciones poco favorables para tizón tardío.'; }
    pasos.push(P(`Resultado: ${decision}.`, 'fin'));
    return { decision, motivo, datos, pasos };
  }

  // ---- Tizón temprano (Alternaria) ----
  function evalAlternaria(s, lote, apps, hoy, cfg) {
    const c = cfg || CONFIG, A = c.alternaria;
    const pas = s.filter(d => d.fecha <= hoy), fut = s.filter(d => d.fecha > hoy);
    const hd = pas[pas.length - 1];
    if (!hd || !hd.emergido) return { decision: 'NO APLICAR', motivo: 'El cultivo aún no emerge.', datos: {}, pasos: [P('Sin follaje no hay riesgo.', 'info')] };
    const u7 = pas.slice(-7);
    const f7 = u7.reduce((t, d) => t + d.fast, 0);
    const fPron = fut.slice(0, 3).reduce((t, d) => t + d.fast, 0);
    const prot = proteccion(apps, 'alternaria', s, hoy, c);
    const datos = { pdAc: hd.pdAc, fast7: f7, fastPron: fPron, prot };
    const pasos = [
      P(`1. P-días desde la emergencia: ${Math.round(hd.pdAc)} (el período susceptible parte a los ${A.inicioPdias}). Hoy sumó ${hd.pd} P-días con mínima ${hd.tmin} °C y máxima ${hd.tmax} °C.`, hd.pdAc >= A.inicioPdias ? 'si' : 'no')
    ];
    if (hd.pdAc < A.inicioPdias) { pasos.push(P('Resultado: NO APLICAR. El follaje todavía es joven y poco susceptible.', 'fin')); return { decision: 'NO APLICAR', motivo: `Faltan ${Math.round(A.inicioPdias - hd.pdAc)} P-días para iniciar (${Math.round(hd.pdAc)} de ${A.inicioPdias}).`, datos, pasos }; }
    pasos.push(P(`2. Severidad FAST de los últimos 7 días: ${f7} (media ≥ ${A.fast7Medio}, alta ≥ ${A.fast7Alto}). Detalle: ${u7.map(d => `${fl(d.fecha)}: ${d.h90} h húmedas a ${d.t90 != null ? d.t90 + ' °C' : '—'} → ${d.fast}`).join('; ')}.`, f7 >= A.fast7Medio ? 'si' : 'no'));
    pasos.push(P(`3. Pronóstico de 3 días: FAST ${fPron}.`, fPron >= A.fast7Medio ? 'si' : 'no'));
    pasos.push(...pasosProteccion(prot));
    let decision, motivo;
    if (f7 >= A.fast7Alto) { decision = prot.protegido ? 'PROTEGIDO' : 'APLICAR'; motivo = `Severidad FAST alta: ${f7} en 7 días.`; }
    else if (f7 >= A.fast7Medio || fPron >= A.fast7Medio) { decision = prot.protegido ? 'PROTEGIDO' : 'VIGILAR'; motivo = `Severidad FAST media: ${f7} en 7 días (pronóstico +${fPron}).`; }
    else { decision = 'NO APLICAR'; motivo = `Severidad FAST baja: ${f7} en 7 días. Cultivo ya en período susceptible.`; }
    if (decision === 'PROTEGIDO') motivo += ` Protegido por la aplicación del ${prot.app.fecha}.`;
    pasos.push(P(`Resultado: ${decision}.`, 'fin'));
    return { decision, motivo, datos, pasos };
  }

  // ---- Botritis ----
  function evalBotritis(s, lote, apps, hoy, cfg) {
    const c = cfg || CONFIG, B = c.botritis;
    const pas = s.filter(d => d.fecha <= hoy), fut = s.filter(d => d.fecha > hoy);
    const hd = pas[pas.length - 1];
    if (!hd || !hd.emergido) return { decision: 'NO APLICAR', motivo: 'El cultivo aún no emerge.', datos: {}, pasos: [P('Sin follaje no hay riesgo.', 'info')] };
    const v = pas.slice(-3).concat(fut.slice(0, 2));
    const nf = v.filter(d => d.botFav).length;
    const horas3 = pas.slice(-3).reduce((t, d) => t + d.hbot, 0);
    const prot = proteccion(apps, 'botritis', s, hoy, c);
    const datos = { diasFav: nf, horas3, prot };
    const pasos = [
      P(`1. Horas por día con HR ≥ ${B.hrMin} % y ${B.tMin}–${B.tMax} °C (3 días pasados y 2 de pronóstico): ${v.map(d => `${fl(d.fecha)}${d.fecha > hoy ? ' (pron.)' : ''}: ${d.hbot} h`).join('; ')}.`, 'info'),
      P(`2. Días favorables (${B.horasDiaFavorable} h o más): ${nf}. Con ${B.diasAlto} o más el riesgo es alto.`, nf >= B.diasAlto ? 'si' : 'no'),
      ...pasosProteccion(prot)
    ];
    let decision, motivo;
    if (nf >= B.diasAlto) { decision = prot.protegido ? 'PROTEGIDO' : 'APLICAR'; motivo = `${nf} días favorables (HR ≥ ${B.hrMin} % y ${B.tMin}–${B.tMax} °C por ${B.horasDiaFavorable} h o más) entre los últimos 3 y los próximos 2.`; }
    else if (nf === 1 || horas3 >= B.horasDiaFavorable) { decision = prot.protegido ? 'PROTEGIDO' : 'VIGILAR'; motivo = `${horas3} h favorables en los últimos 3 días.`; }
    else { decision = 'NO APLICAR'; motivo = 'Pocas horas con humedad alta.'; }
    if (decision === 'PROTEGIDO') motivo += ` Protegido por la aplicación del ${prot.app.fecha}.`;
    pasos.push(P(`Resultado: ${decision}.`, 'fin'));
    return { decision, motivo, datos, pasos };
  }

  // ---- Pulgones de cereales y BYDV (IRAG: 170 GD sobre 3 °C) ----
  function evalPulgonesCereal(s, lote, apps, hoy, cfg) {
    const c = cfg || CONFIG, PC = c.pulgonesCereal;
    const pas = s.filter(d => d.fecha <= hoy);
    const hd = pas[pas.length - 1];
    if (!hd || !hd.emergido) return { decision: 'NO APLICAR', motivo: 'El cultivo aún no emerge.', datos: {}, pasos: [P('Sin plantas emergidas los pulgones no colonizan.', 'info')] };
    const ult = (apps || []).filter(a => (a.objetivo || '').split(',').includes('pulgones') && a.fecha <= hoy).sort((a, b) => a.fecha < b.fecha ? 1 : -1)[0];
    const desde = ult ? ult.fecha : pas.find(d => d.emergido).fecha;
    const tramo = pas.filter(d => d.fecha > desde || (!ult && d.fecha === desde));
    const suma = r1(tramo.reduce((t, d) => t + d.t3, 0));
    const datos = { suma, desde, umbral: PC.umbral, porApp: !!ult };
    const pasos = [
      P(`1. Punto de partida: ${ult ? `la última aplicación contra pulgones (${fl(ult.fecha)})` : `la emergencia (${fl(desde)})`}.`, 'info'),
      P(`2. Cada día suma su temperatura media menos ${PC.base} °C. En ${tramo.length} días se acumulan ${Math.round(suma)} GD; hoy sumó ${hd.t3} (media ${hd.tmed} °C).`, 'info'),
      P(`3. A los ${PC.umbral} GD nace la segunda generación, que se dispersa desde los focos iniciales.`, suma >= PC.umbral ? 'si' : 'no')
    ];
    let r;
    if (suma >= PC.umbral) r = { decision: 'VIGILAR', motivo: `Se acumularon ${Math.round(suma)} GD (base ${PC.base} °C) desde ${ult ? 'la última aplicación' : 'la emergencia'}: ya se formaría la segunda generación de pulgones. Revisa el cultivo y, si hay colonias, aplica.` };
    else r = { decision: 'NO APLICAR', motivo: `Van ${Math.round(suma)} de ${PC.umbral} GD (base ${PC.base} °C) desde ${ult ? 'la última aplicación' : 'la emergencia'}.` };
    pasos.push(P(`Resultado: ${r.decision}.${r.decision === 'VIGILAR' ? ' El modelo supone que hay pulgones: confirma con un conteo antes de aplicar.' : ''}`, 'fin'));
    return Object.assign(r, { datos, pasos });
  }

  // ---- Rendimiento y proyección ----
  // papa: m = {largo_m, entre_hilera_m, plantas, tuberculos, peso_kg}; t/ha = peso / (largo × entrehilera) × 10
  function rendPapa(m) {
    const area = (+m.largo_m) * (+m.entre_hilera_m);
    if (!(area > 0) || !(+m.peso_kg >= 0)) return null;
    const tha = (+m.peso_kg) / area * 10;
    return { tha: r1(tha), tubPlanta: m.plantas ? r1(m.tuberculos / m.plantas) : null, pesoMedio: m.tuberculos ? Math.round(m.peso_kg * 1000 / m.tuberculos) : null, plantasHa: m.plantas ? Math.round(m.plantas / area * 10000) : null };
  }
  // cereal: kg/ha = espigas/m² × granos/espiga × PMG (g) / 100
  const rendCereal = (esp, gr, pmg) => (esp > 0 && gr > 0 && pmg > 0) ? Math.round(esp * gr * pmg / 100) : null;
  // Proyección con la tasa por grado día entre los dos últimos muestreos.
  // Supone que la tasa baja en forma lineal hasta cero en gdFin (madurez); gdCorto = horizonte corto sin caída.
  function proyeccion(puntos, gdObjetivo, gdFin, gdCorto) {
    const p = puntos.filter(x => x.tha != null && x.gdAc != null).sort((a, b) => a.gdAc - b.gdAc);
    if (p.length < 2 || gdObjetivo == null) return null;
    const a = p[p.length - 2], b = p[p.length - 1];
    if (b.gdAc <= a.gdAc) return null;
    const tasa = Math.max(0, (b.tha - a.tha) / (b.gdAc - a.gdAc));
    const X = Math.max(1, (gdFin == null ? gdObjetivo : gdFin) - b.gdAc);
    const D = Math.max(0, Math.min(gdObjetivo, b.gdAc + X) - b.gdAc);
    const tha = b.tha + tasa * (D - D * D / (2 * X));
    const corto = gdCorto ? r1(b.tha + tasa * gdCorto) : null;
    return { tasaGD: Math.round(tasa * 1000) / 1000, tha: r1(tha), corto, desde: b };
  }

  // ---- Rotación de grupos ----
  function rotacion(apps, grupo, objetivo, fecha) {
    if (!grupo) return null;
    const norm = g => String(g || '').split(/[ (]/)[0].trim().toUpperCase();
    const g0 = norm(grupo);
    const prev = (apps || []).filter(a => a.grupo && (!fecha || a.fecha <= fecha) && (!objetivo || (a.objetivo || '').split(',').some(o => objetivo.split(',').includes(o)))).sort((a, b) => a.fecha < b.fecha ? 1 : -1);
    const mismo = prev.filter(a => norm(a.grupo) === g0).length;
    const ultimo = prev[0] || null;
    const multisitio = /^M\d|^P07/.test(g0);
    return { repite: !!ultimo && norm(ultimo.grupo) === g0 && !multisitio, ultimo, vecesGrupo: mismo, multisitio };
  }

  // ---- Ventanas de aplicación (pronóstico horario) ----
  function evalHora(h, i, cfg) {
    const A = (cfg || CONFIG).aplicacion;
    const hora = +h.time[i].slice(11, 13);
    const motivos = [];
    if (hora < A.horaIni || hora >= A.horaFin) motivos.push('fuera de horario');
    if ((h.ws[i] || 0) >= A.vientoMax) motivos.push(`viento ${Math.round(h.ws[i])} km/h`);
    let ll = 0; for (let k = i; k <= Math.min(h.time.length - 1, i + A.horasSinLluvia); k++) ll += h.pp[k] || 0;
    if (ll >= A.lluviaMinima) motivos.push(`lluvia ${r1(ll)} mm próximas ${A.horasSinLluvia} h`);
    if (h.t[i] != null && h.t[i] < A.tempMin) motivos.push(`temperatura ${Math.round(h.t[i])} °C (baja)`);
    if (h.t[i] != null && h.t[i] > A.tempMax) motivos.push(`temperatura ${Math.round(h.t[i])} °C (alta)`);
    return { ok: motivos.length === 0, motivos };
  }

  function ventanas(h, ahora, cfg, horasAdelante) {
    const A = (cfg || CONFIG).aplicacion;
    const lim = horasAdelante || 72;
    let i0 = h.time.findIndex(t => t >= ahora); if (i0 < 0) return { lista: [], ahora: null };
    const ahoraEval = evalHora(h, i0, cfg);
    const lista = []; let cur = null;
    const bloq = { viento: 0, lluvia: 0, temp: 0 };
    for (let i = i0; i < Math.min(h.time.length, i0 + lim); i++) {
      const e = evalHora(h, i, cfg);
      const enHorario = !e.motivos.includes('fuera de horario');
      if (enHorario && !e.ok) { for (const m of e.motivos) { if (m.startsWith('viento')) bloq.viento++; else if (m.startsWith('lluvia')) bloq.lluvia++; else if (m.startsWith('temp')) bloq.temp++; } }
      if (e.ok) {
        if (!cur) cur = { ini: h.time[i], fin: h.time[i], horas: 0, vmax: 0, tmin: 99, tmax: -99 };
        cur.fin = h.time[i]; cur.horas++; cur.vmax = Math.max(cur.vmax, h.ws[i] || 0);
        cur.tmin = Math.min(cur.tmin, h.t[i]); cur.tmax = Math.max(cur.tmax, h.t[i]);
      } else if (cur) { if (cur.horas >= A.horasMinVentana) lista.push(cur); cur = null; }
    }
    if (cur && cur.horas >= A.horasMinVentana) lista.push(cur);
    lista.forEach(w => { w.vmax = Math.round(w.vmax); w.tmin = Math.round(w.tmin); w.tmax = Math.round(w.tmax); });
    return { lista, ahora: { hora: h.time[i0], viento: h.ws[i0], rafaga: h.wg ? h.wg[i0] : null, t: h.t[i0], rh: h.rh[i0], ...ahoraEval }, bloqueos: bloq };
  }

  // ---- Decisión global del lote ----
  function decidir(s, lote, apps, hoy, cfg) {
    const res = {};
    if (lote.cultivo === 'papa') {
      res.tizon = evalTizon(s, lote, apps, hoy, cfg);
      res.alternaria = evalAlternaria(s, lote, apps, hoy, cfg);
      res.botritis = evalBotritis(s, lote, apps, hoy, cfg);
    } else {
      res.pulgones = evalPulgonesCereal(s, lote, apps, hoy, cfg);
    }
    let peor = 'NO APLICAR', cuales = [];
    for (const k of Object.keys(res)) {
      if (ORDEN[res[k].decision] > ORDEN[peor]) { peor = res[k].decision; cuales = [k]; }
      else if (res[k].decision === peor) cuales.push(k);
    }
    if (!Object.keys(res).length) peor = 'SOLO CLIMA';
    return { enfermedades: res, global: peor, por: cuales };
  }

  // ---------- Coordenadas UTM (WGS84) ----------
  // Proyección transversa de Mercator (serie de Krüger, precisión centimétrica). Chile sur: huso 18, hemisferio sur.
  const UTM_A = 6378137, UTM_F = 1 / 298.257223563, UTM_K0 = 0.9996;
  function aUTM(lat, lon, zona) {
    zona = zona || Math.floor((lon + 180) / 6) + 1;
    const e2 = UTM_F * (2 - UTM_F), ep2 = e2 / (1 - e2), rad = Math.PI / 180;
    const la = lat * rad, lo0 = ((zona - 1) * 6 - 180 + 3) * rad, lo = lon * rad;
    const N = UTM_A / Math.sqrt(1 - e2 * Math.sin(la) ** 2), T = Math.tan(la) ** 2, C = ep2 * Math.cos(la) ** 2, A = Math.cos(la) * (lo - lo0);
    const Mm = UTM_A * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * la - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * Math.sin(2 * la) + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * Math.sin(4 * la) - (35 * e2 ** 3 / 3072) * Math.sin(6 * la));
    const E = UTM_K0 * N * (A + (1 - T + C) * A ** 3 / 6 + (5 - 18 * T + T * T + 72 * C - 58 * ep2) * A ** 5 / 120) + 500000;
    let Nn = UTM_K0 * (Mm + N * Math.tan(la) * (A * A / 2 + (5 - T + 9 * C + 4 * C * C) * A ** 4 / 24 + (61 - 58 * T + T * T + 600 * C - 330 * ep2) * A ** 6 / 720));
    if (lat < 0) Nn += 10000000;
    return { e: Math.round(E), n: Math.round(Nn), zona, sur: lat < 0 };
  }
  function deUTM(E, Nn, zona, sur) {
    zona = zona || 18; if (sur !== false) sur = true;
    const e2 = UTM_F * (2 - UTM_F), ep2 = e2 / (1 - e2), e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
    const x = E - 500000, y = sur ? Nn - 10000000 : Nn, Mm = y / UTM_K0;
    const mu = Mm / (UTM_A * (1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256));
    const p1 = mu + (3 * e1 / 2 - 27 * e1 ** 3 / 32) * Math.sin(2 * mu) + (21 * e1 ** 2 / 16 - 55 * e1 ** 4 / 32) * Math.sin(4 * mu) + (151 * e1 ** 3 / 96) * Math.sin(6 * mu) + (1097 * e1 ** 4 / 512) * Math.sin(8 * mu);
    const N1 = UTM_A / Math.sqrt(1 - e2 * Math.sin(p1) ** 2), T1 = Math.tan(p1) ** 2, C1 = ep2 * Math.cos(p1) ** 2, R1 = UTM_A * (1 - e2) / (1 - e2 * Math.sin(p1) ** 2) ** 1.5, D = x / (N1 * UTM_K0);
    const lat = p1 - (N1 * Math.tan(p1) / R1) * (D * D / 2 - (5 + 3 * T1 + 10 * C1 - 4 * C1 * C1 - 9 * ep2) * D ** 4 / 24 + (61 + 90 * T1 + 298 * C1 + 45 * T1 * T1 - 252 * ep2 - 3 * C1 * C1) * D ** 6 / 720);
    const lon = ((zona - 1) * 6 - 180 + 3) * Math.PI / 180 + (D - (1 + 2 * T1 + C1) * D ** 3 / 6 + (5 - 2 * C1 + 28 * T1 - 3 * C1 * C1 + 8 * ep2 + 24 * T1 * T1) * D ** 5 / 120) / Math.cos(p1);
    return { lat: Math.round(lat * 180 / Math.PI * 1e6) / 1e6, lon: Math.round(lon * 180 / Math.PI * 1e6) / 1e6 };
  }

  // ---- Vuelo de pulgones (áfidos) ----
  // Grados día base 4 °C desde el 1 de julio (umbral de desarrollo de Myzus persicae ≈ 4,3 °C).
  // Fases PROVISIONALES: calibradas con 10 temporadas (2015-2025) de clima de La Pampa (Open-Meteo)
  // y el calendario de vuelos del sur (inicio a mediados de noviembre, máximo enero-febrero).
  const AFI = {
    base: 4, hIni: 7, hFin: 20,
    fases: [
      { gd: 0, n: 'Vuelos esporádicos', nivel: 0, txt: 'Muy pocos pulgones alados; vuelan solo en días cálidos y sin viento.' },
      { gd: 550, n: 'Inicio de vuelos', nivel: 1, txt: 'Llegan los primeros alados a la papa (en un año normal, a mediados de noviembre).' },
      { gd: 700, n: 'Vuelos en aumento', nivel: 2, txt: 'La población alada va creciendo (en un año normal, diciembre).' },
      { gd: 1000, n: 'Máximo de vuelos', nivel: 3, txt: 'Período crítico para virus (PVY, PLRV) en semilleros (en un año normal, enero y febrero).' },
      { gd: 1700, n: 'Descenso de vuelos', nivel: 2, txt: 'Bajan los vuelos (marzo); el pulgón de los cereales aún vuela en días templados.' },
      { gd: 2050, n: 'Fin de temporada', nivel: 0, txt: 'Pocos vuelos (abril en adelante).' }
    ],
    // GD promedio 2015-2025 en La Pampa (base 4 °C desde el 1 de julio)
    prom: [['07-01', 3], ['07-15', 34], ['08-01', 79], ['08-15', 117], ['09-01', 168], ['09-15', 215], ['10-01', 280], ['10-15', 346], ['11-01', 453], ['11-15', 557], ['12-01', 684], ['12-15', 813], ['01-01', 986], ['01-15', 1136], ['02-01', 1337], ['02-15', 1510], ['03-01', 1669], ['03-15', 1808], ['04-01', 1952], ['04-15', 2053], ['05-01', 2154], ['05-15', 2232], ['06-01', 2291], ['06-15', 2336], ['06-30', 2380]]
  };
  const afiInicio = hoy => { const y = +hoy.slice(0, 4), m = +hoy.slice(5, 7); return `${m >= 7 ? y : y - 1}-07-01`; };
  // Factor horario de vuelo (0 a 1): luz (07-20 h), temperatura, viento a 10 m y lluvia.
  const afiHora = (T, V, P, hr) => {
    if (T == null || hr < AFI.hIni || hr > AFI.hFin) return 0;
    const fT = T < 11 ? 0 : T < 17 ? (T - 11) / 6 : T <= 27 ? 1 : Math.max(0, (31 - T) / 4);
    const fV = V == null ? 1 : V <= 12 ? 1 : V <= 18 ? 0.5 : 0;
    const fP = (P || 0) >= 0.2 ? 0 : 1;
    return fT * fV * fP;
  };
  const afiPuntos = ini => { const y = +ini.slice(0, 4); return AFI.prom.map(([md, g]) => [difDias(ini, `${+md.slice(0, 2) < 7 ? y + 1 : y}-${md}`), g]); };
  const afiProm = f => { const ini = afiInicio(f), x = difDias(ini, f), P = afiPuntos(ini); for (let i = 1; i < P.length; i++) if (x <= P[i][0]) { const [x0, g0] = P[i - 1], [x1, g1] = P[i]; return g0 + (g1 - g0) * (x - x0) / (x1 - x0); } return P[P.length - 1][1]; };
  const afiFechaProm = (g, ini) => { const P = afiPuntos(ini); for (let i = 1; i < P.length; i++) if (g <= P[i][1]) { const [x0, g0] = P[i - 1], [x1, g1] = P[i]; return sumarDias(ini, Math.round(x0 + (x1 - x0) * (g - g0) / (g1 - g0))); } return null; };
  function afidos(h, hoy, gd0) {
    const ini = afiInicio(hoy), D = {};
    h.time.forEach((t, i) => {
      const f = t.slice(0, 10); if (f < ini) return; const T = h.t[i]; if (T == null) return;
      const d = D[f] || (D[f] = { f, s: 0, n: 0, iv: 0, horas: 0, hs: [] }), hr = +t.slice(11, 13);
      d.s += T; d.n++; const v = afiHora(T, h.ws ? h.ws[i] : null, h.pp ? h.pp[i] : 0, hr); d.iv += v; if (v >= 0.5) { d.horas++; d.hs.push(hr); }
    });
    const ks = Object.keys(D).sort(), f0 = ks.length ? ks[0] : ini;
    let acc = f0 > ini ? (gd0 != null ? gd0 : afiProm(sumarDias(f0, -1))) : 0;
    const dias = Object.values(D).filter(d => d.n >= 18).sort((a, b) => a.f < b.f ? -1 : 1).map(d => { const g = Math.max(0, d.s / d.n - AFI.base); acc += g; return { f: d.f, gdDia: r1(g), gd: Math.round(acc), iv: r1(d.iv), horas: d.horas, hs: d.hs, fut: d.f > hoy }; });
    if (!dias.length) return null;
    const dh = dias.filter(d => d.f <= hoy).pop() || dias[0], gd = dh.gd;
    const faseI = AFI.fases.reduce((k, x, i) => gd >= x.gd ? i : k, 0), fase = AFI.fases[faseI], sig = AFI.fases[faseI + 1] || null;
    const vent = dias.filter(d => d.f > M_sumar(hoy, -7) && d.f <= M_sumar(hoy, 7)), ritmo = vent.length ? vent.reduce((t, d) => t + d.gdDia, 0) / vent.length : 0;
    let fechaSig = null;
    if (sig) { const d = dias.find(x => x.gd >= sig.gd); fechaSig = d ? d.f : ritmo > 0.3 ? sumarDias(dias[dias.length - 1].f, Math.ceil((sig.gd - dias[dias.length - 1].gd) / ritmo)) : null; }
    const fp = afiFechaProm(gd, ini), adelanto = fp ? difDias(hoy, fp) : null;
    const en7 = dias.find(d => d.f === sumarDias(hoy, 7)) || dias[dias.length - 1];
    return { ini, completo: dias[0].f === ini, dias, hoy: dh, gd, gd7: en7.gd, faseI, fase, sig, fechaSig, adelanto, prom: Math.round(afiProm(hoy)), ritmo: r1(ritmo) };
  }
  const M_sumar = (s, n) => sumarDias(s, n);

  return { AFI, afiInicio, afiHora, afiProm, afidos, CONFIG, PRESET_INIFAP_ALPHA, diario, gd, gdHorario, kcEn, evalPulgonesCereal, rendPapa, rendCereal, proyeccion, rotacion, pdia, wallin, fast, blitecast, serie, etapa, proteccion, evalTizon, evalAlternaria, evalBotritis, evalHora, ventanas, decidir, difDias, sumarDias, ORDEN, r1, aUTM, deUTM };
})();
if (typeof module !== 'undefined') module.exports = M;

