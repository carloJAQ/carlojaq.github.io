/* Generador del informe PDF – Ficha de visita PRI (jsPDF + autoTable) */
(function () {
'use strict';
const G2 = [31, 122, 63], G = [47, 154, 82], Y = [242, 194, 0], INK = [47, 47, 46], MUT = [107, 114, 128];
const GL = [236, 247, 240], YL = [255, 249, 222], LINE = [223, 230, 226], RED = [198, 40, 40], OR = [183, 121, 31], BLUE = [11, 127, 184];
const B2 = [22, 74, 122], B = [37, 112, 176], BL = [232, 241, 250], BS = [245, 249, 253], BLINE = [205, 221, 236];
const ML = 14, MR = 14, PW = 210, PH = 297, CW = PW - ML - MR, TOP = 26, BOT = 282;

function T(s) {
  return String(s ?? '').replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/→/g, '->').replace(/≈/g, '~').replace(/…/g, '...')
    .replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/✓/g, 'OK').replace(/Σ/g, 'Suma')
    .replace(/[\u{1F000}-\u{1FFFF}\u{2190}-\u{21FF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}️‍]/gu, '').replace(/\s+$/, '');
}
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const dash = v => (v == null || v === '' ? '—' : v);

async function logoData() {
  try {
    const b = await (await fetch('logo.png')).blob();
    return await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); });
  } catch (e) { return null; }
}

