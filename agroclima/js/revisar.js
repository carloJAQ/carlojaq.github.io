// ================= REVISAR QUÉ LE FALTA AL POTRERO =================
// En vez de "registrar atrasos", la app pregunta: desde tal fecha, ¿qué de lo que pedía
// el calendario se hizo, qué falta todavía y qué no se va a hacer?
// Usa las funciones de app.js: estadoApps, preEvento, rangoDosis, guardarRegistro, omitirEvento.

// Última fecha en que se revisó el lote (o null)
function ultimaRevision(l) { return ((l.norma || {}).revisado) || null; }

// Fecha sugerida para empezar a revisar: la última revisión, si no la última aplicación registrada, si no la plantación
function desdeSugerido(ls) {
  const revs = ls.map(ultimaRevision).filter(Boolean).sort();
  if (revs.length) return revs[0];
  const apps = DB.apps.filter(a => ls.some(l => l.id === a.lote_id)).map(a => String(a.fecha).slice(0, 10)).sort();
  if (apps.length) return apps[apps.length - 1];
  return ls.map(l => l.fecha_plantacion).filter(Boolean).sort()[0] || M.sumarDias(hoyStr(), -14);
}

// Lo que el calendario pedía entre "desde" y hoy y que no está registrado, agrupado por producto
function faltantesDesde(ls, desde) {
  const hoy = hoyStr(), g = {};
  ls.forEach(l => estadoApps(l).ev.filter(e => !e.app && e.fecha >= desde && e.fecha <= hoy).forEach(e => {
    const pre = preEvento(l, e), k = CAL.norm(pre.producto || e.prod) + '|' + e.tipo;
    const x = g[k] || (g[k] = { nombre: pre.producto || e.prod, tipo: e.tipo, dosis: e.dosis, fecha: e.fecha, hasta: e.fecha, items: [], lotes: new Set(), fechas: new Set() });
    x.items.push({ l, e }); x.lotes.add(l.id); x.fechas.add(e.fecha); if (e.fecha < x.fecha) x.fecha = e.fecha; if (e.fecha > x.hasta) x.hasta = e.fecha;
  }));
  return Object.values(g).sort((a, b) => a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : a.nombre.localeCompare(b.nombre));
}

// Cuántas aplicaciones del calendario le faltan (para indicadores): las no registradas hasta hoy
function cuentaFalta(l) { return estadoApps(l).atras.length; }

