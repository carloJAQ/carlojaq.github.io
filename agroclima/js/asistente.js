// ================= ASISTENTE AGRONÓMICO (chat con IA) =================
// Conversa con Gemini usando los datos reales de la app: lotes, etapa, riesgos,
// ventanas para aplicar, lo que falta del calendario y la bodega.
// Usa IA (clave y modelo de Más → Ajustes), climaLote, analizarLote y estadoApps de app.js.

const ASIS = { hist: [], ctx: null, ctxTs: 0, ocupado: false };
try { ASIS.hist = JSON.parse(localStorage.getItem('ac_asis_hist') || '[]').slice(-20); } catch (e) { ASIS.hist = []; }
function asisGuardar() { try { localStorage.setItem('ac_asis_hist', JSON.stringify(ASIS.hist.slice(-20))); } catch (e) { } }

// Arma un resumen compacto de todo lo que sabe la app (texto plano para la IA)
async function asisContexto(forzar) {
  if (!forzar && ASIS.ctx && Date.now() - ASIS.ctxTs < 10 * 60e3) return ASIS.ctx;
  const hoy = hoyStr(), lotes = DB.lotes.filter(l => l.activo !== false && loteCompleto(l));
  const lineas = await Promise.all(lotes.map(async l => {
    const p = [`- ${l.nombre}${l.numero_control ? ` (N° ${l.numero_control})` : ''}: ${CULTIVOS[l.cultivo] || l.cultivo}${l.variedad ? ' ' + l.variedad : ''}${l.categoria ? ', categoría ' + l.categoria : ''}${+l.superficie_ha ? ', ' + n1(l.superficie_ha) + ' ha' : ''}, plantado ${l.fecha_plantacion} (${M.difDias(l.fecha_plantacion, hoy)} días)`];
    try {
      const c = await climaLote(l, false), A = analizarLote(l, c.h);
      const v = A.ven.lista[0], pp7 = A.pas.slice(-7).reduce((t, d) => t + d.pp, 0), ppF = A.fut.reduce((t, d) => t + d.pp, 0);
      p.push(`  Etapa: ${A.et ? A.et.actual : '—'}${A.et && A.et.siguiente ? ` (viene ${A.et.siguiente}${A.et.fechaSig ? ' hacia ' + A.et.fechaSig : ''})` : ''}; ${n0(A.hd ? A.hd.gdAc : 0)} grados día. Decisión del modelo: ${A.dec.global}${A.dec.por.length && A.dec.global !== 'NO APLICAR' ? ' (alertas: ' + A.dec.por.map(k => ENF[k]).join(', ') + ')' : ''}.`);
      p.push(`  Clima: ${n1(pp7)} mm últimos 7 días, ${n1(ppF)} mm pronosticados. ${v ? `Próxima ventana para aplicar: ${v.ini.replace('T', ' ')} a ${v.fin.replace('T', ' ')}` : 'Sin ventana para aplicar en 72 h'}.`);
    } catch (e) { p.push(`  (Sin clima: ${e.message})`); }
    if (l.cultivo === 'papa') {
      const S = estadoApps(l), I = indicePapa([l]);
      p.push(`  Programa: ${I.pct}% al día (${I.hechas} de ${I.debidas}). Última aplicación: ${I.ultApp || 'ninguna'}. Última revisión: ${I.rev || 'nunca'}.`);
      if (S.atras.length) p.push(`  Le faltan: ${S.atras.slice(-8).map(e => `${String(e.prod).split(/ \(/)[0]} (${TIPO_CORTO[e.tipo] || e.tipo}, debía ${e.fecha})`).join('; ')}${S.atras.length > 8 ? ` y ${S.atras.length - 8} más` : ''}.`);
      if (S.prox.length) p.push(`  Próximos 7 días: ${S.prox.map(e => `${String(e.prod).split(/ \(/)[0]} ${e.fecha} (${e.dosis})`).join('; ')}.`);
    }
    const ap = DB.apps.filter(a => a.lote_id === l.id).sort((a, b) => String(b.fecha).localeCompare(String(a.fecha))).slice(0, 5);
    if (ap.length) p.push(`  Últimas aplicaciones registradas: ${ap.map(a => `${String(a.fecha).slice(0, 10)} ${a.producto}${a.dosis_ha != null ? ' ' + a.dosis_ha + ' ' + (a.unidad || '') : ''}`).join('; ')}.`);
    return p.join('\n');
  }));
  const bod = DB.prods.filter(p => p.stock != null).map(p => `${p.nombre}: ${n1(quedaBodega(p))} ${p.unidad || ''}`.trim());
  ASIS.ctx = `Fecha de hoy: ${hoy}.\nLotes activos (${lotes.length}):\n${lineas.join('\n') || '(ninguno)'}\n${bod.length ? 'Bodega (queda): ' + bod.join('; ') : 'Bodega: sin stock cargado.'}`;
  ASIS.ctxTs = Date.now(); return ASIS.ctx;
}

const ASIS_SISTEMA = `Eres el asistente agronómico de AgroClima LP (INIA La Pampa, sur de Chile: Osorno y Llanquihue), especialista en papa semilla y cereales.
Respondes en español de Chile, claro y breve, para alguien que está en terreno con el teléfono.
Usa SOLO los datos de la app que vienen abajo para hablar de lotes, fechas, clima y aplicaciones; si algo no está en los datos, dilo y sugiere dónde mirarlo en la app.
Prioriza: 1) lo atrasado o urgente, 2) riesgos de enfermedad y ventanas para aplicar, 3) lo que viene.
Cuando recomiendes productos, respeta el calendario y la rotación de grupos; recuerda leer la etiqueta y las carencias. No inventes dosis que no estén en los datos.
Usa listas cortas con guiones y **negritas** para lo clave. Máximo ~180 palabras salvo que pidan detalle.`;

async function iaTexto(contents, sistema) {
  if (!IA.key) throw new Error('Falta la clave de Gemini. Ponla en Más → Ajustes (es gratis en Google AI Studio).');
  const modelos = [...new Set([IA.modelo || IA_MODELO_DEF, IA_MODELO_DEF, 'gemini-flash-latest', 'gemini-2.0-flash'])];
  const body = { systemInstruction: { parts: [{ text: sistema }] }, contents, generationConfig: { temperature: 0.3, maxOutputTokens: 1200 } };
  let ult;
  for (const m of modelos) {
    let r;
    try { r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent?key=${encodeURIComponent(IA.key)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); }
    catch (e) { throw new Error('Sin conexión: el asistente necesita internet.'); }
    if (r.status === 404) { ult = new Error(`El modelo ${m} no está disponible.`); continue; }
    if (r.status === 429) throw new Error('Se alcanzó el límite gratuito de Gemini por ahora. Prueba en unos minutos.');
    if (r.status === 400 || r.status === 403) throw new Error('Gemini rechazó la clave o la consulta. Revisa la clave en Más → Ajustes.');
    if (!r.ok) { ult = new Error('Gemini respondió ' + r.status); continue; }
    const j = await r.json(), c = (j.candidates || [])[0];
    const txt = c && c.content ? c.content.parts.map(p => p.text || '').join('') : '';
    if (txt) return txt;
    ult = new Error('La IA no devolvió respuesta.');
  }
  throw ult || new Error('No hay modelo disponible.');
}

// Markdown mínimo y seguro: escapa todo y luego aplica **negrita** y listas
function asisFormato(t) {
  const lineas = esc(t).split('\n'); let h = '', enLista = false;
  lineas.forEach(x => {
    const li = x.match(/^\s*(?:[-*•]|\d+\.)\s+(.*)$/);
    if (li) { if (!enLista) { h += '<ul>'; enLista = true; } h += `<li>${li[1]}</li>`; return; }
    if (enLista) { h += '</ul>'; enLista = false; }
    if (x.trim()) h += `<p>${x}</p>`;
  });
  if (enLista) h += '</ul>';
  return h.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<i>$2</i>');
}

const ASIS_SUG = ['¿Qué debo aplicar primero esta semana?', '¿Qué lotes tienen más riesgo de tizón?', '¿Cuándo hay ventana para aplicar?', '¿Qué le falta a cada potrero?', '¿Me alcanza la bodega para lo que viene?'];

function abrirAsistente() {
  if ($('#asisOv')) return;
  const ov = document.createElement('div'); ov.className = 'ovl'; ov.id = 'asisOv';
  ov.innerHTML = `<div class="card asis"><div class="row" style="align-items:center"><h2 class="grow" style="margin:0">🤖 Asistente AgroClima</h2><button class="btn sec" id="asLim" style="padding:6px 10px" title="Borrar conversación">Nueva</button><button class="btn sec" id="asX" style="padding:6px 10px">✕</button></div>
    <div class="tiny">Responde con los datos de tus lotes, el clima y el calendario. Es una orientación: confirma en terreno.</div>
    <div id="asMsgs" class="asMsgs"></div>
    <div id="asSug" class="row wrap" style="gap:6px;margin:6px 0"></div>
    <form id="asF" class="row" style="gap:6px"><textarea id="asIn" rows="1" placeholder="Pregunta sobre tus lotes…" style="min-height:44px;resize:none"></textarea><button class="btn" id="asEnv" type="submit">➤</button></form></div>`;
  document.body.appendChild(ov);
  const msgs = $('#asMsgs'), inp = $('#asIn');
  const pintar = () => {
    msgs.innerHTML = ASIS.hist.length ? ASIS.hist.map(m => `<div class="asM ${m.role === 'user' ? 'yo' : 'ia'}">${m.role === 'user' ? esc(m.text) : asisFormato(m.text)}</div>`).join('')
      : `<div class="asM ia"><p>Hola. Conozco tus <b>${DB.lotes.filter(l => l.activo !== false).length} lotes</b>, su clima, riesgos y lo que falta del calendario. ¿En qué te ayudo?</p>${IA.key ? '' : '<p><b>Primero pon tu clave gratuita de Gemini en Más → Ajustes.</b></p>'}</div>`;
    if (ASIS.ocupado) msgs.innerHTML += '<div class="asM ia"><span class="spin"></span> Pensando con tus datos…</div>';
    $('#asSug').innerHTML = ASIS.hist.length ? '' : ASIS_SUG.map(s => `<button class="chipF" type="button" data-sug="${esc(s)}">${esc(s)}</button>`).join('');
    msgs.scrollTop = msgs.scrollHeight;
  };
  const enviar = async texto => {
    texto = String(texto || '').trim(); if (!texto || ASIS.ocupado) return;
    ASIS.hist.push({ role: 'user', text: texto }); ASIS.ocupado = true; inp.value = ''; pintar();
    try {
      const ctx = await asisContexto(false);
      const contents = ASIS.hist.slice(-12).map(m => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.text }] }));
      const resp = await iaTexto(contents, ASIS_SISTEMA + '\n\nDATOS DE LA APP:\n' + ctx);
      ASIS.hist.push({ role: 'model', text: resp });
    } catch (e) { ASIS.hist.push({ role: 'model', text: '⚠️ ' + e.message }); }
    ASIS.ocupado = false; asisGuardar(); if (document.body.contains(msgs)) pintar();
  };
  $('#asF').onsubmit = e => { e.preventDefault(); enviar(inp.value); };
  inp.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviar(inp.value); } };
  $('#asSug').onclick = e => { const b = e.target.closest('[data-sug]'); if (b) enviar(b.dataset.sug); };
  $('#asX').onclick = () => ov.remove();
  $('#asLim').onclick = () => { ASIS.hist = []; ASIS.ctx = null; asisGuardar(); pintar(); };
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
  pintar(); if (!ASIS.hist.length) setTimeout(() => inp.focus(), 50);
}

// Botón flotante, visible en todas las pantallas
(function () {
  const b = document.createElement('button'); b.id = 'asisFab'; b.className = 'noPrint'; b.setAttribute('aria-label', 'Abrir asistente'); b.innerHTML = '🤖';
  b.onclick = abrirAsistente; document.body.appendChild(b);
})();