async function crear({ f, fotos, ajustes, incluirFotos, incluirReq, util }) {
  const C = window.CFG, U = util, { fmtN, fmtFecha } = U;
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  const logo = await logoData();
  const cons = ajustes.consultor || {};
  const sc = U.puntaje(f);
  let y = 0;

  const color = (c, t = 'text') => t === 'text' ? doc.setTextColor(...c) : t === 'fill' ? doc.setFillColor(...c) : doc.setDrawColor(...c);
  const font = (size, style = 'normal', c = INK) => { doc.setFont('helvetica', style); doc.setFontSize(size); color(c); };
  const nueva = () => { doc.addPage(); y = TOP; };
  const espacio = h => { if (y + h > BOT) nueva(); };
  const tabla = (opts) => {
    doc.autoTable(Object.assign({
      startY: y, margin: { left: ML, right: MR, top: TOP, bottom: PH - BOT },
      styles: { font: 'helvetica', fontSize: 8.6, textColor: INK, cellPadding: { top: 2.1, bottom: 2.1, left: 3, right: 3 }, lineColor: BLINE, lineWidth: { bottom: 0.25 }, overflow: 'linebreak', valign: 'middle' },
      headStyles: { fillColor: B2, textColor: 255, fontStyle: 'bold', fontSize: 8.2, lineWidth: 0, cellPadding: { top: 2.6, bottom: 2.6, left: 3, right: 3 } },
      alternateRowStyles: { fillColor: BS }, theme: 'plain',
      tableLineColor: BLINE, tableLineWidth: 0,
      tableWidth: CW
    }, opts));
    y = doc.lastAutoTable.finalY + 6;
  };
  const seccion = (titulo, n) => {
    espacio(18);
    color(G, 'fill'); doc.roundedRect(ML, y - 4.2, 7, 7, 1.5, 1.5, 'F');
    font(9, 'bold', [255, 255, 255]); doc.text(String(n), ML + 3.5, y + 0.5, { align: 'center' });
    font(12, 'bold', G2); doc.text(T(titulo), ML + 10, y + 0.8);
    color(LINE, 'draw'); doc.setLineWidth(0.3); doc.line(ML + 10 + doc.getTextWidth(T(titulo)) + 3, y - 0.2, PW - MR, y - 0.2);
    y += 6;
  };
  // tabla clave/valor en 4 columnas
  const kv = (pares) => {
    const body = []; for (let i = 0; i < pares.length; i += 2) { const a = pares[i], b = pares[i + 1] || ['', '']; body.push([T(a[0]), T(dash(a[1])), T(b[0]), T(dash(b[1]))]); }
    tabla({ body, alternateRowStyles: {}, columnStyles: {
      0: { cellWidth: 34, fillColor: BL, fontStyle: 'bold', textColor: B2, fontSize: 7.8 }, 1: { cellWidth: CW / 2 - 34 },
      2: { cellWidth: 34, fillColor: BL, fontStyle: 'bold', textColor: B2, fontSize: 7.8 }, 3: { cellWidth: CW / 2 - 34 } } });
  };
  const parrafo = (titulo, texto) => {
    if (!texto) return;
    espacio(14); font(9, 'bold', G2); doc.text(T(titulo), ML, y); y += 4.6;
    font(9.4, 'normal', INK);
    const lines = doc.splitTextToSize(T(texto), CW - 6);
    const lh = 4.4;
    let i = 0;
    while (i < lines.length) {
      espacio(lh + 4);
      const n = Math.min(lines.length - i, Math.floor((BOT - y) / lh));
      color(Y, 'fill'); doc.rect(ML, y - 3.4, 1.2, n * lh + 0.4, 'F');
      font(9.4, 'normal', INK); doc.text(lines.slice(i, i + n), ML + 4, y);
      y += n * lh; i += n;
    }
    y += 3;
  };

  /* ---------------- Portada / encabezado ---------------- */
  y = 12;
  if (logo) doc.addImage(logo, 'PNG', ML, 9, 46, 46 * 57 / 222);
  font(15, 'bold', INK); doc.text('FICHA DE VISITA EN TERRENO', PW - MR, 15, { align: 'right' });
  font(8.4, 'normal', MUT);
  doc.text(T(`${C.programa} · INDAP Región de ${C.region}`), PW - MR, 20, { align: 'right' });
  doc.text(T(`${C.concurso} · Bases REX 1400-048613/2026 y mod. 1400-048806/2026`), PW - MR, 24, { align: 'right' });
  color(G2, 'fill'); doc.rect(ML, 28.5, CW, 1.2, 'F'); color(Y, 'fill'); doc.rect(ML, 29.7, CW * 0.28, 0.9, 'F');

  // tarjeta del agricultor
  y = 35;
  color(GL, 'fill'); doc.roundedRect(ML, y, CW, 30, 3, 3, 'F');
  font(7.6, 'bold', G); doc.text('BENEFICIARIO(A)', ML + 6, y + 7);
  font(16, 'bold', INK); doc.text(T(f.agr.nombre || 'Sin nombre'), ML + 6, y + 14, { maxWidth: CW - 50 });
  font(9, 'normal', MUT);
  doc.text(T([f.agr.rut && 'RUT ' + f.agr.rut, f.agr.comuna, f.agr.sector].filter(Boolean).join('  ·  ')), ML + 6, y + 20);
  doc.text(T([`Visita: ${fmtFecha(f.agr.fechaVisita)}`, `Rol SII: ${f.predio.rol || '—'}`, f.proy.nombre].filter(Boolean).join('   ·   ')), ML + 6, y + 25.5, { maxWidth: CW - 52 });
  // círculo puntaje
  const cx = PW - MR - 20, cy = y + 15;
  color([255, 255, 255], 'fill'); doc.circle(cx, cy, 12.5, 'F');
  color(G2, 'fill'); doc.circle(cx, cy, 11, 'F');
  font(15, 'bold', [255, 255, 255]); doc.text(fmtN(sc.total, 1), cx, cy + 1.5, { align: 'center' });
  font(6.2, 'normal', [255, 255, 255]); doc.text(T(`de ${fmtN(sc.max, 1)} pts`), cx, cy + 5.4, { align: 'center' });
  if (!sc.completo) { font(6.5, 'bold', OR); doc.text('PRELIMINAR', cx, y + 29, { align: 'center' }); }
  y += 38;

  /* ---------------- Ficha resumen (formato tabla de referencia) ---------------- */
  const fuenteP = ['fuente', 'pozo', 'perforacion', 'nace', 'techo', 'estanque'].map(t => f.puntos.find(p => p.tipo === t)).find(Boolean);
  const uf = fuenteP ? U.utmDe(fuenteP) : null;
  seccion('Ficha resumen', 1);
  tabla({
    body: [
      ['Provincia', f.agr.provincia], ['Comuna', f.agr.comuna], ['Sector', f.agr.sector],
      ['Beneficiario(a)', f.agr.nombre], ['RUT', f.agr.rut], ['Rol SII', f.predio.rol],
      ['Superficie total', f.predio.supTotal ? f.predio.supTotal + ' ha' : ''], ['Caudal', f.agua.caudal ? f.agua.caudal + ' L/s' : ''],
      ['Fuente de agua', [f.agua.fuente, f.agua.legal].filter(Boolean).join(' · ')],
      ['Coordenadas fuente de agua (Datum WGS 84)', uf ? `Huso: ${uf.zona}${uf.hemi}     N: ${fmtN(uf.N)}     E: ${fmtN(uf.E)}` : 'Sin georreferenciar'],
      ['Consultor', cons.nombre], ['RUT consultor', cons.rut], ['Correo electrónico', cons.email], ['Teléfono', cons.tel],
      ['Tipo de bonificación', 'Programa de Riego Intrapredial PRI']
    ].map(r => [T(r[0]), T(dash(r[1]))]),
    columnStyles: { 0: { cellWidth: 62, fontStyle: 'bold', textColor: B2, fillColor: BL }, 1: {} },
    alternateRowStyles: {},
    didParseCell: d => { if (d.row.index === 3 || d.row.index === 14) d.cell.styles.fontStyle = 'bold'; if (d.row.index === 9 && !uf && d.column.index === 1) d.cell.styles.textColor = RED; }
  });

  /* ---------------- Antecedentes ---------------- */
  const edad = U.edadAl(f.agr.fechaNac, C.cierre);
  seccion('Antecedentes del agricultor(a)', 2);
  kv([['Nombre', f.agr.nombre], ['RUT', f.agr.rut], ['Teléfono', f.agr.telefono], ['Correo', f.agr.email],
      ['Fecha nacimiento', f.agr.fechaNac ? fmtFecha(f.agr.fechaNac) : ''], ['Edad al cierre', edad != null ? edad + ' años' : ''],
      ['Usuaria / usuario', f.agr.sexo === 'F' ? 'Usuaria' : f.agr.sexo === 'M' ? 'Usuario' : ''], ['Asesoría técnica', f.agr.asesoria],
      ['Región', f.agr.region], ['Agencia de Área', f.agr.agencia], ['N° demanda', f.agr.demanda], ['Fecha de visita', fmtFecha(f.agr.fechaVisita)]]);

  seccion('Antecedentes del predio', 3);
  kv([['Rol de avalúo', f.predio.rol], ['Tenencia', f.predio.tenencia], ['Superficie total', f.predio.supTotal && f.predio.supTotal + ' ha'],
      ['Rubro', f.predio.rubro], ['Sup. regada actual', f.predio.supActual && f.predio.supActual + ' ha'], ['Sup. con proyecto', f.predio.supFutura && f.predio.supFutura + ' ha'],
      ['Cultivos', f.predio.cultivos], ['', '']]);

  seccion('Antecedentes recursos hídricos', 4);
  kv([['Fuente', f.agua.fuente], ['Situación legal', f.agua.legal], ['Caudal', f.agua.caudal && f.agua.caudal + ' L/s'], ['Volumen temporada', f.agua.volumen && f.agua.volumen + ' m³'],
      ['Sistema riego actual', f.agua.sistema], ['Expediente DGA', f.agua.expediente], ['Calidad del agua', f.agua.calidad], ['', '']]);

  const ap = parseFloat(String(f.proy.aporte || '').replace(',', '.')), costo = parseFloat(String(f.proy.costo || '').replace(/\./g, '').replace(',', '.'));
  seccion('Antecedentes del proyecto', 5);
  kv([['Nombre proyecto', f.proy.nombre], ['Carácter', f.proy.oportunidad], ['Tipo de obra', (f.proy.tiposObra || []).join(', ')], ['Fuente de energía', f.proy.energia],
      ['Costo estimado', costo > 0 ? '$ ' + fmtN(costo) : ''], ['Aporte propio', !isNaN(ap) ? ap + ' %' : ''],
      ['Incentivo INDAP est.', costo > 0 && !isNaN(ap) ? '$ ' + fmtN(costo * (1 - ap / 100)) : ''], ['Tope incentivo', '$ 12.000.000 (95%)']]);

  seccion('Descripción visita en terreno', 6);
  parrafo('Situación actual observada', f.visita.descripcion);
  parrafo('Propuesta de proyecto', f.visita.propuesta);
  parrafo('Pendientes / por confirmar', f.visita.confirmar);
  parrafo('Otras observaciones', f.visita.obs);
  if (!f.visita.descripcion && !f.visita.propuesta) { font(9, 'italic', MUT); doc.text('Sin descripción registrada.', ML, y); y += 8; }

  /* ---------------- Puntos georreferenciados ---------------- */
  seccion('Registro de coordenadas (UTM, Datum WGS 84)', 7);
  if (f.puntos.length) {
    espacio(98);
    dibujarCroquis(doc, f, U, ML, y, CW, 86);
    y += 92;
    const rows = f.puntos.map((p, i) => {
      const t = C.puntos[p.tipo] || C.puntos.otro, u = U.utmDe(p);
      const det = [];
      if (p.tipo === 'empalme') { const d = U.distEmpalme(f, p); if (d) det.push(`${fmtN(d.d)} m a ${C.puntos[d.o.tipo].n.toLowerCase()}`); }
      if (p.largo && p.ancho) det.push(`${p.largo} x ${p.ancho} m (${fmtN(parseFloat(String(p.largo).replace(',', '.')) * parseFloat(String(p.ancho).replace(',', '.')), 1)} m²)`);
      if (p.vol) det.push('Vol. ' + p.vol);
      if (p.nota) det.push(p.nota);
      return [String(i + 1), T(t.n), `${u.zona}${u.hemi}`, fmtN(u.E), fmtN(u.N), p.manual ? 'manual' : '±' + fmtN(p.acc) + ' m', T(det.join(' · '))];
    });
    tabla({ head: [['N°', 'Punto', 'Huso', 'Este (m)', 'Norte (m)', 'Precisión', 'Detalle / nota']], body: rows,
      columnStyles: { 0: { cellWidth: 9, halign: 'center', fontStyle: 'bold' }, 1: { cellWidth: 36 }, 2: { cellWidth: 14, halign: 'center' }, 3: { cellWidth: 20, halign: 'right' }, 4: { cellWidth: 22, halign: 'right' }, 5: { cellWidth: 20, halign: 'center' } },
      didDrawCell: d => { if (d.section === 'body' && d.column.index === 0) { const p = f.puntos[d.row.index]; const c = hex((C.puntos[p.tipo] || C.puntos.otro).c); doc.setFillColor(...c); doc.rect(d.cell.x, d.cell.y, 1.3, d.cell.height, 'F'); } } });
    font(7.4, 'italic', MUT); doc.text(T('Enlaces Google Maps de cada punto disponibles en el archivo KML exportado desde la app.'), ML, y - 3); y += 2;
  } else { font(9, 'italic', RED); doc.text('No se registraron puntos georreferenciados (TdR §4.1 exige fuente de agua y zona de riego).', ML, y); y += 8; }

  /* ---------------- Puntaje ---------------- */
  seccion('Puntaje de priorización PRI', 8);
  const prow = sc.det.map(d => [T(d.cr.nombre), d.cr.pond + '%', T(d.op ? d.op.t : 'Sin definir'), d.op ? String(d.op.p) : '—', fmtN(d.pts, 1)]);
  prow.push([{ content: 'PUNTAJE TOTAL', colSpan: 4, styles: { halign: 'right', fontStyle: 'bold', fillColor: B2, textColor: 255 } }, { content: fmtN(sc.total, 1), styles: { fontStyle: 'bold', fillColor: B, textColor: 255, fontSize: 10.5, halign: 'center' } }]);
  tabla({ head: [['Criterio', 'Pond.', 'Opción', 'Pje.', 'Ptos.']], body: prow,
    columnStyles: { 0: { cellWidth: 48, fontStyle: 'bold' }, 1: { cellWidth: 14, halign: 'center' }, 3: { cellWidth: 13, halign: 'center' }, 4: { cellWidth: 16, halign: 'center', fontStyle: 'bold', textColor: B2 } },
    didParseCell: d => { if (d.section === 'body' && d.column.index === 2 && d.cell.raw === 'Sin definir') d.cell.styles.textColor = OR; } });
  font(7.4, 'normal', MUT);
  doc.text(doc.splitTextToSize(T(`Cálculo: Suma (ponderación x puntaje). Criterios según REX 1400-048806/2026 (homologación para la Plataforma de Riego). Máximo alcanzable con la tabla vigente: ${fmtN(sc.max, 1)}. Edad calculada al cierre de postulaciones (11-01-2027).`), CW), ML, y - 3);
  y += 6;

  /* ---------------- Documentación ---------------- */
  seccion('Documentación requerida y checklist', 9);
  const docRows = [];
  const pushDocs = (grupo, data, key) => { if (!data) return; docRows.push([{ content: T(grupo) + (data.verificar ? '  (verificar en Guía Legal)' : ''), colSpan: 2, styles: { fillColor: YL, fontStyle: 'bold', textColor: INK } }]);
    data.docs.forEach((d, i) => docRows.push([f.docs[key + '_' + i] ? 'Listo' : 'Pendiente', T(d)])); };
  pushDocs('Tenencia de la tierra: ' + (f.predio.tenencia || ''), C.tenencia[f.predio.tenencia], 'ten');
  pushDocs('Tenencia de aguas: ' + (f.agua.legal || ''), C.agua[f.agua.legal], 'agua');
  const cond = { fv: U.usaFV(f), sub: U.esSubterranea(f), red: U.usaRed(f) };
  C.checklist.forEach(g => {
    docRows.push([{ content: T(g.g), colSpan: 2, styles: { fillColor: BL, fontStyle: 'bold', textColor: B2 } }]);
    g.items.forEach(it => docRows.push([it.cond && !cond[it.cond] ? 'No aplica' : f.check[it.id] ? 'Listo' : 'Pendiente', T(it.t)]));
  });
  tabla({ head: [['Estado', 'Documento / requisito']], body: docRows, columnStyles: { 0: { cellWidth: 22, halign: 'center', fontStyle: 'bold' } },
    didParseCell: d => { if (d.section === 'body' && d.column.index === 0) { const v = d.cell.raw; if (v === 'Listo') d.cell.styles.textColor = G; else if (v === 'Pendiente') d.cell.styles.textColor = OR; else if (v === 'No aplica') d.cell.styles.textColor = MUT; } } });

  /* ---------------- Alertas ---------------- */
  const al = U.alertas(f);
  if (al.length) {
    seccion('Alertas y observaciones según bases', 10);
    const lab = { err: 'CRÍTICO', warn: 'REVISAR', info: 'NOTA' }, col = { err: RED, warn: OR, info: BLUE };
    tabla({ body: al.map(a => [lab[a.n], T(a.t), T(a.ref)]), columnStyles: { 0: { cellWidth: 20, fontStyle: 'bold', halign: 'center', fontSize: 7.4 }, 2: { cellWidth: 34, textColor: MUT, fontSize: 7.4 } },
      didParseCell: d => { if (d.column.index === 0) d.cell.styles.textColor = col[al[d.row.index].n]; } });
  }

  /* ---------------- Firmas ---------------- */
  espacio(30); y += 12;
  color(MUT, 'draw'); doc.setLineWidth(0.3);
  const fw = 70;
  [[ML + 8, 'Firma agricultor(a)', f.agr.nombre, f.agr.rut], [PW - MR - 8 - fw, 'Firma consultor(a)', cons.nombre, cons.rut]].forEach(([x, l, n, r]) => {
    doc.line(x, y, x + fw, y);
    font(8.6, 'bold', INK); doc.text(T(l), x + fw / 2, y + 4.5, { align: 'center' });
    font(8, 'normal', MUT); doc.text(T([n, r && 'RUT ' + r].filter(Boolean).join(' · ')), x + fw / 2, y + 8.6, { align: 'center' });
  });
  y += 16;

  /* ---------------- Anexo: requisitos TdR por punto ---------------- */
  if (incluirReq && f.puntos.length) {
    espacio(60); y += 4; seccion('Anexo A · Requisitos TdR y Bases aplicables a los puntos registrados', 'A');
    const vistos = [...new Set(f.puntos.map(p => p.tipo))].filter(k => (C.puntos[k] || {}).tdr && C.puntos[k].tdr.length);
    const body = [];
    vistos.forEach(k => { const t = C.puntos[k]; body.push([{ content: T(t.n), styles: { fillColor: [...hex(t.c)], textColor: 255, fontStyle: 'bold' } }]); t.tdr.forEach(x => body.push([T('•  ' + x)])); });
    tabla({ body, theme: 'plain', styles: { fontSize: 8.4, cellPadding: { top: 1.4, bottom: 1.4, left: 3, right: 3 }, textColor: INK } });
  }

  /* ---------------- Anexo: registro fotográfico ---------------- */
  if (incluirFotos && fotos.length) {
    nueva(); seccion('Anexo B · Registro fotográfico', 'B');
    const grupos = [{ id: 'general', titulo: 'Fotos generales del predio' }].concat(f.puntos.map((p, i) => {
      const u = U.utmDe(p); return { id: p.id, titulo: `${i + 1}. ${(C.puntos[p.tipo] || C.puntos.otro).n}   ·   Huso ${u.zona}${u.hemi}  E ${fmtN(u.E)}  N ${fmtN(u.N)}`, c: (C.puntos[p.tipo] || C.puntos.otro).c };
    }));
    let nFoto = 0;
    const gap = 6, cw = (CW - gap) / 2, ih = 64;
    for (const g of grupos) {
      const fs = fotos.filter(x => x.puntoId === g.id); if (!fs.length) continue;
      espacio(10 + ih + 12);
      color(g.c ? hex(g.c) : G, 'fill'); doc.roundedRect(ML, y - 4, CW, 7, 1.5, 1.5, 'F');
      font(9, 'bold', [255, 255, 255]); doc.text(T(g.titulo), ML + 3, y + 0.8); y += 7;
      for (let i = 0; i < fs.length; i += 2) {
        espacio(ih + 14);
        for (let j = 0; j < 2 && i + j < fs.length; j++) {
          const ft = fs[i + j], x = ML + j * (cw + gap); nFoto++;
          const im = await U.comprimir(ft.blob, 1100, 0.72);
          const k = Math.min(cw / im.w, ih / im.h), w = im.w * k, h = im.h * k;
          color([243, 246, 244], 'fill'); doc.roundedRect(x, y, cw, ih, 2, 2, 'F');
          doc.addImage(im.dataURL, 'JPEG', x + (cw - w) / 2, y + (ih - h) / 2, w, h, undefined, 'FAST');
          font(7.8, 'bold', INK); doc.text(T(`Foto ${nFoto}`), x, y + ih + 4);
          font(7.6, 'normal', MUT); doc.text(doc.splitTextToSize(T(ft.nota || new Date(ft.ts).toLocaleString('es-CL')), cw - 14), x + 13, y + ih + 4);
        }
        y += ih + 12;
      }
      y += 2;
    }
  }

  /* ---------------- Encabezados y pies ---------------- */
  const n = doc.getNumberOfPages(), gen = new Date().toLocaleDateString('es-CL');
  for (let i = 1; i <= n; i++) {
    doc.setPage(i);
    if (i > 1) {
      if (logo) doc.addImage(logo, 'PNG', ML, 7.5, 30, 30 * 57 / 222);
      font(8.4, 'bold', INK); doc.text('Ficha de visita PRI', PW - MR, 11.5, { align: 'right' });
      font(7.8, 'normal', MUT); doc.text(T(`${f.agr.nombre || ''} · ${f.agr.comuna || ''} · ${fmtFecha(f.agr.fechaVisita)}`), PW - MR, 15.5, { align: 'right' });
      color(G2, 'fill'); doc.rect(ML, 18.5, CW, 0.6, 'F');
    }
    color(LINE, 'draw'); doc.setLineWidth(0.3); doc.line(ML, 287, PW - MR, 287);
    font(7.2, 'normal', MUT);
    doc.text(T(`ASAGRIN · Gestión en Agronegocios${cons.nombre ? '  ·  ' + cons.nombre : ''}${cons.email ? '  ·  ' + cons.email : ''}`), ML, 291);
    doc.text(T(`Generado ${gen}  ·  Página ${i} de ${n}`), PW - MR, 291, { align: 'right' });
  }
  return doc.output('blob');
}

