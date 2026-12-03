// ================= INDICADORES VISUALES =================
// Barras de avance del programa y tiras de indicadores para Lotes y la ficha.
// Usa estadoApps, ultimaRevision (revisar.js) y DB de app.js.

function diasDesde(f) { return f ? M.difDias(String(f).slice(0, 10), hoyStr()) : null; }
function ultimaApp(ls) {
  const ids = new Set(ls.map(l => l.id));
  return DB.apps.filter(a => ids.has(a.lote_id)).map(a => String(a.fecha).slice(0, 10)).sort().pop() || null;
}

// Resumen numérico de un grupo de solicitudes de papa
function indicePapa(ls) {
  const S = ls.map(l => estadoApps(l)), hoy = hoyStr();
  const debidas = S.reduce((t, x) => t + x.ev.filter(e => e.fecha <= hoy).length, 0);
  const hechas = S.reduce((t, x) => t + x.ev.filter(e => e.fecha <= hoy && e.app).length, 0);
  const falta = S.reduce((t, x) => t + x.atras.length, 0), prox = S.reduce((t, x) => t + x.prox.length, 0);
  const sig = S.flatMap(x => x.futuras).sort((a, b) => a.fecha < b.fecha ? -1 : 1)[0] || null;
  const revs = ls.map(ultimaRevision).filter(Boolean).sort();
  return { debidas, hechas, falta, prox, sig, pct: debidas ? Math.round(100 * hechas / debidas) : 100, ultApp: ultimaApp(ls), rev: revs.length === ls.length ? revs[0] : null };
}

function colorPct(p) { return p >= 90 ? 'var(--ok)' : p >= 70 ? 'var(--warn)' : 'var(--bad)'; }

// Barra + chips para la tarjeta de un potrero (o una solicitud)
function htmlProgreso(ls) {
  const I = indicePapa(ls), dU = diasDesde(I.ultApp), dR = diasDesde(I.rev);
  const chip = (txt, cls) => `<span class="ind ${cls || ''}">${txt}</span>`;
  return `<div class="prog" title="Aplicaciones del calendario registradas hasta hoy"><i style="width:${I.pct}%;background:${colorPct(I.pct)}"></i></div>
    <div class="small" style="margin-top:3px"><b style="color:${colorPct(I.pct)}">${I.pct}%</b> del programa al día <span class="tiny">(${I.hechas} de ${I.debidas} hasta hoy)</span></div>
    <div class="inds">${I.falta ? chip(`⏳ Le faltan ${I.falta}`, 'bad') : chip('✓ Al día', 'ok')}${I.prox ? chip(`📅 ${I.prox} en 7 días`, 'warn') : ''}${I.sig ? chip(`Próxima: ${esc(String(I.sig.prod).split(/ \(| o /)[0])} ${fFecha(I.sig.fecha)}`) : ''}${dU != null ? chip(`Última aplicación hace ${dU} d`, dU > 14 ? 'warn' : '') : ''}${chip(dR == null ? 'Sin revisar' : dR === 0 ? 'Revisado hoy' : `Revisado hace ${dR} d`, dR == null || dR > 10 ? 'warn' : '')}</div>`;
}

// Tira de indicadores al inicio de la pestaña Lotes (papa)
function htmlTiraInicio(lotes) {
  const papa = lotes.filter(l => l.cultivo === 'papa'); if (!papa.length) return '';
  const I = indicePapa(papa);
  const pots = {}; papa.forEach(l => { const k = String(l.nombre || '').split(' · ')[0].trim().toUpperCase(); (pots[k] = pots[k] || []).push(l); });
  const sinRev = Object.values(pots).filter(ls => { const d = diasDesde(indicePapa(ls).rev); return d == null || d > 10; }).length;
  const ha = papa.reduce((t, l) => t + (+l.superficie_ha || 0), 0);
  const k = (v, t, c) => `<div class="kpi"><b${c ? ` style="color:${c}"` : ''}>${v}</b><span>${t}</span></div>`;
  return `<div class="card tira"><div class="row" style="align-items:center;margin-bottom:8px"><h2 class="grow" style="margin:0">Cómo va la temporada</h2><span class="tiny">${papa.length} solicitudes · ${n1(ha)} ha</span></div>
    <div class="prog grande"><i style="width:${I.pct}%;background:${colorPct(I.pct)}"></i><span>${I.pct}% del programa al día</span></div>
    <div class="grid4" style="margin-top:10px">${k(I.falta, 'aplicaciones faltan', I.falta ? 'var(--bad)' : 'var(--ok)')}${k(I.prox, 'vienen en 7 días', I.prox ? 'var(--warn)' : '')}${k(sinRev, 'potreros sin revisar (+10 d)', sinRev ? 'var(--warn)' : 'var(--ok)')}${k(Object.keys(pots).length, 'potreros')}</div></div>`;
}
