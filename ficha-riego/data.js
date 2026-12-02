/* =========================================================================
   Configuración del concurso: Operación Temprana 2027 – PRI – INDAP Los Ríos
   Fuentes: REX 1400-048613/2026 (Bases), REX 1400-048806/2026 (modifica
   criterios de priorización), Términos de Referencia OT2027 (TdR).
   ========================================================================= */
window.CFG = {
  concurso: 'Concurso Operación Temprana 2027',
  programa: 'Programa de Riego Intrapredial (PRI)',
  region: 'Los Ríos',
  cierre: '2027-01-11',           // fecha de cierre de postulaciones (Bases, Resuelvo 2°)
  topeIncentivo: 12000000,
  pctMaxIncentivo: 95,

  comunas: {
    'Valdivia': 'Valdivia', 'Corral': 'Valdivia', 'Lanco': 'Valdivia', 'Los Lagos': 'Valdivia',
    'Máfil': 'Valdivia', 'Mariquina': 'Valdivia', 'Paillaco': 'Valdivia', 'Panguipulli': 'Valdivia',
    'La Unión': 'Ranco', 'Futrono': 'Ranco', 'Lago Ranco': 'Ranco', 'Río Bueno': 'Ranco'
  },
  agencias: ['Futrono', 'La Unión', 'Lanco', 'Los Lagos', 'Paillaco', 'Panguipulli', 'Río Bueno',
             'San José de la Mariquina', 'Valdivia'],
  asesorias: ['PRODESAL', 'PDTI', 'SAT', 'Alianzas Productivas', 'Otro programa INDAP', 'Sin asesoría técnica'],

  /* ---------------- Criterios de priorización PRI (REX 1400-048806/2026) ----------- */
  criterios: [
    { id: 'asesoria', nombre: 'Usuarios con asesoría técnica', pond: 10, caracter: 'Nacional',
      opciones: [{ v: 'si', t: 'Usuario con asesoría técnica', p: 100 }, { v: 'no', t: 'Usuario sin asesoría técnica', p: 0 }],
      nota: 'En la REX modificatoria las opciones aparecen redactadas como "obra de continuidad / proyecto nuevo" (error de transcripción). Se interpreta según Bases §9.2: con asesoría 100 / sin asesoría 0.' },
    { id: 'genero', nombre: 'Participación con enfoque de género', pond: 10, caracter: 'Nacional',
      opciones: [{ v: 'F', t: 'Usuaria', p: 67 }, { v: 'M', t: 'Usuario', p: 33 }] },
    { id: 'joven', nombre: 'Participación de jóvenes', pond: 10, caracter: 'Nacional',
      opciones: [{ v: 'si', t: 'Hasta 40 años al cierre de postulaciones', p: 100 }, { v: 'no', t: 'Más de 40 años al cierre', p: 0 }] },
    { id: 'cofin', nombre: 'Porcentaje de cofinanciamiento', pond: 20, caracter: 'Nacional',
      opciones: [{ v: 'mas10', t: 'Cofinancia sobre el 10% (número entero)', p: 67 },
                 { v: '5a10', t: 'Cofinancia sobre 5% y hasta 10% (número entero)', p: 33 },
                 { v: '5', t: 'Cofinancia solo el 5%', p: 0 }] },
    { id: 'nuevo', nombre: 'Beneficiarios nuevos', pond: 20, caracter: 'Nacional',
      opciones: [{ v: 'si', t: 'Sin incentivo de riego individual en últimos 10 años', p: 100 },
                 { v: 'no', t: 'Con incentivo de riego individual en últimos 10 años', p: 0 }] },
    { id: 'ernc', nombre: 'Sustentabilidad agroambiental', pond: 20, caracter: 'Nacional',
      opciones: [{ v: 'si', t: 'Implementa ERNC (fotovoltaico, gravitacional, eólico) y/o soluciones basadas en la naturaleza', p: 100 },
                 { v: 'no', t: 'No implementa', p: 0 }],
      nota: 'La REX modificatoria no asigna puntaje a "solo sensores / calidad de agua" (las Bases originales sí). Confirmar con la Unidad de Riego.' },
    { id: 'regional', nombre: 'Criterio regional', pond: 10, caracter: 'Regional',
      opciones: [{ v: 'si', t: 'Aprobado sin financiamiento en Operación Temprana 2026', p: 100 },
                 { v: 'no', t: 'Otros proyectos presentados a concurso', p: 0 }] }
  ],

  /* ---------------- Tenencia de la tierra: documentos ---------------- */
  // ref: texto de la fuente. verificar: true = no está en los documentos del concurso entregados; revisar Guía Legal.
  tenencia: {
    'Propietario(a)': {
      docs: ['Certificado de dominio vigente del predio (Conservador de Bienes Raíces).',
             'Certificado de avalúo fiscal detallado (SII), con el mismo Rol del proyecto.'],
      ref: 'TdR §15 Carpeta 2; Bases §2.1 N°2' },
    'Propiedad del cónyuge': {
      docs: ['Certificado de dominio vigente a nombre del cónyuge.',
             'Autorización simple del cónyuge.',
             'Certificado de matrimonio con régimen conyugal.',
             'Fotocopia del carnet del cónyuge por ambos lados, con firma y huella estampadas en el documento.',
             'Certificado de avalúo fiscal detallado (SII).'],
      ref: 'TdR §3.2 "Otros requerimientos"' },
    'Arrendatario(a)': {
      docs: ['Contrato de arriendo vigente, firmado ante notario.',
             'El plazo del contrato debe cubrir la ejecución y vida útil de la inversión (revisar plazo mínimo exigido).',
             'Autorización del propietario para ejecutar las obras de riego en el predio.',
             'Certificado de dominio vigente del predio (a nombre del arrendador).',
             'Certificado de avalúo fiscal detallado (SII).'],
      ref: 'TdR §15 Carpeta 2 (tenencia para no propietarios: arriendo, comodato, etc., según Guía Legal Res. Ex. 0070-049484/2023)',
      verificar: true },
    'Comodatario(a)': {
      docs: ['Contrato de comodato con plazo determinado, firmado ante notario.',
             'Autorización del propietario (comodante) para ejecutar las obras.',
             'Certificado de dominio vigente a nombre del comodante.',
             'Certificado de avalúo fiscal detallado (SII).'],
      ref: 'TdR §15 Carpeta 2; Guía Legal Res. Ex. 0070-049484/2023', verificar: true },
    'Usufructuario(a)': {
      docs: ['Usufructo constituido por escritura pública e INSCRITO en el Registro de Hipotecas y Gravámenes del Conservador de Bienes Raíces (art. 767 Código Civil).',
             'Certificado de hipotecas, gravámenes y prohibiciones que acredite la inscripción vigente del usufructo.',
             'Certificado de dominio vigente a nombre del nudo propietario.',
             'Verificar que el plazo del usufructo cubra la vida útil de la inversión.',
             'Certificado de avalúo fiscal detallado (SII).'],
      ref: 'TdR §15 Carpeta 2; Guía Legal Res. Ex. 0070-049484/2023', verificar: true },
    'Sucesión / heredero(a)': {
      docs: ['Posesión efectiva inscrita en el Conservador de Bienes Raíces.',
             'Autorización de TODOS los herederos.',
             'Certificado de dominio vigente (inscripción especial de herencia).',
             'Certificado de avalúo fiscal detallado (SII).'],
      ref: 'TdR §3.2 "Autorización de todos los herederos o copropietarios"' },
    'Copropietario(a)': {
      docs: ['Certificado de dominio vigente donde figuren los copropietarios.',
             'Autorización de TODOS los copropietarios.',
             'Certificado de avalúo fiscal detallado (SII).'],
      ref: 'TdR §3.2 "Autorización de todos los herederos o copropietarios"' },
    'Tierra indígena / título de merced': {
      docs: ['Título de merced o título de dominio de tierra indígena, o certificado CONADI.',
             'Si es goce dentro de una comunidad: certificado o acta de asignación de goce y autorización de la comunidad.',
             'Certificado de avalúo fiscal (si existe rol).'],
      ref: 'Guía Legal Res. Ex. 0070-049484/2023', verificar: true },
    'Otra / en regularización': {
      docs: ['Revisar caso a caso en la Guía Legal y Administrativa. Sin tenencia acreditada el proyecto es INADMISIBLE (Bases §2.1 N°2).'],
      ref: 'Bases §2.1', verificar: true }
  },

  /* ---------------- Situación legal del agua ---------------- */
  agua: {
    'Derecho inscrito – superficial': {
      docs: ['Título de dominio del derecho de agua: fojas, número y año de inscripción en el Registro de Propiedad de Aguas del CBR.',
             'Nombre del cauce, caudal constituido, cauce principal del que es afluente y hoya hidrográfica.',
             'Inscripción en el Catastro Público de Aguas (o comprobante de inicio del trámite).',
             'Título en unidades de volumen por tiempo (L/s, m³/h).',
             'Captación definitiva: resolución DGA de bocatoma (arts. 151–157) o de modificación de cauce (arts. 41 y 171). Captación móvil: plano detallado + protocolo de extracción.',
             'Derecho eventual o discontinuo: debe incluir obra de acumulación.',
             'Obligatorio: equipo de Monitoreo de Extracciones Efectivas (caudalímetro/flujómetro con QR) en diseño, presupuesto y capacitación.'],
      ref: 'TdR §3.1.1; Bases §7' },
    'Derecho inscrito – subterráneo': {
      docs: ['Título de dominio del derecho de agua: fojas, número y año de inscripción en el Registro de Propiedad de Aguas del CBR.',
             'Copia de la prueba de bombeo aprobada por la DGA.',
             'Inscripción en el Catastro Público de Aguas (o comprobante de inicio del trámite).',
             'Pruebas de bombeo y/o agotamiento obligatorias (tope $1.900.000 IVA incluido).',
             'Obligatorio: Monitoreo de Extracciones Efectivas (Res. DGA 1238/2019 y 154/2022).'],
      ref: 'TdR §3.1.2; Bases §2.1 N°10, §6, §7' },
    'Art. 56 (pozo/noria, hasta 0,5 L/s)': {
      docs: ['Declaración jurada simple de acogerse al Art. 56 (según formato).',
             'Caudal máximo 0,5 L/s y volumen máximo 650 m³/mes (Res. DGA 1655/2022).',
             'El consultor debe acreditar técnicamente el caudal y la calidad del agua.',
             'Capacitación obligatoria sobre el límite de extracción, indicada en la descripción del proyecto.',
             'Obligatorio: Monitoreo de Extracciones Efectivas.'],
      ref: 'TdR §3.2.1, §11.2; Bases §5.1, §7' },
    'Art. 20 (vertiente que nace y muere en el predio)': {
      docs: ['Declaración jurada simple de acogerse al Art. 20 (según formato).',
             'Imagen satelital y archivo KMZ/KML con los puntos donde nace y muere el curso de agua, dentro del Rol del predio.',
             'Coordenadas UTM de ambos puntos en la descripción del proyecto (la app las registra como puntos).',
             'El consultor debe acreditar técnicamente el caudal de diseño y la calidad del agua.'],
      ref: 'TdR §3.2.2' },
    'Art. 10 (aguas lluvias)': {
      docs: ['Declaración jurada simple de acogerse al Art. 10 (según formato).',
             'Diseño según Anexo N°6 CNR "Sistemas de Acumulación de Aguas Lluvias": volumen, dimensiones y área aportante (techos).',
             'Balance hídrico con 85% de probabilidad de excedencia, considerando cero lluvia en enero y febrero.',
             'Si se incluye invernadero: máximo 35% del costo total, informe técnico de cultivos y demanda, y plano con captación, canalización, acumulación e invernadero.'],
      ref: 'TdR §3.2.3, §3.2.4' },
    'Derecho en trámite – subterráneo': {
      docs: ['Expediente DGA en estado "Pendiente" a nombre del postulante (indicar código). Si está "Denegado", el proyecto es INADMISIBLE.',
             'O bien: declaración de Bono Legal de Aguas (BLA) con estado del trámite y contrato de asesoría vigente.',
             'Declaración jurada simple: operar con 0,5 L/s y 650 m³/mes hasta la resolución DGA (Res. 1655/2022).',
             'El caudal del proyecto debe ser menor o igual al solicitado.'],
      ref: 'TdR §3.3; Bases §5.1' },
    'Derecho en trámite – superficial': {
      docs: ['Solo se pueden postular captaciones MÓVILES.',
             'Debe contar al menos con la Resolución DGA que otorga la concesión (provisional o permanente).'],
      ref: 'TdR §3.3; Bases §5.1' },
    'APR / sin derecho para riego': {
      docs: ['El agua de APR no constituye derecho de aprovechamiento para riego. El proyecto debe definir una fuente con respaldo legal (por ejemplo, Art. 10 aguas lluvias).'],
      ref: 'Bases §2.1 N°3 (acreditación de tenencia de aguas)' }
  },

  fuentes: ['Pozo profundo', 'Noria', 'Vertiente', 'Estero / río', 'Canal', 'Aguas lluvias (techumbres)', 'APR', 'Tranque / acumulador existente', 'Otra'],
  sistemasRiego: ['Sin riego', 'Goteo / cinta', 'Microaspersión / microjet', 'Aspersión', 'Gravitacional / surco', 'Manual (manguera)', 'Otro'],
  energias: ['No requiere (gravitacional)', 'Fotovoltaica (ERNC)', 'Red eléctrica', 'Red + fotovoltaica', 'Generador / combustión'],
  tiposObra: ['Tecnificación (goteo/cinta)', 'Aspersión / microaspersión', 'Acumulación (estanque)', 'Acumulador geomembrana', 'Captación aguas lluvias (SCALL)',
              'Invernadero (SCALL)', 'Pozo profundo', 'Habilitación de pozo / noria', 'Captación superficial', 'Conducción / impulsión',
              'Sistema fotovoltaico', 'Caseta / cabezal de riego', 'Cambio de energización'],

  /* ---------------- Tipos de punto georreferenciado ---------------- */
  puntos: {
    ingreso:    { n: 'Ingreso al predio', i: '🚪', c: '#64748b',
                  tdr: ['Letrero de obra PRI 1,5 m × 1 m en la entrada o en un lugar visible; resistente a UV, lluvia y viento. Costo máximo $200.000 neto. Sin letrero la obra no se recepciona (Bases §12, TdR §10).'] },
    vivienda:   { n: 'Vivienda', i: '🏠', c: '#a16207', tdr: ['Punto de referencia para el plano de ubicación (TdR §4.1).'] },
    fuente:     { n: 'Fuente de agua / captación', i: '💧', c: '#0284c7', clave: true,
                  tdr: ['Coordenadas UTM WGS84 de la fuente o punto de captación: OBLIGATORIAS (TdR §4.1, Bases §5.2).',
                        'Captación superficial o subterránea: incluir Monitoreo de Extracciones Efectivas (caudalímetro con QR), con protección UV y climática (Bases §7).',
                        'Captación móvil: plano detallado y protocolo de extracción (Bases §7).',
                        'Registrar el caudal disponible en L/s, y el volumen por temporada si corresponde (TdR §3).'] },
    pozo:       { n: 'Pozo / noria existente', i: '🕳️', c: '#1d4ed8', clave: true,
                  tdr: ['Identificar el pozo existente con coordenadas UTM WGS84 (TdR §7.1).',
                        'Pruebas de bombeo de gasto variable, gasto constante y recuperación; tope de $1.900.000 IVA incluido (Bases §6, TdR §7.8).',
                        'Equipo: línea de aire de PVC ≥ 25 mm, válvula de compuerta, ventosa de doble efecto, manómetro y contador volumétrico con 10D aguas arriba y 5D aguas abajo (TdR §7.9).',
                        'Tablero IP65 con automático, diferencial, guardamotor, relé de nivel, luces de estado y placa de la bomba en el interior de la puerta (TdR §7.10, Bases §8).',
                        'Formulación de pozo profundo: máximo $400.000 IVA incluido (Bases §6).'] },
    perforacion:{ n: 'Punto de perforación propuesto', i: '📍', c: '#4338ca', clave: true,
                  tdr: ['Marcar en terreno con estacas de colores y georreferenciar (TdR §7.1).',
                        'Revisar la factibilidad en el Observatorio DGA ("Evaluar factibilidad") y el Rol en IDE MINAGRI (TdR §7.1).',
                        'Georreferenciar los pozos negros cercanos y el traslape con radios de protección de otros pozos (TdR §7.1).'] },
    pozonegro:  { n: 'Pozo negro / fosa cercana', i: '⚠️', c: '#b91c1c',
                  tdr: ['Obligatorio georreferenciar los pozos negros domiciliarios cercanos a un pozo nuevo (TdR §7.1).'] },
    empalme:    { n: 'Punto de luz / empalme / medidor', i: '⚡', c: '#ca8a04', clave: true,
                  tdr: ['Coordenadas UTM de la fuente de energía y su DISTANCIA a las obras: obligatorias (TdR §4.1). La app calcula la distancia a la obra más cercana.',
                        'Si la conexión supera 50 m: cálculo de sección de conductores y caída de tensión (TdR §9).',
                        'Red eléctrica: tipo de suministro, copia de la boleta de luz y distancia medidor–bomba en plano y presupuesto (TdR §9.1).',
                        'Empalme nuevo: factibilidad técnica de la distribuidora y cotización de un instalador SEC (TdR §9.1).',
                        'Declaración TE1 SEC terminada antes de la recepción (Bases §8, §12).',
                        'Plano con diagrama unilineal, cualquiera sea la fuente de energía (TdR §9).'] },
    solar:      { n: 'Paneles fotovoltaicos', i: '☀️', c: '#f59e0b',
                  tdr: ['Usar la irradiación del Explorador Solar (solar.minenergia.cl), con simulación por hora y mes, inclinación y azimut (TdR §9.2).',
                        'Balance energético entre la bomba (P1) y la generación (TdR §9.2).',
                        'Cálculos y diseño fotovoltaico: requisito de ADMISIBILIDAD (Bases §2.1 N°9).',
                        'ERNC suma el 20% de ponderación en sustentabilidad (REX modificatoria).'] },
    invexist:   { n: 'Invernadero existente', i: '🏡', c: '#15803d', dims: true,
                  tdr: ['Registrar las dimensiones y el estado. Describir la relación con inversiones anteriores (TdR §1.1).'] },
    invproy:    { n: 'Invernadero a construir', i: '🌱', c: '#16a34a', dims: true, clave: true,
                  tdr: ['Solo se permite junto a un SCALL (Art. 10), con un máximo del 35% del costo total (TdR §3.2.4).',
                        'Dimensiones según el volumen acumulado. Informe técnico de cultivos, demanda hídrica, calendario y rotaciones (TdR §3.2.4).',
                        'Anclaje al suelo, cubierta con filtro UV resistente al viento y ventilación del 15–25% de la superficie (TdR §3.2.4).'] },
    estanque:   { n: 'Estanque / acumulador', i: '🛢️', c: '#0891b2', clave: true,
                  tdr: ['Ubicación WGS84 y volumen en m³ (TdR §8.4).',
                        'Cierre perimetral con puerta y candado OBLIGATORIO, con su plano (TdR §8.4).',
                        'Rebalse para los excesos. Tipo de cubierta: con malla raschel, incluir una cubierta adicional (TdR §8.4).',
                        'Geomembrana: cubicación, ficha técnica, escalera o cuerda de seguridad y prueba de hermeticidad (TdR §8.4.1).',
                        'Estanque flexible (guatero): se evalúa caso a caso y lleva techo (TdR §8.4.2).'] },
    techo:      { n: 'Techumbre de captación (SCALL)', i: '🏚️', c: '#7c3aed', dims: true,
                  tdr: ['Área aportante para calcular el volumen captable (TdR §3.2.3). Registrar largo × ancho de la techumbre.'] },
    caseta:     { n: 'Caseta / cabezal de riego', i: '🧰', c: '#0f766e',
                  tdr: ['Georreferenciar en el plano (TdR §14).'] },
    riego:      { n: 'Zona / sector de riego', i: '🟩', c: '#65a30d', clave: true,
                  tdr: ['Coordenadas de la zona a regar: obligatorias (TdR §4.1).',
                        'Superficie actual y nueva bajo riego en hectáreas físicas (TdR §6).',
                        'Plano del área de riego: límites, roles, obras, fuente, energía y trazados (TdR §4.2).'] },
    nace:       { n: 'Nacimiento curso de agua (Art. 20)', i: '⤴️', c: '#0369a1',
                  tdr: ['Art. 20: punto donde NACE el curso, dentro del Rol del predio; debe coincidir con el KMZ/KML (TdR §3.2.2).'] },
    muere:      { n: 'Término curso de agua (Art. 20)', i: '⤵️', c: '#075985',
                  tdr: ['Art. 20: punto donde MUERE el curso, dentro del Rol del predio (TdR §3.2.2).'] },
    atravieso:  { n: 'Atravieso / servidumbre', i: '🛣️', c: '#9333ea',
                  tdr: ['Atraviesos de caminos, tuberías por terreno ajeno o paralelas a cauces: permisos y servidumbres resueltos (TdR §13).'] },
    otro:       { n: 'Otro punto', i: '📌', c: '#475569', tdr: [] }
  },

  /* ---------------- Checklist de admisibilidad (Bases §2.1) y visita ---------------- */
  checklist: [
    { g: 'Admisibilidad (Bases §2.1): si falta, el proyecto es INADMISIBLE sin derecho a subsanar', items: [
      { id: 'adm', t: 'Admisibilidad de la Agencia de Área concordante con el concurso y programa (N° de demanda)' },
      { id: 'tenp', t: 'Acreditación de tenencia predial vigente (según tipo de tenencia)' },
      { id: 'tena', t: 'Acreditación de tenencia de aguas vigente' },
      { id: 'agro', t: 'Cálculos y diseño agronómico' },
      { id: 'hidr', t: 'Cálculos y diseño hidráulico' },
      { id: 'mem', t: 'Memoria explicativa del proyecto' },
      { id: 'pres', t: 'Presupuesto detallado en Excel (formato oficial, con firma y huella del agricultor)' },
      { id: 'plan', t: 'Planos detallados (PDF y DWG, con imagen satelital)' },
      { id: 'fv', t: 'Cálculos y diseño fotovoltaico', cond: 'fv' },
      { id: 'bomb', t: 'Pruebas de bombeo y/o agotamiento', cond: 'sub' },
      { id: 'fmt', t: 'Formatos oficiales sin alteraciones; firmas de puño y letra escaneadas (no insertadas)' }
    ]},
    { g: 'Antecedentes de la visita', items: [
      { id: 'prefact', t: 'Visita de prefactibilidad INDAP con informe de terreno (Bases §5.2)' },
      { id: 'ci', t: 'Fotocopia del carnet de identidad' },
      { id: 'avaluo', t: 'Certificado de avalúo fiscal detallado' },
      { id: 'boleta', t: 'Boleta de luz (si usa red eléctrica)', cond: 'red' },
      { id: 'dj', t: 'Declaración jurada de uso del agua (Art. 10, 20 o 56) si corresponde' },
      { id: 'cotiz', t: 'Cotizaciones de 60 días o menos al cierre del concurso' },
      { id: 'aporte', t: 'Declaración jurada simple del aporte propio (pecuniario / no pecuniario)' },
      { id: 'capac', t: 'Programa de capacitación (tope PRI $180.000 IVA incluido)' }
    ]}
  ]
};