function dibujarCroquis(doc, f, U, x0, y0, W, H) {
  const C = window.CFG;
  doc.setFillColor(243, 248, 244); doc.setDrawColor(215, 231, 220); doc.setLineWidth(0.3);
  doc.roundedRect(x0, y0, W, H, 3, 3, 'FD');
  const xy = U.proyLocal(f.puntos), pad = 12;
  const xs = xy.map(a => a.x), ys = xy.map(a => a.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const span = Math.max(maxX - minX, maxY - minY, 20);
  const s = Math.min((W - 2 * pad) / Math.max(maxX - minX, span * 0.3), (H - 2 * pad) / Math.max(maxY - minY, span * 0.3));
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  const X = v => x0 + W / 2 + (v - cx) * s, Y = v => y0 + H / 2 - (v - cy) * s;
  // grilla
  const bar = U.escalaBarra(W * 0.25 / s).m;
  doc.setDrawColor(226, 236, 229); doc.setLineWidth(0.15);
  const step = bar * s;
  if (step > 4) { for (let gx = x0 + (((X(0) - x0) % step) + step) % step; gx < x0 + W; gx += step) doc.line(gx, y0 + 1, gx, y0 + H - 1); for (let gy = y0 + (((Y(0) - y0) % step) + step) % step; gy < y0 + H; gy += step) doc.line(x0 + 1, gy, x0 + W - 1, gy); }
  // líneas empalme
  f.puntos.forEach((p, i) => {
    if (p.tipo !== 'empalme') return; const d = U.distEmpalme(f, p); if (!d) return;
    const a = xy[i], b = xy[f.puntos.indexOf(d.o)];
    doc.setDrawColor(202, 138, 4); doc.setLineWidth(0.5); doc.setLineDashPattern([1.6, 1.2], 0);
    doc.line(X(a.x), Y(a.y), X(b.x), Y(b.y)); doc.setLineDashPattern([], 0);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(7.5); doc.setTextColor(161, 98, 7);
    doc.text(`${U.fmtN(d.d)} m`, (X(a.x) + X(b.x)) / 2 + 2, (Y(a.y) + Y(b.y)) / 2 - 1.5);
  });
  // puntos
  xy.forEach((a, i) => {
    const t = C.puntos[a.p.tipo] || C.puntos.otro, c = hex(t.c), px = X(a.x), py = Y(a.y);
    doc.setFillColor(255, 255, 255); doc.circle(px, py, 3.3, 'F');
    doc.setFillColor(...c); doc.circle(px, py, 2.7, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(6.8); doc.setTextColor(255, 255, 255); doc.text(String(i + 1), px, py + 0.9, { align: 'center' });
    doc.setFont('helvetica', 'normal'); doc.setFontSize(6.6); doc.setTextColor(55, 65, 81);
    doc.text(T(t.n), px + 4, py + 0.9, { maxWidth: 40 });
  });
  // norte
  const nx = x0 + W - 9, ny = y0 + 8;
  doc.setFillColor(55, 65, 81); doc.triangle(nx, ny - 4, nx - 2.4, ny + 2.6, nx + 2.4, ny + 2.6, 'F');
  doc.setFont('helvetica', 'bold'); doc.setFontSize(7.5); doc.setTextColor(55, 65, 81); doc.text('N', nx, ny + 6.6, { align: 'center' });
  // escala
  const bx = x0 + 6, by = y0 + H - 6;
  doc.setFillColor(55, 65, 81); doc.rect(bx, by, bar * s, 1.2, 'F'); doc.setFillColor(255, 255, 255); doc.rect(bx + bar * s / 2, by + 0.2, bar * s / 2 - 0.2, 0.8, 'F');
  doc.setFont('helvetica', 'normal'); doc.setFontSize(7); doc.text(`${bar} m`, bx, by - 1.5);
  doc.setFontSize(6.5); doc.setTextColor(107, 114, 128); doc.text('Croquis de ubicación relativa (sin imagen de fondo)', x0 + W - 4, y0 + H - 3.5, { align: 'right' });
}

window.PDFGen = { crear };
})();