function revisarPotrero(ls, titulo) {
  ls = ls.filter(l => l && l.cultivo === 'papa'); if (!ls.length) return toast('Solo para solicitudes de papa');
  const hoy = hoyStr(); let desde = desdeSugerido(ls);
  const plant = ls.map(l => l.fecha_plantacion).filter(Boolean).sort()[0] || desde;
  const ov = document.createElement('div'); ov.className = 'ovl';
  const est = {}; // clave grupo -> 'hecho' | 'falta' | 'no'

  const pintar = () => {
    const G = faltantesDesde(ls, desde);
    G.forEach((x, i) => { if (!est[i]) est[i] = /elatus/i.test(x.nombre) ? 'falta' : 'hecho'; });
    const n = k => G.filter((x, i) => est[i] === k).length;
    const vistos = new Set(), chips = [[desdeSugerido(ls), ls.some(ultimaRevision) ? 'Última revisión' : 'Sugerida'], [M.sumarDias(hoy, -7), 'Hace 7 días'], [M.sumarDias(hoy, -14), 'Hace 14 días'], [plant, 'Desde plantación']].filter(([f]) => f <= hoy && !vistos.has(f) && vistos.add(f));
    ov.innerHTML = `<div class="card rv" style="max-width:440px;margin:4vh auto 0;max-height:92vh;overflow:auto">
      <h2 style="margin-bottom:2px">¿Qué le falta al potrero?</h2><div class="tiny">${esc(titulo || '')} · ${ls.length} solicitud${ls.length > 1 ? 'es' : ''}</div>
      <div class="sub" style="margin-top:10px">¿Desde qué fecha revisamos?</div>
      <div class="row wrap" style="gap:6px">${chips.map(([f, t]) => `<button class="btn sec chipSel${f === desde ? ' on' : ''}" data-rvd="${f}" style="padding:6px 10px">${t}<br><span class="tiny">${fFecha(f)}</span></button>`).join('')}</div>
      <input type="date" id="rv_f" value="${desde}" max="${hoy}" style="margin-top:6px">
      ${G.length ? `<div class="small" style="margin:12px 0 4px">Desde el <b>${fFechaL(desde)}</b> el calendario pedía esto. Toca para decir cómo está cada una:</div>
      <div class="row" style="gap:6px"><button class="btn sec grow" data-rvt="hecho" style="padding:7px">Todas se hicieron</button><button class="btn sec grow" data-rvt="falta" style="padding:7px">Todas faltan</button></div>
      ${G.map((x, i) => `<div class="rvItem rv-${est[i]}" data-rvi="${i}">
        <div><b>${esc(String(x.nombre).split(/ \(/)[0])}</b> <span class="tag">${TIPO_CORTO[x.tipo] || x.tipo}</span><br><span class="tiny">${x.fechas.size > 1 ? `${x.fechas.size} veces, del ${fFecha(x.fecha)} al ${fFecha(x.hasta)}` : fFechaL(x.fecha)} · ${esc(x.dosis || '')}${ls.length > 1 ? ` · ${x.lotes.size} de ${ls.length} solicitudes` : ''}</span></div>
        <div class="rvOps">${[['hecho', '✓ Se hizo'], ['falta', '⏳ Falta'], ['no', '✕ No va']].map(([k, t]) => `<button class="rvOp${est[i] === k ? ' on' : ''}" data-rvo="${k}" data-rvi="${i}">${t}</button>`).join('')}</div></div>`).join('')}
      <div class="rvRes small"><b>${n('hecho')}</b> se registran como hechas (fecha y dosis del calendario) · <b style="color:var(--bad)">${n('falta')}</b> quedan pendientes · <b>${n('no')}</b> se quitan del calendario</div>`
      : `<div class="okmsg" style="margin-top:12px">Desde el ${fFechaL(desde)} no hay nada pendiente del calendario. ¡El potrero está al día!</div>`}
      <div class="row" style="gap:6px;margin-top:10px"><button class="btn grow" data-rvx="ok">${G.length ? 'Guardar revisión' : 'Marcar revisado hoy'}</button><button class="btn sec" data-rvx="no">Cancelar</button></div>
      <div class="tiny" style="margin-top:6px">Después puedes corregir cualquier aplicación en la ficha del lote. Lo quitado se restaura en Aplicaciones → Calendario.</div></div>`;
    pintar._G = G;
  };
  document.body.appendChild(ov); pintar();

  ov.onclick = ev => {
    const t = ev.target;
    if (t === ov) return ov.remove();
    const d = t.closest('[data-rvd]'); if (d) { desde = d.dataset.rvd; Object.keys(est).forEach(k => delete est[k]); return pintar(); }
    const ta = t.closest('[data-rvt]'); if (ta) { (pintar._G || []).forEach((g, i) => est[i] = ta.dataset.rvt); return pintar(); }
    const o = t.closest('[data-rvo]'); if (o) { est[+o.dataset.rvi] = o.dataset.rvo; return pintar(); }
    const x = t.closest('[data-rvx]'); if (!x) return;
    if (x.dataset.rvx === 'no') return ov.remove();
    const G = pintar._G || []; let nH = 0, nQ = 0;
    G.forEach((g, i) => g.items.forEach(({ l, e }) => {
      if (est[i] === 'hecho') {
        const pre = preEvento(l, e), rg = rangoDosis(e, pre); nH++;
        guardarRegistro('apps', Object.assign({ id: uid(), lote_id: l.id, superficie_ha: +l.superficie_ha || null, created_at: new Date().toISOString() }, pre, { dosis_ha: rg.length ? rg[0][0] : pre.dosis_ha, fecha: e.fecha, notas: `Marcada como hecha al revisar el potrero (${e.ddp} DDP).` }));
      } else if (est[i] === 'no') { omitirEvento(DB.lotes.find(z => z.id === l.id), CAL.claveEv(e), true); nQ++; }
    }));
    ls.forEach(l => { const lo = DB.lotes.find(z => z.id === l.id); if (!lo) return; const c = clon(lo); c.norma = Object.assign({ chk: {} }, c.norma || {}); c.norma.revisado = hoy; c.updated_at = new Date().toISOString(); guardarRegistro('lotes', c); Object.assign(lo, c); });
    ov.remove();
    const nF = G.filter((g, i) => est[i] === 'falta').length;
    toast(`Revisado: ${nH} hechas${nF ? `, ${nF} faltan` : ''}${nQ ? `, ${nQ} quitadas` : ''}`);
    if (ir._act && ir._act.fn) ir._act.fn();
  };
  const f = () => ov.querySelector('#rv_f');
  ov.addEventListener('change', e => { if (e.target.id === 'rv_f' && f().value && f().value <= hoy) { desde = f().value; Object.keys(est).forEach(k => delete est[k]); pintar(); } });
}
