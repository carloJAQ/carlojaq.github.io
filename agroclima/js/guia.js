// ================= CONTENIDO: GUÍA DE ESTUDIO =================
// Resumido y redactado a partir de los archivos entregados por Carlos. Cada ficha cita sus fuentes.
const G = (() => {
  const FUENTES = {
    manual: 'Inostroza, J. (ed.) 2009. Manual de Papa para la Araucanía: Manejo y Plantación. Boletín INIA N° 193. INIA Carillanca, Temuco.',
    inifap: 'Sifuentes Ibarra, E. 2020. Manejo del cultivo de papa utilizando grados días. INIFAP Valle del Fuerte / COMEII, México.',
    fao: 'Lutaladio, N. et al. 2009. Producción sostenible de papa. Guía para países en desarrollo. FAO (resumen en español).',
    fragTizon: 'FRAG-UK 2025. Fungicide resistance management in potato late blight (junio 2025).',
    fragGral: 'FRAG-UK 2024. Fungicide resistance management (folleto general).',
    fragCer: 'FRAG-UK 2024. Fungicide resistance management in cereals.',
    irag1: 'IRAG-UK 2021. Insecticide resistance and its management.',
    irag2: 'IRAG-UK 2021. Insecticide resistance status in UK cereal crops.',
    irag5: 'IRAG-UK 2022. Insecticide resistance status in UK potato crops.',
    wrag: 'WRAG-UK 2025. Actualizaciones sobre resistencia a glifosato (febrero y agosto 2025).',
    wragAmen: 'WRAG-UK y Amenity Forum. Guidelines for managing glyphosate resistance risk in amenity weed control.',
    malezas: 'Cook, S.K. et al. 2019. Review of weed control options and future opportunities for UK crops. AHDB Research Review CP 182.',
    hrac: 'WRAG-UK 2022. Herbicides for the control of grass-weeds grouped by mode of action.',
    joe: 'Martin, J. 2021. Weed management and EAMUs (AHDB, SPot event).',
    pudSeca: 'British Potato Council 2006. Managing the risk of dry rot.',
    hutton: 'Cooke, D., Lees, A., Ritchie, F. 2022. Population monitoring and fungicide sensitivity testing of P. infestans across GB 2019-21. AHDB 11120034.',
    cb08: 'AHDB. Cost Benefit Analysis CB08: Late blight populations and Fight against Blight.',
    ciampi: 'Ciampi, L. y González, S. 1973. Estudio taxonómico de los agentes causantes de pudriciones húmedas en plantas de papas II. Agricultura Técnica 33(1).',
    sin: 'Sin, A. 2021. Soils and nutrient management (AHDB).',
    general: 'Conocimiento agronómico general (no está en tus archivos; verificar).'
  };

  const CATS = {
    'enf-papa': 'Enfermedades de la papa',
    'plaga-papa': 'Plagas de la papa',
    'enf-cer': 'Enfermedades de cereales',
    'plaga-cer': 'Plagas de cereales',
    'malezas': 'Malezas y herbicidas',
    'manejo': 'Manejo del cultivo',
    'aplic': 'Aplicación de productos',
    'resist': 'Resistencia y grupos de modo de acción'
  };

  // Síntomas para "¿Qué tengo?"
  const SINTOMAS = [
    // papa
    { id: 'p_acuosa', c: 'papa', o: 'Hojas', t: 'Manchas grandes, acuosas, verde oscuro a café, que avanzan rápido con humedad' },
    { id: 'p_pelusa', c: 'papa', o: 'Hojas', t: 'Pelusa blanca en el envés, en el borde de la mancha (mañanas húmedas)' },
    { id: 'p_anillos', c: 'papa', o: 'Hojas', t: 'Manchas café oscuro con anillos concéntricos, primero en hojas bajas y viejas' },
    { id: 'p_halo', c: 'papa', o: 'Hojas', t: 'Manchas con halo amarillo; hojas inferiores que se secan antes de tiempo' },
    { id: 'p_enrollada', c: 'papa', o: 'Hojas', t: 'Hojas enrolladas hacia arriba, rígidas y quebradizas' },
    { id: 'p_mosaico', c: 'papa', o: 'Hojas', t: 'Mosaico verde claro y oscuro, hojas arrugadas, plantas enanas' },
    { id: 'p_pulgones', c: 'papa', o: 'Hojas', t: 'Pulgones verdes o rosados en brotes y envés de hojas' },
    { id: 'p_moho_gris', c: 'papa', o: 'Flores y tallos', t: 'Moho gris polvoriento sobre flores, hojas o tallos dañados' },
    { id: 'p_moho_blanco', c: 'papa', o: 'Flores y tallos', t: 'Moho blanco algodonoso en tallos y cuerpos negros duros (esclerocios)' },
    { id: 'p_tallo_lesion', c: 'papa', o: 'Flores y tallos', t: 'Lesiones café-negras en tallos y pecíolos sobre el suelo' },
    { id: 'p_pie_negro', c: 'papa', o: 'Flores y tallos', t: 'Base del tallo negra y blanda; planta amarilla y marchita' },
    { id: 'p_cancro', c: 'papa', o: 'Flores y tallos', t: 'Brotes quemados que no emergen; cancros café en la base del tallo o estolones' },
    { id: 'p_tub_tizon', c: 'papa', o: 'Tubérculos', t: 'Manchas café-rojizas en la piel y pulpa café granulosa justo bajo la piel' },
    { id: 'p_tub_blando', c: 'papa', o: 'Tubérculos', t: 'Pudrición blanda, cremosa, con mal olor' },
    { id: 'p_tub_seca', c: 'papa', o: 'Tubérculos', t: 'Pudrición seca: piel arrugada en anillos, moho blanco o azulado, cavidades' },
    { id: 'p_tub_costra', c: 'papa', o: 'Tubérculos', t: 'Costras negras como tierra pegada que no se lavan' },
    { id: 'p_tub_sarna', c: 'papa', o: 'Tubérculos', t: 'Lesiones corchosas ásperas en la piel (superficiales o hundidas)' },
    { id: 'p_tub_plata', c: 'papa', o: 'Tubérculos', t: 'Manchas plateadas brillantes en la piel, más notorias al lavar' },
    { id: 'p_tub_galerias', c: 'papa', o: 'Tubérculos', t: 'Galerías con excrementos dentro del tubérculo; minas en hojas' },
    { id: 'p_tub_hoyos', c: 'papa', o: 'Tubérculos', t: 'Perforaciones finas y profundas en el tubérculo' },
    { id: 'p_malezas', c: 'papa', o: 'Potrero', t: 'Malezas compitiendo antes de que el cultivo cierre la entrehilera' },
    // cereales
    { id: 'c_septoria', c: 'cereal', o: 'Hojas', t: 'Manchas alargadas café con puntitos negros, desde las hojas bajas' },
    { id: 'c_oidio', c: 'cereal', o: 'Hojas', t: 'Polvo blanco algodonoso en hojas y vainas' },
    { id: 'c_roya_hoja', c: 'cereal', o: 'Hojas', t: 'Pústulas pequeñas color naranja-café dispersas en la hoja' },
    { id: 'c_roya_amarilla', c: 'cereal', o: 'Hojas', t: 'Pústulas amarillas en líneas a lo largo de la hoja' },
    { id: 'c_roya_avena', c: 'cereal', o: 'Hojas', t: 'Pústulas naranjas en avena' },
    { id: 'c_bronceada', c: 'cereal', o: 'Hojas', t: 'Manchas ovaladas café claro con halo amarillo y punto central oscuro (trigo)' },
    { id: 'c_red', c: 'cereal', o: 'Hojas', t: 'Manchas café con líneas cruzadas en forma de red (cebada)' },
    { id: 'c_escaldadura', c: 'cereal', o: 'Hojas', t: 'Manchas gris-azuladas o pálidas con borde café oscuro (cebada)' },
    { id: 'c_ramularia', c: 'cereal', o: 'Hojas', t: 'Pequeñas manchas café rectangulares con halo, después de floración (cebada)' },
    { id: 'c_pulgones', c: 'cereal', o: 'Hojas', t: 'Pulgones en hojas o espigas' },
    { id: 'c_bydv', c: 'cereal', o: 'Planta', t: 'Manchones de plantas amarillas o rojizas y enanas' },
    { id: 'c_ocular', c: 'cereal', o: 'Planta', t: 'Lesión en forma de ojo en la base del tallo; tallos que se quiebran o tienden' },
    { id: 'c_espiga', c: 'cereal', o: 'Espiga', t: 'Espiguillas blanqueadas o rosadas; plántulas que mueren tras la siembra' },
    { id: 'c_gramineas', c: 'cereal', o: 'Potrero', t: 'Gramíneas (ballica, avenilla, cola de zorro) que sobreviven al herbicida' }
  ];

  const FICHAS = [
    // ===================== ENFERMEDADES PAPA =====================
    {
      id: 'tizon', cat: 'enf-papa', t: 'Tizón tardío', sci: 'Phytophthora infestans', alerta: 'tizon',
      sx: ['p_acuosa', 'p_pelusa', 'p_tallo_lesion', 'p_tub_tizon'],
      res: 'Es la enfermedad más grave de la papa. Destruye el follaje y llega a los tubérculos. Se multiplica en ciclos muy rápidos cuando hay humedad alta, y por eso las epidemias son explosivas.',
      sint: ['Hojas: manchas acuosas que se vuelven café-negras y crecen rápido; con humedad aparece pelusa blanca en el envés.', 'Tallos y pecíolos: lesiones café-negras.', 'Tubérculos: manchas superficiales café-rojizas y pulpa café bajo la piel (INIFAP muestra los tres tipos de daño).', 'Puede atacar en cualquier etapa, pero es más grave con el cultivo cerrado; con microclima húmedo incluso mata plantas recién emergidas.'],
      cond: ['Humedad relativa alta por muchas horas y temperaturas templadas.', 'Período Hutton o Smith: dos días seguidos con mínima de 10 °C o más y al menos 6 horas con HR de 90 % o más.', 'La planta es más susceptible entre la emergencia y unas 10 hojas.'],
      ciclo: 'Se reproduce de forma asexual (esporangios y zoosporas), en ciclos rápidos. Cuando se cruzan los tipos A1 y A2 forma oosporas, que sobreviven varios años en el suelo sin papa y generan nuevos genotipos. Las fuentes de inóculo son los montones de descarte, las papas guachas y la semilla infectada.',
      momento: 'Partir el programa apenas exista riesgo: alerta por clima, brote cercano o semilla infectada (en ese caso, desde la emergencia). Aplicar preventivo y no perseguir la epidemia. Mantener protegido el follaje hasta que muera.',
      cultural: ['Variedades con la mayor resistencia posible y no sembrar grandes superficies de variedades muy susceptibles.', 'Eliminar o cubrir los montones de descarte y vigilar si rebrotan.', 'Controlar papas guachas en toda la rotación.', 'Usar semilla certificada; no guardar semilla propia después de un año con mucho tizón en tubérculo.', 'Rotación larga (1 año de papa cada 5 o más) para bajar el riesgo de oosporas.', 'Aporca alta: la tierra seca evita que el hongo del follaje llegue al tubérculo.', 'Cortar y sacar el follaje infectado; no cosechar con lluvia.'],
      quimico: [
        { g: 'M3', ia: 'mancozeb', mov: 'contacto, multisitio', n: 'Bajo riesgo de resistencia; buen socio de mezcla.' },
        { g: 'P07', ia: 'fosfonatos de potasio', mov: 'sistémico, induce defensas', n: 'Multisitio, bajo riesgo.' },
        { g: '21', ia: 'cyazofamid, amisulbrom', mov: 'contacto', n: '' },
        { g: '22', ia: 'zoxamida', mov: 'contacto', n: 'Buena acción sobre zoosporas.' },
        { g: '29', ia: 'fluazinam', mov: 'protector', n: 'Genotipos 37_A2 y 33_A2 resistentes en Reino Unido.' },
        { g: '40 (CAA)', ia: 'dimetomorf, mandipropamid, bentiavalicarb, valifenalato', mov: 'translaminar o sistémico local', n: 'Resistencia en algunas cepas EU43_A1 en Europa.' },
        { g: '27', ia: 'cymoxanil', mov: 'translaminar', n: 'Poca persistencia: usar siempre con un socio.' },
        { g: '28', ia: 'propamocarb', mov: 'sistémico', n: '' },
        { g: '43', ia: 'fluopicolide', mov: 'translaminar, protector', n: 'Va formulado con propamocarb.' },
        { g: '45', ia: 'ametoctradin', mov: 'protector', n: '' },
        { g: '4', ia: 'metalaxil-M', mov: 'sistémico', n: 'Resistencia conocida (13_A2, 41_A2). Usar con cuidado.' },
        { g: '49', ia: 'oxathiapiprolin', mov: 'sistémico', n: 'Resistencia en 46_A1 (Gales 2024-2025).' }
      ],
      resist: ['Alternancia estricta: cambiar de modo de acción en cada aplicación.', 'Usar mezclas donde al menos un ingrediente sea eficaz contra todas las cepas presentes.', 'Incluir multisitios (mancozeb, fosfonatos) para proteger a los demás.', 'No superar el número de aplicaciones ni la dosis total de la etiqueta.', 'No estirar los intervalos y considerar la persistencia de cada socio.', 'Contacto: cada 3 a 7 días según el clima. Sistémicos: 10 a 15 días de residualidad (INIFAP).'],
      confunde: 'Tizón temprano (anillos concéntricos, avance lento) y botritis (moho gris en tejido dañado).',
      fuentes: ['fragTizon', 'inifap', 'manual', 'fao', 'hutton', 'cb08']
    },
    {
      id: 'alternaria', cat: 'enf-papa', t: 'Tizón temprano', sci: 'Alternaria solani', alerta: 'alternaria',
      sx: ['p_anillos', 'p_halo'],
      res: 'Mancha foliar que avanza más lento que el tizón tardío y aumenta hacia el final del ciclo, cuando el follaje madura.',
      sint: ['Manchas café oscuro con anillos concéntricos ("tiro al blanco"), a veces con halo amarillo (general).', 'Parte en las hojas inferiores y maduras.', 'Puede dañar algo antes o poco después de emerger, pero lo común es que aparezca con el follaje maduro (INIFAP).'],
      cond: ['Alternancia de períodos húmedos (rocío, HR alta) y secos, con temperaturas templadas a cálidas (general).', 'Plantas estresadas o con poco nitrógeno, y follaje viejo (general).'],
      momento: 'El modelo de la app usa P-días: el período susceptible parte cerca de los 300 P-días desde la emergencia. Desde ahí la severidad FAST de los últimos 7 días indica el riesgo. Etapa crítica según INIFAP: maduración y senescencia.',
      cultural: ['Buena nutrición, sobre todo nitrógeno y potasio, para retrasar la senescencia (general).', 'Rotación y eliminación de restos del cultivo (general).', 'Evitar el estrés hídrico.'],
      quimico: [{ g: 'M3', ia: 'mancozeb', mov: 'contacto, multisitio', n: 'Preventivo (general).' }, { g: '7 (SDHI)', ia: 'boscalid y otros', mov: 'sistémico local', n: 'Rotar con otros grupos (general).' }, { g: '11 (QoI)', ia: 'azoxistrobina y otras estrobilurinas', mov: 'translaminar', n: 'Alto riesgo de resistencia: siempre en mezcla y pocas veces (general).' }],
      resist: ['Mismas reglas FRAG: alternar modos de acción y usar mezclas con multisitio.'],
      confunde: 'Tizón tardío (manchas acuosas, avance rápido, pelusa blanca).',
      fuentes: ['inifap', 'fragGral', 'general']
    },
    {
      id: 'botritis', cat: 'enf-papa', t: 'Botritis o moho gris', sci: 'Botrytis cinerea', alerta: 'botritis',
      sx: ['p_moho_gris'],
      res: 'Hongo que coloniza flores, tejido senescente o dañado y luego avanza a hojas y tallos. Es más problemático con follaje denso y húmedo, en invernadero y en variedades de ciclo corto.',
      sint: ['Moho gris polvoriento sobre flores caídas, hojas o tallos dañados (general).', 'Lesiones café en forma de V desde el borde de la hoja o desde una flor pegada (general).'],
      cond: ['Humedad relativa sobre 90 % por muchas horas y temperaturas de 12 a 25 °C (criterio de la app).', 'Follaje cerrado, poca ventilación y heridas.'],
      cultural: ['Ventilar (en invernadero, abrir los laterales) y evitar el mojado prolongado del follaje.', 'No excederse en nitrógeno, para no tener follaje muy denso.', 'Retirar el tejido muerto cuando se pueda.'],
      quimico: [{ g: '9', ia: 'ciprodinil (anilinopirimidinas)', mov: 'sistémico local', n: 'Riesgo moderado (FRAG cereales lo menciona en otros patógenos).' }, { g: '12', ia: 'fludioxonil', mov: 'contacto', n: '' }, { g: '7 (SDHI)', ia: 'boscalid', mov: 'sistémico local', n: '' }],
      resist: ['FRAG pone a Botrytis como ejemplo de patógeno que desarrolla resistencia: rotar grupos y no repetir el mismo.'],
      confunde: 'Moho blanco (Sclerotinia), que tiene micelio blanco algodonoso y esclerocios negros.',
      fuentes: ['fragGral', 'general']
    },
    {
      id: 'rizoctonia', cat: 'enf-papa', t: 'Rizoctoniasis o costra negra', sci: 'Rhizoctonia solani',
      sx: ['p_tub_costra', 'p_cancro'],
      res: 'Hongo de suelo y semilla. Daña brotes, estolones y base de tallos al inicio, y deja costras negras (esclerocios) en los tubérculos.',
      sint: ['Costras negras en la piel que parecen tierra pegada (manual INIA).', 'Brotes quemados antes de emerger y cancros café en tallos bajo el suelo y estolones (INIFAP).', 'Con riego por aspersión pudre tallos y ramas e infecta tubérculos.'],
      cond: ['Etapa crítica: preemergencia, emergencia y primeras semanas de crecimiento (INIFAP).', 'Suelo frío y húmedo que retrasa la emergencia; plantación profunda. El manual observó más daño cuando se aporca al plantar.', 'Cosecha tardía: la FAO advierte que dejar los tubérculos mucho tiempo en el suelo aumenta la costra negra.'],
      cultural: ['Semilla sana y sin esclerocios: es la mejor medida para evitar infección de brotes.', 'Rotación. Funciona contra el grupo AG3, que afecta solo a papa y cebada; no contra el AG4, que tiene muchos hospederos.', 'Eliminar los restos de cosecha.', 'Prebrotado en luz difusa: brotes cortos y fuertes, más resistentes a Rhizoctonia (manual).', 'Plantación superficial y borrado del camellón para que emerja rápido.'],
      quimico: [{ g: '20', ia: 'pencicurón', mov: 'contacto (semilla o suelo)', n: 'En México controla el AG3 (INIFAP).' }, { g: '14', ia: 'tolclofos-metil', mov: 'contacto (semilla o suelo)', n: 'En México controla el AG4 (INIFAP). El AG7 tolera todos.' }],
      resist: ['El tratamiento no sube el rendimiento, pero mejora la sanidad del tubérculo. Elegir el producto según el grupo anastomósico presente (INIFAP).'],
      fuentes: ['inifap', 'manual', 'fao']
    },
    {
      id: 'pudricion-seca', cat: 'enf-papa', t: 'Pudrición seca', sci: 'Fusarium spp. (F. coeruleum, F. sulphureum, F. avenaceum, F. culmorum)',
      sx: ['p_tub_seca'],
      res: 'Es la pudrición fúngica más importante en bodega. Su impacto se subestima, porque abre la puerta a las bacterias de la pudrición blanda (Erwinia o Pectobacterium).',
      sint: ['F. coeruleum: piel arrugada en anillos alrededor de la lesión, moho blanco o azul, cavidades internas, pulpa con bandas café claro y oscuro y borde difuso.', 'F. sulphureum: parecida, con cavidad más marcada y moho que no es azul.', 'F. avenaceum: pudrición café oscura.', 'F. culmorum: más seca, con borde neto y protuberancias como túneles.', 'No confundir con gangrena: pudrición negra de borde neto, con huella de pulgar y puntitos negros.'],
      cond: ['Heridas en cosecha y selección, sobre todo con piel inmadura.', 'Bodega a más de 4 °C en variedades susceptibles; poco curado.', 'Semilla con pudrición seca, rotación corta, papas guachas, temporada cálida y seca.', 'Los tubérculos son más sensibles a mitad del invierno (en Reino Unido, enero) que a la cosecha o en primavera.'],
      momento: 'Proteger en la cosecha y en la selección, que es cuando se producen las heridas. Si se va a tratar, hacerlo temprano.',
      cultural: ['Semilla certificada y preguntar al proveedor por pudrición seca.', 'Esperar que la piel madure después de eliminar el follaje.', 'Regular bien la cosechadora y revisar el daño seguido.', 'Curar las heridas: a 10 °C tarda 7 a 14 días; a 20 °C, 3 a 6 días; bajo 5 °C, 21 a 42 días.', 'Higiene de bodega, cajas y seleccionadoras.', 'Temperar la papa antes de seleccionarla y trabajarla con suavidad en pleno invierno.', 'INIFAP: curar a 12-18 °C con 90 % de HR por dos semanas, bajar 0,5 °C por día hasta la temperatura de guarda, y guardar semilla a 4-5 °C con 85-90 % de HR.'],
      quimico: [{ g: '1 (MBC)', ia: 'tiabendazol (TBZ)', mov: 'postcosecha', n: 'El 65 % de los aislados de F. sulphureum son resistentes (Reino Unido). Evitarlo en cosechas tardías.' }, { g: '3 (DMI)', ia: 'imazalil', mov: 'postcosecha', n: 'El 9 % de F. avenaceum es resistente.' }, { g: '12', ia: 'fludioxonil', mov: 'tratamiento de semilla', n: 'Referencia INIFAP (México).' }],
      resist: ['En semilla de alto riesgo, considerar la mezcla de imazalil y TBZ.'],
      fuentes: ['pudSeca', 'inifap', 'manual']
    },
    {
      id: 'pudricion-blanda', cat: 'enf-papa', t: 'Pudrición blanda y pie negro', sci: 'Pectobacterium spp. (antes Erwinia carotovora)',
      sx: ['p_pie_negro', 'p_tub_blando'],
      res: 'Bacterias que pudren tallos y tubérculos. En el sur de Chile (Cautín, Valdivia, Llanquihue y Chiloé), el 87,5 % de las cepas que pudrían en campo eran Erwinia carotovora (Ciampi y González, 1973).',
      sint: ['Pie negro: base del tallo negra y blanda; la planta amarillea y se marchita. Es signo característico de Erwinia carotovora (Ciampi).', 'Tubérculos: pudrición húmeda, crema, que en pocos días consume el tubérculo y deja intacta la cutícula; puede tener mal olor.'],
      cond: ['Heridas, humedad libre, falta de oxígeno y temperatura alta en bodega (general).', 'La pudrición seca abre la entrada a la bacteria (BPC).', 'Ciampi encontró más patógenos ocasionales en bodega (37,5 %) que en campo (12,5 %): el manejo de la bodega influye directo.'],
      cultural: ['Semilla sana y certificada: es la vía principal de entrada.', 'Evitar heridas y curar antes de guardar.', 'Bodega ventilada, sin condensación y con tubérculos secos.', 'Eliminar plantas con pie negro en semilleros.', 'No se diagnostica solo por síntomas: confirmar en laboratorio (Ciampi).'],
      quimico: [],
      resist: ['No hay control químico eficaz. El manejo es preventivo.'],
      fuentes: ['ciampi', 'pudSeca', 'manual', 'general']
    },
    {
      id: 'sarna-comun', cat: 'enf-papa', t: 'Sarna común', sci: 'Streptomyces scabies',
      sx: ['p_tub_sarna'],
      res: 'Daño de piel que baja el valor comercial y de semilla.',
      sint: ['Lesiones corchosas en la piel del tubérculo, superficiales o profundas (INIFAP).'],
      cond: ['Etapa crítica: inicio de tuberización y crecimiento del tubérculo (INIFAP).', 'Suelo seco en el inicio de la tuberización y pH alto (general).'],
      cultural: ['Mantener húmedo el suelo desde el inicio de la tuberización (general).', 'No encalar en exceso; rotación; semilla sana (general).'],
      quimico: [],
      fuentes: ['inifap', 'manual', 'general']
    },
    {
      id: 'sarna-plateada', cat: 'enf-papa', t: 'Sarna plateada', sci: 'Helminthosporium solani',
      sx: ['p_tub_plata'],
      res: 'Hongo que viaja en la semilla. El manual INIA lo cuenta entre los hongos habituales de la Araucanía.',
      sint: ['Manchas plateadas brillantes en la piel, más visibles al lavar el tubérculo (general).'],
      cond: ['Avanza en bodega con humedad y condensación (general).'],
      cultural: ['Semilla sana, cosecha oportuna y bodega ventilada y seca (general).'],
      quimico: [],
      fuentes: ['manual', 'general']
    },
    {
      id: 'moho-blanco', cat: 'enf-papa', t: 'Moho blanco', sci: 'Sclerotinia sclerotiorum',
      sx: ['p_moho_blanco'],
      res: 'Hongo de suelo que infecta por contacto directo con un esclerocio que germina. Se presenta con el cultivo cerrado y en pleno crecimiento.',
      sint: ['Micelio blanco algodonoso en tallos y esclerocios negros dentro o sobre el tallo (INIFAP y general).'],
      cond: ['Cultivo cerrado, follaje denso y humedad alta.'],
      cultural: ['Rotar con gramíneas.', 'Fertilizar sin excesos, para no tener follaje muy denso.', 'Regar sin excesos de humedad en suelo y follaje.', 'Controlar malezas hospederas (bledo, hierba mora, verdolaga, mostacilla).'],
      quimico: [{ g: '7', ia: 'boscalid', mov: 'sistémico local', n: 'México: 400-730 ml/ha de Endura a la primera inflorescencia, repetir a los 14 días.' }, { g: '29', ia: 'fluazinam', mov: 'protector', n: 'México: 0,5-1,0 L/ha de Shogun cada 7-10 días.' }, { g: '1', ia: 'tiofanato-metil', mov: 'sistémico', n: 'México: 1,12-1,68 kg/ha desde la primera floración.' }, { g: '2', ia: 'iprodiona', mov: 'contacto', n: 'México: 2,24 kg/ha cada 7-21 días.' }],
      resist: ['Las dosis son registros de México (INIFAP). En Chile, usar solo la etiqueta SAG.'],
      fuentes: ['inifap']
    },
    {
      id: 'virus', cat: 'enf-papa', t: 'Virus de la papa (PLRV, PVY, PVX)', sci: 'Enrollamiento (PLRV), mosaico severo (PVY), mosaico rugoso (PVX)',
      sx: ['p_enrollada', 'p_mosaico'],
      res: 'No tienen control químico y pasan de la planta madre a sus tubérculos, bajando el rendimiento en cada generación. La única defensa es la semilla legal y certificada.',
      sint: ['PLRV: hojas enrolladas hacia arriba, rígidas y quebradizas (general).', 'PVY y PVX: mosaicos, arrugamiento y enanismo (general).'],
      cond: ['PLRV es persistente: lo transmiten pulgones que colonizan la papa tras unas 12 horas alimentándose de una planta infectada, y quedan infectivos de por vida. Myzus persicae es el vector más eficiente (IRAG).', 'PVY es no persistente: lo transmiten en segundos incluso pulgones que no colonizan la papa y solo prueban las hojas (IRAG).'],
      cultural: ['Semilla certificada y renovación periódica de la semilla (sistema de "flush-out" de FAO).', 'Producir semilla en zonas o épocas frescas, con pocos vectores.', 'Selección negativa (roguing): sacar las plantas con síntomas.', 'Controlar malezas hospederas de Myzus: bolsita del pastor, quinguilla y chamico (manual).', 'Monitorear pulgones con trampas amarillas.'],
      quimico: [],
      tabla: { tit: 'Eficiencia relativa como vector de PVY (Myzus persicae = 1)', cab: ['Pulgón', 'Especie', 'Eficiencia'], filas: [['Pulgón verde del duraznero', 'Myzus persicae', '1,00'], ['Pulgón de la arveja', 'Acyrthosiphon pisum', '0,70'], ['Pulgón de la espiga', 'Sitobion avenae', '0,60'], ['Pulgón sauce-zanahoria', 'Cavariella aegopodii', '0,50'], ['Pulgón del ramno', 'Aphis nasturtii', '0,40'], ['Pulgón de la avena', 'Rhopalosiphum padi', '0,40'], ['Pulgón de la rosa y gramíneas', 'Metopolophium dirhodum', '0,30'], ['Pulgón de la papa', 'Macrosiphum euphorbiae', '0,20'], ['Pulgón del haba', 'Aphis fabae', '0,10']] },
      fuentes: ['manual', 'irag5', 'fao']
    },
    // ===================== PLAGAS PAPA =====================
    {
      id: 'pulgones-papa', cat: 'plaga-papa', t: 'Pulgones de la papa', sci: 'Myzus persicae, Macrosiphum euphorbiae y otros',
      sx: ['p_pulgones', 'p_enrollada', 'p_mosaico'],
      res: 'El daño principal es la transmisión de virus, más que la succión. Su control es clave en semilleros.',
      sint: ['Colonias en brotes y en el envés de las hojas; aparecen en las etapas iniciales (INIFAP).'],
      cond: ['Vuelan con más de 15 °C. Tres a cinco días seguidos con mínimas de pasto bajo -6 °C los diezman (IRAG).', 'En Reino Unido las poblaciones caen solas a mitad del verano; hay que monitorear toda la temporada.'],
      momento: 'Usar umbrales y monitoreo (trampas, conteos). En papa consumo rara vez se necesita más de una aplicación eficaz; en semilla casi siempre se trata. Revisar el resultado a los 3 días (flonicamid demora más).',
      cultural: ['Monitoreo en el campo y también en la bodega de prebrotado.', 'Cuidar los enemigos naturales (sírfidos, avispas parasitoides, chinitas): los piretroides los matan.', 'Controlar malezas hospederas.'],
      quimico: [{ g: '3A', ia: 'piretroides (cipermetrina, esfenvalerato, lambda-cihalotrina)', mov: 'contacto', n: 'Fuerte resistencia en M. persicae (super-kdr) en Reino Unido. Dañan los enemigos naturales.' }, { g: '4A', ia: 'acetamiprid (neonicotinoide)', mov: 'sistémico', n: 'Sin resistencia en Reino Unido; hay resistencia fuerte en el sur de Europa.' }, { g: '23', ia: 'espirotetramat', mov: 'sistémico', n: 'Sin resistencia conocida.' }, { g: '29', ia: 'flonicamid', mov: 'sistémico, selectivo', n: 'Sin resistencia; menor impacto en benéficos; efecto más lento.' }, { g: '1A', ia: 'pirimicarb', mov: 'contacto', n: 'La resistencia MACE lo hace inefectivo contra M. persicae.' }],
      resist: ['Usar dosis completa de etiqueta: subdosificar acelera la resistencia.', 'Alternar modos de acción si hay más de una aplicación.', 'En mezclas, cada componente de distinto grupo y a dosis completa.', 'Si una aplicación bien hecha falla, no repetir el mismo grupo.', 'Mala cobertura en follaje denso puede parecer resistencia: los piretroides actúan solo por contacto.'],
      fuentes: ['irag5', 'irag1', 'inifap', 'manual']
    },
    {
      id: 'polilla', cat: 'plaga-papa', t: 'Polilla de la papa', sci: 'Phthorimaea operculella',
      sx: ['p_tub_galerias'],
      res: 'Las larvas minan hojas y hacen galerías en los tubérculos, en campo y en bodega. Según INIFAP, es una plaga de la etapa final.',
      sint: ['Galerías con excrementos en el tubérculo; minas en las hojas (INIFAP y general).'],
      cond: ['Tubérculos expuestos por grietas del suelo o aporca baja; tiempo seco y cálido (general).'],
      cultural: ['Aporca alta y bien hecha para que los tubérculos no queden descubiertos (manual).', 'Cosechar a tiempo y no dejar papas en el potrero (general).', 'Bodega limpia y tubérculos tapados (general).'],
      quimico: [],
      fuentes: ['inifap', 'manual', 'general']
    },
    {
      id: 'gusano-alambre', cat: 'plaga-papa', t: 'Gusano de alambre', sci: 'Larvas de Elatéridos',
      sx: ['p_tub_hoyos'],
      res: 'Larvas de suelo que perforan los tubérculos. Según INIFAP, son una plaga de la siembra.',
      sint: ['Perforaciones finas y profundas en el tubérculo (general).'],
      cond: ['Potreros que vienen de pradera y algunos cultivos de cobertura, que pueden hospedarlos (AHDB).'],
      cultural: ['Evaluar el riesgo antes de plantar después de una pradera; preparar el suelo con anticipación (general).'],
      quimico: [],
      fuentes: ['inifap', 'malezas', 'general']
    },
    // ===================== ENFERMEDADES CEREALES =====================
    {
      id: 'septoria', cat: 'enf-cer', t: 'Septoriosis', sci: 'Zymoseptoria tritici (Septoria tritici)',
      sx: ['c_septoria'],
      res: 'Es la principal enfermedad foliar del trigo de invierno en Reino Unido. La lluvia salpica las esporas de hoja en hoja.',
      sint: ['Manchas alargadas café con puntitos negros (picnidios), que parten en las hojas bajas (general).'],
      cond: ['Lluvia y salpicadura frecuente; las esporas suben por contacto entre hojas.'],
      cultural: ['Elegir variedades resistentes.', 'No sembrar grandes superficies de una sola variedad susceptible.'],
      quimico: [{ g: '3 (DMI)', ia: 'protioconazol, mefentrifluconazol, tebuconazol, difenoconazol', mov: 'sistémico', n: 'Hay pérdida de sensibilidad. El mefentrifluconazol es hoy el más eficaz. Nunca usar solo.' }, { g: '7 (SDHI)', ia: 'bixafen, fluxapyroxad, benzovindiflupyr, fluopyram y otros', mov: 'sistémico local', n: 'Hay mutaciones. Máximo 2 aplicaciones con SDHI por temporada, en mezcla equilibrada.' }, { g: '11 (QoI)', ia: 'azoxistrobina, piraclostrobina y otras', mov: 'translaminar', n: 'Resistencia G143A muy extendida: no depender de ellas; máximo 2 por cultivo.' }, { g: '21 (QiI)', ia: 'fenpicoxamid', mov: 'protector', n: 'Riesgo moderado a alto. Una vez por temporada y en mezcla.' }, { g: 'M4 / M3', ia: 'folpet, mancozeb', mov: 'contacto, multisitio', n: 'Sin resistencia; aplicar preventivo en mezcla.' }],
      resist: ['La resistencia a azoles depende más del número de aplicaciones que de la dosis: es mejor hacer pocas aplicaciones a dosis efectiva.'],
      fuentes: ['fragCer', 'general']
    },
    {
      id: 'oidio', cat: 'enf-cer', t: 'Oídio', sci: 'Blumeria graminis',
      sx: ['c_oidio'],
      res: 'Hay razas específicas por cultivo: la del trigo no ataca a la cebada ni a la avena. Tiene un riesgo de resistencia alto por su gran capacidad de adaptarse.',
      sint: ['Polvo blanco algodonoso en hojas y vainas (general).'],
      cond: ['Hay contagio entre siembras de invierno y de primavera del mismo cereal.'],
      quimico: [{ g: '3 (DMI)', ia: 'azoles', mov: 'sistémico', n: 'Nunca solos ni repetidos.' }, { g: '5', ia: 'fenpropidin, spiroxamina', mov: 'sistémico, erradicante', n: 'Buen efecto erradicante; usar en mezcla.' }, { g: '13', ia: 'proquinazid', mov: 'protector', n: 'Solo oídio; aplicar antes de que se establezca.' }, { g: '50', ia: 'metrafenona, piriofenona', mov: 'protector', n: 'Con socio erradicante si ya hay oídio.' }, { g: 'U6', ia: 'cyflufenamid', mov: 'protector', n: 'Usar temprano.' }, { g: 'M2', ia: 'azufre', mov: 'contacto', n: 'Débil si se usa solo.' }, { g: '11 (QoI)', ia: 'estrobilurinas', mov: 'translaminar', n: 'Resistencia alta: no depender de ellas.' }],
      resist: ['Todos los productos para oídio, en mezcla con otro modo de acción.'],
      fuentes: ['fragCer', 'general']
    },
    {
      id: 'roya-hoja', cat: 'enf-cer', t: 'Roya de la hoja del trigo', sci: 'Puccinia triticina',
      sx: ['c_roya_hoja'],
      res: 'Prefiere temperaturas cálidas y humedad alta. Las epidemias pueden desarrollarse rápido, sobre todo tarde en la temporada.',
      sint: ['Pústulas pequeñas color naranja-café dispersas en la hoja (general).'],
      quimico: [{ g: '3 (DMI)', ia: 'azoles', mov: 'sistémico', n: 'Buen desempeño; siempre con un socio de otro grupo.' }, { g: '11 (QoI)', ia: 'estrobilurinas', mov: 'translaminar', n: 'Buenas como protectoras; máximo 2 por cultivo.' }, { g: '7 (SDHI)', ia: 'SDHI', mov: 'sistémico local', n: 'Socio para DMI; máximo 2 por temporada.' }, { g: '5', ia: 'aminas', mov: 'erradicante', n: 'En mezcla.' }],
      fuentes: ['fragCer', 'general']
    },
    {
      id: 'roya-amarilla', cat: 'enf-cer', t: 'Roya amarilla o estriada', sci: 'Puccinia striiformis',
      sx: ['c_roya_amarilla'],
      res: 'Muy especializada, con muchas razas. Aparecen razas nuevas que vuelven susceptibles a variedades que eran resistentes, así que hay que seguir la información de cada temporada.',
      sint: ['Pústulas amarillas en líneas a lo largo de la hoja (general).'],
      cultural: ['No sembrar grandes superficies de variedades susceptibles.'],
      quimico: [{ g: '3 (DMI)', ia: 'azoles', mov: 'sistémico', n: 'Buen desempeño; en mezcla.' }, { g: '11 (QoI)', ia: 'estrobilurinas', mov: 'protector', n: 'Riesgo de resistencia bajo; máximo 2 por cultivo.' }, { g: '7 (SDHI)', ia: 'SDHI', mov: 'sistémico local', n: 'Máximo 2 por temporada.' }],
      resist: ['Las muchas aplicaciones para roya presionan la resistencia de septoria a los DMI.'],
      fuentes: ['fragCer', 'general']
    },
    {
      id: 'otras-royas', cat: 'enf-cer', t: 'Royas de avena y cebada', sci: 'Puccinia coronata (avena), P. hordei (cebada)',
      sx: ['c_roya_avena', 'c_roya_hoja'],
      res: 'La roya de la corona puede ser muy dañina en avena. Se aplican los mismos principios que para la roya amarilla, verificando que el producto esté registrado para ese cultivo.',
      fuentes: ['fragCer']
    },
    {
      id: 'mancha-bronceada', cat: 'enf-cer', t: 'Mancha bronceada (tan spot)', sci: 'Pyrenophora tritici-repentis',
      sx: ['c_bronceada'],
      res: 'Mancha foliar del trigo. Hay resistencia a QoI con varias mutaciones (F129L, G137R y G143A).',
      sint: ['Manchas ovaladas café claro con halo amarillo y punto central oscuro (general).'],
      cond: ['Rastrojo de trigo en superficie, como en cero labranza o monocultivo (general).'],
      quimico: [{ g: '3 (DMI)', ia: 'azoles', mov: 'sistémico', n: 'Hay algo de pérdida de sensibilidad; en mezcla.' }, { g: '11 (QoI)', ia: 'estrobilurinas', mov: 'translaminar', n: 'Solas rinden mucho menos; solo en mezcla; máximo 2.' }],
      fuentes: ['fragCer', 'general']
    },
    {
      id: 'mancha-red', cat: 'enf-cer', t: 'Mancha en red de la cebada', sci: 'Pyrenophora teres',
      sx: ['c_red'],
      res: 'Puede venir en la semilla y el momento de aplicación es crítico. Hay mutaciones a SDHI que bajan la eficacia en campo en Europa, y la eficacia de QoI es variable por la mutación F129L.',
      sint: ['Manchas café con líneas cruzadas en forma de red, o forma de mancha en P. teres f. maculata (general).'],
      quimico: [{ g: '3 (DMI)', ia: 'azoles', mov: 'sistémico', n: 'Desempeño estable; en mezcla.' }, { g: '7 (SDHI)', ia: 'SDHI', mov: 'sistémico local', n: 'Mutaciones frecuentes en Europa; mezcla equilibrada.' }, { g: '11 (QoI)', ia: 'estrobilurinas', mov: 'translaminar', n: 'Variable.' }, { g: '9', ia: 'ciprodinil', mov: 'sistémico local', n: 'Socio de mezcla.' }],
      fuentes: ['fragCer', 'general']
    },
    {
      id: 'escaldadura', cat: 'enf-cer', t: 'Escaldadura de la cebada', sci: 'Rhynchosporium commune',
      sx: ['c_escaldadura'],
      res: 'Enfermedad importante de cebada de invierno y primavera. Se disemina con la lluvia, puede venir en la semilla y es más severa en zonas húmedas y costeras.',
      sint: ['Manchas gris-azuladas o pálidas con borde café oscuro (general).'],
      quimico: [{ g: '3 (DMI)', ia: 'azoles nuevos', mov: 'sistémico', n: 'Algunos azoles antiguos ya no controlan bien.' }, { g: '11 (QoI)', ia: 'estrobilurinas', mov: 'translaminar', n: 'Siguen funcionando bien.' }, { g: '7 (SDHI)', ia: 'SDHI', mov: 'sistémico local', n: 'Mejor control que DMI solos.' }, { g: '9', ia: 'ciprodinil', mov: 'sistémico local', n: 'Buen socio.' }, { g: 'M4', ia: 'folpet', mov: 'multisitio', n: 'Preventivo.' }],
      fuentes: ['fragCer', 'general']
    },
    {
      id: 'mancha-ocular', cat: 'enf-cer', t: 'Mancha ocular (eyespot)', sci: 'Oculimacula yallundae y O. acuformis',
      sx: ['c_ocular'],
      res: 'Hongos de la base del tallo en trigo y cebada. Las dos especies solo se distinguen en laboratorio.',
      sint: ['Lesión en forma de ojo en la base del tallo; tallos que se quiebran y tendedura (general).'],
      momento: 'Aplicar temprano, hasta Z32.',
      quimico: [{ g: '3 (DMI)', ia: 'protioconazol', mov: 'sistémico', n: 'Elegir un DMI con buena acción si el riesgo es alto.' }, { g: '3', ia: 'procloraz', mov: 'sistémico', n: 'Hay resistencia en Francia desde los años 90; útil temprano.' }, { g: '9', ia: 'ciprodinil', mov: 'sistémico local', n: 'Protector hasta Z32.' }, { g: '7 (SDHI)', ia: 'SDHI', mov: 'sistémico local', n: 'Temprano y con socio.' }, { g: '50', ia: 'metrafenona', mov: 'protector', n: 'Útil si también hay oídio.' }],
      fuentes: ['fragCer', 'general']
    },
    {
      id: 'ramularia', cat: 'enf-cer', t: 'Ramularia', sci: 'Ramularia collo-cygni',
      sx: ['c_ramularia'],
      res: 'Está presente sin síntomas desde temprano y daña el área foliar después de floración en cebada. Todas las variedades son bastante susceptibles.',
      momento: 'La máxima protección se logra antes de floración y de los síntomas, normalmente apuntando a la etapa de bota (Z45).',
      quimico: [{ g: '11 (QoI)', ia: 'estrobilurinas', mov: '', n: 'Casi el 100 % de la población es resistente: prácticamente no controlan.' }, { g: '7 (SDHI)', ia: 'SDHI', mov: '', n: 'Eficacia muy variable; alto riesgo.' }, { g: '3 (DMI)', ia: 'mefentrifluconazol', mov: '', n: 'Aún eficaz; otros azoles perdieron eficacia. Nunca solos.' }, { g: 'M4', ia: 'folpet', mov: 'multisitio', n: 'Preventivo en mezcla.' }],
      fuentes: ['fragCer']
    },
    {
      id: 'microdochium', cat: 'enf-cer', t: 'Microdochium (fusariosis de la espiga y plántula)', sci: 'Microdochium nivale y M. majus',
      sx: ['c_espiga'],
      res: 'Hongo de semilla. Coloniza las espigas en veranos frescos y húmedos y baja la germinación, causando tizón de plántula y menos plantas. No produce micotoxinas.',
      quimico: [{ g: '3 (DMI)', ia: 'azoles eficaces', mov: 'sistémico', n: 'Base del tratamiento de espiga; la eficacia varía mucho entre azoles.' }, { g: '11 (QoI)', ia: 'estrobilurinas', mov: '', n: 'Resistencia G143A: no controlan en la espiga.' }, { g: '1 (MBC)', ia: 'bencimidazoles', mov: '', n: 'Resistencia extendida en Europa.' }],
      fuentes: ['fragCer']
    },
    // ===================== PLAGAS CEREALES =====================
    {
      id: 'pulgones-cereales', cat: 'plaga-cer', t: 'Pulgones de cereales y enanismo amarillo (BYDV)', sci: 'Sitobion avenae, Rhopalosiphum padi, Metopolophium dirhodum', alerta: 'pulgones',
      sx: ['c_pulgones', 'c_bydv'],
      res: 'Además del daño directo, transmiten el virus del enanismo amarillo de la cebada (BYDV). El pulgón de la espiga (S. avenae) tiene resistencia moderada a piretroides (kdr) en Reino Unido.',
      sint: ['Colonias en hojas y espigas.', 'BYDV: manchones de plantas amarillas o rojizas y enanas (general).'],
      cond: ['Las siembras tempranas tienen más riesgo de BYDV.', 'El "puente verde" de malezas gramíneas y cereales guachos permite que los pulgones pasen al cultivo nuevo.'],
      momento: 'La segunda generación se forma al acumular cerca de 170 grados día sobre 3 °C desde la llegada de los pulgones o la emergencia. Controlar antes de que se dispersen desde el foco inicial. La app lleva esta cuenta en los lotes de cereal.',
      cultural: ['Controlar gramíneas y cereales guachos en el rastrojo antes de preparar la cama de semilla.', 'Ajustar la fecha de siembra; las siembras tardías rara vez necesitan tratamiento.', 'Variedades tolerantes a BYDV.', 'Cuidar los enemigos naturales.'],
      quimico: [{ g: '3A', ia: 'piretroides', mov: 'contacto', n: 'A dosis completa y con buena cobertura; el heterocigoto kdr todavía se controla.' }, { g: '29', ia: 'flonicamid', mov: 'sistémico, selectivo', n: 'Para infestaciones de verano, con menor impacto en benéficos.' }],
      resist: ['No mezclar insecticida con herbicida solo por ahorrar una pasada si el momento no es el correcto para los pulgones.'],
      fuentes: ['irag2', 'irag1']
    },
    // ===================== MALEZAS =====================
    {
      id: 'malezas-papa', cat: 'malezas', t: 'Malezas en papa', sci: 'Quinguilla, ñilhue, duraznillo, vinagrillo, bolsita del pastor, chamico y otras',
      sx: ['p_malezas'],
      res: 'La papa es muy sensible a la competencia al inicio y otra vez antes de floración. Sin control, las pérdidas van de 14 a 80 % (AHDB). Una vez que cierra el follaje, compite bien.',
      sint: ['Quinguilla (Chenopodium album) y ñilhue (Sonchus oleraceus) pueden ahogar el cultivo.', 'Duraznillo (Polygonum persicaria) y vinagrillo (Rumex acetosella) tienen efecto similar.', 'Bolsita del pastor, quinguilla y chamico hospedan a Myzus persicae, vector de virus.'],
      momento: 'Primer período crítico: los primeros 25 días, así que hay que controlar antes de la emergencia. El segundo, previo a floración, es el más importante. Las malezas que nacen después de floración no bajan el rendimiento, pero dificultan la cosecha (manual INIA).',
      cultural: ['Borrar el camellón 8 a 12 días después de plantar, cuando nacen las primeras malezas (primer control).', 'Aporca: pre-aporca con plantas de 10-15 cm y aporca definitiva a los 25-30 cm.', 'Controlar perennes como cardo y ñilhue en otros cultivos de la rotación (AHDB).', 'Lograr un follaje denso y parejo; las fallas de plantación dejan espacio a las malezas.'],
      quimico: [{ g: '5 (C1)', ia: 'metribuzina', mov: 'residual con acción foliar', n: 'Sencor 480 SC: 1,1-1,4 L/ha en papas del sur, desde que se insinúan las melgas hasta 10 cm de altura. Bectra 48 SC: 0,5-1,5 L/ha. Lexone 75 DF: 0,2-0,65 por ha. Hay variedades sensibles y riesgo en suelos arenosos.' }, { g: '5 (C2)', ia: 'linurón', mov: 'residual', n: 'Linurex 50 WP o SC: 1,5-3 kg o L/ha; Lorox DF: 1,5-3 kg/ha. Preemergencia, con 200-400 L de agua/ha. No controla avenilla, arvejilla ni perennes.' }, { g: '1 (A)', ia: 'diclofop-metil', mov: 'sistémico, graminicida', n: 'Iloxan 28 EC: 1,5-3 L/ha, con la maleza de 1 a 4 hojas hasta inicio de macolla.' }, { g: '1 (A)', ia: 'cicloxidim, quizalofop, propaquizafop', mov: 'sistémico, graminicida', n: 'Graminicidas de postemergencia (AHDB).' }, { g: '2 (B)', ia: 'rimsulfurón', mov: 'postemergencia', n: 'Reino Unido: no en semilla; puede atrasar el follaje.' }, { g: '14 (E)', ia: 'carfentrazona, piraflufen', mov: 'contacto', n: 'Reemplazos del diquat en Reino Unido.' }, { g: '13 (F3)', ia: 'clomazona', mov: 'residual', n: 'Móvil en suelos arenosos.' }, { g: '3 (K1)', ia: 'pendimetalina', mov: 'residual', n: 'Pierde eficacia si el suelo está seco las dos primeras semanas.' }, { g: '15 (K3)', ia: 'flufenacet', mov: 'residual', n: 'Bueno contra amor seco y gramíneas.' }, { g: '32', ia: 'aclonifen', mov: 'residual', n: 'Buen socio en preemergencia (ensayos AHDB).' }],
      resist: ['Los herbicidas residuales funcionan mejor con suelo húmedo y bien mullido.', 'No aplicar contacto ni postemergencia con lluvia inminente.', 'Mucho uso de metribuzina aumenta el riesgo de resistencia en pasto de invierno, quinguilla y hierba cana.', 'Revisar la sensibilidad de la variedad a la metribuzina.'],
      fuentes: ['manual', 'malezas', 'joe', 'fao']
    },
    {
      id: 'malezas-cereales', cat: 'malezas', t: 'Gramíneas y resistencia en cereales', sci: 'Ballica, avenilla, cola de zorro, bromo',
      sx: ['c_gramineas'],
      res: 'Las rotaciones simples de cereales de invierno seleccionan una o dos gramíneas dominantes, como la cola de zorro. Hay resistencia a varios modos de acción (ALS, ACCase y PSII).',
      cultural: ['Diversificar la rotación con cultivos de primavera: el trigo de primavera bajó la cola de zorro entre 78 y 96 % (AHDB).', 'Cultivos competitivos: avena y cebada compiten más que el trigo.', 'Variedades altas y con buen macollaje.', 'Limpiar cosechadoras y empacadoras para no llevar semilla resistente de un potrero a otro.'],
      quimico: [{ g: '1 (A)', ia: 'fops, dims y dens (clodinafop, cletodim, pinoxaden)', mov: 'sistémico', n: 'Inhibidores de ACCase.' }, { g: '2 (B)', ia: 'sulfonilureas (iodosulfurón, mesosulfurón)', mov: 'sistémico', n: 'Inhibidores de ALS; resistencia frecuente.' }, { g: '15 (K3)', ia: 'flufenacet, prosulfocarb, trialate', mov: 'residual', n: 'Hay ballica con resistencia metabólica a flufenacet.' }, { g: '9 (G)', ia: 'glifosato', mov: 'sistémico, total', n: 'Primeros casos de resistencia en ballica italiana en Reino Unido (2025).' }, { g: '30', ia: 'cinmetilina', mov: 'residual', n: 'Nuevo modo de acción.' }],
      fuentes: ['malezas', 'hrac', 'wrag']
    },
    // ===================== TEMAS DE MANEJO =====================
    {
      id: 'semilla', cat: 'manejo', t: 'Calidad de semilla y edad fisiológica',
      res: 'La calidad de la semilla se define por tres criterios: pureza varietal, estado fitosanitario y edad fisiológica.',
      sec: [
        { h: 'Estados del tubérculo', p: ['Reposo o dormancia: no brota aunque las condiciones sean buenas. Plantarlo da una emergencia tardía e irregular.', 'Dominancia apical: solo brota el ojo apical, lo que da plantas con 1 o 2 tallos y pocos tubérculos.', 'Brotación múltiple: es el estado ideal para plantar (muchos tallos, plantas vigorosas).', 'Senectud: brotes ahilados y ramificados, papitas en los brotes y plantas débiles.'] },
        { h: 'Joven o vieja', p: ['La semilla vieja da emergencia, tuberización y madurez tempranas, menos follaje y menos rendimiento. Conviene cuando la temporada es corta (heladas, sequía, tizón o mercado temprano).', 'La semilla joven da un ciclo más largo y más rendimiento.', 'Adelantan la edad fisiológica: clima cálido, suelo liviano, poca humedad y poco nitrógeno durante el crecimiento de la planta madre.'] },
        { h: 'Referencias FAO', p: ['Al plantar, la semilla debe tener al menos 3 meses y no más de 5 a 11 meses según variedad y guarda.', 'Tamaño parejo de 25-50 mm o 30-80 g. Si se corta, hacerlo al menos 2 semanas antes de plantar, a 10-22 °C y desinfectando el cuchillo.', 'La semilla representa entre 30 y 50 % del costo de producción.'] },
        { h: 'Romper el reposo', p: ['Lo más adecuado según el manual: ácido giberélico a 5 ppm, por inmersión de 5 minutos, y luego luz difusa. Las dosis altas dan brotes ramificados y ahilados.'] }
      ],
      fuentes: ['manual', 'fao']
    },
    {
      id: 'prebrotado', cat: 'manejo', t: 'Prebrotado y guarda con luz difusa',
      res: 'Guardar la semilla con luz indirecta da brotes cortos, gruesos, oscuros y resistentes a Rhizoctonia y Fusarium, con menos pérdidas.',
      sec: [
        { h: 'Cómo hacerlo', p: ['Estantes de 1,2 m de ancho, con 35 cm entre estanterías y la papa en 2 a 3 capas (menos de 12 cm de alto). Caben unos 80 kg/m².', 'La luz debe entrar por el techo y por los costados.', 'Prebrotado: unos 60 días de exposición. Adelanta la cosecha cerca de 15 días; recomendado para primores con variedades precoces.'] },
        { h: 'Resultados INIA', p: ['La semilla guardada con luz difusa emergió antes y más pareja: cerca de 15 días antes que la guardada en oscuridad (INIA Remehue, 1983).', 'Brotes de 1,9 cm con luz difusa y de 19,6 cm en oscuridad (Lago Ranco y Maullín).', 'Desirée prebrotada rindió 60 t/ha con riego, contra 44,8 t/ha sin prebrotar.'] }
      ],
      tabla: { tit: 'Pérdidas en unos 160 días de guarda, variedad Ultimus (Santos 1989)', cab: ['Tratamiento', 'Brotes y deshidratación', 'Pudrición y respiración', 'Total'], filas: [['Luz difusa', '0,1 %', '10,7 %', '10,8 %'], ['Oscuridad', '7,5 %', '6,6 %', '14,1 %']] },
      fuentes: ['manual']
    },
    {
      id: 'densidad', cat: 'manejo', t: 'Densidad de plantación y tallos',
      res: 'La densidad real del cultivo es la densidad de tallos: plantas por hectárea × tallos por planta. Cada tallo principal se comporta como una planta.',
      sec: [
        { h: 'Efecto', p: ['Más tallos dan más tubérculos por hectárea, pero de menor tamaño, y suben el rendimiento solo hasta cierto punto.', 'Las malas condiciones (poca luz, fertilidad o agua) sostienen menos tallos.', 'Las variedades de mucho follaje necesitan menos tallos.'] },
        { h: 'Objetivos (manual INIA)', p: ['Semilla: 200.000 a 300.000 tallos principales por hectárea.', 'Consumo fresco: 140.000 a 200.000.', 'Tubérculos sobre 65 mm: 80.000 a 140.000.', 'Holanda: mínimo 30 tallos/m² para semilla y 20-25 tallos/m² para consumo.'] }
      ],
      tabla: { tit: 'Tallos principales por calibre de semilla (INIA Remehue, 6 meses de guarda)', cab: ['Variedad', '3,5-4,5 cm', '4,5-5,5 cm', '5,5-6,5 cm'], filas: [['Desirée', '3,7', '4,2', '4,7'], ['Yagana', '4,4', '4,8', '5,7'], ['Kennebec', '2,8', '3,2', '5,2'], ['Ultimus', '3,8', '4,6', '5,8'], ['Pimpernel', '4,8', '6,8', '7,2'], ['Corahila', '4,9', '6,8', '7,8']] },
      calc: 'densidad',
      fuentes: ['manual']
    },
    {
      id: 'plantacion-aporca', cat: 'manejo', t: 'Plantación, borrado de camellón y aporca',
      res: 'El cultivo debe emerger rápido, tener el máximo follaje al inicio de la tuberización y mantenerlo el mayor tiempo posible.',
      sec: [
        { h: 'Profundidad', p: ['La papa necesita al menos 9 °C de suelo para brotar.', 'Dejar el tubérculo a la altura de la superficie original, cubierto con 4-5 cm de suelo, y borrar el camellón a los 8-12 días.'] },
        { h: 'Aporca', p: ['Protege los tubérculos del verdeo, las heladas y los animales; conserva la humedad y es una barrera contra el tizón en el tubérculo.', 'Requiere al menos 75 cm entre hileras.', 'Hacer una pre-aporca con plantas de 10-15 cm y la aporca definitiva a los 25-30 cm. Más tarde se dañan raíces.', 'La aporca al plantar ahorra labores, pero retrasa la emergencia y se ha visto más Rhizoctonia.'] },
        { h: 'FAO', p: ['Primera limpia con la emergencia completa (unas 4 semanas después de plantar) y con plantas de unos 20 cm, seguida de la aporca.'] }
      ],
      fuentes: ['manual', 'fao']
    },
    {
      id: 'fertilizacion', cat: 'manejo', t: 'Fertilización de la papa',
      res: 'La dosis depende del rendimiento esperado y de lo que entrega el suelo según el análisis. Del efecto total de la fertilización, entre 50 y 70 % corresponde al fósforo en los suelos del sur.',
      sec: [
        { h: 'Nitrógeno', p: ['La papa extrae 96 a 120 kg N/ha; cerca del 80 % queda en los tubérculos.', 'En dosis medias y bajas, aplicar todo a la plantación, localizado bajo y al lado de la semilla.', 'Sobre 180 U de N: 40 % en preabonadura y no más de 20 % a la aporca, en forma nítrica.', 'El exceso atrasa la tuberización y la madurez y baja la calidad (FAO). También oscurece la fritura.'] },
        { h: 'Fósforo', p: ['Exporta 1,2 a 1,9 kg P₂O₅ por tonelada. Omitirlo baja el rendimiento entre 30 y 50 %.', 'Los trumaos fijan fósforo: localizar en dos bandas, bajo y al lado de la semilla, y no más de 30 % al voleo.'] },
        { h: 'Potasio', p: ['Extrae cerca de 0,4 kg K₂O por quintal de producción. Relación N:K entre 1:1 y 1:2,5.', 'La papa es sensible al cloro: usar muriato con moderación (hasta unas 100 U localizadas).'] },
        { h: 'FAO', p: ['Tolera acidez hasta pH 4,8; el rango ideal es 5,0-5,5.', 'Guano bien descompuesto: 10 t/ha o más. Si se suma a fertilizante químico, bajar el nitrógeno en 30 %.', 'No usar recetas generales: ajustar por análisis de suelo.'] }
      ],
      tabla: { tit: 'Rangos foliares adecuados en hoja, variedad Alpha (INIFAP)', cab: ['Elemento', 'Desarrollo inicial', 'Inicio tuberización', 'Desarrollo tubérculo'], filas: [['N (%)', '4,5-6,0', '4,0-5,5', '3,0-4,5'], ['P (%)', '0,25-0,50', '0,20-0,50', '0,20-0,40'], ['K (%)', '4,5-6,0', '4,5-6,0', '4,0-6,0'], ['Ca (%)', '0,76-2,00', '0,76-2,00', '1,5-2,5'], ['Mg (%)', '0,40-1,00', '0,25-0,60', '0,25-0,60'], ['S (%)', '0,25-0,50', '0,2-0,5', '0,2-0,5'], ['B (ppm)', '25-50', '40-70', '40-70']] },
      calc: 'fertilizacion',
      fuentes: ['manual', 'fao', 'inifap']
    },
    {
      id: 'agua', cat: 'manejo', t: 'Agua y riego',
      res: 'Un cultivo de 120 a 150 días necesita 500 a 700 mm de agua para su mejor rendimiento (FAO).',
      sec: [
        { h: 'Períodos críticos', p: ['El déficit más dañino es durante el desarrollo del tubérculo: da tubérculos deformes, partidos o con corazón hueco.', 'Evitar el déficit en estolonización, inicio de tuberización y llenado. Cerca de la madurez se permite más agotamiento.'] },
        { h: 'Programación por fenología (INIFAP)', p: ['En Sinaloa los riegos se ligan a etapas: inicio de estolonización, elongación, inicio de tuberización y tubérculos desarrollados.'] },
        { h: 'En la app', p: ['El balance hídrico del lote compara la lluvia con la evapotranspiración del cultivo (ET₀ de Open-Meteo × Kc según la etapa).'] }
      ],
      fuentes: ['fao', 'inifap']
    },
    {
      id: 'cosecha-guarda', cat: 'manejo', t: 'Cosecha, curado y almacenaje',
      res: 'La madurez se reconoce por hojas amarillas y tubérculos que se sueltan fácil del estolón.',
      sec: [
        { h: 'Cosecha', p: ['Eliminar el follaje y cosechar unas 2 semanas después, con la piel firme.', 'No cosechar con pulpa bajo 8 °C ni sobre 20 °C.', 'No dejar los tubérculos demasiado tiempo en el suelo, porque aumenta la costra negra.'] },
        { h: 'Curado', p: ['A 15-18 °C y 95 % de HR, durante 5 a 20 días.'] },
        { h: 'Guarda', p: ['Semilla: cerca de 4 °C y 90-93 % de HR. Bajo 90 % de HR la pérdida de peso sube fuerte.', 'Papa consumo: 6-8 °C en oscuridad. Bajo 6 °C se endulza y la fritura sale oscura.', 'Industria (prefritos): hasta 10 °C.', 'No guardar junto a fruta, porque provoca brotación y pudrición.'] }
      ],
      tabla: { tit: 'Tiempo de guarda según temperatura, con HR cercana a 93 % (FAO)', cab: ['Temperatura', 'Tiempo'], filas: [['10-13 °C', '1 a 3 meses'], ['8-10 °C', '2 a 5 meses'], ['5-8 °C', '4 a 8 meses'], ['2-5 °C', 'cerca de 7 meses']] },
      fuentes: ['fao', 'pudSeca', 'inifap']
    },
    {
      id: 'grados-dia', cat: 'manejo', t: 'Grados día (tiempo térmico)',
      res: 'Las etapas por días calendario fallan cuando cambia el clima: los ciclos fríos atrasan el desarrollo y los cálidos lo aceleran. Los grados día acumulan solo el calor útil.',
      sec: [
        { h: 'Método INIFAP (el que usa la app)', p: ['Por hora: si la temperatura está entre la mínima (2 °C) y la máxima (29 °C), suma T − 2. Si está sobre 29 °C suma 29 − 2, y bajo 2 °C no suma.', 'En el Valle del Fuerte, la variedad Alpha emergió a 529 GD, inició la tuberización a 1.188 GD y se cosechó a 2.258 GD (120 días).', 'Las etapas que trae la app para el sur de Chile son estimadas: hay que calibrarlas con tus registros.'] },
        { h: 'Otros usos', p: ['Riego, nutrición y momento de plagas y enfermedades por etapa (INIFAP).', 'Pulgones de cereales: 170 GD sobre 3 °C para la segunda generación (IRAG).', 'Tizón temprano: 300 P-días desde emergencia para iniciar.'] }
      ],
      tabla: { tit: 'Grados día acumulados por etapa, siembra 1/10/2007 (INIFAP)', cab: ['Etapa', 'Alpha', 'Fiana', 'Mundial'], filas: [['Inicio estolonización', '947', '1.017', '928'], ['Elongación estolones', '1.170', '1.170', '1.170'], ['Inicio tuberización', '1.354', '1.323', '1.323'], ['Desarrollo tubérculos', '1.538', '1.476', '1.476'], ['Tubérculos desarrollados', '1.622', '1.553', '1.553'], ['Desvare', '1.952', '1.952', '1.952'], ['Cosecha', '2.355', '2.355', '2.355']] },
      fuentes: ['inifap', 'irag2']
    },
    {
      id: 'suelo', cat: 'manejo', t: 'Suelo y rotación',
      res: 'Un buen suelo para papa es suelto, profundo, bien drenado y rico en materia orgánica.',
      sec: [
        { h: 'FAO', p: ['Meta de materia orgánica: 5 %, con compost, guano o abono verde.', 'Evitar la compactación por pasadas repetidas, que causa anegamiento y enfermedades en bodega.', 'Rotación: no repetir papa en el mismo potrero antes de 3 a 4 años; plantar después de cereales y no después de solanáceas.'] },
        { h: 'Indicadores de salud de suelo (AHDB)', p: ['Evaluación visual de estructura (VESS), penetrómetro, densidad aparente, pH, P-K-Mg, materia orgánica, N mineralizable, lombrices, nematodos y respiración.'] }
      ],
      fuentes: ['fao', 'sin', 'fragTizon']
    },
    // ===================== APLICACIÓN =====================
    {
      id: 'bases-aplicacion', cat: 'aplic', t: 'Bases de una buena aplicación',
      res: 'Muchas pérdidas vienen de aplicaciones ineficientes: boquillas gastadas, manómetros malos, filtros tapados, velocidad excesiva o barra a mala altura.',
      sec: [
        { h: 'Los cuatro factores (manual INIA)', p: ['Calidad del agua: el pH altera productos como el glifosato, y el limo y la arcilla desgastan boquillas y equipos.', 'Producto correcto, con coadyuvante si la etiqueta lo indica.', 'Momento oportuno según la etapa de la plaga, la maleza o la enfermedad, sabiendo dónde está el blanco.', 'Distribución pareja: equipo regulado y mantenido.'] },
        { h: 'Gotas por cm² recomendadas (FAO)', p: ['Insecticidas: 20-30.', 'Herbicidas de preemergencia: 20-30.', 'Herbicidas de postemergencia y de contacto: 30-40.', 'Fungicidas: 50-70.'] },
        { h: 'Tizón (FRAG)', p: ['Elegir boquillas y volumen de agua según la etapa para cubrir bien, sobre todo la parte baja del follaje, que después queda inaccesible.'] }
      ],
      fuentes: ['manual', 'fragTizon']
    },
    {
      id: 'boquillas', cat: 'aplic', t: 'Boquillas: tipos y elección',
      res: 'La boquilla decide el caudal, el tamaño de gota y la distribución.',
      sec: [
        { h: 'Tipos', p: ['Cono hueco: alta presión, gota fina, muy buena cobertura y mucha deriva. Para fungicidas e insecticidas.', 'Cono lleno: gota más gruesa. Para herbicidas de postemergencia.', 'Abanico plano: baja presión y poca deriva, para herbicidas. Los abanicos deben cruzarse unos 10 cm sobre el objetivo (traslape de cerca de 15 % por lado).', 'Abanico uniforme (E): para aplicación en banda.', 'Inundación o deflectora (TK, FloodJet): gota muy grande, para herbicidas, a máximo 30 PSI.'] },
        { h: 'Mantención', p: ['Filtros de malla 50 en general, y de 80-100 para boquillas chicas. Filtrar el agua al cargar (malla 25 o más).', 'Medir el caudal de cada boquilla con agua limpia y reemplazar las que se desvíen más de 10 % del promedio.', 'Limpiar solo con un cepillo de cerda, nunca con alambre ni clavos.', 'Para duplicar el caudal hay que cuadruplicar la presión. Más presión da gota más fina y más desgaste.'] }
      ],
      tabla: { tit: 'Altura mínima de boquillas según distancia entre ellas (manual INIA)', cab: ['Boquilla', 'Ángulo', '50 cm', '75 cm'], filas: [['Chorro plano', '80°', '50 cm', '70 cm'], ['Chorro plano', '110°', '40 cm', '50 cm'], ['Cono lleno', '120°', '30 cm', '40 cm']] },
      fuentes: ['manual']
    },
    {
      id: 'calibracion', cat: 'aplic', t: 'Calibración de equipos',
      res: 'Calibrar siempre con agua limpia antes de aplicar. Se necesitan tres datos: velocidad de avance, caudal de la boquilla y ancho de faja.',
      sec: [
        { h: 'Bomba de espalda', p: ['Velocidad típica al caminar: 1 m/s (unos 60 m/min).', 'Medir lo que sale en 1 minuto bombeando parejo (unas 30 bombeadas por minuto).', 'L/ha = caudal (L/min) ÷ [velocidad (m/min) × ancho (m)] × 10.000. Ejemplo: 0,6 L/min, 60 m/min y 1 m de faja dan 100 L/ha.', 'Para ajustes chicos cambiar velocidad o presión; para ajustes grandes, la boquilla.'] },
        { h: 'Pulverizador de barra', p: ['Velocidad (km/h) = distancia (m) × 3,6 ÷ tiempo (s), medida en el mismo potrero.', 'L/ha = caudal por boquilla (L/min) × 600 ÷ [velocidad (km/h) × distancia entre boquillas (m)].'] },
        { h: 'Producto por estanque', p: ['Producto = dosis (L o kg/ha) × volumen del estanque ÷ volumen de aplicación (L/ha). Ejemplo: 2,5 L/ha, estanque de 20 L y 100 L/ha dan 0,5 L de producto más 19,5 L de agua.'] }
      ],
      calc: 'mochila',
      fuentes: ['manual']
    },
    {
      id: 'deriva', cat: 'aplic', t: 'Deriva y condiciones para aplicar',
      res: 'La deriva es la gota que sale del objetivo. Las gotas de menos de 200 micrones son las que más derivan.',
      sec: [
        { h: 'Condiciones apropiadas (manual INIA)', p: ['Humedad relativa entre 50 y 90 %.', 'Temperatura entre 7 y 30 °C.', 'Viento entre 4 y 6 km/h con barra sin cortina de aire. Con bomba de espalda, evitar sobre 6 km/h.', 'Con barra convencional hay que detenerse cerca de los 15 km/h. Con cortina de aire se puede aplicar hasta 35 km/h sin deriva importante.', 'El aire muy quieto y soleado también causa deriva por corrientes de convección.'] },
        { h: 'Criterio de la app', p: ['La app bloquea con viento de 25 km/h o más (tu criterio), sin lluvia en las 3 horas siguientes y con temperatura de 3 a 28 °C. Puedes ajustarlo en Ajustes según el equipo que uses.'] },
        { h: 'Para bajar la deriva', p: ['Bajar la altura de las boquillas y la presión y usar boquillas más grandes o antideriva.'] }
      ],
      fuentes: ['manual']
    },
    {
      id: 'mezcla', cat: 'aplic', t: 'Mezcla, llenado y lo que no se debe hacer',
      res: 'Preparar la mezcla lejos de cursos de agua y leer la etiqueta antes de empezar.',
      sec: [
        { h: 'Orden de llenado', p: ['Llenar el estanque hasta la mitad con agua limpia.', 'Agregar el producto ya medido.', 'Enjuagar el recipiente de medición y echar el enjuague al estanque.', 'Tapar y agitar suave.', 'Completar con agua hasta el nivel y volver a mezclar.', 'Devolver o eliminar los envases vacíos de forma segura.'] },
        { h: 'No hacer', p: ['Cargar con agua sucia.', 'Llenar todo el estanque antes de echar el producto.', 'Mezclar productos sin comprobar su compatibilidad.', 'Preparar de más o dejar la mezcla de un día para otro.', 'Trasvasijar a envases que no sean los originales.', 'Echar bencina como antiespumante.', 'Aplicar con viento excesivo, a alta velocidad o con presión excesiva en condiciones de mucha evaporación.'] },
        { h: 'Seguridad (FAO)', p: ['Ocupar EPP y saber leer la etiqueta.', 'Que los médicos rurales sepan reconocer intoxicaciones.'] }
      ],
      fuentes: ['manual', 'fao']
    },
    {
      id: 'barbecho', cat: 'aplic', t: 'Barbecho químico',
      res: 'Aplicar un herbicida no selectivo antes de preparar el suelo para partir libre de malezas.',
      sec: [
        { h: 'Productos', p: ['Glifosato: sistémico, no selectivo y sin residualidad.', 'Paraquat: de contacto, no selectivo.', 'Solo hoja ancha: 2,4-D, metsulfurón (Ally, Aliado) y picloram (Tordon 24-K).'] },
        { h: 'Cuándo sembrar', p: ['Solo glifosato: se puede sembrar enseguida, aunque normalmente se espera 3-4 semanas.', 'Glifosato más sulfonilurea: depende del cultivo siguiente; en leguminosas, desde unos 30 días.', 'Mover el suelo desde el 2° o 3° día si las malezas son chicas, o desde el 7° día si hay malezas viejas o perennes.'] },
        { h: 'Resistencia a glifosato (WRAG)', p: ['Aplicar a dosis correcta sobre malezas chicas y en crecimiento activo.', 'No repetir sobre las sobrevivientes: es la situación de mayor riesgo.', 'Combinar con labranza u otros herbicidas.', 'Vigilar plantas aisladas o manchones que sobreviven sin explicación.'] }
      ],
      fuentes: ['manual', 'wrag', 'wragAmen']
    },
    // ===================== RESISTENCIA =====================
    {
      id: 'resistencia-principios', cat: 'resist', t: 'Cómo evitar la resistencia',
      res: 'La resistencia aparece por selección: el uso repetido del mismo modo de acción deja vivos solo a los individuos resistentes.',
      sec: [
        { h: 'Fungicidas (FRAG)', p: ['Usar variedades resistentes y rotación de cultivos.', 'Manejo integrado e higiene (restos, guachos, herramientas).', 'Usar dosis efectivas y evitar las aplicaciones innecesarias.', 'Alternar grupos y usar mezclas diseñadas contra la resistencia.', 'Aprovechar los multisitios, que tienen bajo riesgo.', 'Antes de culpar a la resistencia, revisar aplicación, momento, clima y diagnóstico.'] },
        { h: 'Insecticidas (IRAG)', p: ['Usar umbrales y manejo integrado; identificar bien la plaga.', 'Dosis completa de etiqueta.', 'Alternar modos de acción.', 'Si falla una aplicación bien hecha, no repetir el mismo grupo.'] },
        { h: 'Herbicidas (WRAG)', p: ['Prevenir sobrevivientes, maximizar la eficacia, usar alternativas y monitorear.'] }
      ],
      fuentes: ['fragGral', 'irag1', 'wrag']
    },
    {
      id: 'glosario', cat: 'resist', t: 'Glosario: contacto, sistémico y otros',
      res: 'Términos que aparecen en las etiquetas y en las guías.',
      sec: [{ h: 'Términos', p: ['Contacto: actúa solo donde cae y no se mueve en la planta.', 'Translaminar: pasa de una cara de la hoja a la otra.', 'Sistémico: se mueve dentro de la planta, casi siempre hacia arriba (acrópeto) y rara vez hacia abajo.', 'Protector o preventivo: evita la infección, pero no detiene la enfermedad ya instalada.', 'Erradicante o curativo: frena una infección que ya existe.', 'Multisitio: actúa en muchos procesos del hongo; bajo riesgo de resistencia (mancozeb, folpet, azufre).', 'Sitio específico: actúa en un solo proceso; mayor riesgo.', 'Resistencia cruzada: resistencia a varios productos del mismo grupo.', 'Cambio en un paso: aparece de golpe una población muy resistente (típico de las estrobilurinas).', 'Cambio gradual: la población se vuelve menos sensible poco a poco (azoles en septoria).'] }],
      fuentes: ['fragGral', 'fragCer', 'inifap']
    },
    {
      id: 'grupos-frac', cat: 'resist', t: 'Grupos FRAC de fungicidas',
      res: 'El número FRAC indica el modo de acción. Para rotar hay que cambiar de número, no de marca.',
      tabla: { tit: 'Grupos principales', cab: ['FRAC', 'Grupo', 'Ejemplos', 'Riesgo'], filas: [['1', 'MBC (bencimidazoles)', 'tiofanato-metil, tiabendazol', 'Alto'], ['3', 'DMI (azoles)', 'protioconazol, tebuconazol, mefentrifluconazol, imazalil', 'Medio'], ['4', 'Fenilamidas', 'metalaxil-M', 'Alto'], ['5', 'Aminas', 'fenpropidin, spiroxamina', 'Bajo-medio'], ['7', 'SDHI', 'boscalid, fluopyram, bixafen, fluxapyroxad', 'Medio-alto'], ['9', 'Anilinopirimidinas', 'ciprodinil', 'Medio'], ['11', 'QoI (estrobilurinas)', 'azoxistrobina, piraclostrobina', 'Alto'], ['12', 'Fenilpirroles', 'fludioxonil', 'Bajo-medio'], ['13', 'Azanaftalenos', 'proquinazid', 'Medio-alto'], ['21', 'QiI', 'cyazofamid, amisulbrom, fenpicoxamid', 'Medio-alto'], ['22', 'Benzamidas', 'zoxamida', 'Bajo-medio'], ['27', 'Cianoacetamida', 'cymoxanil', 'Bajo-medio'], ['28', 'Carbamatos', 'propamocarb', 'Bajo-medio'], ['29', 'Desacopladores', 'fluazinam', 'Bajo (hay resistencia en tizón)'], ['40', 'CAA', 'dimetomorf, mandipropamid', 'Medio'], ['43', 'Benzamidas', 'fluopicolide', 'Sin datos'], ['45', 'QoSI', 'ametoctradin', 'Medio-alto'], ['49', 'OSBPI', 'oxathiapiprolin', 'Medio-alto'], ['50', 'Aril-fenil-cetonas', 'metrafenona', 'Medio'], ['M2, M3, M4', 'Multisitios', 'azufre, mancozeb, folpet, captan', 'Bajo'], ['P07', 'Fosfonatos', 'fosfonatos de potasio', 'Bajo']] },
      fuentes: ['fragTizon', 'fragCer']
    },
    {
      id: 'grupos-irac', cat: 'resist', t: 'Grupos IRAC de insecticidas (pulgones)',
      res: 'Mismo principio: rotar el número IRAC.',
      tabla: { tit: 'Grupos usados contra pulgones', cab: ['IRAC', 'Grupo', 'Ejemplos', 'Situación'], filas: [['1A', 'Carbamatos', 'pirimicarb', 'Resistencia MACE en M. persicae'], ['3A', 'Piretroides', 'cipermetrina, lambda-cihalotrina, esfenvalerato', 'Resistencia fuerte en M. persicae y moderada en S. avenae'], ['4A', 'Neonicotinoides', 'acetamiprid, imidacloprid', 'Resistencia en el sur de Europa'], ['23', 'Ácidos tetrónicos', 'espirotetramat', 'Sin resistencia conocida'], ['29', 'Moduladores cordotonales', 'flonicamid', 'Sin resistencia; selectivo']] },
      fuentes: ['irag5', 'irag2', 'irag1']
    },
    {
      id: 'grupos-hrac', cat: 'resist', t: 'Grupos HRAC de herbicidas',
      res: 'Clasificación de herbicidas por modo de acción: número nuevo y letra antigua.',
      tabla: { tit: 'Grupos principales', cab: ['HRAC', 'Modo de acción', 'Ejemplos'], filas: [['1 (A)', 'Inhibe la ACCase', 'diclofop, cletodim, cicloxidim, quizalofop, pinoxaden'], ['2 (B)', 'Inhibe la ALS', 'metsulfurón, iodosulfurón, rimsulfurón'], ['3 (K1)', 'Microtúbulos', 'pendimetalina, propizamida'], ['4 (O)', 'Auxinas', '2,4-D, MCPA, picloram'], ['5 (C1, C2)', 'Fotosistema II', 'metribuzina, linurón, metobromurón, clorotolurón'], ['6 (C3)', 'Fotosistema II (otro sitio)', 'bentazona'], ['9 (G)', 'EPSPS', 'glifosato'], ['13 (F3)', 'DXS', 'clomazona'], ['14 (E)', 'PPO', 'carfentrazona, piraflufen, flumioxazina'], ['15 (K3)', 'Ácidos grasos de cadena larga', 'flufenacet, prosulfocarb, metazacloro'], ['22 (D)', 'Desvía electrones del FS I', 'diquat, paraquat'], ['30', 'Tioesterasa', 'cinmetilina'], ['32', 'SDS', 'aclonifen']] },
      fuentes: ['hrac', 'malezas', 'manual']
    }
  ];

  // Ingredientes activos de referencia (autocompletar productos)
  const INGREDIENTES = [
    ['mancozeb', 'M3', 'fungicida', 'contacto'], ['clorotalonil', 'M5', 'fungicida', 'contacto'], ['folpet', 'M4', 'fungicida', 'contacto'], ['captan', 'M4', 'fungicida', 'contacto'], ['azufre', 'M2', 'fungicida', 'contacto'], ['hidróxido de cobre', 'M1', 'fungicida', 'contacto'],
    ['fosfonato de potasio', 'P07', 'fungicida', 'sistemico'], ['cyazofamid', '21', 'fungicida', 'contacto'], ['amisulbrom', '21', 'fungicida', 'contacto'], ['zoxamida', '22', 'fungicida', 'contacto'],
    ['fluazinam', '29', 'fungicida', 'contacto'], ['dimetomorf', '40', 'fungicida', 'translaminar'], ['mandipropamid', '40', 'fungicida', 'translaminar'], ['bentiavalicarb', '40', 'fungicida', 'translaminar'], ['valifenalato', '40', 'fungicida', 'translaminar'],
    ['cymoxanil', '27', 'fungicida', 'translaminar'], ['propamocarb', '28', 'fungicida', 'sistemico'], ['fluopicolide', '43', 'fungicida', 'translaminar'], ['ametoctradin', '45', 'fungicida', 'contacto'], ['metalaxil-M', '4', 'fungicida', 'sistemico'], ['oxathiapiprolin', '49', 'fungicida', 'sistemico'],
    ['azoxistrobina', '11', 'fungicida', 'translaminar'], ['piraclostrobina', '11', 'fungicida', 'translaminar'], ['trifloxistrobina', '11', 'fungicida', 'translaminar'], ['boscalid', '7', 'fungicida', 'sistemico'], ['fluopyram', '7', 'fungicida', 'sistemico'], ['bixafen', '7', 'fungicida', 'sistemico'], ['fluxapyroxad', '7', 'fungicida', 'sistemico'],
    ['protioconazol', '3', 'fungicida', 'sistemico'], ['tebuconazol', '3', 'fungicida', 'sistemico'], ['difenoconazol', '3', 'fungicida', 'sistemico'], ['mefentrifluconazol', '3', 'fungicida', 'sistemico'], ['imazalil', '3', 'fungicida', 'contacto'], ['procloraz', '3', 'fungicida', 'sistemico'],
    ['fenpropidin', '5', 'fungicida', 'sistemico'], ['spiroxamina', '5', 'fungicida', 'sistemico'], ['ciprodinil', '9', 'fungicida', 'sistemico'], ['fludioxonil', '12', 'fungicida', 'contacto'], ['proquinazid', '13', 'fungicida', 'contacto'], ['metrafenona', '50', 'fungicida', 'contacto'], ['cyflufenamid', 'U6', 'fungicida', 'contacto'],
    ['tiabendazol', '1', 'fungicida', 'sistemico'], ['tiofanato-metil', '1', 'fungicida', 'sistemico'], ['iprodiona', '2', 'fungicida', 'contacto'], ['pencicurón', '20', 'fungicida', 'contacto'], ['tolclofos-metil', '14', 'fungicida', 'contacto'], ['fenpicoxamid', '21', 'fungicida', 'contacto'],
    ['cipermetrina', '3A', 'insecticida', 'contacto'], ['lambda-cihalotrina', '3A', 'insecticida', 'contacto'], ['esfenvalerato', '3A', 'insecticida', 'contacto'], ['deltametrina', '3A', 'insecticida', 'contacto'], ['acetamiprid', '4A', 'insecticida', 'sistemico'], ['imidacloprid', '4A', 'insecticida', 'sistemico'], ['tiametoxam', '4A', 'insecticida', 'sistemico'],
    ['espirotetramat', '23', 'insecticida', 'sistemico'], ['flonicamid', '29', 'insecticida', 'sistemico'], ['pirimicarb', '1A', 'insecticida', 'contacto'], ['clorantraniliprol', '28', 'insecticida', 'sistemico'], ['spinosad', '5', 'insecticida', 'contacto'], ['abamectina', '6', 'insecticida', 'translaminar'],
    ['metribuzina', '5 (C1)', 'herbicida', 'sistemico'], ['linurón', '5 (C2)', 'herbicida', 'sistemico'], ['metobromurón', '5 (C2)', 'herbicida', 'sistemico'], ['diclofop-metil', '1 (A)', 'herbicida', 'sistemico'], ['cletodim', '1 (A)', 'herbicida', 'sistemico'], ['cicloxidim', '1 (A)', 'herbicida', 'sistemico'], ['quizalofop-P-etil', '1 (A)', 'herbicida', 'sistemico'], ['propaquizafop', '1 (A)', 'herbicida', 'sistemico'],
    ['rimsulfurón', '2 (B)', 'herbicida', 'sistemico'], ['metsulfurón-metil', '2 (B)', 'herbicida', 'sistemico'], ['glifosato', '9 (G)', 'herbicida', 'sistemico'], ['paraquat', '22 (D)', 'herbicida', 'contacto'], ['diquat', '22 (D)', 'herbicida', 'contacto'], ['2,4-D', '4 (O)', 'herbicida', 'sistemico'], ['MCPA', '4 (O)', 'herbicida', 'sistemico'], ['bentazona', '6 (C3)', 'herbicida', 'contacto'],
    ['clomazona', '13 (F3)', 'herbicida', 'sistemico'], ['pendimetalina', '3 (K1)', 'herbicida', 'sistemico'], ['flufenacet', '15 (K3)', 'herbicida', 'sistemico'], ['prosulfocarb', '15', 'herbicida', 'sistemico'], ['carfentrazona', '14 (E)', 'herbicida', 'contacto'], ['aclonifen', '32', 'herbicida', 'sistemico']
  ].map(([ia, g, clase, mov]) => ({ ia, g, clase, mov }));

  // Productos de ejemplo del manual INIA (herbicidas registrados en Chile en 2009). El usuario debe verificar la etiqueta vigente.
  const PRODUCTOS_EJEMPLO = [
    { nombre: 'Sencor 480 SC', ingrediente: 'metribuzina', grupo: '5 (C1)', clase: 'herbicida', movilidad: 'sistemico', dosis_ha: 1.25, unidad: 'L/ha', notas: 'Manual INIA 2009: 1,1-1,4 L/ha en papas del sur. Verificar etiqueta vigente.' },
    { nombre: 'Bectra 48 SC', ingrediente: 'metribuzina', grupo: '5 (C1)', clase: 'herbicida', movilidad: 'sistemico', dosis_ha: 1.0, unidad: 'L/ha', notas: 'Manual INIA 2009: 0,5-1,5 L/ha. Verificar etiqueta vigente.' },
    { nombre: 'Linurex 50 SC', ingrediente: 'linurón', grupo: '5 (C2)', clase: 'herbicida', movilidad: 'sistemico', dosis_ha: 2.0, unidad: 'L/ha', notas: 'Manual INIA 2009: 1,5-3 L/ha en preemergencia. Verificar etiqueta vigente.' },
    { nombre: 'Iloxan 28 EC', ingrediente: 'diclofop-metil', grupo: '1 (A)', clase: 'herbicida', movilidad: 'sistemico', dosis_ha: 2.0, unidad: 'L/ha', notas: 'Manual INIA 2009: 1,5-3 L/ha, malezas de 1-4 hojas. Verificar etiqueta vigente.' }
  ];

  // Banco de preguntas para el modo estudio
  const PREGUNTAS = [
    { cat: 'enf-papa', p: '¿Qué condiciones definen un período Hutton (o Smith) para el tizón tardío?', o: ['Dos días seguidos con mínima ≥ 10 °C y al menos 6 h con HR ≥ 90 %', 'Un día con máxima sobre 25 °C y lluvia', 'Tres días con heladas', 'HR bajo 60 % por una semana'], r: 0, e: 'Es el criterio que usa el monitoreo del Reino Unido (BlightSpy) y que la app marca en los lotes.', f: 'tizon' },
    { cat: 'enf-papa', p: 'Según FRAG, ¿cuál es la estrategia recomendada para el programa contra tizón tardío?', o: ['Alternancia estricta: cambiar de modo de acción en cada aplicación', 'Repetir el producto que mejor funcionó', 'Aplicar solo cuando ya hay mucho tizón', 'Alargar los intervalos para ahorrar'], r: 0, e: 'Además conviene incluir multisitios y no perseguir la epidemia con aplicaciones erradicantes.', f: 'tizon' },
    { cat: 'enf-papa', p: '¿Entre qué etapas es más susceptible la papa al tizón tardío según FRAG?', o: ['Entre la emergencia y unas 10 hojas', 'Solo en senescencia', 'Solo en floración', 'En bodega'], r: 0, e: 'Por eso el programa puede partir desde la emergencia si hay riesgo, por ejemplo con semilla infectada.', f: 'tizon' },
    { cat: 'enf-papa', p: '¿Por qué una rotación de al menos 1 en 5 años ayuda contra el tizón?', o: ['Porque las oosporas sobreviven varios años en el suelo', 'Porque el hongo necesita trigo', 'Porque baja el pH', 'No tiene efecto'], r: 0, e: 'Las oosporas se forman al cruzarse los tipos A1 y A2 y pueden generar genotipos nuevos.', f: 'tizon' },
    { cat: 'enf-papa', p: '¿Qué grupo FRAC tiene mancozeb y qué riesgo de resistencia tiene?', o: ['M3, multisitio y riesgo bajo', '4, sistémico y riesgo alto', '11, estrobilurina y riesgo alto', '40, CAA y riesgo medio'], r: 0, e: 'Los multisitios protegen a los fungicidas de sitio específico cuando van en mezcla.', f: 'grupos-frac' },
    { cat: 'enf-papa', p: '¿Qué ingrediente para tizón tiene resistencia conocida en el genotipo 37_A2?', o: ['Fluazinam (grupo 29)', 'Mancozeb (M3)', 'Propamocarb (28)', 'Fosfonatos (P07)'], r: 0, e: 'El 37_A2 es insensible a fluazinam; el 13_A2 lo es a metalaxil-M.', f: 'tizon' },
    { cat: 'enf-papa', p: '¿Por qué el cymoxanil se usa siempre con un socio?', o: ['Porque tiene muy poca persistencia', 'Porque es multisitio', 'Porque es herbicida', 'Porque es muy residual'], r: 0, e: 'FRAG indica que es translaminar de persistencia corta.', f: 'tizon' },
    { cat: 'enf-papa', p: 'Según INIFAP, ¿en qué etapa es típico el tizón temprano?', o: ['Maduración y senescencia, con follaje maduro', 'Solo antes de emerger', 'Solo en bodega', 'En la plantación'], r: 0, e: 'La app inicia su alerta al acumular 300 P-días desde la emergencia.', f: 'alternaria' },
    { cat: 'enf-papa', p: '¿Cuál es la medida más importante contra la costra negra (Rhizoctonia)?', o: ['Semilla sana y sin esclerocios', 'Aplicar más nitrógeno', 'Aporcar al momento de plantar', 'Cosechar más tarde'], r: 0, e: 'Además, la cosecha tardía y la aporca al plantar aumentan el daño.', f: 'rizoctonia' },
    { cat: 'enf-papa', p: '¿Cuánto demora el curado de heridas a 10 °C según el BPC?', o: ['7 a 14 días', '1 a 2 días', '2 meses', 'No cicatriza'], r: 0, e: 'A 20 °C tarda 3 a 6 días y bajo 5 °C, 21 a 42 días.', f: 'pudricion-seca' },
    { cat: 'enf-papa', p: '¿Qué porcentaje de F. sulphureum resultó resistente a tiabendazol (TBZ) en Reino Unido?', o: ['65 %', '5 %', '0 %', '100 %'], r: 0, e: 'Por eso se sugiere mezclar imazalil con TBZ en semilla de alto riesgo.', f: 'pudricion-seca' },
    { cat: 'enf-papa', p: 'En el estudio de Ciampi (1973) en el sur de Chile, ¿qué agente causaba la mayoría de las pudriciones húmedas en campo?', o: ['Erwinia carotovora (hoy Pectobacterium)', 'Bacillus', 'Pseudomonas', 'Phytophthora'], r: 0, e: 'El 87,5 % de las cepas virulentas; el pie negro es su signo característico.', f: 'pudricion-blanda' },
    { cat: 'enf-papa', p: '¿Qué virus transmiten pulgones que solo prueban la hoja, aunque no colonicen la papa?', o: ['PVY (no persistente)', 'PLRV (persistente)', 'Ninguno', 'Solo PVX'], r: 0, e: 'El PLRV necesita pulgones colonizadores que se alimenten unas 12 horas.', f: 'virus' },
    { cat: 'enf-papa', p: '¿Cuál es el vector más eficiente de PVY?', o: ['Myzus persicae', 'Aphis fabae', 'Macrosiphum euphorbiae', 'Brevicoryne brassicae'], r: 0, e: 'Tiene una eficiencia relativa de 1,00; el pulgón de la espiga, 0,60.', f: 'virus' },
    { cat: 'plaga-papa', p: '¿Qué grupo de insecticidas tiene fuerte resistencia en Myzus persicae en Reino Unido?', o: ['Piretroides (3A)', 'Flonicamid (29)', 'Espirotetramat (23)', 'Ninguno'], r: 0, e: 'Por la mutación super-kdr. Flonicamid y espirotetramat no tienen resistencia conocida.', f: 'pulgones-papa' },
    { cat: 'plaga-papa', p: '¿Por qué no se debe subdosificar un insecticida?', o: ['Porque acelera la resistencia', 'Porque mancha el follaje', 'Porque es más caro', 'No importa'], r: 0, e: 'IRAG pide usar la dosis completa de la etiqueta y alternar modos de acción.', f: 'resistencia-principios' },
    { cat: 'plaga-cer', p: '¿Cuántos grados día sobre 3 °C se necesitan para la segunda generación de pulgones en cereales?', o: ['Cerca de 170', '30', '1.000', '500'], r: 0, e: 'Es la regla que la app usa como alerta en los lotes de cereal.', f: 'pulgones-cereales' },
    { cat: 'plaga-cer', p: '¿Qué siembras de cereal tienen más riesgo de BYDV?', o: ['Las tempranas', 'Las tardías', 'Da igual', 'Solo las de riego'], r: 0, e: 'Las siembras tardías rara vez necesitan tratamiento contra pulgones.', f: 'pulgones-cereales' },
    { cat: 'enf-cer', p: 'En septoria, ¿de qué depende más la resistencia a los azoles?', o: ['Del número de aplicaciones', 'Solo de la dosis', 'Del color del producto', 'De la hora del día'], r: 0, e: 'Por eso es preferible hacer pocas aplicaciones a dosis efectiva.', f: 'septoria' },
    { cat: 'enf-cer', p: '¿Cuántas aplicaciones con SDHI se permiten por temporada en cereales según FRAG?', o: ['2', '5', 'Sin límite', '1 cada semana'], r: 0, e: 'Siempre en mezcla equilibrada con otro modo de acción.', f: 'septoria' },
    { cat: 'enf-cer', p: '¿Por qué no se debe depender de las estrobilurinas (QoI) en ramularia?', o: ['Casi 100 % de la población es resistente (G143A)', 'Porque son herbicidas', 'Porque son muy baratas', 'Porque no se mezclan'], r: 0, e: 'Aun así se usan en mezcla para otros patógenos de la cebada.', f: 'ramularia' },
    { cat: 'enf-cer', p: '¿Hasta qué estado se recomienda aplicar contra mancha ocular?', o: ['Hasta Z32', 'Hasta antesis', 'En grano lechoso', 'Después de cosecha'], r: 0, e: 'Los tratamientos tempranos son los eficaces.', f: 'mancha-ocular' },
    { cat: 'enf-cer', p: 'El oídio del trigo, ¿ataca a la cebada?', o: ['No, cada raza es específica de su cereal', 'Sí, a todos los cereales', 'Solo a la avena', 'Solo en verano'], r: 0, e: 'Sí hay contagio entre trigo de invierno y de primavera.', f: 'oidio' },
    { cat: 'malezas', p: '¿Cuál es el primer período crítico de competencia de malezas en papa según el manual INIA?', o: ['Los primeros 25 días', 'Después de floración', 'En la cosecha', 'Antes de la preparación de suelo'], r: 0, e: 'El segundo, previo a floración, es el más importante.', f: 'malezas-papa' },
    { cat: 'malezas', p: '¿Qué dosis de Sencor 480 SC indica el manual para papas del sur?', o: ['1,1 a 1,4 L/ha', '5 L/ha', '0,1 L/ha', '10 kg/ha'], r: 0, e: 'Desde que se insinúan las melgas hasta que la planta tenga 10 cm. Verifica siempre la etiqueta vigente.', f: 'malezas-papa' },
    { cat: 'malezas', p: '¿Cuál es la situación de mayor riesgo para la resistencia a glifosato según WRAG?', o: ['Repetir la aplicación sobre plantas que sobrevivieron', 'Aplicar a malezas chicas', 'Usar la dosis correcta', 'Combinar con labranza'], r: 0, e: 'Los casos del Reino Unido vienen de cero labranza y malezas grandes no controladas a tiempo.', f: 'barbecho' },
    { cat: 'malezas', p: '¿A qué grupo HRAC pertenece la metribuzina?', o: ['5 (C1), fotosistema II', '9 (G), EPSPS', '1 (A), ACCase', '2 (B), ALS'], r: 0, e: 'El linurón también es del grupo 5 (C2).', f: 'grupos-hrac' },
    { cat: 'manejo', p: '¿Cuál es el estado fisiológico ideal del tubérculo para plantar?', o: ['Brotación múltiple', 'Dormancia', 'Dominancia apical', 'Senectud'], r: 0, e: 'Da plantas con varios tallos vigorosos.', f: 'semilla' },
    { cat: 'manejo', p: '¿Cuántos tallos principales por hectárea recomienda el manual para producir semilla?', o: ['200.000 a 300.000', '20.000 a 40.000', '1 millón', '80.000'], r: 0, e: 'Para consumo fresco, 140.000 a 200.000; para más de 65 mm, 80.000 a 140.000.', f: 'densidad' },
    { cat: 'manejo', p: '¿Qué temperatura mínima de suelo necesita la papa para brotar?', o: ['9 °C', '2 °C', '20 °C', '30 °C'], r: 0, e: 'Por eso se borra el camellón: la semilla queda con 4-5 cm de tierra y más tibia.', f: 'plantacion-aporca' },
    { cat: 'manejo', p: '¿Cuánta agua necesita un cultivo de papa de 120 a 150 días según FAO?', o: ['500 a 700 mm', '100 mm', '2.000 mm', '50 mm'], r: 0, e: 'El déficit más dañino es durante el desarrollo del tubérculo.', f: 'agua' },
    { cat: 'manejo', p: '¿Por qué no se guarda la papa de consumo bajo 6 °C?', o: ['Se endulza y la fritura sale oscura', 'Se pudre al tiro', 'Brota más', 'Pierde color de piel'], r: 0, e: 'Para industria se recomienda hasta 10 °C.', f: 'cosecha-guarda' },
    { cat: 'manejo', p: 'En el método de grados día de INIFAP, ¿cuáles son las temperaturas mínima y máxima para papa?', o: ['2 °C y 29 °C', '7 °C y 21 °C', '0 °C y 40 °C', '10 °C y 25 °C'], r: 0, e: 'Sobre 29 °C se suma solo 27 GD por hora-día; bajo 2 °C no se suma.', f: 'grados-dia' },
    { cat: 'manejo', p: '¿Cuánto del efecto total de la fertilización corresponde al fósforo en suelos del sur?', o: ['50 a 70 %', '5 %', '100 %', '20 %'], r: 0, e: 'Los trumaos fijan fósforo; hay que localizarlo bajo y al lado de la semilla.', f: 'fertilizacion' },
    { cat: 'aplic', p: '¿Qué tipo de boquilla se usa principalmente para fungicidas e insecticidas?', o: ['Cono hueco', 'Inundación (TK)', 'Abanico uniforme en banda', 'Cono lleno grueso'], r: 0, e: 'Gota fina y muy buena cobertura, pero con más deriva.', f: 'boquillas' },
    { cat: 'aplic', p: '¿Cuándo hay que reemplazar una boquilla según el manual?', o: ['Si su caudal se desvía más de 10 % del promedio', 'Solo si se rompe', 'Cada 10 años', 'Nunca'], r: 0, e: 'Se miden todas con agua limpia y a la presión del fabricante.', f: 'boquillas' },
    { cat: 'aplic', p: 'Con 0,6 L/min, caminando a 60 m/min con 1 m de faja, ¿cuántos L/ha aplica la bomba de espalda?', o: ['100 L/ha', '600 L/ha', '10 L/ha', '36 L/ha'], r: 0, e: '0,6 ÷ (60 × 1) × 10.000 = 100 L/ha.', f: 'calibracion' },
    { cat: 'aplic', p: 'Con una dosis de 2,5 L/ha, un estanque de 20 L y 100 L/ha de mojamiento, ¿cuánto producto va al estanque?', o: ['0,5 L', '2,5 L', '5 L', '0,05 L'], r: 0, e: '2,5 × 20 ÷ 100 = 0,5 L, más 19,5 L de agua.', f: 'calibracion' },
    { cat: 'aplic', p: '¿Cuántas gotas/cm² se recomiendan para fungicidas?', o: ['50 a 70', '5 a 10', '20 a 30', '200'], r: 0, e: 'Para insecticidas y herbicidas de preemergencia, 20-30.', f: 'bases-aplicacion' },
    { cat: 'aplic', p: '¿Qué rango de viento recomienda el manual INIA para aplicar con barra sin cortina de aire?', o: ['4 a 6 km/h', '25 a 35 km/h', '0 km/h', '15 a 20 km/h'], r: 0, e: 'Con barra convencional hay que detenerse cerca de 15 km/h; con cortina de aire, hasta 35.', f: 'deriva' },
    { cat: 'aplic', p: '¿Cuál es el primer paso correcto al preparar la mezcla?', o: ['Llenar el estanque hasta la mitad con agua limpia', 'Echar todo el producto al estanque vacío', 'Llenar todo y después echar el producto', 'Agregar bencina'], r: 0, e: 'Después se agrega el producto, se enjuaga la medida, se agita y se completa.', f: 'mezcla' },
    { cat: 'resist', p: '¿Qué es un fungicida translaminar?', o: ['Pasa de una cara de la hoja a la otra', 'Se mueve por toda la planta hacia abajo', 'Solo actúa donde cae', 'Es un herbicida'], r: 0, e: 'Ejemplos: cymoxanil y dimetomorf.', f: 'glosario' },
    { cat: 'resist', p: 'Para rotar fungicidas, ¿qué hay que cambiar?', o: ['El número de grupo FRAC', 'La marca comercial', 'El color del envase', 'El proveedor'], r: 0, e: 'Dos marcas con el mismo grupo son el mismo modo de acción.', f: 'grupos-frac' }
  ];


  // ===== FUNDAMENTOS: el porqué de cada regla del modelo =====
  // Cada línea: [texto, fuente]
  const FUND = {
    tizon: [
      ['Phytophthora infestans necesita humedad muy alta (agua libre u HR sobre 90 %) para formar esporangios y para que las zoosporas germinen. Con temperaturas templadas completa un ciclo en pocos días, y por eso las epidemias explotan.', 'fragTizon'],
      ['Valores de severidad de Wallin: cada día suma de 0 a 4 según cuántas horas pasó con HR ≥ 90 % y la temperatura media de esas horas. Más horas húmedas y más templadas significan más ciclos de infección posibles.', 'general'],
      ['Blitecast cruza la severidad de la última semana con los días de lluvia favorable para fijar el riesgo y el intervalo. El programa parte al acumular 18 valores desde la emergencia.', 'general'],
      ['El período Hutton (antes Smith) es el aviso de riesgo que usa el Reino Unido: dos días seguidos con mínima de 10 °C o más y 6 horas o más con HR ≥ 90 %.', 'fragTizon'],
      ['Los fungicidas contra tizón son protectores: hay que aplicarlos antes de la infección y no perseguir la epidemia. Por eso el modelo mira el pronóstico y cuántos días le quedan a la última aplicación.', 'fragTizon'],
      ['Con riesgo alto se acorta el intervalo, porque el follaje nuevo crece sin protección y la lluvia lava los productos de contacto. INIFAP indica productos de contacto cada 3 a 7 días según el clima.', 'inifap'],
      ['En variedades resistentes el modelo baja un nivel, porque toleran más presión. Ojo: cepas nuevas como la 13_A2 han vencido la resistencia de algunas variedades.', 'fragTizon']
    ],
    alternaria: [
      ['Alternaria ataca follaje viejo o estresado; las hojas jóvenes resisten. Por eso el riesgo se mide por la edad fisiológica del cultivo y no por el calendario. INIFAP lo ubica en maduración y senescencia.', 'inifap'],
      ['Los P-días (Sands, 1979) miden la edad fisiológica de la papa: el desarrollo es máximo a 21 °C y nulo bajo 7 °C y sobre 30 °C. A los 300 P-días desde la emergencia parte el período susceptible.', 'general'],
      ['El índice FAST (Madden, 1978) suma severidad según las horas de hoja mojada y la temperatura de esas horas. Alternaria necesita ciclos de humedad para esporular e infectar.', 'general']
    ],
    botritis: [
      ['Botrytis germina con agua libre o HR muy alta y prefiere 15 a 20 °C. Entra por flores, tejido senescente y heridas. Con el follaje cerrado la humedad dura más horas.', 'general'],
      ['Por eso, en invernadero, ventilar para bajar las horas húmedas es la primera medida.', 'general'],
      ['Botrytis es un ejemplo clásico de hongo que desarrolla resistencia: rotar grupos.', 'fragGral']
    ],
    pulgones: [
      ['Los primeros pulgones colonizan pocas plantas. Su segunda generación se mueve a las plantas vecinas y dispersa el virus BYDV. Controlar antes de esa dispersión es lo clave.', 'irag2'],
      ['El desarrollo del pulgón depende de la temperatura: se suma la media diaria sobre 3 °C y, cerca de los 170 grados día, se forma la siguiente generación.', 'irag2'],
      ['Si hay que aplicar piretroide, va a dosis completa: el pulgón de la espiga tiene resistencia moderada (kdr) y subdosificar selecciona a los resistentes.', 'irag2'],
      ['No mezclar el insecticida con el herbicida si el momento no es el de los pulgones: el control falla y sube el riesgo de virus.', 'irag2']
    ],
    proteccion: [
      ['Un producto de contacto queda sobre la hoja: la lluvia lo lava y no protege las hojas que nacen después. Por eso dura menos días y tiene un tope de lluvia.', 'inifap'],
      ['Los translaminares y sistémicos entran a la hoja y, una vez absorbidos, resisten la lluvia. El sistémico además protege los brotes nuevos (INIFAP: 10 a 15 días de residualidad).', 'inifap'],
      ['Los días y los milímetros que trae la app son referenciales: ajústalos en Ajustes según la etiqueta de cada producto.', 'general']
    ],
    rotacion: [
      ['Cada aplicación de un mismo modo de acción mata a los individuos sensibles y deja a los resistentes; si se repite el grupo, se multiplican. Por eso se alterna el número de grupo, no la marca.', 'fragGral'],
      ['Contra tizón, FRAG recomienda alternancia estricta (cambiar de grupo en cada aplicación) e incluir multisitios, que tienen bajo riesgo y protegen a sus socios.', 'fragTizon'],
      ['Con insecticidas pasa lo mismo: alternar el grupo IRAC y nunca repetir el mismo grupo si una aplicación bien hecha falló.', 'irag1']
    ],
    balance: [
      ['ET₀ es lo que evaporaría un pasto de referencia con el clima del día. El cultivo consume ET₀ × Kc.', 'general'],
      ['El Kc es bajo al inicio (mucho suelo descubierto), llega a 1,15 con el follaje cerrado y baja en la senescencia (FAO-56).', 'general'],
      ['Si la lluvia no cubre el consumo, el suelo se seca. En papa, el déficit durante el desarrollo del tubérculo deforma, parte o ahueca los tubérculos. Un cultivo de 120 a 150 días necesita 500 a 700 mm.', 'fao'],
      ['Es un balance simple: no sabe cuánta agua tenía el suelo al empezar ni cuánta lluvia escurre. Úsalo para ver la tendencia.', 'general']
    ],
    gd: [
      ['Las plantas se desarrollan según el calor acumulado y no según los días: un ciclo frío atrasa las etapas y uno cálido las adelanta.', 'inifap'],
      ['Bajo la temperatura base no hay desarrollo. Sobre el tope, el calor extra no acelera: la papa se estresa sobre 29 °C.', 'inifap'],
      ['La app lo calcula por hora (método INIFAP): en cada hora suma la temperatura menos la base, con el tope como límite, y promedia el día.', 'inifap']
    ],
    proyeccion: [
      ['La tasa de llenado es cuánto subió el rendimiento (t/ha) por cada grado día entre dos muestreos. Se usan grados día y no días para que un período frío no distorsione la proyección.', 'inifap'],
      ['Hacia la cosecha se supone que el llenado se frena de a poco hasta detenerse en la madurez. Con más muestreos la tasa es más confiable.', 'general'],
      ['La densidad de tallos fija el tamaño: más tallos dan más tubérculos, pero más chicos (manual INIA).', 'manual']
    ],
    ventana: {
      viento: ['El viento arrastra las gotas finas (menos de 200 micrones) fuera del objetivo: se pierde producto, baja la dosis que llega y se contamina lo vecino. El manual INIA recomienda 4-6 km/h con barra sin cortina de aire y detenerse cerca de los 15 km/h; con cortina de aire, hasta 35 km/h.', 'manual'],
      lluvia: ['Si llueve antes de que el producto se seque o se absorba, se lava. Los herbicidas de contacto y de postemergencia no se aplican con lluvia inminente.', 'manual'],
      tempAlta: ['Con calor y aire seco las gotas se evaporan antes de llegar y aumenta la deriva. El manual recomienda aplicar entre 7 y 30 °C y con HR de 50 a 90 %.', 'manual'],
      tempBaja: ['Con frío las plantas absorben y mueven menos los productos sistémicos, y hay riesgo de rocío o helada.', 'general'],
      horario: ['La app busca ventanas solo dentro del horario de trabajo que fijaste en Ajustes.', 'general'],
      hr: ['La app no revisa la humedad relativa. El manual recomienda aplicar con HR entre 50 y 90 %: con aire muy seco la gota se evapora.', 'manual']
    }
  };

  // ===== Qué hacer en cada etapa, y por qué =====
  // re: expresión que identifica la etapa por su nombre. Cada ítem: [qué hacer, por qué, fuente]
  const ETAPAS_GUIA = {
    papa: [
      { re: /plant|brota/i, items: [
        ['Borrar el camellón a los 8-12 días.', 'Deja la semilla con 4-5 cm de tierra, más tibia (necesita 9 °C para brotar), así emerge más rápido; de paso elimina la primera camada de malezas.', 'manual'],
        ['Mantener el potrero libre de malezas.', 'Los primeros 25 días son el primer período crítico de competencia.', 'manual'],
        ['Revisar la emergencia y los brotes.', 'Rhizoctonia daña brotes antes de emerger, sobre todo con suelo frío o plantación profunda.', 'inifap'],
        ['Si la semilla venía con tizón, proteger desde la emergencia.', 'La semilla infectada es una de las tres señales para iniciar el programa.', 'fragTizon']
      ] },
      { re: /emerg/i, items: [
        ['No dejar el cultivo desprotegido si hay riesgo de tizón.', 'La planta es más susceptible entre la emergencia y unas 10 hojas.', 'fragTizon'],
        ['Pre-aporca con plantas de 10 a 15 cm.', 'Controla malezas, suelta el suelo y protege de heladas.', 'manual'],
        ['Monitorear pulgones; en semilleros, sacar plantas con virus.', 'Los pulgones llegan en las etapas iniciales y transmiten PVY y PLRV; los virus no tienen control químico.', 'irag5'],
        ['Si el nitrógeno es alto, parcializar.', 'Con dosis altas se reparte entre plantación, emergencia y pre-aporca.', 'manual']
      ] },
      { re: /estolon/i, items: [
        ['Aporca definitiva con plantas de 25-30 cm.', 'Más tarde daña raíces. La aporca protege a los tubérculos del verdeo, las heladas y el tizón.', 'manual'],
        ['Evitar el déficit de agua.', 'Desde la estolonización hasta el llenado, la falta de agua baja el rendimiento y la calidad.', 'fao'],
        ['Último nitrógeno a la aporca, no más del 20 % y en forma nítrica.', 'El nitrato se aprovecha rápido; el exceso tardío atrasa la madurez.', 'manual']
      ] },
      { re: /tuberiz/i, items: [
        ['Mantener la humedad del suelo pareja.', 'El déficit en esta etapa deforma tubérculos, y la sarna común es crítica en el inicio de la tuberización.', 'inifap'],
        ['Vigilar el tizón con más cuidado.', 'El follaje se cierra y la humedad dura más horas dentro del cultivo.', 'inifap']
      ] },
      { re: /flor/i, items: [
        ['Controlar las malezas antes de floración.', 'Es el segundo período crítico y el más importante, porque la planta absorbe más nutrientes.', 'manual'],
        ['Inspeccionar la pureza varietal.', 'En floración se ven mejor las diferencias entre variedades (flor, color, arquitectura).', 'manual'],
        ['Vigilar botritis y moho blanco.', 'Las flores caídas son entrada para Botrytis, y el moho blanco aparece con el cultivo cerrado.', 'inifap']
      ] },
      { re: /desarrollo de tub|llenado/i, items: [
        ['Cuidar el agua.', 'Es el período más sensible: el déficit da tubérculos deformes, partidos o con corazón hueco.', 'fao'],
        ['Hacer muestreos de rendimiento.', 'Con dos o más, la app calcula la tasa de llenado y proyecta la cosecha.', 'general'],
        ['Mantener la aporca alta y sin grietas.', 'Si el tubérculo queda expuesto, el tizón del follaje lo contamina.', 'manual']
      ] },
      { re: /desarrollados/i, items: [
        ['Vigilar el tizón temprano.', 'Alternaria aumenta con el follaje maduro.', 'inifap'],
        ['Seguir protegiendo contra el tizón, con productos que actúen en tubérculo.', 'El riesgo de tizón en tubérculo sube al final.', 'fragTizon']
      ] },
      { re: /senesc|desvare/i, items: [
        ['Proteger el follaje hasta que muera y aplicar fungicida junto al desecante.', 'Evita la infección del tubérculo y baja el inóculo para los vecinos.', 'fragTizon'],
        ['Revisar la polilla.', 'Es una plaga de la etapa final; los tubérculos descubiertos son su entrada.', 'inifap'],
        ['Malezas tardías: solo si dificultan la cosecha.', 'Después de floración no bajan el rendimiento, pero entorpecen la cosecha.', 'manual']
      ] },
      { re: /madurez|cosecha/i, items: [
        ['Eliminar el follaje y cosechar unas 2 semanas después.', 'La piel se afirma y se dañan menos los tubérculos. Dejarlos mucho tiempo aumenta la costra negra.', 'fao'],
        ['Cosechar con la pulpa entre 8 y 20 °C y evitar golpes.', 'Las heridas abren la entrada a la pudrición seca y a la blanda.', 'pudSeca'],
        ['Curar a 15-18 °C y 95 % de HR durante 5 a 20 días antes de guardar.', 'Las heridas cicatrizan y bajan las pudriciones de bodega.', 'fao']
      ] }
    ],
    cereal: [
      { re: /siembra/i, items: [
        ['Controlar gramíneas y cereales guachos antes de sembrar.', 'Son el "puente verde" por donde los pulgones pasan al cultivo nuevo.', 'irag2'],
        ['Considerar la fecha de siembra.', 'Las siembras tempranas tienen más riesgo de BYDV.', 'irag2']
      ] },
      { re: /emerg|hojas/i, items: [
        ['Monitorear pulgones; desde aquí parte el conteo de 170 GD.', 'Hay que controlarlos antes de que la segunda generación disperse el virus.', 'irag2']
      ] },
      { re: /macolla/i, items: [
        ['Control de malezas, rotando el grupo HRAC.', 'Las gramíneas resistentes se seleccionan repitiendo el mismo modo de acción.', 'malezas']
      ] },
      { re: /encañ/i, items: [
        ['Si hay riesgo de mancha ocular, aplicar ahora (hasta Z32).', 'Los tratamientos tempranos son los eficaces.', 'fragCer']
      ] },
      { re: /bandera/i, items: [
        ['Proteger la hoja bandera de septoria y royas.', 'Es la hoja que más aporta al llenado del grano.', 'general'],
        ['En cebada, proteger contra ramularia en la etapa de bota.', 'Está sin síntomas y daña después de floración.', 'fragCer']
      ] },
      { re: /espig|panoj|antesis/i, items: [
        ['Si hay riesgo de fusariosis por Microdochium, usar azoles eficaces y no estrobilurinas.', 'Hay resistencia G143A en la espiga.', 'fragCer'],
        ['Pulgones de verano: flonicamid o piretroide a dosis completa.', 'Flonicamid daña menos a los enemigos naturales.', 'irag2']
      ] },
      { re: /grano/i, items: [
        ['Muestrear espigas/m², granos por espiga y peso de mil granos.', 'Con eso la app estima el rendimiento.', 'general']
      ] },
      { re: /madurez/i, items: [
        ['Limpiar la cosechadora entre potreros.', 'Evita llevar semilla de malezas resistentes a otros potreros.', 'wrag']
      ] }
    ]
  };

  return { FUENTES, CATS, SINTOMAS, FICHAS, INGREDIENTES, PRODUCTOS_EJEMPLO, PREGUNTAS, FUND, ETAPAS_GUIA };
})();
if (typeof module !== 'undefined') module.exports = G;

// ================= PROGRAMAS DE REFERENCIA (semilleros de papa, sur de Chile) =================
(() => {
  G.FUENTES.programas = 'Programas de semilleros de papa del sur de Chile, temporadas 2021-22 a 2024-25 (fitosanitario, insecticidas, malezas y fertilización), entregados por Carlos.';
  G.FUENTES.bodegaLP = 'Listado de productos fitosanitarios en bodega para papa, INIA La Pampa (planilla QUIMICOS_PAPA, llegada 18-11-2026, entregada por Carlos).';
  // Stock que llegó a bodega (planilla QUIMICOS_PAPA). [categoría, producto, ingrediente, empresa, alternativa, empresa alt., cantidad, unidad, grupo, movilidad]
  G.STOCK_LP = { fecha: '2026-11-18', items: [
    ['insecticida', 'Excelto', 'Tiametoxam', 'Syngenta', '', '', 40, 'L', '4A', 'sistemico'],
    ['insecticida', 'Azyra', 'Ciantraniliprol', 'FMC', '', '', 25, 'L', '28', 'sistemico'],
    ['insecticida', 'Engeo', 'Tiametoxam + lambda-cihalotrina', 'Syngenta', 'Órbita SC', 'Anasac', 5, 'L', '4A + 3A', 'sistemico'],
    ['insecticida', 'Chess', 'Pimetrozina', 'Syngenta', '', '', 12, 'kg', '9B', 'sistemico'],
    ['insecticida', 'Punto', 'Imidacloprid', 'Anasac', '', '', 2, 'kg', '4A', 'sistemico'],
    ['insecticida', 'Turbine', 'Flonicamida', 'Syngenta', '', '', 8, 'kg', '29', 'sistemico'],
    ['insecticida', 'Hurricane', 'Acetamiprid', 'Anasac', '', '', 3, 'kg', '4A', 'sistemico'],
    ['insecticida', 'Gladiador', 'Acetamiprid + lambda-cihalotrina', 'Anasac', '', '', 7, 'kg', '4A + 3A', 'sistemico'],
    ['fungicida', 'Moxan MZ', 'Mancozeb + cimoxanilo', 'Anasac', '', '', 50, 'kg', 'M3 + 27', 'translaminar'],
    ['fungicida', 'Bravo', 'Clorotalonil', 'Syngenta', '', '', 250, 'L', 'M5', 'contacto'],
    ['fungicida', 'Revus Top', 'Mandipropamid + difenoconazol', 'Syngenta', '', '', 40, 'L', '40 + 3', 'translaminar'],
    ['fungicida', 'Infinito', 'Propamocarb + fluopicolide', 'Bayer', '', '', 125, 'L', '28 + 43', 'sistemico'],
    ['fungicida', 'Mancozeb', 'Mancozeb', 'Genérico', '', '', 125, 'kg', 'M3', 'contacto'],
    ['fungicida', 'Forum', 'Dimetomorfo', 'BASF', '', '', 3, 'L', '40', 'translaminar'],
    ['fungicida', 'Emesto Fusion', 'Fluoxastrobina + penflufen', 'Bayer', '', '', 50, 'L', '11 + 7', 'sistemico'],
    ['fungicida', 'Priori', 'Azoxistrobina', 'Syngenta', 'Impulso 25 SC', 'Anasac', 50, 'L', '11', 'translaminar'],
    ['herbicida', 'Sencor', 'Metribuzina', 'Bayer', 'Bectra 48 SC', 'Anasac', 32, 'L', '5 (C1)', 'sistemico'],
    ['herbicida', 'Herbadox 45 CS', 'Pendimetalina', 'BASF', 'Spectro 33 EC', 'Anasac', 75, 'L', '3 (K1)', 'sistemico'],
    ['herbicida', 'Centurion', 'Cletodima', 'UPL (ex Arysta LifeScience)', 'Aquiles 24 EC', 'Anasac', 25, 'L', '1 (A)', 'sistemico'],
    ['fungicida', 'Fosfito de potasio', 'Fosfito de potasio', 'Varios proveedores', '', '', 150, 'L', 'P07', 'sistemico']
  ] };
  G.FUENTES.calendarioLP = 'Calendario de aplicaciones recomendado para semilleros de La Pampa (entregado por Carlos).';
  G.CATS.programas = 'Programas de referencia (sur de Chile)';

  // Producto comercial → ingrediente activo, grupo y clase. v = 'archivo' (lo dice el programa), 'conocido' o 'verificar'
  const PROD_IA = {
    'Vibrance Gold': { ia: 'sedaxane + fludioxonil', g: '7 + 12', c: 'fungicida', m: 'sistemico', v: 'verificar' },
    'Emesto Silver': { ia: 'penflufen + protioconazol', g: '7 + 3', c: 'fungicida', m: 'sistemico', v: 'conocido' },
    'Emesto Fusion': { ia: 'fluoxastrobina + penflufen', g: '11 + 7', c: 'fungicida', m: 'sistemico', v: 'bodega' },
    'Azoxistrobina': { ia: 'azoxistrobina', g: '11', c: 'fungicida', m: 'translaminar', v: 'archivo' },
    'Reflect Xtra': { ia: 'isopyrazam + ciproconazol', g: '7 + 3', c: 'fungicida', m: 'sistemico', v: 'verificar' },
    'Elatus': { ia: 'benzovindiflupyr (+ azoxistrobina)', g: '7 (+ 11)', c: 'fungicida', m: 'sistemico', v: 'verificar' },
    'Proxanil': { ia: 'propamocarb + cymoxanil', g: '28 + 27', c: 'fungicida', m: 'sistemico', v: 'conocido' },
    'Fosfito de potasio': { ia: 'fosfito de potasio', g: 'P07', c: 'fungicida', m: 'sistemico', v: 'archivo' },
    'Phostrol': { ia: 'fosfito', g: 'P07', c: 'fungicida', m: 'sistemico', v: 'archivo' },
    'Basfoliar Aktiv': { ia: 'fosfito de potasio', g: 'P07', c: 'fungicida', m: 'sistemico', v: 'archivo' },
    'Fitoplus K': { ia: 'fosfito de potasio', g: 'P07', c: 'fungicida', m: 'sistemico', v: 'archivo' },
    'Forum': { ia: 'dimetomorf', g: '40', c: 'fungicida', m: 'translaminar', v: 'conocido' },
    'Revus': { ia: 'mandipropamid', g: '40', c: 'fungicida', m: 'translaminar', v: 'conocido' },
    'Revus Top': { ia: 'mandipropamid + difenoconazol', g: '40 + 3', c: 'fungicida', m: 'translaminar', v: 'conocido' },
    'Danjiri': { ia: 'cyazofamid', g: '21', c: 'fungicida', m: 'contacto', v: 'verificar' },
    'Bravo': { ia: 'clorotalonil', g: 'M5', c: 'fungicida', m: 'contacto', v: 'conocido' },
    'Consento': { ia: 'propamocarb + fenamidona', g: '28 + 11', c: 'fungicida', m: 'sistemico', v: 'conocido' },
    'Infinito': { ia: 'fluopicolide + propamocarb', g: '43 + 28', c: 'fungicida', m: 'sistemico', v: 'conocido' },
    'Ecoswing': { ia: 'extracto vegetal (Swinglea glutinosa)', g: 'BM', c: 'fungicida', m: 'contacto', v: 'verificar' },
    'Orvego': { ia: 'ametoctradin + dimetomorf', g: '45 + 40', c: 'fungicida', m: 'translaminar', v: 'conocido' },
    'Zampro': { ia: 'ametoctradin + dimetomorf', g: '45 + 40', c: 'fungicida', m: 'translaminar', v: 'conocido' },
    'Bellis': { ia: 'boscalid + piraclostrobina', g: '7 + 11', c: 'fungicida', m: 'sistemico', v: 'conocido' },
    'StrobyMix': { ia: 'estrobilurina en mezcla', g: '11 + ?', c: 'fungicida', m: 'translaminar', v: 'verificar' },
    'Moxan': { ia: 'cymoxanil + mancozeb', g: '27 + M3', c: 'fungicida', m: 'translaminar', v: 'verificar' },
    'Mancozeb': { ia: 'mancozeb', g: 'M3', c: 'fungicida', m: 'contacto', v: 'archivo' },
    'Glucob': { ia: 'producto para pie negro (ver etiqueta)', g: '?', c: 'otro', m: 'contacto', v: 'verificar' },
    'Actara 25 WG': { ia: 'tiametoxam', g: '4A', c: 'insecticida', m: 'sistemico', v: 'archivo' },
    'Curaze': { ia: 'imidacloprid', g: '4A', c: 'insecticida', m: 'sistemico', v: 'archivo' },
    'Clorpirifos 48 % CE': { ia: 'clorpirifos', g: '1B', c: 'insecticida', m: 'contacto', v: 'archivo' },
    'Connect': { ia: 'imidacloprid + beta-ciflutrina', g: '4A + 3A', c: 'insecticida', m: 'sistemico', v: 'conocido' },
    'Closer': { ia: 'sulfoxaflor (Isoclast)', g: '4C', c: 'insecticida', m: 'sistemico', v: 'archivo' },
    'Movento Smart': { ia: 'espirotetramat + tiacloprid', g: '23 + 4A', c: 'insecticida', m: 'sistemico', v: 'archivo' },
    'Bull': { ia: 'piretroide (ver etiqueta)', g: '3A', c: 'insecticida', m: 'contacto', v: 'verificar' },
    'Hallmark': { ia: 'esfenvalerato', g: '3A', c: 'insecticida', m: 'contacto', v: 'archivo' },
    'Chess': { ia: 'pimetrozina', g: '9B', c: 'insecticida', m: 'sistemico', v: 'archivo' },
    'Azyra': { ia: 'ciantraniliprol', g: '28', c: 'insecticida', m: 'sistemico', v: 'archivo' },
    'Sivanto Prime': { ia: 'flupiradifurona', g: '4D', c: 'insecticida', m: 'sistemico', v: 'conocido' },
    'Engeo': { ia: 'tiametoxam + lambda-cihalotrina', g: '4A + 3A', c: 'insecticida', m: 'sistemico', v: 'archivo' },
    'Karate Zeon': { ia: 'lambda-cihalotrina', g: '3A', c: 'insecticida', m: 'contacto', v: 'archivo' },
    'Versys': { ia: 'afidopiropeno', g: '9D', c: 'insecticida', m: 'sistemico', v: 'archivo' },
    'Turbine': { ia: 'flonicamid', g: '29', c: 'insecticida', m: 'sistemico', v: 'archivo' },
    'Punto': { ia: 'imidacloprid', g: '4A', c: 'insecticida', m: 'sistemico', v: 'bodega' },
    'ELF 22 (Pure Spray)': { ia: 'aceite mineral parafínico', g: '—', c: 'otro', m: 'contacto', v: 'archivo' },
    'Paraquat': { ia: 'paraquat', g: '22 (D)', c: 'herbicida', m: 'contacto', v: 'archivo' },
    'Glifosato': { ia: 'glifosato', g: '9 (G)', c: 'herbicida', m: 'sistemico', v: 'archivo' },
    'Metribuzina (Sencor, Metriphar)': { ia: 'metribuzina', g: '5 (C1)', c: 'herbicida', m: 'sistemico', v: 'archivo' },
    'Herbadox': { ia: 'pendimetalina', g: '3 (K1)', c: 'herbicida', m: 'sistemico', v: 'archivo' },
    'Reglone / Diquat': { ia: 'diquat', g: '22 (D)', c: 'herbicida', m: 'contacto', v: 'conocido' },
    'Affinity': { ia: 'carfentrazona', g: '14 (E)', c: 'herbicida', m: 'contacto', v: 'verificar' }
  };

  // Programa fitosanitario de semilleros: bloques por días desde plantación (DDP)
  // fila: [producto(s), objetivo, dosis]
  const FITO = [
    { ddp: 0, etapa: 'Plantación', filas: [['Vibrance Gold o Emesto Silver', 'Desinfección de semilla', '0,8 L/t'], ['Azoxistrobina (o Emesto Silver, Reflect Xtra)', 'Rizoctonia, al surco', '3 L/ha (azoxistrobina 1,5 L/ha)'], ['Actara 25 WG (antes clorpirifos)', 'Insectos de suelo, al surco', '0,35-0,6 kg/ha']],
      por: [['La semilla trae Rhizoctonia, Fusarium y sarna plateada. Tratarla mejora la sanidad del tubérculo, aunque no sube el rendimiento.', 'inifap'], ['Rizoctonia daña brotes y estolones antes de emerger y en las primeras semanas: el fungicida al surco protege justo esa zona.', 'inifap'], ['El gusano de alambre es plaga de la siembra. Un neonicotinoide sistémico al surco protege además a la planta joven de los primeros pulgones.', 'inifap'], ['El programa pide buen nivel de yeso agrícola para la sarna común: aporta calcio y azufre sin subir el pH, y la sarna se favorece con pH alto.', 'general']] },
    { ddp: 35, etapa: 'Emergencia (15-20 cm)', filas: [['Bioestimulantes (algas, Zn)', 'Inducción y homogeneidad de tuberización; zinc antiestrés', '2 L/ha c/u'], ['Connect + aceite ELF 22', 'Pulgones', 'según etiqueta + 3 L/ha']],
      por: [['La planta recién emergida es la más atractiva para los pulgones que llegan; en semillero cada pulgón puede traer virus.', 'irag5'], ['Los bioestimulantes y el zinc responden a un objetivo del propio programa: parejo de tuberización. No vienen de las guías.', 'programas']] },
    { ddp: 41, etapa: 'Antes del cierre de hilera', filas: [['Proxanil', 'Tizón tardío', '2,5 L/ha'], ['Fosfito de potasio (Phostrol, Basfoliar Aktiv)', 'Tizón tardío, refuerzo', '1,5 / 3 L/ha'], ['Closer', 'Pulgones', '0,15 L/ha']],
      por: [['Entre la emergencia y unas 10 hojas la planta es más susceptible al tizón, y el follaje crece rápido.', 'fragTizon'], ['Proxanil junta propamocarb (28, sistémico: protege la hoja nueva) con cymoxanil (27, translaminar y de corta persistencia: nunca solo).', 'fragTizon'], ['Los fosfitos (P07) inducen defensas, tienen bajo riesgo de resistencia y protegen al socio.', 'fragTizon']] },
    { ddp: 47, etapa: 'Antes del cierre de hilera', filas: [['Movento Smart', 'Pulgones', '0,5 L/ha'], ['Bull o Chess', 'Pulgones', '0,15 / 0,3']],
      por: [['Las aplicaciones de insecticida van intercaladas cada unos 6 días entre las de fungicida: en semillero la presión de vectores de virus es continua.', 'programas']] },
    { ddp: 53, etapa: 'Inicio del cierre de hilera', filas: [['Forum o Revus', 'Tizón tardío', '0,5 L/ha'], ['Fosfito de potasio', 'Tizón tardío, refuerzo', '1,5 / 3 L/ha'], ['Connect + ELF 22', 'Pulgones', '0,6 L/ha + aceite']],
      por: [['Cambia al grupo 40 (CAA): alterna el modo de acción respecto de la aplicación anterior (28 + 27), como pide FRAG.', 'fragTizon'], ['Los CAA son translaminares: entran a la hoja y resisten mejor el riego por aspersión y la lluvia.', 'general'], ['Al cerrarse la hilera la humedad dura más horas dentro del cultivo.', 'inifap']] },
    { ddp: 59, etapa: 'Cierre de hilera', filas: [['Azyra + ELF 22', 'Pulgones y otros insectos', '0,6 L/ha + 3 L/ha']],
      por: [['El ciantraniliprol (grupo 28) agrega otro modo de acción al programa de insecticidas.', 'irag1']] },
    { ddp: 65, etapa: 'Inicio de floración a plena flor', filas: [['Danjiri', 'Tizón tardío', '1 L/ha'], ['Bravo (clorotalonil 720)', 'Prevención de botritis y alternaria', '2,2 L/ha'], ['Sivanto Prime', 'Pulgones', '0,75 L/ha']],
      por: [['Las flores caídas son la entrada de Botrytis. El clorotalonil (M5) es multisitio: bajo riesgo y protege al socio.', 'fragGral'], ['El cyazofamid (21) es otro modo de acción para el tizón: tercer grupo distinto en tres aplicaciones.', 'fragTizon']] },
    { ddp: 71, etapa: 'Plena flor', filas: [['Movento Smart', 'Pulgones', '0,5 L/ha'], ['Bull o Hallmark', 'Pulgones', '0,15 / 0,2']], por: [] },
    { ddp: 77, etapa: 'Plena flor', filas: [['Consento o Infinito', 'Tizón tardío', '2,2 / 2 L/ha'], ['Ecoswing', 'Botritis', '0,8 L/ha'], ['Fosfito de potasio', 'Tizón tardío, refuerzo', '1,5 / 3 L/ha'], ['GreenBig (Mo + B)', 'Regulador de vigor', '1 L/ha'], ['Azyra + ELF 22', 'Insectos', '0,6 + 3 L/ha']],
      por: [['Con el follaje cerrado y en plena flor, el propamocarb (28) sistémico protege el crecimiento nuevo; Infinito suma fluopicolide (43) y Consento suma fenamidona (11).', 'fragTizon'], ['El boro participa en la floración y el molibdeno en el metabolismo del nitrógeno: el programa los usa para regular el vigor.', 'general']] },
    { ddp: 83, etapa: 'Plena flor', filas: [['Bull + ELF 22', 'Pulgones', '0,15 + 3 L/ha']], por: [] },
    { ddp: 89, etapa: 'Caída de flor a término de flor', filas: [['Consento o Revus Top', 'Tizón tardío y alternaria', '2,2 / 0,5'], ['GreenBig', 'Vigor', '1 L/ha'], ['Movento Smart + Bull', 'Pulgones', '0,5 + 0,15']],
      por: [['Revus Top suma difenoconazol (3), que actúa sobre Alternaria: su riesgo sube con el follaje maduro.', 'inifap']] },
    { ddp: 95, etapa: 'Maduración', filas: [['Orvego (ametoctradin + dimetomorf)', 'Tizón tardío, antiesporulante', '2 L/ha'], ['GreenBig', 'Vigor', '1 L/ha'], ['Bull o Turbine', 'Pulgones', '0,15 / 0,2']],
      por: [['Hay que proteger hasta que muera el follaje para que el tizón no llegue a los tubérculos y para bajar el inóculo de los vecinos.', 'fragTizon']] },
    { ddp: 103, etapa: 'Secado (desecación)', filas: [['Diquat (Reglone)', 'Eliminar follaje', '2 L/ha, en 2 a 4 aplicaciones según el vigor'], ['Affinity + Silwet (temporada 2024)', 'Control de rebrotes', '0,16 + 0,06']],
      por: [['Con suelo húmedo y dosis fraccionadas el follaje se seca de a poco, en vez de un golpe que puede dañar el tubérculo (general).', 'general'], ['FRAG recomienda aplicar un fungicida junto con el desecante y seguir hasta que el follaje esté muerto.', 'fragTizon'], ['Después de eliminar el follaje la piel se afirma, y eso baja el daño y la pudrición seca.', 'fao']] }
  ];

  const INSECT = [
    [0, 'Surco', 'Curaze o Actara', '1 L / 0,4 kg'], [30, 'Emergencia 30 %', 'Engeo', '0,2 L'], [35, '', 'Engeo', '0,2 L'], [40, 'Cierre de hilera', 'Chess', '0,3 kg'], [45, '', 'Hallmark', '0,2 L'],
    [50, 'Inicio de floración', 'Karate Zeon + Azyra', '0,2 + 0,3'], [55, '', 'Versys', '0,15 L'], [60, 'Plena floración', 'Karate Zeon + Movento Smart', '0,2 + 0,75'], [65, '', 'Turbine', '0,2 kg'],
    [70, 'Término de floración', 'Closer', '0,2 L'], [75, '', 'Karate Zeon + Movento Smart', '0,2 + 0,75'], [80, '', 'Engeo', '0,2 L']
  ];

  const MALEZAS = [
    [15, 'Post plantación, preemergencia', 'Paraquat', '2 L/ha', 'Limpiar las malezas ya nacidas antes de que emerja la papa. Glifosato solo para secar champas de gramíneas vivas.'],
    [30, 'Después de la aporca, preemergencia', 'Metribuzina (Sencor, Metriphar)', '1,2 L/ha en 300 L de agua', 'Residual de suelo para el segundo flujo de malezas.'],
    [31, 'Después de la aporca, preemergencia', 'Metribuzina + Herbadox (pendimetalina)', '1,2 + 3 L/ha', 'Dos residuales con modos de acción distintos (5 y 3): amplía el espectro, sobre todo contra gramíneas de semilla resistentes. Buen efecto en sanguinaria, porotillo y tomatillo.'],
    [150, 'Secado', 'Desecante (Reglone)', '4 L/ha', 'Eliminar el follaje.']
  ];

  const FERT = {
    demanda: [['N', 4.5], ['P', 0.9], ['K', 5], ['Mg', 1], ['S', 1], ['Ca', 1.6], ['Zn', 0.0021], ['B', 0.0036], ['Mn', 0.018]],
    plan: [['Preplantación', 'Cal + yeso (70/30)', '1.000 kg/ha', 'Corrige la acidez y aporta Ca y S.'], ['Preplantación', 'Muriato de potasio', '200-300 kg/ha según potrero', 'Aplicado antes de plantar, el cloro no daña la semilla (la papa es sensible al cloro).'], ['Plantación', 'Mezcla 5-26-18 + 2 MgO + 1 S + 5,2 CaO + 0,1 B + 0,1 Zn', '1.600 kg/ha', 'Fósforo alto y localizado: los trumaos lo fijan.'], ['Plantación', 'Bioestimulante radical', '1 L/ha', ''], ['Aporca', 'Kieserita', '100 kg/ha', 'Magnesio y azufre.'], ['Emergencia', 'Aminoácidos', '0,5 L/ha', ''], ['Post floración', 'Potasio foliar + Mo-B', '9 + 3 L/ha', 'Llenado y vigor.']],
    totales: 'Total aproximado: 80 N, 416 P₂O₅, 468 K₂O, 58 MgO, 88 S y 149 CaO (kg/ha), más 1,6 de B y 1,6 de Zn.',
    equilibrios: [['Ca / suma de bases', '65-85 %'], ['Mg / suma de bases', '6-12 %'], ['K / suma de bases', '2-5 %'], ['K / Mg', '0,2-0,3'], ['Ca / Mg', '4-6'], ['Ca / K', '15-30']]
  };

  const CAL_LP = {
    insect: [[15, 'Azyra', '500 cc/ha', 200], [29, 'Engeo', '200 cc/ha', 300], [43, 'Chess', '200 g/ha', 400], [57, 'Punto', '60 g/ha', 400], [71, 'Chess', '250 g/ha', 400], [85, 'Azyra', '500 cc/ha', 200], [99, 'Turbine', '150 g/hL', 200]],
    aceite: [[15, 200, 1], [22, 200, 1], [29, 300, 1], [36, 350, 1.25], [43, 400, 2], [50, 400, 2], [57, 400, 2], [64, 500, 2.5], [71, 500, 2.5], [78, 500, 2.5], [85, 500, 2.5], [92, 500, 2.5], [99, 500, 2.5]],
    fungi: [[45, 'Moxan', '2 L/ha'], [52, 'Bravo (o mancozeb 2 kg/ha)', '1,5 L/ha'], [59, 'Revus Top', '0,8 kg/ha'], [66, 'Infinito', '2,5 L/ha'], [73, 'Infinito', '2,5 L/ha'], [80, 'Revus Top', '0,8 kg/ha'], [87, 'Bravo', '1,5 L/ha'], [94, 'Bravo', '1,5 L/ha']],
    // Al surco en la plantación, como se aplica en INIA La Pampa (indicado por Carlos, nov-2026)
    surco: [['Priori (azoxistrobina)', '1 L/ha', 'Rizoctonia, al surco'], ['Emesto Fusion', '2 L/ha', 'Rizoctonia, al surco'], ['Excelto (tiametoxam)', '1,6 L/ha', 'Insectos de suelo y pulgones, al surco']]
  };

  const pa = p => p.split(/ o | \+ |, |\(| \/ /).map(x => x.replace(/\)|antes|temporada 2024|y otros/g, '').trim().replace(/^o /, '')).filter(Boolean);
  const claveDe = n => { const c = Object.keys(PROD_IA).filter(k => k.toLowerCase().split(' (')[0].split(' / ').some(x => n.toLowerCase().startsWith(x.toLowerCase()))); return c.sort((a, b) => b.length - a.length)[0] || null; };
  const grupoDe = prod => { const gs = []; pa(prod).forEach(n => { const k = claveDe(n); if (k && PROD_IA[k].g !== '—' && !gs.includes(PROD_IA[k].g)) gs.push(PROD_IA[k].g); }); return gs.join(' · '); };

  const fichaFito = {
    id: 'prog-fito', cat: 'programas', t: 'Programa fitosanitario para semilleros',
    sci: 'Zona sur, riego por aspersión, alta presión de enfermedades, variedades de 90-100 días',
    res: 'Calendario por días desde plantación (DDP) que se usa en semilleros del sur. Combina fungicidas contra el tizón que alternan grupos, fosfitos de refuerzo, insecticidas cada unos 6 días contra vectores de virus, y foliares. El mismo programa aclara que los intervalos se ajustan según el clima, usando la alerta temprana de tizón de INIA (tizon.inia.cl).',
    prog: FITO,
    sec: [
      { h: 'Cómo rota los fungicidas contra tizón', p: ['La secuencia es 28 + 27 (Proxanil), luego 40 (Revus o Forum), 21 (Danjiri) con M5 (clorotalonil), 28 + 11 o 43 + 28 (Consento o Infinito), 40 + 3 (Revus Top) y 45 + 40 (Orvego).', 'Nunca repite el mismo grupo en dos aplicaciones seguidas: es la alternancia estricta que pide FRAG.', 'Usa el grupo 40 tres veces en la temporada. FRAG reporta resistencia a CAA en algunas cepas EU43_A1 de Europa; conviene vigilarlo.', 'Los fosfitos (P07) y el clorotalonil (M5) son de bajo riesgo y protegen a los fungicidas de sitio específico.'] },
      { h: 'Qué cambió entre temporadas', p: ['2021-22: clorpirifos al surco. 2023: lo reemplazó el tiametoxam (Actara).', '2024-25: agrega un producto para pie negro en variedades sensibles, suma Zampro y Bellis o StrobyMix contra botritis, incluye el control de rebrotes después del secado (Affinity) e intercala fosfito de potasio cada dos aplicaciones.', 'En 2024-25 la botritis se trata con productos del grupo 7 + 11 (Bellis), en vez del clorotalonil de 2022 y 2023.'] },
      { h: 'Programa fijo o alerta', p: ['Un calendario fijo por DDP sirve para planificar compras y faenas, pero no sabe si la semana está seca o lluviosa. La alerta de la app (y la de INIA) ajusta la frecuencia al riesgo real. Lo ideal es usar el programa como lista de productos y orden de rotación, y la alerta para decidir cuándo aplicar.'] }
    ],
    fuentes: ['programas', 'fragTizon', 'irag5', 'inifap']
  };
  const fichaInsect = {
    id: 'prog-insect', cat: 'programas', t: 'Programa de insecticidas para semilleros',
    sci: 'Cada 5 días desde la emergencia, 300 L de agua por hectárea',
    res: 'En semilla, el objetivo es impedir que los pulgones transmitan virus (PVY y PLRV), por eso la frecuencia es tan alta. El programa rota muchos grupos IRAC.',
    tablaRaw: { cab: ['DDP aprox.', 'Estado', 'Producto', 'Ingrediente', 'Grupo IRAC', 'Dosis/ha'], filas: INSECT.map(([d, e, p, dos]) => { const k = Object.keys(PROD_IA).filter(k => p.includes(k.split(' ')[0])); return [String(d), e, p, k.map(x => PROD_IA[x].ia).join(' o '), [...new Set(k.map(x => PROD_IA[x].g))].join(' · '), dos]; }) },
    sec: [
      { h: 'Por qué así', p: ['Rota 4A, 3A, 9B, 28, 9D, 23, 29 y 4C: ningún grupo va solo dos veces seguidas. Es lo que pide IRAG para retrasar la resistencia.', 'Usa mucho piretroide (3A), casi siempre mezclado con otro grupo. Ojo: en Reino Unido Myzus persicae tiene fuerte resistencia a piretroides (super-kdr), y los piretroides también matan a los enemigos naturales.', 'Flonicamid (29), pimetrozina (9B) y afidopiropeno (9D) son selectivos para pulgones y cuidan más a los benéficos.', 'El PVY lo transmiten en segundos incluso pulgones que no colonizan la papa. Ningún insecticida es lo bastante rápido para frenarlo, y por eso se suma aceite mineral.'] },
      { h: 'Aceite mineral', p: ['El aceite mineral en la hoja interfiere con la transmisión no persistente del PVY (general). Protege solo la hoja que cubre, así que tiene que repetirse seguido a medida que crece el follaje.', 'El calendario de La Pampa advierte que la dosis en uso era 4 veces la de etiqueta, lo que tapa los estomas y causa fitotoxicidad. Recomienda pasar de cada 7 a cada 5 días con la dosis de etiqueta.'] }
    ],
    fuentes: ['programas', 'calendarioLP', 'irag5', 'irag1', 'general']
  };
  const fichaMalezas = {
    id: 'prog-malezas', cat: 'programas', t: 'Programa de control de malezas en papa',
    res: 'Tres momentos: limpiar antes de la emergencia, dejar residuales después de la aporca y desecar al final.',
    tablaRaw: { cab: ['DDP', 'Momento', 'Producto', 'Grupo HRAC', 'Dosis', 'Por qué'], filas: MALEZAS.map(([d, m, p, dos, por]) => [String(d), m, p, p.includes('Herbadox') ? '5 + 3' : p.includes('Metribuzina') ? '5 (C1)' : p.includes('Paraquat') ? '22 (D)' : '22 (D)', dos, por]) },
    sec: [{ h: 'Relación con el manual INIA', p: ['El primer período crítico son los primeros 25 días: por eso se limpia antes de la emergencia.', 'La metribuzina después de la aporca coincide con el manual (pre-emergencia después de la aporca).', 'Mezclar dos residuales de grupos distintos amplía el espectro y baja el riesgo de resistencia, que con mucha metribuzina sube en quinguilla y pasto de invierno (AHDB).'] }],
    fuentes: ['programas', 'manual', 'malezas']
  };
  const fichaFert = {
    id: 'prog-fert', cat: 'programas', t: 'Programa de fertilización de semillero',
    sci: 'Rendimiento objetivo de 40 t/ha, riego, ciclo de 90 días',
    res: 'Calcula la necesidad de cada nutriente multiplicando lo que extrae una tonelada de papa por el rendimiento esperado, y luego descuenta lo que entrega el suelo según el análisis.',
    tablaRaw: { cab: ['Nutriente', 'Extracción (kg por t)', 'Para 40 t/ha (kg/ha)'], filas: FERT.demanda.map(([n, k]) => [n, String(k).replace('.', ','), (Math.round(k * 40 * 100) / 100).toString().replace('.', ',')]) },
    sec: [
      { h: 'Plan de aplicación', p: FERT.plan.map(([m, p, d, por]) => `${m}: ${p}, ${d}.${por ? ' ' + por : ''}`).concat([FERT.totales]) },
      { h: 'Por qué solo 80 kg de nitrógeno', p: ['La demanda de N para 40 t es de 180 kg/ha, pero los suelos del programa tienen entre 13 y 22 % de materia orgánica y mucho N disponible. Al descontar el aporte del suelo, la dosis baja.', 'Es lo mismo que muestra el manual INIA: en trumaos con buena materia orgánica la dosis de N es menor que en suelos rojos arcillosos.'] },
      { h: 'Por qué tanto fósforo', p: ['La demanda directa de P es baja (36 kg), pero se aplican 416 kg de P₂O₅ porque los trumaos fijan el fósforo y la papa explora poco el suelo. El manual INIA atribuye al fósforo entre 50 y 70 % del efecto de la fertilización en el sur.'] },
      { h: 'Equilibrio de bases', p: ['El programa revisa que las bases estén equilibradas: ' + FERT.equilibrios.map(([a, b]) => `${a} ${b}`).join('; ') + '.', 'Un exceso de un catión frena la absorción de otro (por ejemplo, el potasio frena la del calcio y la del magnesio). La calculadora "Equilibrio de bases" lo revisa con tu análisis.'] }
    ],
    calc: 'bases',
    fuentes: ['programas', 'manual']
  };
  const fichaCal = {
    id: 'prog-lapampa', cat: 'programas', t: 'Calendario recomendado para semilleros de La Pampa',
    res: 'Calendario por categoría: insecticidas cada 14 días, aceite mineral cada 7 días (y una recomendación de pasar a cada 5), fungicidas cada 7 días desde los 45 DDP, y tratamiento al surco.',
    tablaRaw: { cab: ['DDP', 'Fungicida', 'Grupo FRAC', 'Dosis'], filas: CAL_LP.fungi.map(([d, p, dos]) => [String(d), p, grupoDe(p), dos]) },
    sec: [
      { h: 'Insecticidas (cada 14 días)', p: CAL_LP.insect.map(([d, p, dos, ag]) => `${d} DDP: ${p} (${(grupoDe(p) || '?').replace('?', 'grupo por verificar')}), ${dos}, ${ag} L de agua/ha.`) },
      { h: 'Aceite mineral', p: [`De 15 a 99 DDP, cada 7 días, subiendo el agua de 200 a 500 L/ha y el aceite de 1 a 2,5 L/ha a medida que crece el follaje.`, 'Notas del calendario: pasar a cada 5 días, porque la dosis en uso era 4 veces la de etiqueta y tapa los estomas, con alto riesgo de fitotoxicidad.'] },
      { h: 'Al surco', p: CAL_LP.surco.map(([p, d]) => `${p}: ${d}.`).concat(['Así se aplica en INIA La Pampa desde la temporada 2026-2027: los tres productos juntos al surco, en la plantación.']) },
      { h: 'Reglas del calendario', p: ['Si hay tizón tardío: Forum + Infinito, dos veces seguidas cada 5 días.', 'Si hay tizón de flor asociado a Botrytis: sumar Bravo o mancozeb al fungicida.'] },
      { h: 'Análisis técnico', p: ['Infinito va dos veces seguidas (66 y 73 DDP): repite los grupos 43 + 28. FRAG pide alternancia estricta, así que conviene intercalar otro grupo entre ambas, por ejemplo 21 (cyazofamid) o 45 + 40.', 'Ante un brote, Forum + Infinito junta tres modos de acción (40, 43 y 28), pero FRAG advierte que no conviene "perseguir" la epidemia con aplicaciones erradicantes: lo correcto es proteger antes, guiado por la alerta.', 'Al final se repite Bravo (M5): como multisitio, repetirlo no genera resistencia, pero solo protege. Si la alerta marca riesgo alto en esa etapa, conviene agregar un grupo con acción en el tubérculo.', 'Los insecticidas cambian de grupo en cada aplicación (28, 4A + 3A, 9B, 4A, 9B, 28 y 29): bien rotados. Punto (imidacloprid, 4A) repite el grupo de Engeo dos aplicaciones después, no seguido. Cada 14 días es un intervalo largo para un semillero; el aceite cada 5-7 días cubre el PVY entre medio.'] }
    ],
    fuentes: ['calendarioLP', 'fragTizon', 'irag5']
  };
  G.FICHAS.push(fichaFito, fichaInsect, fichaMalezas, fichaFert, fichaCal);
  const DOSIS = { 'Proxanil': [2.5, 'L/ha'], 'Revus': [0.5, 'L/ha'], 'Forum': [0.5, 'L/ha'], 'Danjiri': [1, 'L/ha'], 'Bravo': [2.2, 'L/ha'], 'Consento': [2.2, 'L/ha'], 'Infinito': [2, 'L/ha'], 'Revus Top': [0.5, 'L/ha'], 'Orvego': [2, 'L/ha'], 'Zampro': [0.8, 'L/ha'], 'Bellis': [0.8, 'kg/ha'], 'Moxan': [2, 'L/ha'], 'Mancozeb': [2, 'kg/ha'], 'Closer': [0.15, 'L/ha'], 'Movento Smart': [0.5, 'L/ha'], 'Chess': [0.3, 'kg/ha'], 'Azyra': [0.6, 'L/ha'], 'Sivanto Prime': [0.75, 'L/ha'], 'Engeo': [0.2, 'L/ha'], 'Karate Zeon': [0.2, 'L/ha'], 'Versys': [0.15, 'L/ha'], 'Turbine': [0.2, 'kg/ha'], 'Hallmark': [0.2, 'L/ha'], 'Paraquat': [2, 'L/ha'], 'Herbadox': [3, 'L/ha'], 'Metribuzina (Sencor, Metriphar)': [1.2, 'L/ha'] };
  G.PROG_DOSIS = DOSIS; G.claveDe = claveDe;
  G.PROG_INSECT = INSECT; G.PROG_MALEZAS = MALEZAS; G.FERT_PLAN = FERT.plan; G.CAL_LP = CAL_LP;
  G.PROD_IA = PROD_IA; G.PROG_FITO = FITO; G.grupoDe = grupoDe; G.EQUILIBRIOS = FERT.equilibrios; G.DEMANDA = FERT.demanda;

  G.PREGUNTAS.push(
    { cat: 'programas', p: 'En el programa de semilleros, ¿por qué Proxanil (propamocarb + cymoxanil) se usa antes del cierre de hilera?', o: ['El propamocarb es sistémico y protege la hoja nueva cuando la planta crece rápido y es más susceptible', 'Porque es un herbicida', 'Porque controla pulgones', 'Porque es multisitio'], r: 0, e: 'La planta es más susceptible entre la emergencia y unas 10 hojas, y el cymoxanil nunca se usa solo.', f: 'prog-fito' },
    { cat: 'programas', p: '¿Para qué se usa el aceite mineral en semilleros de papa?', o: ['Para dificultar la transmisión no persistente del PVY por pulgones', 'Para fertilizar', 'Para secar el follaje', 'Para controlar el tizón'], r: 0, e: 'Protege solo la hoja que cubre, por eso se repite cada 5-7 días a dosis de etiqueta.', f: 'prog-insect' },
    { cat: 'programas', p: 'El calendario de La Pampa advierte que la dosis de aceite era 4 veces la de etiqueta. ¿Qué riesgo tiene?', o: ['Tapa los estomas y causa fitotoxicidad', 'Mejora el control', 'Ninguno', 'Atrae pulgones'], r: 0, e: 'Por eso recomienda la dosis de etiqueta, cada 5 días.', f: 'prog-lapampa' },
    { cat: 'programas', p: '¿Qué tiene de discutible aplicar Infinito dos veces seguidas?', o: ['Repite los grupos 43 + 28 y FRAG pide alternancia estricta', 'Que es muy barato', 'Que es un insecticida', 'Nada'], r: 0, e: 'Conviene intercalar otro modo de acción, como 21 o 45 + 40.', f: 'prog-lapampa' },
    { cat: 'programas', p: '¿Por qué el programa de fertilización aplica solo 80 kg de N si la demanda para 40 t es de 180?', o: ['Porque el suelo, con mucha materia orgánica, aporta el resto', 'Porque la papa no necesita nitrógeno', 'Por ahorro', 'Por error'], r: 0, e: 'La dosis es la demanda menos el aporte del suelo; el manual INIA muestra lo mismo en trumaos.', f: 'prog-fert' },
    { cat: 'programas', p: '¿Cuánto nitrógeno extrae una tonelada de papa según el programa de fertilización?', o: ['4,5 kg', '45 kg', '0,45 kg', '15 kg'], r: 0, e: 'Para 40 t/ha son 180 kg de N.', f: 'prog-fert' },
    { cat: 'programas', p: '¿Por qué en malezas se mezcla metribuzina con pendimetalina después de la aporca?', o: ['Para combinar dos residuales de grupos distintos y ampliar el espectro', 'Porque son el mismo producto', 'Para secar el follaje', 'Para controlar tizón'], r: 0, e: 'Grupos 5 y 3: mejor control de gramíneas de semilla y menos riesgo de resistencia.', f: 'prog-malezas' },
    { cat: 'programas', p: 'Según el propio programa, ¿cómo conviene ajustar la frecuencia de aplicación contra tizón?', o: ['Con la alerta temprana según el clima', 'Siempre cada 7 días fijos', 'Solo cuando se ve tizón', 'Una vez por temporada'], r: 0, e: 'El programa cita la alerta de INIA (tizon.inia.cl); la app hace lo mismo con tu punto GPS.', f: 'prog-fito' }
  );
})();

// =====================================================================
// NORMAS SAG DE CERTIFICACIÓN (papa 2017 y cereales Res. 4852/2022) + plagas y malezas
// =====================================================================
(function () {
  Object.assign(G.FUENTES, {
    normaPapa: 'SAG (2017). Norma específica de certificación de semillas de papa. Res. Exenta, 08/09/2017 (tu archivo).',
    normaCer: 'SAG (2022). Res. Exenta N° 4852/2022. Norma específica de certificación de semillas de cereales (tu archivo).',
    malezasSur: 'Espinoza, N. Malezas del Sur de Chile, IX y X Regiones. INIA Carillanca (tu archivo).',
    sagCuar: 'SAG. Res. 3276/2016 área libre de plagas cuarentenarias de la papa y sitio sag.gob.cl (internet).',
    inia: 'INIA y UACh, publicaciones y notas de divulgación sobre papa en el sur de Chile (internet).'
  });
  G.CATS.norma = 'Norma de certificación SAG';
  G.CATS['malezas-id'] = 'Identificar malezas en terreno (sur de Chile)';

  // ---------- Papa ----------
  const CATP = ['PB1', 'PB2', 'PB3', 'B1', 'B2', 'C1', 'C2', 'C3'];
  G.NORMA_PAPA = {
    categorias: CATP,
    nombres: { PB1: 'Pre básica clase 1', PB2: 'Pre básica clase 2', PB3: 'Pre básica clase 3', B1: 'Básica clase 1', B2: 'Básica clase 2', C1: 'Certificada 1ª generación', C2: 'Certificada 2ª generación', C3: 'Certificada 3ª generación' },
    // Cuadro 2: tolerancia máxima en semilleros (% de plantas)
    campo: {
      fueraTipo: [0, 0, 0, 0, 0, 0.1, 0.2, 0.2],
      virosisGrave: [0.1, 0.2, 0.2, 0.3, 0.4, 1, 2, 3],
      virosisLeve: [0.1, 0.2, 0.2, 0.3, 0.4, 1, 2, 3],
      totalVirosis: [0.15, 0.3, 0.3, 0.5, 0.6, 1.5, 3, 5],
      pieNegro: [0.1, 0.3, 0.3, 0.5, 0.5, 1, 2, 3]
    },
    // Cuadro 4: tolerancia post cosecha (% plantas, PLRV+PVY+PVX)
    postCosecha: { PB: 0.5, B: 1, C1: 3, C2: 5, C3: 9 },
    // Cuadro 3: tolerancia en tubérculos (% en peso): PB/B, C1/C2, C3 grado A, C3 grado B
    tuberculo: [
      ['Pudrición húmeda', '0', '0,1', '0,1', '1'], ['Pudrición seca', '0', '0,3', '0,3', '1'], ['Tizón tardío', '0', '0,2', '0,2', '0,2'],
      ['Sarna polvorienta (máx. 5 pústulas y 1 cm²)', '0', '0,5', '0,5', '1'], ['Sarna común (>33,3 % de superficie)', '5', '5', '5', '10'],
      ['Costra negra (>10 % de superficie)', '5', '5', '5', '10'], ['Meloidogyne (agallas visibles)', '0', '1', '1', '2'], ['Defectos externos', '2', '5', '5', '5'],
      ['Otras variedades', '0', '0,1', '0,1', '0,1'], ['Materia inerte', '1', '2', '2', '2'], ['Deshidratación excesiva', '1', '4', '4', '5'],
      ['Deshidratación con pulpa negra', '0', '0,5', '0,5', '1'], ['Ditylenchus destructor', '0', '0', '0', '0']
    ]
  };
  G.NORMA_CER = {
    categorias: ['PB', 'B', 'C1', 'C2'],
    nombres: { PB: 'Pre básica', B: 'Básica', C1: 'Certificada 1ª generación', C2: 'Certificada 2ª generación' },
    // Tabla 1: espigas por cada 10.000 (fuera de tipo, otros cereales)
    tol: { normal: { PB: [4, 1], B: [4, 1], C1: [10, 2], C2: [20, 5] }, alogama: { PB: [10, 1], B: [10, 1], C1: [20, 2], C2: [40, 5] } },
    // Tabla 4 (avena, cebada, trigo)
    semilla: [['Germinación mínima', '80 %', '85 %', '85 %'], ['Pureza varietal mínima', '99,9 %', '99,7 %', '99 %'], ['Pureza física mínima', '99 %', '98 %', '98 %'], ['Otras semillas cultivadas (máx.)', '8 / 1.000 g', '20 / 1.000 g', '20 / 1.000 g'], ['Otras especies de cereales (máx.)', '2 / 1.000 g', '14 / 1.000 g', '14 / 1.000 g'], ['Malezas: cebada y trigo (máx.)', '2 / 1.000 g', '6 / 1.000 g', '12 / 1.000 g'], ['Malezas: avena (máx.)', '4 / 1.000 g', '10 / 1.000 g', '14 / 1.000 g'], ['Humedad máxima', '16 %', '16 %', '16 %'], ['Cornezuelo (esclerocios, máx.)', '2 / 1.000 g', '6 / 1.000 g', '1 / 1.000 g'], ['Mallaje mínimo: trigo / cebada', '—', '2,2 / 2,3', '2,2 / 2,3']]
  };
  // Lectura de la categoría escrita en el lote o la planilla
  G.catNorma = function (cultivo, txt) {
    const s = String(txt || '').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\s\-_.]/g, '');
    if (!s) return null;
    if (cultivo === 'papa') {
      if (/^G0|^G1/.test(s)) return 'G';
      let m = s.match(/^(?:PB|PREBASICA|PREBASICACLASE|PBC)(\d)/); if (m && +m[1] >= 1 && +m[1] <= 3) return 'PB' + m[1];
      if (/^(PB|PREBASICA)$/.test(s)) return 'PB1';
      m = s.match(/^(?:B|BASICA|BASICACLASE|BC)(\d)/); if (m && +m[1] >= 1 && +m[1] <= 2) return 'B' + m[1];
      if (/^(B|BASICA)$/.test(s)) return 'B1';
      m = s.match(/^C(?:ERTIFICADA)?(\d)/); if (m && +m[1] >= 1 && +m[1] <= 3) return 'C' + m[1];
      return null;
    }
    if (/^G[1-3]$/.test(s)) return 'G';
    if (/^(PB|PREBASICA|G3)/.test(s)) return 'PB';
    if (/^(B|BASICA|G4)$/.test(s) || /^BASICA/.test(s)) return 'B';
    let m = s.match(/^C(?:ERTIFICADA)?(\d)/); if (m) return +m[1] >= 2 ? 'C2' : 'C1';
    return null;
  };

  const F = [];
  // ---------- Fichas de la norma ----------
  F.push({ id: 'norma-papa', cat: 'norma', t: 'Norma de certificación de semilla de papa (SAG 2017)', res: 'Qué exige el SAG para certificar un semillero de papa: categorías, inscripción, tres inspecciones, exigencias al productor, requisitos del potrero y tolerancias en campo.',
    sec: [
      { h: 'Categorías (máximo 8 generaciones en campo)', p: ['Pre básica clase 1, 2 y 3: primeras generaciones en campo desde el material parental G0 o G1.', 'Básica clase 1 y 2: viene de pre básica clase 3 o anteriores.', 'Certificada C1, C2 y C3: viene de pre básica, básica o certificada de generaciones anteriores.', 'G0 es el material in vitro del clon inicial; G1 son las producciones desde plántulas o microtubérculos de G0 (en estructura de confinamiento).'] },
      { h: 'Inscripción del semillero', p: ['Se presenta la solicitud hasta 30 días después del término de la plantación.', 'Se adjunta al menos una etiqueta de certificación por lote de semilla usado. Si es semilla propia, el Certificado Final o el Certificado de Autorización de Multiplicación (CAM).', 'La semilla partida origina un semillero con su propio número de control.'] },
      { h: 'Inspecciones (a lo menos tres)', p: ['1ª: entre término de emergencia e inicio de floración.', '2ª: entre inicio y término de floración.', '3ª: antes de cosecha, con muestras de suelo y tubérculos para verificar la ausencia de plagas cuarentenarias.'] },
      { h: 'Exigencias al productor (su incumplimiento es causal de rechazo)', p: ['Producir solo en regiones declaradas área libre de plagas cuarentenarias de la papa.', 'Avisar al SAG al menos 24 h antes cada aplicación de agroquímicos: fecha, hora, producto y tiempo de reingreso, y anotarlo en el letrero del potrero.', 'Letrero visible en cada potrero con el número de control y la denominación del potrero.', 'Depurar desde la emergencia hasta el secado del follaje: sacar plantas de otras variedades, fuera de tipo, débiles, marchitas y con síntomas de virus, con todos sus tubérculos, y destruirlas fuera del semillero.', 'Informar al SAG la fecha de secado del follaje y la fecha probable de cosecha.'] },
      { h: 'Requisitos del potrero', p: ['Rotación: no puede haber tenido papa ni otras solanáceas en los últimos 4 años. Las plantas voluntarias confirman el incumplimiento.', 'Aislación: 10 m de otro cultivo (salvo cultivos trampa).', 'Límites visibles entre semilleros; bajo 0,2 ha, indicar en el croquis el número de hileras.', 'Buen estado general: malezas en exceso, mal desarrollo, heladas, inundación, fitotoxicidad, tizones o rizoctoniasis grave pueden ser motivo de rechazo. También fallas de emergencia sobre 25 %.'] }
    ],
    tabla: { tit: 'Cuadro 2. Tolerancia máxima en semilleros (% de plantas)', cab: ['Concepto'].concat(CATP), filas: [['Fuera de tipo y otras variedades'].concat(G.NORMA_PAPA.campo.fueraTipo.map(String)), ['Virosis grave'].concat(G.NORMA_PAPA.campo.virosisGrave.map(String)), ['Virosis leve'].concat(G.NORMA_PAPA.campo.virosisLeve.map(String)), ['Total virosis'].concat(G.NORMA_PAPA.campo.totalVirosis.map(String)), ['Pie negro (Pectobacterium)'].concat(G.NORMA_PAPA.campo.pieNegro.map(String))].map(r => r.map(x => x.replace('.', ','))) },
    fuentes: ['normaPapa'] });
  F.push({ id: 'norma-papa-tub', cat: 'norma', t: 'Papa: selección, calibre y tolerancias en tubérculos', res: 'Cómo debe quedar la semilla al seleccionar y etiquetar, y cuánto se tolera de cada problema en la muestra (en peso).',
    sec: [
      { h: 'Selección', p: ['Semilla seca, con piel suberizada; se toleran trazas de tierra y no se aceptan tubérculos trozados.', 'Calibre mínimo 25 mm y máximo 65 mm (harnero cuadrado); dentro de un calibre la variación es de 5 a 10 mm; se acepta 5 % en peso fuera de calibre, hasta 5 mm.', 'Largo máximo 11 cm; hasta 2 % en peso de tubérculos de hasta 13 cm.', 'Eliminar fuera de calibre, otras variedades, deformes, dañados, con pudrición seca o húmeda, nematodos, tizón, sarna polvorienta, heladas y ataques intensos de sarna común o costra negra.', 'En C3 se seleccionan grados A (etiqueta roja) y B (roja con franja blanca).'] },
      { h: 'Bodega', p: ['Producción identificada con variedad, número de control y cantidad total.', 'Separaciones que impidan mezclas, sin desechos ni papas podridas.', 'Prohibido usar inhibidores de brotación donde se guarda semilla.', 'Mesa de inspección con buena iluminación.'] },
      { h: 'Envases', p: ['Nuevos, con: Semilla Certificada, especie y variedad, categoría, clase o grado, número de control, calibre mínimo y máximo, productor, región y "Desinfectada" si se trató en bodega.', 'En malla, los datos van en tarjeta de 8 x 12 cm como mínimo.'] },
      { h: 'Pruebas post cosecha (total virosis PLRV + PVY + PVX)', p: ['Pre básica 0,5 % · Básica 1 % · C1 3 % · C2 5 % · C3 9 %. El resultado define la categoría final del lote.'] }
    ],
    tabla: { tit: 'Cuadro 3. Tolerancia máxima en tubérculos (% en peso)', cab: ['Problema', 'PB / B', 'C1 / C2', 'C3 grado A', 'C3 grado B'], filas: G.NORMA_PAPA.tuberculo },
    fuentes: ['normaPapa'] });
  F.push({ id: 'norma-papa-g0g1', cat: 'norma', t: 'Papa: mantención de G0 y G1 (laboratorio e invernadero)', res: 'Requisitos para el material parental in vitro (G0) y su primera multiplicación en confinamiento (G1).',
    sec: [
      { h: 'Infraestructura', p: ['G0: laboratorio de micropropagación aséptico y de acceso restringido, con salas de medios, lavado y esterilización, transferencia (flujo laminar) y crecimiento; programa de desinfecciones y ropa exclusiva.', 'G1: estructura de confinamiento hermética, con malla antiáfido de 0,5 x 0,5 mm (50 mesh), doble puerta separada 1,5 m, pediluvio, entorno sin malezas y aislado 5 m de plantas o cercos vivos; el material no toca el suelo; sustrato inerte y libre de patógenos.'] },
      { h: 'Declaraciones al SAG', p: ['G0: cantidad dentro de 30 días tras la micropropagación.', 'G1: cantidad establecida dentro de 30 días tras el trasplante.', 'Resultados de los análisis exigidos antes de la cosecha; producción dentro de 30 días tras la cosecha; material eliminado y su causa.', 'Cada 3 años se incorporan a G0 plántulas in vitro de la variedad en producción (identidad varietal).'] },
      { h: 'Análisis exigidos (Cuadro 1)', p: ['PLRV, PVY, PVX, PVS, PVM y PVA: a lo menos 1 vez, cerca de la fecha de secado, por ELISA o PCR.', 'PVYNTN: a lo menos 1 vez, cerca del secado, por RT-PCR.', 'Pectobacterium spp. y Dickeya spp.: a lo menos 1 vez, por PCR o aislamiento.', 'Los lotes afectados se destruyen y se informa al SAG.', 'Envases cerrados y rotulados (G1: especie, variedad, código, calibre, peso o cantidad y fecha de cosecha), con etiqueta blanca con franja verde.'] }
    ], fuentes: ['normaPapa'] });
  F.push({ id: 'norma-cereales', cat: 'norma', t: 'Norma de certificación de semillas de cereales (Res. 4852/2022)', res: 'Exigencias del SAG para semilleros de trigo, avena, cebada, centeno y triticale: plazos, inspección, rotación, aislación y tolerancias de espigas fuera de tipo.',
    sec: [
      { h: 'Categorías y generaciones', p: ['Pre básica (PB), Básica (B), Certificada C1 y C2. La semilla PB y B la producen solo el obtentor o el mantenedor.', 'Desde el material parental G0 hasta Básica (G4) hay hasta 4 generaciones; C1 es la quinta.'] },
      { h: 'Solicitud de certificación', p: ['Variedades invernales y alternativas: hasta 90 días después de la siembra.', 'Variedades primaverales: hasta 60 días después de la siembra.'] },
      { h: 'Inspección', p: ['A lo menos una, sin aviso previo, entre grano lechoso y grano pastoso, antes de que la planta pierda clorofila (en avena strigosa, en antesis).', 'El productor informa por el Sistema web de Semillas la fecha de inicio del estado lechoso.', 'Durante el período de inspecciones informa las aplicaciones de plaguicidas con al menos 24 h de anticipación (fecha, hora, producto, ingrediente y reingreso) y lo anota en el letrero.', 'Reguladores de crecimiento u hormonas que alteren el fenotipo se informan antes de las inspecciones.'] },
      { h: 'Requisitos del semillero', p: ['No sembrar donde hubo la misma especie la temporada anterior, salvo la misma variedad de igual o anterior categoría aprobada en campo. Avena puede ir antes o después de otro cereal.', 'Separación mínima de 2 m entre semilleros. Centeno: 300 m (PB y B) o 250 m (certificada). Triticale: 50 m o 20 m.', 'Letrero con número de solicitud, superficie y denominación del potrero.', 'Exceso de malezas, mal desarrollo, tendedura generalizada o presión excesiva de plagas son motivo de rechazo.', 'Al depurar se elimina la planta completa.', 'La presencia de ajo silvestre (Allium vineale) es causal de rechazo.', 'Si no cumple su categoría puede postular a la inferior.'] },
      { h: 'Plagas que obligan a tratar la semilla', p: ['Carbón volador (Ustilago nuda, U. tritici), carbón de la hoja del trigo (Urocystis agropyri), Septoria nodorum.', 'Cornezuelo (Claviceps purpurea): no más de 1 espiga con cornezuelo por m² en todas las categorías.'] }
    ],
    tabla: { tit: 'Tabla 1. Tolerancias por 10.000 espigas (fuera de tipo / otros cereales)', cab: ['Especie', 'PB y B', 'C1', 'C2'], filas: [['Trigo, avena, cebada', '4 / 1', '10 / 2', '20 / 5'], ['Triticale y centeno', '10 / 1', '20 / 2', '40 / 5']] },
    fuentes: ['normaCer'] });
  F.push({ id: 'norma-cereales-semilla', cat: 'norma', t: 'Cereales: requisitos de calidad de la semilla', res: 'Mínimos de laboratorio que debe cumplir cada lote de semilla de avena, cebada y trigo según su categoría (Tabla 4).',
    sec: [{ h: 'Notas', p: ['Malezas consideradas: arvejilla (Vicia), clarincillo (Lathyrus) y avenilla (Avena fatua y otras).', 'Mallaje: los granos que pasan el harnero no pueden superar 6 %, y no más de 2 % puede pasar la malla inmediatamente inferior.', 'Muestras para pre y post control: 1 kg por lote (directrices ISTA).', 'La semilla debe estar libre de plagas cuarentenarias y de malezas no cuarentenarias reglamentadas.', 'Una vez etiquetado, el lote no se puede enmendar.'] }],
    tabla: { tit: 'Tabla 4. Requisitos de la semilla (avena, cebada, trigo)', cab: ['Análisis', 'PB y B', 'C1', 'C2'], filas: G.NORMA_CER.semilla },
    fuentes: ['normaCer'] });
  F.push({ id: 'cuarentenarias-papa', cat: 'norma', t: 'Plagas cuarentenarias de la papa y área libre', sci: 'Globodera rostochiensis, G. pallida, Ralstonia solanacearum (raza 3 biovar 2), Thecaphora solani',
    res: 'La producción de semilla de papa solo puede hacerse en el área libre de plagas cuarentenarias. Hay focos delimitados dentro de ella, así que el origen legal de la semilla es la principal protección.',
    sec: [
      { h: 'Área libre', p: ['Provincia de Arauco (Biobío) y las regiones de La Araucanía, Los Ríos, Los Lagos, Aysén y Magallanes (Res. 3276/2016).', 'Está prohibido ingresar papas al área libre. Los productores deben inscribir sus cultivos de papa todos los años.'] },
      { h: 'Plagas presentes con control oficial', p: ['Nematodos del quiste: nematodo dorado (Globodera rostochiensis) y nematodo blanco (G. pallida).', 'Marchitez bacteriana (Ralstonia solanacearum raza 3 biovar 2).', 'Carbón de la papa (Thecaphora solani).', 'Hay áreas delimitadas dentro del área libre, por ejemplo para marchitez bacteriana en La Araucanía y Los Ríos.'] },
      { h: 'Qué hacer', p: ['Usar solo semilla de origen conocido: certificada, corriente legal o producida en el mismo predio.', 'No plantar ni guardar semilla de potreros infectados.', 'Limpiar maquinaria, sacos y calzado entre predios.', 'Ante síntomas sospechosos, avisar al SAG: no son enfermedades para manejar por cuenta propia.'] }
    ], fuentes: ['sagCuar', 'normaPapa'] });

  // ---------- Plagas y enfermedades de papa que faltaban ----------
  F.push({ id: 'gusano-blanco', cat: 'plaga-papa', t: 'Gusanos blancos (pololos)', sci: 'Hylamorpha elegans (pololo verde), Phytoloema herrmanni (pololo café) y otros escarabeidos', sx: ['p_tub_hoyos2', 'p_plantas_debiles'],
    res: 'Larvas blancas en forma de C que viven en el suelo y comen raíces y tubérculos. Son la plaga de suelo más dañina en praderas del sur y pasan a la papa cuando se planta sobre una pradera vieja.',
    sint: ['Hoyos anchos y poco profundos en el tubérculo, con bordes roídos (general).', 'Plantas débiles por manchones; al escarbar aparecen larvas en C, blancas con cabeza café (general).'],
    cond: ['Potreros que vienen de pradera de varios años, sobre todo en suelos trumao (general).', 'Los adultos (pololos) vuelan y ponen en primavera y verano; las larvas grandes dañan de otoño a primavera (general).'],
    momento: 'Muestrear antes de plantar: hoyos de 30 x 30 cm y 30 cm de profundidad en varios puntos del potrero, contando larvas (general).',
    cultural: ['Evitar plantar papa directamente sobre pradera vieja; preparar el suelo con tiempo para exponer las larvas a las aves (general).', 'Control biológico con hongos entomopatógenos: INIA trabaja con estos hongos en Chiloé y Los Lagos (inia).'],
    quimico: [{ g: 'Varios', ia: 'Insecticidas de suelo registrados para papa', n: 'Aplicados a la plantación en la hilera. Usa solo productos con registro SAG y respeta la carencia.' }],
    fuentes: ['inia', 'general'] });
  F.push({ id: 'gusano-cortador', cat: 'plaga-papa', t: 'Gusanos cortadores y cuncunillas', sci: 'Agrotis spp. y otros noctuidos; cuncunilla negra (Dalaca pallens)', sx: ['p_cortadas'],
    res: 'Larvas que de noche cortan los brotes y tallos jóvenes a ras de suelo, o comen el follaje. El daño se concentra en la emergencia.',
    sint: ['Plantas cortadas a nivel del suelo; larvas grises enrolladas en C bajo la tierra cerca de la planta (general).', 'Follaje comido en los bordes del potrero que vienen de pradera (general).'],
    cond: ['Potreros con malezas o pradera antes de plantar; primaveras secas (general).'],
    momento: 'Revisar al atardecer o temprano en la emergencia; actuar si hay plantas cortadas en varios sitios (general).',
    cultural: ['Barbecho limpio de malezas antes de plantar (general).'], quimico: [{ g: '3A', ia: 'Piretroides registrados', n: 'Al detectar daño en emergencia, dirigido a la base de las plantas.' }], fuentes: ['general'] });
  F.push({ id: 'babosas', cat: 'plaga-papa', t: 'Babosas', sci: 'Deroceras reticulatum y otras', sx: ['p_baba', 'p_tub_hoyos2'],
    res: 'Comen hojas y hacen cavidades en los tubérculos, sobre todo en suelos pesados y otoños lluviosos del sur.',
    sint: ['Hojas con hoyos irregulares y rastro brillante de baba (general).', 'Cavidades redondas en el tubérculo con la entrada pequeña (general).'],
    cond: ['Suelos húmedos, con terrones y rastrojos; cosecha tardía en otoño (general).'],
    cultural: ['Cosechar oportunamente y no dejar el cultivo esperando bajo la lluvia (general).', 'Buena preparación del suelo, sin terrones grandes (general).'],
    quimico: [{ g: '—', ia: 'Cebos molusquicidas registrados (por ejemplo, fosfato férrico)', n: 'Distribuir al atardecer cuando se ve actividad.' }], fuentes: ['general'] });
  F.push({ id: 'minador', cat: 'plaga-papa', t: 'Mosca minadora', sci: 'Liriomyza huidobrensis', sx: ['p_minas'],
    res: 'La larva hace galerías (minas) dentro de las hojas. En ataques fuertes seca el follaje bajo.',
    sint: ['Galerías blancas serpenteantes en los folíolos; picaduras de alimentación de la hembra como puntos blancos (general).'],
    cond: ['Tiempo cálido y seco; uso excesivo de insecticidas de amplio espectro que eliminan a sus enemigos naturales (general).'],
    cultural: ['Cuidar a los parasitoides: evitar aplicaciones innecesarias (general).', 'Trampas amarillas pegajosas para monitorear adultos (general).'], quimico: [], fuentes: ['general'] });
  F.push({ id: 'nematodo-dorado', cat: 'plaga-papa', t: 'Nematodo dorado y nematodo blanco (cuarentenarios)', sci: 'Globodera rostochiensis y G. pallida', sx: ['p_quistes', 'p_plantas_debiles'],
    res: 'Nematodos que forman quistes en las raíces. Son plagas cuarentenarias con control oficial del SAG, y hay focos dentro del área libre.',
    sint: ['Manchones de plantas chicas y amarillentas que se marchitan con calor (general).', 'En floración, bolitas del tamaño de una cabeza de alfiler en las raíces: blancas o doradas que luego se vuelven café (quistes) (general).'],
    cond: ['Se mueven con tierra pegada a semilla, maquinaria, sacos y calzado. Los quistes sobreviven muchos años en el suelo (general).'],
    cultural: ['Solo semilla de origen legal; limpiar la maquinaria entre predios (sagCuar).', 'Ante sospecha, avisar al SAG: no se maneja por cuenta propia (sagCuar).'],
    quimico: [], fuentes: ['sagCuar', 'general'] });
  F.push({ id: 'marchitez-bacteriana', cat: 'enf-papa', t: 'Marchitez bacteriana (cuarentenaria)', sci: 'Ralstonia solanacearum raza 3 biovar 2', sx: ['p_marchita_verde', 'p_anillo_vascular'],
    res: 'Bacteria del sistema vascular que marchita la planta y pudre el tubérculo. Está bajo control oficial del SAG; su ingreso se ha asociado al uso de papa de consumo como semilla.',
    sint: ['Plantas que se marchitan verdes en las horas de calor y se recuperan de noche al principio (general).', 'Al cortar el tubérculo, anillo vascular café; al apretar sale un exudado blanquecino en los ojos o en el talón (general).', 'Al poner un trozo de tallo cortado en un vaso de agua, salen hilos lechosos de bacteria (general).'],
    cond: ['Semilla de origen desconocido, agua de riego contaminada, temperaturas altas (general).'],
    cultural: ['Usar solo semilla legal; nunca papa de consumo como semilla (sagCuar).', 'Avisar al SAG ante cualquier sospecha (sagCuar).'], quimico: [], fuentes: ['sagCuar', 'general'] });
  F.push({ id: 'carbon-papa', cat: 'enf-papa', t: 'Carbón de la papa (cuarentenario)', sci: 'Thecaphora solani (antes Angiosorus solani)', sx: ['p_tub_agallas'],
    res: 'Hongo de suelo que deforma tubérculos y estolones con agallas llenas de esporas oscuras. Es una plaga cuarentenaria con control oficial.',
    sint: ['Tubérculos y estolones con agallas o tumores; al cortarlos, cavidades con polvo café oscuro (general).'],
    cond: ['Se mueve con tierra y semilla de origen desconocido; las esporas duran años en el suelo (general).'],
    cultural: ['Semilla legal y limpieza de maquinaria; avisar al SAG ante sospecha (sagCuar).'], quimico: [], fuentes: ['sagCuar', 'general'] });
  F.push({ id: 'sarna-polvorienta', cat: 'enf-papa', t: 'Sarna polvorienta', sci: 'Spongospora subterranea f. sp. subterranea', sx: ['p_pustulas', 'p_agallas_raiz'],
    res: 'Pústulas en el tubérculo que se rompen y sueltan un polvo café. Ha aumentado en el sur, sobre todo bajo riego, y además transmite el virus mop-top.',
    sint: ['Pústulas redondas, primero cerradas y luego abiertas, con polvo café oscuro (esporas) y borde de piel levantada (general).', 'Agallas blancas en las raíces (general).'],
    cond: ['Exceso de humedad en el suelo durante la formación de tubérculos (inia).', 'Suelos fríos y húmedos; semilla infectada (general).'],
    momento: 'El período crítico es el inicio de la tuberización: ahí conviene no regar en exceso (inia).',
    cultural: ['Regar según la necesidad del cultivo, sin encharcar al inicio de la tuberización (inia).', 'Semilla sana y rotaciones largas; las esporas duran muchos años en el suelo (general).'],
    quimico: [], resist: ['En la norma: 0 % en PB y B, 0,5 % en C1 y C2, y hasta 1 % en C3 grado B, con máximo de 5 pústulas por tubérculo (normaPapa).'], fuentes: ['inia', 'normaPapa', 'general'] });
  F.push({ id: 'verticilosis', cat: 'enf-papa', t: 'Marchitez por Verticillium', sci: 'Verticillium dahliae y V. albo-atrum', sx: ['p_marchita_unilateral'],
    res: 'Hongo de suelo que tapa los vasos y causa marchitez y muerte anticipada del follaje, muchas veces de un solo lado de la planta o del folíolo.',
    sint: ['Amarillamiento y marchitez desde las hojas bajas, a veces de un solo lado; senescencia anticipada (general).', 'Al cortar el tallo a la base, vasos café (general).'],
    cond: ['Rotaciones cortas con papa u otras hospederas; estrés hídrico (general).'], cultural: ['Rotar con cereales y praderas; semilla sana (general).'], quimico: [], fuentes: ['general'] });
  F.push({ id: 'punteado-negro', cat: 'enf-papa', t: 'Punteado negro', sci: 'Colletotrichum coccodes', sx: ['p_tub_plata'],
    res: 'Puntitos negros (microesclerocios) en tallos y tubérculos; el daño en la piel se parece a la sarna plateada.',
    sint: ['Manchas grisáceas o plateadas en la piel con puntitos negros visibles con lupa (general).', 'Tallos secos con puntitos negros al final del ciclo (general).'],
    cond: ['Suelos con historia de papa y estrés del cultivo; cosechas tardías (general).'], cultural: ['Rotación, cosecha oportuna y secado rápido de la piel (general).'], quimico: [], fuentes: ['general'] });
  F.push({ id: 'gangrena', cat: 'enf-papa', t: 'Gangrena', sci: 'Phoma foveata y P. exigua', sx: ['p_tub_seca'],
    res: 'Pudrición de bodega que entra por heridas: manchas hundidas en forma de pulgar, con cavidades internas.',
    sint: ['Depresiones oscuras, firmes, como marcas de dedo; por dentro cavidades con micelio (general).'],
    cond: ['Golpes y heridas en cosecha con suelo frío; guarda sin curado (general).'], cultural: ['Cosechar con suelo templado, evitar golpes y curar la piel antes de guardar (general).'], quimico: [], fuentes: ['general'] });
  F.push({ id: 'nematodo-agallas', cat: 'plaga-papa', t: 'Nematodos agalladores y de la pudrición', sci: 'Meloidogyne spp. y Ditylenchus destructor', sx: ['p_tub_agallas', 'p_agallas_raiz'],
    res: 'Meloidogyne forma agallas en raíces y tubérculos. Ditylenchus destructor pudre el tubérculo desde la piel. La norma tolera 0 % de Ditylenchus en todas las categorías.',
    sint: ['Meloidogyne: tubérculos con verrugas o agallas en la superficie; al pelar, puntos café bajo la piel (general).', 'Ditylenchus: manchas blanquecinas bajo la piel que se vuelven café y secas (general).'],
    cond: ['Rotaciones con hospederos; semilla infectada (general).'], cultural: ['Semilla sana y rotación (general).'], quimico: [], resist: ['Norma: Meloidogyne 0 % en PB y B, 1 % en C1 y C2, 2 % en C3 grado B; Ditylenchus destructor 0 % (normaPapa).'], fuentes: ['normaPapa', 'general'] });

  // ---------- Malezas del sur (libro de Espinoza, INIA Carillanca) ----------
  G.MALEZAS = [{"id": "m11", "pag": 11, "fam": "Gramíneas (Poáceas)", "com": ["Avenilla"], "sci": "Avena fatua L.", "ing": "Wild oat", "partes": [["Tallo", "Erecto, de 60 a 1 60 cm de alto: nudos 2 a 3"], ["Hojas", "Láminas planas y ciliadas en la base; lígula de 3 a 6 mm de largo, sin aurículas; vaina abierta: hoja más joven enrollada hacia la izquierda"], ["Inflorescencia", "Panícula suelta, más abierta que la de avena cultivada"], ["Fruto", "Cariopse linear de 5 a 7 mm de largo, pubescente especialmente hacia el ápice y envuelto por la lema con 5 nervios; lema general mente pilosa desde la base hasta la inserción con la arista,pelos de hasta 4 mm de largo y generalmente de un dorado oscuro, ápice bi dentado; arista doblada y retorcida en la base; pálea alcanza a las 5/6 partes de la lema"]], "ciclo": "Anual; florece desde noviembre a diciembre", "prop": "Por semillas que se desprenden fácilmente al llegar a la madurez", "hab": "Frecuente en cereales de grano pequeño, raps y lenteja, especialmente sembrados en otoño e invierno", "ori": "Europa", "nota": "Por «u amplia distribución y gran habAdad para competir con los cultivos, es una de las malezas Gramíneas anuales mas importantes en la IX Región"}, {"id": "m12", "pag": 12, "fam": "Gramíneas (Poáceas)", "com": ["Ballica"], "sci": "Lolium multiflorum Lam.", "ing": "Annual ryegrass", "partes": [["Tallo", "Erguido o doblado, de 40 a 100 cm de alto; nudos 4 a 5"], ["Hojas", "Láminas planas, glabras, arrolladas lon gitudinalmente en la prefoliación; lígula glabra, truncada.de 1 mm de largo; aurículas general mente presentes; vaina lisa, glabra"], ["Inflorescencia", "Espiga comprimida, erecta o algo pendular; espiguillas de 10 a 20 mm de largo, solitarias y alternadas en dos hileras sobrelados opuestos del raquis, con su base alo jada en excavaciones del mismo"], ["Fruto", "Cariopse ovoide de 3 a 4 mm de largo, fuertemente adherido a la lema y pálea; lema de 5 a 8 mm de largo, lanceolada, glabra, ob tusa o bidenticulada, con 5 nervios, generalmente aristada; arista de 4 a 8 mm de largo"]], "ciclo": "Anual; florece desde octubre a diciembre", "prop": "Por semillas", "hab": "Frecuente en cultivos establecidos en otorio e invierno, especialmente en trigo y raps", "ori": "Europa", "nota": ""}, {"id": "m14", "pag": 14, "fam": "Gramíneas (Poáceas)", "com": ["Chepica"], "sci": "Agrostis capillaris L. (sin. A. tenuis)", "ing": "Colonial bentgrass", "partes": [["Tallo", "Tallo de 10 a 70 cm de alto, liso, con rizoma que lleva más de tres hojas escamosas"], ["Hojas", "Láminas planas, largas, agudas, de más de 4 mm de ancho; lígula de 0.5 a 2 mm. generalmente más ancha que larga"], ["Inflorescencia", "Panícula de 10 a 20 cm de largo, glabra, sin espiguillas en la mitad infe espiguillas de 2 a 3.5 mm, verdosas a cafó-rojizas; glumas lanceoladas y agudas: lema de 2 /3 a 3/4 del largo de las glumas, rara vez con una corta ansta dorsal"], ["Fruto", "Cartopse elíptico de 1.2 mm de largo"]], "ciclo": "Perenne; florece desde noviembre a enero", "prop": "Por semillas y en forma vegetativa, mediante rizomas", "hab": "Frecuente en praderas y en trigo y raps estable cidos después de pradera, principalmente en suelos de baja fertilidad rior; ORIGEN: Europa", "ori": "Europa", "nota": "En muchos textos se denomina con su sinónimo Agrostis tenws ; se establece con facilidad a partir de fragmentos de ralees o champas, compitiendo fuertemente con los cultivos desde las primeras etapas de desarrollo"}, {"id": "m15", "pag": 15, "fam": "Gramíneas (Poáceas)", "com": ["Maicillo", "Sorgo"], "sci": "Sorghum halepense (L.) Pers.", "ing": "Johnsongrass", "partes": [["Tallo", "Erecto, hueco, de 40 a 150 cm de alto, con rizomas; nudos glabros"], ["Hojas", "Láminas planas de 20 a 40 cm de largo; lígula de 1 a 2 mm de largo y ciliada en el ápice: vainas glabras"], ["Inflorescencia", "Panícula piramidal de 10 a 40 cm de largo, erecta; espiguillas en racimos y dispuestas en pares, pajizas, café, violetas o negras, de 5.5 mm de largo"], ["Fruto", "Cañopse aovado-oblongo u obovado, de 2.5 a 3 mm de largo, envuelto por la lema aristada; arista doblada y retorcida, de 1 a 1.5 cm de largo; espiguilla superior pedi celada, pubescente, angosta, estriada, de 5 a 7 mm de largo, sin arista terminal"]], "ciclo": "Perenne; florece desde diciembre a febrero", "prop": "Por semillas y en forma vegetativa, mediante rizomas", "hab": "Se le encuentra en frutales y cultivos escarda dos", "ori": "Europa", "nota": "M a le ra prohibida según la Ley de Semillas vigente: ditlcrt de controlar. En la IX Región se encuentra presente en la provincia de Malleco"}, {"id": "m16", "pag": 16, "fam": "Gramíneas (Poáceas)", "com": ["Pasto Cebolla"], "sci": "Arrhenatherum elatius (L.) Presl", "ing": "Tall oatgrass", "partes": [["Tallo", "Erecto o doblado en la base, de 50 a 100 cm de alto, con cormos de 5 a 15 mm de diámetro; nudos 3 a 5. glabros o pilosos"], ["Hojas", "Láminas planas, escabrosas o con pe los tenues; lígula truncada, de 1 a 3 mm de largo; vaina abierta, pubescente especialmente en el lugar de inserción con la lámina"], ["Inflorescencia", "Panícula lanceolada u oblon ga, erecta o péndula"], ["Fruto", "Cariopse piloso de 4 a 4.5 mm de largo, envuelto por la lema con 7 nervios; arista grue sa, doblada y retorcida, de 10 a 17 mm; pálea más corta que la lema, con los márgenes fina mente ciliados desde la base"]], "ciclo": "Perenne; florece desde noviembre a enero", "prop": "Por semillas y en forma vegetativa, mediante los cormos", "hab": "Frecuente en toda clase de cultivos", "ori": "Europa", "nota": "Se establece rápidamente a partir de ios oormos. compitiendo tuertamente con los cuttivo6 Ha una de las m a lezas Gramíneas perennes m ás Importante en cultivos en la IX y X Regonas"}, {"id": "m17", "pag": 17, "fam": "Gramíneas (Poáceas)", "com": ["Pasto Miel", "Pasto Dulce"], "sci": "Holcus lanatus L.", "ing": "Velvetgrass", "partes": [["Tallo", "Erecto o decumbente en su base, de 30 a 100 cm de alto; nudos 2 a 3, pubescentes"], ["Hojas", "Láminas planas, pubescentes, suaves a) tacto: lígula no mayor de 2 mm, finamente ciliada en el ápice; vaina densamente pubes cente, dilatada"], ["Inflorescencia", "Panícula contraída, densa, blanquecina, verde-amarillenta o púrpura"], ["Fruto", "Cariopse aovado de 1.5 a 1.7 mm de largo, envuelto por la lema brillante, sin arista terminal, con callo glabro o con unos pocos pelos largos que alcanzan la mitad de la lema; pálea tan larga como la lema"]], "ciclo": "Perenne; florece desde diciembre a lebrero", "prop": "Por semillas", "hab": "Frecuente en praderas degradadas", "ori": "Europa 17", "nota": ""}, {"id": "m18", "pag": 18, "fam": "Gramíneas (Poáceas)", "com": ["Piojillo"], "sci": "Poa annua L.", "ing": "Annual bluegrass", "partes": [["Tallo", "Erecto o decumbente, de 5 a 30 cm de alto; nudos 2 a 4"], ["Hojas", "Láminas glabras, con los bordes y a veces la cara abaxial del nervio central aserra dos; ápice de forma navicular; lígula truncada o casi aguda, de 1 a 3.5 mm de largo; vaina glabra, aquillada. lisa, cerrada en sus 2/3 infe riores"], ["Inflorescencia", "Panícula piramidal, laxa, de 3 a 8 cm de largo; espiguillas lanceoladas, de 3 a 10 mm de largo"], ["Fruto", "Cariopse de 1 5 a 2 mm de largo, envuelto por la lema; lema aguda sin arista termi nal, aquillada, de 2.5 a 4 mm de largo, con nervadura generalmente pilosa, pálea más corta que su lema, aliada en su quilla"]], "ciclo": "Generalmente anual; florece todo el arto", "prop": "Por semillas", "hab": "Frecuente en trigo, raps y praderas, principalmente en suelos húmedos y fértiles", "ori": "Europa", "nota": ""}, {"id": "m19", "pag": 19, "fam": "Gramíneas (Poáceas)", "com": ["Tembladera", "Bolitas del Toro"], "sci": "Briza maxima L.", "ing": "Big quaking grass", "partes": [["Tallo", "Erecto, de 10 a 60 cm de alto; nudos 2 a 4"], ["Hojas", "Láminas planas, glabras; lígula hialina, de 2 a 5 mm de largo, glabra; vaina glabra, cerrada sólo en su cuarto inferior"], ["Inflorescencia", "Panícula abierta, pedicelos de 6 a 20 cm de largo: espiguillas nutantes. aovadas"], ["Fruto", "Cariopse de 2.5 a 3 mm de largo, cuneiforme; lema de 6 a 8 mm de largo, cóncava, con la base acorazonada y dorso redondeado; palea espatulada, de 3.2 a 3.9 mm de largo"]], "ciclo": "Anual; florece desde octubre a diciembre", "prop": "Por semillas", "hab": "Se le encuentra en sementeras de trigo y praderas naturales", "ori": "Europa", "nota": ""}, {"id": "m20", "pag": 20, "fam": "Gramíneas (Poáceas)", "com": ["Tembladera", "Tembladerilla"], "sci": "Briza minor L.", "ing": "Little quaking grass", "partes": [["Tallo", "Erecto o decumbente, de 10 a 50 cm de alto; nudos 2 a 3"], ["Hojas", "Láminas planas, glabras, con ápice navicular; lígula hialina, glabra, de 3 a 7 mm de largo; vaina glabra, abierta en su mitad superior"], ["Inflorescencia", "Panícula abierta: pedicelos de 4 a 12 mm de largo; espiguillas nutantes. triangulares"], ["Fruto", "Cariopse anchamente ovalado, de 0 85 a 1 mm de largo, envuelto por la lema con 7 a 9 nervios; lema de 1.8 a 2.5 mm de largo, con la base acorazonada y márgenes extendidos y doblados internamente; parte central que cubre el fruto coriácea y brillante, parte marginal hialina; pálea más corta que la lema, hialina, con la parte superior doblada hacia el exterior"]], "ciclo": "Anual; florece desde octubre a noviembre", "prop": "Por semillas.. HABITAT: Se ie encuentra en sementeras de trigo y pra deras naturales", "hab": "Se ie encuentra en sementeras de trigo y pra deras naturales", "ori": "Europa", "nota": ""}, {"id": "m21", "pag": 21, "fam": "Amarantáceas", "com": ["Moco de Pavo", "Penacho"], "sci": "Amaranthus hybridus L.", "ing": "Smooth pigweed", "partes": [["Tallo", "Erecto, anguloso, de 20 a 30 cm de alto"], ["Hojas", "Glabras, aovadas o aovado lanceola das. con peciolo de 0.5 a 3 cm de largo y lámina de 1 a 4 cm de largo"], ["Flores", "En panículas densas, axilares o terminales, protegidas por una bráctea y dos bracreo M"], ["Fruto", "Pixidio; semillas ovaladas, lenticulares. de 1 a 1 2 mm de largo, negras, brillantes"]], "ciclo": "Anual, florece desde enero a febrero", "prop": "Por semillas", "hab": "Frecuente en cultivos escardados estableados en primavera y verano", "ori": "América Tropical", "nota": ""}, {"id": "m22", "pag": 22, "fam": "Boragináceas", "com": ["Hierba Azul"], "sci": "Echium plantagineum L.", "ing": "Paterson's curse", "partes": [["Tallo", "Erecto o decumbente, uno o varios, de 20 a 60 cm de alto, pubescente"], ["Hojas", "Básales en roseta, de 5 a 14 cm de largo, anchamente aovadas, con nervadura la teral prominente, pubescentes; las caulinares oblongas a lanceoladas, m ás o m enos corda das en la base"], ["Flores", "Azules a rosado-púrpuras, en dncinos"], ["Fruto", "Compuesto por cuatro nuecesillas de forma triangular, ovoide, rugosa"]], "ciclo": "Anual o bianual; florece desde diciembre a enero", "prop": "Por semillas", "hab": "Se le encuentra en trigo y praderas naturales, aunque con poca frecuencia", "ori": "Europa", "nota": "En floración normalmente es contundida con Ectitumvulgare. pero sus tallos son m ás curvados, sus hojas son m ás suaves y su s flores de color azul a rosado-púrpura"}, {"id": "m23", "pag": 23, "fam": "Boragináceas", "com": ["Hierba Azul", "Vibo Rera", "Vigorera"], "sci": "Echium vulgare L.", "ing": "Blueweed", "partes": [["Raíz", "Profundlzadora"], ["Tallo", "Erecto, uno o vanos, de 30 a 90 cm de aito, con pelos largos y abundantes"], ["Hojas", "Básales en roseta, atenuadas en pe dolo de 10 a 15 cm de largo, lanceoladas: las caulmares lanceoladas, de 5 a 7 cm de largo, sósiles,ásperas, con pelos largos y abundantes"], ["Flores", "Azules, en cincinos"], ["Fruto", "Compuesto de cuatro nuecestllas de forma triangular, obovadas, de 2 a 2.5 mm de largo cada una. truncadas en la base: supefíae tugo»"]], "ciclo": "Bianual. florece desde diciembre a enero", "prop": "Por semillas contenidas en las nueces", "hab": "Frecuente en cereales de grano pequeño, a gu miñosas de grano y praderas naturales", "ori": "Europa", "nota": ""}, {"id": "m24", "pag": 24, "fam": "Boragináceas", "com": ["Pegajosa"], "sci": "Plagiobothrys fulvus (Hook. et Arn.) Johnst.", "ing": "", "partes": [["Tallo", "Erecto, simple o ramificado en la parte supenor, de 30 a 60 cm de alto, piloso, con m anchas púrpura"], ["Hojas", "Básales en roseta, espatulado-lanceoladas, de 2 a 8 cm de largo, pubescentes; las caullnares linear-oblongas, esparcidas más pequeñas hacia arriba"], ["Flores", "Blancas, en espigas"], ["Fruto", "Nuecesillas triangulares, generalmente en número de cuatro, de 2.5 a 3 mm de largo, con semillas pequeñas, redondeadas"]], "ciclo": "Anual; florece desde noviembre a diciembre", "prop": "Por semillas", "hab": "Se le encuentra en trigo y lenteja, aunque con poca frecuencia", "ori": "Norteamérica", "nota": "En la IX Región, p««sonto pnncipaimente on la provincia d a MaUeco"}, {"id": "m25", "pag": 25, "fam": "Cariofiláceas", "com": ["Cillo", "Calabacillo"], "sci": "Silene gallica L.", "ing": "Catchfly", "partes": [["Tallo", "E recto, simple o ramificado, de 30 a 60 cm de alto, c o n pelos largos y abundantes"], ["Hojas", "O puestas, lanceoladas o espatuladas. m ucronadas o redondas en el ápice, con pelos largos y abundantes, con peciolo abrazador"], ["Flores", "Rosadas o blancas, dispuestas en espigas unilaterales definidas, axilares, tubulares"], ["Fruto", "Cápsula, semillas arriñonadas, de 0.7 a 1 mm de largo, rugosas, con pequeñas protuberancias que convergen hacia una hendidura café oscuras"]], "ciclo": "Anual; flo re ce desde noviembre a diciembre", "prop": "Por semillas", "hab": "Frecuente en cereales de grano pequeño, raps, leguminosas de grano y praderas recién esta Manirían", "ori": "Europa", "nota": "Actualmente. ampliamente (Jístribuida en la IX y X RMl nal"}, {"id": "m26", "pag": 26, "fam": "Cariofiláceas", "com": ["Cerastio"], "sci": "Cerastium arvense L.", "ing": "Field chickweed", "partes": [["Tallo", "Postrado, hojoso, que arraiga en los nudos Inferiores, formando matas más o menos densas"], ["Hojas", "En fascículos axilares, principalmente linear-lanceoladas a linear-oblongas, de 1.5 a 3.5 cm de largo, verde oscuras"], ["Flores", "Blancas, en cimas terminales ubicadas en ramas ascendentes, pubescentes"], ["Fruto", "Cápsula; semillas redondeadas hasta ovaladas, de casi 1 mm de diámetro, puntiagudas hacia la base, con una escotadura central, café-rojizas"]], "ciclo": "Perenne; florece desde octubre a diciembre", "prop": "Por semillas", "hab": "Se le encuentra en praderas degradadas y ocasionalmente en cultivos", "ori": "Hemisferio Norte", "nota": ""}, {"id": "m27", "pag": 27, "fam": "Cariofiláceas", "com": ["Cerastio", "Oreja de Raton"], "sci": "Cerastium fontanum Baumg. (sin. C. vulgatum)", "ing": "Mouse-ear chickweed", "partes": [["Tallo", "Postrado, de hasta 60 cm de alto, con ramas básales sin flores"], ["Hojas", "Opuestas, sésiles, ovales a espaciadas. pilosas"], ["Flores", "Blancas, en cimas aglomeradas ubica das en el extremo de las ramas"], ["Fruto", "Cápsula cilindrica de 12 mm de largo semillas más o menos redondeadas de 0 4 a 0.8 mm, café castaño"]], "ciclo": "Perenne de corta vida; florece desde agosto a noviembre", "prop": "Por semillas y tallos rastreros", "hab": "Frecuente en trigo, raps y praderas degrada das, aunque normalmente en niveles de Infes tación bajos", "ori": "Europa", "nota": "En muchos textos esta maleza se denomina con su «anónimo Ceras frumvutgatumpuede contundirse con cala bacilio, »• que sin embargo, en general, tiene ho>as m¿s"}, {"id": "m28", "pag": 28, "fam": "Cariofiláceas", "com": ["Cizaña Purpura"], "sci": "Agrostemma githago L.", "ing": "Corn cockle", "partes": [["Tallo", "Erecto, robusto, sencillo, dividido en d o ramoso, de hasta 90 cm de alto, cubierto de pelos largos y abundantes"], ["Hojas", "Generalmente lineares, unidas por la base, opuestas, pubescentes, agudas o las in feriores. obtusas"], ["Flores", "Púrpura, solitarias, terminales, largampnte pedunculadas"], ["Fruto", "Cápsula; semillas redondeadas, de 3.3 a 3.7 mm de largo, con protuberancias como verrugas o espinas más desarrolladas en el margen, negras a negro-parduzcas"]], "ciclo": "Anual o bianual; florece desde diciembre a enero", "prop": "os Por semillas", "hab": "Se le encuentra en trigo, aunque con poca fre cuencia", "ori": "Europa y Asia", "nota": "Maleza prohibida según la Ley de Semillas vigente, venenosa para los animares debido a que contiene gitagenin a sustancia venenosa del tipo de loe gücoaldos"}, {"id": "m29", "pag": 29, "fam": "Cariofiláceas", "com": ["Pasto Pinito", "Linacilla", "Espergula"], "sci": "Spergula arvensis L.", "ing": "Corn spurry", "partes": [["Tallo", "Erecto o decumbente, ramificado desde la base, numeroso, de 15 a 50 cm de largo"], ["Hojas", "Lineares a filiformes, gruesas, numerosas en cada nudo, con estipulas membranosas"], ["Flores", "Blancas, en cimas terminales, peque"], ["Fruto", "Cápsula; semillas lenticulares, de 0.8 a 1.2 mm de diámetro, papilosas, rodeadas de un angosto margen alado, negras"]], "ciclo": "Anual; florece desde Junio a dídembre", "prop": "Por semillas", "hab": "Frecuente en cualquier época, en toda dase de cultivos y praderas artificiales recién estableorlas", "ori": "Europa", "nota": "Actualmente, ampliamente distribuida en la IX y X Regiones, donde compite tuertamente con loa cultivos debido a su rápido desarrollo y ios altos niveles de infestación en oue normalmente se presenta"}, {"id": "m30", "pag": 30, "fam": "Cariofiláceas", "com": ["Quilloi - Quilloi"], "sci": "Stellaria media (L.) Vill.", "ing": "Common chickweed", "partes": [["Tallo", "Rastrero o decumbente, de 25 a 35 cm de largo, glabro, con excepción de un lado donde va una linea de pelos blanquizcos que cambia de posición en cada entrenudo; débil"], ["Hojas", "Opuestas, anchamente ovaladas, agudas, glabras; las inferiores pecioladas, las supeñores mas o menos sésiles"], ["Flores", "Blancas con pedúnculos largos, pequeñas. dispuestas en cimas dicotómicas termina-"], ["Fruto", "Cápsula dehiscente, ovoide; semillas circulares, de 1 mm de diámetro, café-rojizas. con un ombligo notorio"]], "ciclo": "Anual, florece desde octubre a diciembre", "prop": "Por semillas. h a b it a t : Frecuente en cereales de grano pequeño, raps y hortalizas", "hab": "", "ori": "Europa y Asia", "nota": "Actualmente ampliamente distribuida an la IX y X ■(, m nai"}, {"id": "m31", "pag": 31, "fam": "Compuestas (Asteráceas)", "com": ["Achicoria"], "sci": "Cichorium intybus L.", "ing": "Chicory", "partes": [["Raíz", "Profundizadora y gruesa"], ["Tallo", "Erecto, ramoso, de 30 a 200 cm de alto glabro o con pelos tiesos"], ["Hojas", "Radicales formando una roseta, lanceoladas, crenadas o con lóbulos profundos y arqueados hacia la base, cortamente pecioladas las superiores con menos dientes o enteras sésiles, abrazadoras, glabras o con pelos tiesos y rigióos, alternas"], ["Flores", "Celestes, rara vez blancas o rosadas en capítulos anchos"], ["Fruto", "Aquenio obovado, algo curvo, de 2 a 3 mm de largo, con pappus formado por una coronita de escamas muy cortas"]], "ciclo": "Perenne: florece desde diciembre a febrero", "prop": "Por semillas", "hab": "Frecuente en cereales de grano pequeño, raps. leguminosas de grano y praderas", "ori": "Europa", "nota": "Las plantas Jóvenes de semillas y oí crecimiento nuevo proveniente de plantas adultas, se parecen a Taraxacumoftlctnate"}, {"id": "m32", "pag": 32, "fam": "Compuestas (Asteráceas)", "com": ["Cardo", "Cardo Blanco"], "sci": "Silybum marianum (L.) Gaertn.", "ing": "Milk thistle", "partes": [["Tallo", "Glabro, ramoso, erecto, de 1 a 1.5 m de alto"], ["Hojas", "Lobuladas, glabras o glabrescentes, espinosas, con manchas blancas en la cara supe rior, pecloladas; las superiores más pequeñas, menos profundamente divididas, abrazadoras, sésiles, con espinas"], ["Flores", "Rojo-violetas, en capítulos solitarios en el extremo de los tallos, espinosos"], ["Fruto", "Aquemo aplanado, obovado. de 6 a 7 mm de largo, con un anillo amarillo en la parte supenor. brillante, con pappus formado por muchos pelos simples"]], "ciclo": "Bianual; florece desde noviembre a enero", "prop": "Por semillas", "hab": "Se le encuentra principalmente en praderas na turales", "ori": "Europa", "nota": "Maieza prohibida según Is Ley de Semillas vigente"}, {"id": "m33", "pag": 33, "fam": "Compuestas (Asteráceas)", "com": ["Cardo", "Cardo Negro"], "sci": "Cirsium vulgare (Savi) Ten. (sin. C. lanceolatum)", "ing": "Bull thistle", "partes": [["Tallo", "Erecto, de 60 a 100 cm de alto, lanoso, espinuloso, ramificado en el ápice"], ["Hojas", "Espinosas, alternas, pinnatlpartidas, cuya base se prolonga hacia abajo a lo largo del tallo, pubescentes en ambas caras"], ["Flores", "Púrpuras, dispuestas en capítulos a n chos, terminales, con brácteas espinosas"], ["Fruto", "Aquemo oblongo, de 3 a 4 mm de largo, con pappus formado por m uchos pelos plumo sos"]], "ciclo": "Anual; florece desde diciembre a febrero", "prop": "Por semillas", "hab": "Crece en grupos, especialmente en praderas naturales", "ori": "Europa", "nota": "E n m uchos textos esta m a le ra se denomina por su sinónimo Qrs k imianceoJatum"}, {"id": "m34", "pag": 34, "fam": "Compuestas (Asteráceas)", "com": ["Cizaña", "Abrepuño"], "sci": "Centaurea melitensis L.", "ing": "Tocalote", "partes": [["Tallo", "Ramoso, erecto, de 20 a 80 cm de alto. áspero - pubescente"], ["Hojas", "Con margen desigual, las inferiores lanceoladas, lirado-pinnatindas, cuya base se pro longa hacia abajo a lo largo del tallo: las supe riores lanceoladas, abrazadoras en el tallo Flores Amarillas, en capítulos solitarios o agrupados en numero de uno a tres en el ex tremo de ramrtas cortas, espinosos"], ["Fruto", "Aquemo obovoideo, de 2 a 3 mm de largo, con pappus persistente formado por nu merosas pajitas lineares"]], "ciclo": "Anual o bianual; florece desde diciembre a ene-", "prop": "Por semillas", "hab": "Se le encuentra en trigo, lenteja y arveja, prmcipaimente en suelos de baja fertilidad", "ori": "Europa", "nota": "Dificulta >as la b o r"}, {"id": "m35", "pag": 35, "fam": "Compuestas (Asteráceas)", "com": ["Clonqui", "Cepacaballo"], "sci": "Xanthium spinosum L.", "ing": "Spiny cocklebur", "partes": [["Tallo", "Ramoso, grueso, erecto, de 30 a 80 cm de alto, cubierto de pelos cortos"], ["Hojas", "Con peciolos cortos y espinas iargas y trífidas cerca de la base de la hoja; lámina rómbica. entera o con tres a cinco lóbulos agudos a cada lado, laxamente pubescente en el haz y con pelos lanosos, blancos y muy apretados en el envés"], ["Flores", "Dispuestas en capítulos pequeños, uni sexuales"], ["Fruto", "Aquenio obovoideo de 7 a 10 mm de largo, cubierto de espinas ganchudas, termi nando endos picos ganchudos, sin pappus"]], "ciclo": "Anual; florece desde enero a febrero", "prop": "Por semillas", "hab": "Se le encuentra en praderas naturales y cultivos de leguminosas de grano, principalmente en terrenos de vega", "ori": "Cosmopolita", "nota": "Sus semillas se adhieren con ta a M a d a los animales, especialmente a la lana de loe ovinos lo que facilita su pro pagación"}, {"id": "m36", "pag": 36, "fam": "Compuestas (Asteráceas)", "com": ["Crepis", "Flor Amarilla"], "sci": "Crepis capillaris (L.) Wallr.", "ing": "Smooth hawksbeard", "partes": [["Tallo", "Uno o vanos, ramoso, de 15 a 100 cm de alto, cilindrico, estriado glabro Hoias: Infenores en roseta, con lóbulos profundos y arqueados hacia la base a pinnatlfidas hojas superiores alternas, generalmente abra zadoras. en forma de punta de flecha, lanceolado-espatuladas, dentadas o enteras, más o menos glabras"], ["Flores", "Amarillas, en capítulos dispuestos en corimbos racimosos abiertos"], ["Fruto", "Agüenlo cilindrico, de 2 a 3 mm de largo, recorrido por diez costillas finas, con pappus formado por pelos sencillos"]], "ciclo": "Anual o bianual; florece desde enero a marzo", "prop": "Por semillas", "hab": "Se le encuentra en cultivos escardados y praderas", "ori": "Europa", "nota": ""}, {"id": "m37", "pag": 37, "fam": "Compuestas (Asteráceas)", "com": ["Chinilla"], "sci": "Leontodon taraxacoides (Vill.) Mérat", "ing": "Hairy hawkbit", "partes": [["Tallo", "Corto, subterráneo"], ["Hojas", "Angostas, lanceoladas a oblongas, de 2 a 15 cm de largo, obtusas o agudas, enteras dentadas o pínnatifidas. con numerosos pelos rígidos y simples"], ["Flores", "Amanllas, en capítulos solitarios sobre escapos simples, numerosos de 25 a 35 cm de largo, pilosos"], ["Fruto", "Aquemo de 4 5 a 5 mm de largo, café, con pappus escamoso o piloso"]], "ciclo": "Anual o perenne, florece desde diciembre a enero", "prop": "Por semillas", "hab": "Frecuente en praderas y en cultivos establecídos después de praderas", "ori": "Europa 37", "nota": ""}, {"id": "m38", "pag": 38, "fam": "Compuestas (Asteráceas)", "com": ["Diente de Leon", "Lechuguilla"], "sci": "Taraxacum officinale Weber", "ing": "Common dandelion", "partes": [["Raíz", "Gruesa y profundizadora"], ["Tallo", "Cortísimo, subterráneo"], ["Hojas", "Básales en roseta, oblongas o lanceolado-oblongas, atenuadas en peciolo, partidas en lóbulos profundos y arqueados hacia la base, glabras"], ["Flores", "Amarillas, en capítulos solitarios sobre escapos huecos, carnosos, no ramificados"], ["Fruto", "Aquenlo, oblongo-obovoldeo, de 3.5 a 4 mm de largo, con diez costillas longitudinales y protuberancias puntiagudas en su parte supe rior. con pappus formado por pelos sencillos"]], "ciclo": "Perenne: florece todo el arto", "prop": "Por semillas y trozos de ralees", "hab": "Frecuente en cualquier época del año, en pra deras y en toda dase de cultivos", "ori": "De las regiones templadas y nórdicas del", "nota": "Véase Hypocfraens radícate: trozos de ralees pueden originar nuevas plantas, por lo que puede m ultiplicarse a través de la preparación de suelos"}, {"id": "m39", "pag": 39, "fam": "Compuestas (Asteráceas)", "com": ["Hierba del Chancho", "Pasto del Chancho"], "sci": "Hypochaeris radicata L.", "ing": "Spotted cat's-ear", "partes": [["Tallo", "Erecto, glabro, ramoso, de 20 a 50 cm de alto, con pequeñas hojas escamiformes"], ["Hojas", "Radrcales dispuestas en roseta, lanceoladas u oblongas, obtusas, liradas, sinuosodentadas hasta pinnatífidas o enteras, cubiertas de peíos largos"], ["Flores", "Amarillas, en capítulos solitarios en e extremo de las ramificaciones del escapo"], ["Fruto", "Aquenio fusiforme, de 15 a 17 mm de largo, con diez costillas ásperas, pappus for mado por dos series de pelos"]], "ciclo": "Perenne; florece desde octubre a diciembre", "prop": "Por semillas", "hab": "", "ori": "Europa", "nota": "Comunmente es confundida con ef cfcente de león wn embargo se diferencian en Hierba del chancho D IM M m m ó n Escapo ramificado Escapo no ramificado Escapo no carnoso Escapo carnoso Escapo hueco Escapo no hueco Hojas pr«»onan hacia abajo Motas ascendentes"}, {"id": "m40", "pag": 40, "fam": "Compuestas (Asteráceas)", "com": ["Manzanillon", "Hierba Hedionda"], "sci": "Anthemis cotula L.", "ing": "Mayweed", "partes": [["Tallo", "Ramoso, erecto, de 30 a 50 cm de alto. glabro o pubescente"], ["Hojas", "Sésiles, finamente divididas, con olor fuerte; las Infenores tripmnadas, las superiores bipinnadas; segmentos lineares, agudos"], ["Flores", "En capítulos solitarios en el extremo de las ramas; las margínales blancas, las del disco amarillas"], ["Fruto", "Aquenío obcónico. de 2 mm de largo recorrido por diez costillas longitudinales, de 2 mm de largo, sin pappus"]], "ciclo": "Anual; florece desde diciembre a enero", "prop": "Por semillas", "hab": "Frecuente en cereales de grano pequeño, raps leguminosas de grano y praderas recién establecidas", "ori": "Europa y norte de Afnca", "nota": ""}, {"id": "m41", "pag": 41, "fam": "Compuestas (Asteráceas)", "com": ["Margarita"], "sci": "Leucanthemum vulgare Lam. (sin. Chrysanthemum leucanthemum)", "ing": "Oxeye daisy", "partes": [["Tallo", "Erecto, simple o ramificado, de 40 a 100 cm de alto, glabro o piloso"], ["Hojas", "Superiores sésiles, enteras, crenadas a dentadas, oblongo-lanceoladas; hojas bása les largamente pecioiadas, obovado-espatuladas. con margen generalmente crenado"], ["Flores", "En cabezuelas, solitarias o en número dedos a diez en el extremo de los tallos, las radiales líguladas y blancas, las tubulares amarillas"], ["Fruto", "Aquenio angosto, aovado, con 8 a 10 estrías, generalmente sin pappus"]], "ciclo": "Anual; florece desde octubre a diciembre", "prop": "", "hab": "Frecuente en praderas", "ori": "Europa", "nota": "M a le ra prohibida según Ley de Semillas vigente; actualmente, es una de las m alezas de mayor importancia en praderas en la IX y X Regiones, debido a su amplia distribución y porque reduce fuertemente la producción y vida utri de las praderas, en muchos leídos esta maleza se denomina con su sinónimo Chrysanthemumleucanthemum"}, {"id": "m43", "pag": 43, "fam": "Compuestas (Asteráceas)", "com": ["Milenrama", "Espuma de Leche", "Ajenquillo - Plumilla"], "sci": "Achillea millefolium L.", "ing": "Yarrow", "partes": [["Tallo", "Erecto o decumbente, generalmente simple, de 30 a 60 cm de alto"], ["Hojas", "Alternas, sésiles, cubiertas con pelos, btpinnadas en finas divisiones"], ["Flores", "Blancas, dispuestas en capítulos"], ["Fruto", "Aquemo aplanado, oblongo, sin pappus"]], "ciclo": "Perenne: florece desde diciembre a febrero", "prop": "Por semillas y rizomas", "hab": "Frecuente en praderas permanentes, donde crece formando matas densas y extensas, también en cereales de grano pequeño y raps, cuando no ha habido una adecuada preparación del suelo", "ori": "Europa", "nota": "Actualmente os una da las m aleras mas importantes en praderas en la IX y X Regiones debido a que reduce fuertemente su producción y vida ubi. persistente en suelos delgados y secos donde tas condiciones son desfavorables para el crecimiento de la m ayoría de las plantas cultivadas: tiene un sabor amargo que puede transmití rio a la lecne y sus derivados"}, {"id": "m44", "pag": 44, "fam": "Compuestas (Asteráceas)", "com": ["Nilhue", "Soncho"], "sci": "Sonchus tenerrimus L.", "ing": "", "partes": [["Tallo", "Simple o ramoso, de 10 a 80 cm de alto"], ["Hojas", "Con aurículas casi obtusas a acuminadas; las inferiores glabras, con pocos lóbulos; las superiores más largas, a m enudo blanco-to m entosas cuando jóvenes, plnnatlsectas, con muchos lóbulos aovados a linear-lanceolados"], ["Flores", "Amarillas, en cabezuelas dispuestas en racimos corimbosos abiertos"], ["Fruto", "Agüenlo angosto, tuberculado o rugoso, con pappus más o m enos persistente"]], "ciclo": "Anual, bianual o perenne, florece desde enero a marzo", "prop": "Por semillas y raíces rastreras", "hab": "Frecuente en cultivos escardados", "ori": "Europa", "nota": ""}, {"id": "m45", "pag": 45, "fam": "Compuestas (Asteráceas)", "com": ["Nilhue", "Soncho"], "sci": "Sonchus oleraceus L.", "ing": "Annual sowthistle", "partes": [["Tallo", "Simple o ramoso, de 30 a 100 cm de alto, hueco, glabro o con pelos glandulosos en la parte superior"], ["Hojas", "Glabras; las inferiores atenuadas en peciolo, abrazadoras, no divididas; las superiores más largas, pinnatifidas a pinnatisectas. liradas o a veces con lóbulos profundos y arqueados hacia la base, con aurículas agudas"], ["Flores", "Amarillas, en capítulos dispuestos en cimas umbeliformes"], ["Fruto", "Aquenio comprimido, lanceolado, de 3.5 mm de largo, con pappus formado px>r pelos sencillos. Dlancos"]], "ciclo": "Anual; florece desde enero a febrero", "prop": "Por semillas", "hab": "Frecuente en cultivos escardados", "ori": "Posiblemente Europa y Asia. Actual mente", "nota": ""}, {"id": "m46", "pag": 46, "fam": "Compuestas (Asteráceas)", "com": ["Nilhue", "Soncho"], "sci": "Sonchus asper (L.) Hill", "ing": "Spiny sowthistle", "partes": [["Tallo", "Ramificado desde la base o simple, de 30 a 150 cm de alto, a m enudo con pelos glandulosos en la parte superior"], ["Hojas", "Glabras, duras; las Inferiores espatuladas, enteras o pinnatifidas, las superiores enteras o pinnatisectas, con lóbulos dentados y redondeados"], ["Flores", "Am arillas; en cabezuelas dispuestas en racimos"], ["Fruto", "Aquemo comprimido, de 3 mm de largo, con pappus blanco, de 5 a 6 mm de largo"]], "ciclo": "Anual o bianual; florece desde enero a marzo", "prop": "Por semillas", "hab": "Frecuente en cultivos escardados", "ori": "Europa", "nota": ""}, {"id": "m47", "pag": 47, "fam": "Compuestas (Asteráceas)", "com": ["Senecio"], "sci": "Senecio erraticus Bertol. (sin. S. aquaticus)", "ing": "Marsh ragwort", "partes": [["Tallo", "Erecto, ramoso, de 30 a 100 cm de alto, estriado, amarillento-rojizo"], ["Hojas", "Superiores con lacinias obtusas; las bá sales liradas; los lóbulos laterales extendidos, oblongo-espatulados. dentados"], ["Flores", "Amarillas, en cabezuelas dispuestas en panículas abiertas"], ["Fruto", "Aquenlo glabro, liso, con pappus cadu co"]], "ciclo": "Blanual o perenne de corta vida, florece desde diciembre a marzo", "prop": "Por semillas", "hab": "Frecuente en praderas permanentes, naturales o artificiales, especialmente en suelos con mal drenaje o napa freática alta", "ori": "Europa", "nota": "Acluaimenle. es una de la» malezas mas importantes en praderas en las provincias de Valdivia y O aomo (X Re gión), por ser altamente tóxica para el ganado, principalmente bovino, y debato a que puede reducir fuertemente la produc ción y vida útil de la pradera; en m uchos textos esta maleza se denomina con su sinónimo Seoecro erraticus"}, {"id": "m48", "pag": 48, "fam": "Compuestas (Asteráceas)", "com": ["Senecio", "Hierba Cana"], "sci": "Senecio vulgaris L.", "ing": "Common groundsel", "partes": [["Tallo", "Poco ramoso, de 10 a 40 cm de alto, carnoso, erecto o decumbente, con raicillas en la base Ho|as: Alternas; las inferiores lirado-pinnatisectas o lobuladas, cortamente pecioladas; las superiores sésiles, semiabrazadoras"], ["Flores", "Amarillas, en capítulos dispuestos en corimbos densos :ruto : Aquenio fusiforme, de ápice truncado, fe ie ¿2 da o3 m mm m u de largo, u la iy u. con t u iu cerca / c f u iude c diez v/uaumcostillas ^ n n i i É > i 4 i n o l A e pubescentes, Dngitudinales. n n h o c rn n fn c n annuc h pappus ln n rn blanco"]], "ciclo": "Anual; florece todo el ano", "prop": "Por semillas", "hab": "Se le encuentra en tngo, raps y hortalizas, aun que normalmente en niveles de infestación ba", "ori": "Europa", "nota": "Venenosa para el ganado, aunque rara vez es comida por Osle"}, {"id": "m49", "pag": 49, "fam": "Convolvuláceas", "com": ["Correhuela", "Suspiro Blanco"], "sci": "Convolvulus arvensis L.", "ing": "Field bindweed", "partes": [["Raíz", "Extensa y profundizados"], ["Tallo", "Contorneado, de hasta 100 cm o más de largo, que se enrosca alrededor de un sos tén"], ["Hojas", "Pedoladas, alternas, aovadas, en forma de punta de flecha, obtusas o agudas en el ápice con lóbulos divergentes en la base, glabras o laxamente pubescentes"], ["Flores", "Blancas con franjas rosadas, solitarias, sobre pedúnculos de 2 a 4 cm. axilares"], ["Fruto", "Cápsula con cuatro semillas aovadotriangulares, de 2 a 4.5 mm de largo, tnangulares, planas en uno o doslados, el otro redondo, de superficie rugosa, café-rojizas a negras"]], "ciclo": "Perenne; florece desde febrero a abril", "prop": "Por semillas y rizomas", "hab": "Se le encuentra en cultivos escardados", "ori": "Europa 49", "nota": ""}, {"id": "m50", "pag": 50, "fam": "Crucíferas (Brasicáceas)", "com": ["Berro"], "sci": "Cardamine hirsuta L.", "ing": "Bitter cress", "partes": [["Tallo", "Glabro, erecto, de 5 a 30 cm de alto, ramoso en la base Hoias: Radicales dispuestas en roseta, de 2 a 4 cm de largo, lirado-pmnatisectas. con pínnu las redondas o aovadas, poco pubescentes; ho as caulinares más pequeñas, escasas, con pínnulas casi lineares"], ["Flores", "Blancas, en racimo alargado"], ["Fruto", "Silicua pequeña, dehiscente"]], "ciclo": "Anual; florece desde agosto a septiembre", "prop": "Por semillas", "hab": "Frecuente en tngo, especialmente en suelos húmedos y con un alto contenido de materia orgánica", "ori": "Europa", "nota": "En m uchos textos esta maleza se oon su sinónimo Cardamina hirsuta"}, {"id": "m51", "pag": 51, "fam": "Crucíferas (Brasicáceas)", "com": ["Bolsita del Pastor", "Mastuerzo"], "sci": "Capsella bursa-pastoris (L.) Medik.", "ing": "Shepherd's purse", "partes": [["Tallo", "Erecto, s cm de alto, cubiert"], ["Hojas", "Radicales en roseta, dentadas o ptnnatifidas; las caulmares sésiles, alternas, pubescentes"], ["Flores", "Blancas, en racimos, pequeñas"], ["Fruto", "Silicua triangular con pedúnculos alarga dos; semillas oblongas, algo aplanadas, de 0.9 a 1.2 mm de largo, condos estrías longitudinales que dividen su superficie reticulada en tres partes, café"]], "ciclo": "Anual; florece desde septiembre a diciembre", "prop": "Por semillas", "hab": "impleFrecuente o ramificado, en cultivos de 10 aestableados 50 en otoño e o deinvierno, pelos estrellados principalmente ralos en trigo, raps y hortalizas", "ori": "Europa", "nota": ""}, {"id": "m52", "pag": 52, "fam": "Crucíferas (Brasicáceas)", "com": ["Mostacilla"], "sci": "Sisymbrium officinale (L.) Scop.", "ing": "Hedge mustard", "partes": [["Hojas", "Radicales sésiles, lobuladas a pinnatmdas. con segmentos anchos, dentados: las cau linares oblongo-lanceoladas, atenuadas en peciolo o condos segmentos a m anera de orejuelas en su parte inferior, pilosas"], ["Flores", "Amarillas, dispuestas en espigas"], ["Fruto", "Silicua pilosa, apretada contra el eje de la inflorescencia, semillas irregularmente ovaladas. de 1 a 1.8 mm de largo, de superficie rugosa"]], "ciclo": "Anual o bianual: florece desde octubre a febre", "prop": "Por semillas", "hab": "Frecuente en cereales de grano pequeño, legu m iñosas de grano y praderas", "ori": "Europa", "nota": ""}, {"id": "m53", "pag": 53, "fam": "Crucíferas (Brasicáceas)", "com": ["Rabano"], "sci": "Raphanus raphanistrum L.", "ing": "Wild radish", "partes": [["Tallo", "Erecto, ramificado en la parte superior, de 30 a 90 cm de alto, con pelos tiesos y dispersos, especialmente en la base"], ["Hojas", "Infenores con pelos tiesos y dispersos, dividida plnnadamerrte, con un segmento termi nal grande y redondeado: las superiores generalmente no divididas y de menor tamaño"], ["Flores", "Amarillas, dispuestas en racimo"], ["Fruto", "Silicua indehiscente, medulosa, firme, de 3,8 a 7.5 cm de largo, semillas generalmente ovaladas, de 4 5 mm de diámetro, café-rojizas"]], "ciclo": "Anual, florece desde septiembre a diciembre", "prop": "Por semillas", "hab": "Frecuente en toda clase de cultivo", "ori": "Europa. 53", "nota": ""}, {"id": "m54", "pag": 54, "fam": "Crucíferas (Brasicáceas)", "com": ["Yuyo"], "sci": "Brassica rapa L. (sin. B. campestris)", "ing": "Spinach mustard", "partes": [["Hojas", "Las inferiores lirado-pmnatisectas, con lóbulo terminal obtuso y los laterales anchos y dentados; las supenores oblongo-lanceoladas. agudas en el ápice, semiabrazadoras. aurículadas"], ["Flores", "Amarillas, dispuestas en racimos, en que las flores abiertas sobrepasan a los boto na"], ["Fruto", "Silicua glabra sobre pedúnculos horizon tales, de 5 a 6 cm de largo; semilla redondeada. de 2 mm de diámetro"]], "ciclo": "Anual; florece desde agosto a noviembre", "prop": "Por semillas", "hab": "Frecuente en toda clase de cultivo", "ori": "Europa", "nota": "En mucho» to d o s esta maleza se denomina por su sinónimo Brassica campestres"}, {"id": "m55", "pag": 55, "fam": "Cuscutáceas", "com": ["Cuscuta", "Cabello de Angel"], "sci": "Cuscuta chilensis Ker-Gawl.", "ing": "Dodder", "partes": [["Raíz", "Ausente"], ["Tallo", "Filiforme, de 0.1 a 0.3 mm de grosor Hoias: Ausentes"], ["Flores", "Dispuestas en glomérulos densos, pedunculadas. pequeras"], ["Fruto", "Capsulas indehiscentes, globoso-comprimidas; semillas aovadas, de 1.2 a 1.3 mm de largo, c o r dos caras planas, de superficie finamente rugosa"]], "ciclo": "Anual; florece desde diciembre a marzo", "prop": "Por semillas", "hab": "Se encuentra con frecuencia parasitando sobre alfalfa, trébol rosado, remolacha y hortalizas", "ori": "Chile", "nota": "M a le ra prohibida según la Ley de SemiBaa vlgento planta parásita. sin clorofila, que vive a expensas de otras plantas extrayendo, mod tanto sus haustonos, el alimento eta Dorado por el hospedante"}, {"id": "m56", "pag": 56, "fam": "Quenopodiáceas", "com": ["Quinguilla"], "sci": "Chenopodium album L.", "ing": "Lambsquarters", "partes": [["Tallo", "Ramoso, estriado, generalmente erecto, de 80 a 150 cm de alto"], ["Hojas", "Glabras y cubiertas de polvillo céreo en el envés, obtusas o agudas en el ápice, cuneiformes en la base, con el margen dentado; las superiores enteras, lanceoladas a lineares"], ["Flores", "En glomerulos densos que forman gruesas y pesadas espigas dispuestas en panículas"], ["Fruto", "Aquenio; semillas negras, brillantes, lenticulares, de 1.5 mm de diámetro, con una ranura marginal característica que se prolonga hacia el centro"]], "ciclo": "Anual; florece desde noviembre a marzo", "prop": "Por semillas", "hab": "Frecuente en cultivos escardados establecidos en primavera y verano", "ori": "Europa", "nota": ""}, {"id": "m57", "pag": 57, "fam": "Escrofulariáceas", "com": ["Alfombrilla"], "sci": "Kickxia elatine (L.) Dum.", "ing": "Fluellen", "partes": [["Tallo", "Ramificado, delgado, postrado y extendi do. de hasta 50 cm de largo, glanduioso-pubescente"], ["Hojas", "Glanduloso-pubescentes, pecioladas, la mayoría alternas, ovales, bastadas en la base: las infenores a veces opuestas, ovales: las superiores casi sagitadas, más cortas que los pecíolos"], ["Flores", "Blanco-amarillentas, axilares, pediceladas"], ["Fruto", "Cápsula globosa; semillas numerosas, alveolado - retí cu ladas"]], "ciclo": "Anual; florece desde diciembre a enero", "prop": "Por semillas", "hab": "Se le encuentra en cereales de grano pequeño, aunque con poca frecuencia", "ori": "Europa. m o t a : Poco", "nota": ""}, {"id": "m58", "pag": 58, "fam": "Escrofulariáceas", "com": ["Belardia", "Cuatro Caras"], "sci": "Bellardia trixago (L.) All.", "ing": "", "partes": [["Tallo", "Erecto, frecuentemente ramificado, de 15 a 60 cm de alto, cubierto de pelos tiesos y rígidos"], ["Hojas", "Sésiles, opuestas, dentadas, cubiertas de pelos tiesos y rígidos, lineares a linear-lanceoladas, generalmente obtusas"], ["Flores", "Blancas, en espigas densas"], ["Fruto", "Cápsula con numerosas semillas poli morfas, superficialmente rugosas, de 0.5 a 0.7 mm de largo"]], "ciclo": "Anual; florece en noviembre", "prop": "Por semillas", "hab": "Se le encuentra en trigo y praderas naturales de secano", "ori": "Europa", "nota": "introducida hace unos 40 anos a ta provincia de Nuble; ha Invadido en poco tiempo, debido a ia pequenez de sus seminas, grandes áreos de terreno, en la IX Región se le encuentra principalmente en la provincia de Malleco"}, {"id": "m59", "pag": 59, "fam": "Escrofulariáceas", "com": ["Hierba del Paño", "Propa Gaci On"], "sci": "Verbascum thapsus L.", "ing": "Common mullein", "partes": [["Tallo", "Erecto, de hasta 2 m de alto"], ["Hojas", "Densamente pubescentes; las radicales en roseta, de 15 a 30 cm de largo, dentadas, aovadas u obovadas. obtusas, enteras o finamente crenadas, cortamente pecioladas; las caullnares sésiles, alternas, oblongasladas. cuya base se prolonga hada abajo a lo largo del tallo"], ["Flores", "Amarillas, en radmos densos"], ["Fruto", "Cápsula globosa, semillas de forma columnar, de 0.5 a 0.8 mm de largo, anstadas, onduladas longitudinalmente; cafe"]], "ciclo": "Bianual; florece desde noviembre a febrero", "prop": "", "hab": "Se le encuentra en praderas naturales, con pre terencia en suelos arenosos y pedregosos o lanceo", "ori": "Europa y Asia", "nota": ""}, {"id": "m60", "pag": 60, "fam": "Escrofulariáceas", "com": ["Mitrun"], "sci": "Verbascum virgatum Stokes", "ing": "Moth mullein", "partes": [["Tallo", "Erecto, sencillo, poco ramoso, de 50 a 200 cm de alto, cubierto de pelos glandulosos simples. '"], ["Hojas", "Radicales en roseta; las caulinares Infe riores pecioladas. oblongo-dentadas. alternas; las caulinares superiores sésiles, abrazadoras, agudas"], ["Flores", "Amarillas, en racimo, en las axilas de las hojas supenores"], ["Fruto", "Cápsula globosa; semilla de forma columnar. de 0.5 a 0.8 mm de largo, base trunca da, cubierta por filas de cavidades"]], "ciclo": "Bianual; florece desde noviembre a febrero", "prop": "Por semillas", "hab": "Se le encuentra en praderas naturales, principalmente en suelos pedregosos, arenosos y secos", "ori": "Europa y Asia", "nota": ""}, {"id": "m61", "pag": 61, "fam": "Escrofulariáceas", "com": ["Veronica"], "sci": "Veronica persica Poir.", "ing": "Birdseye speedwell", "partes": [["Tallo", "Postrado o ascendente, delgado, de 10 a 30 cm de largo, pubescente, c o r ramificaciones básales"], ["Hojas", "Alternas, redondas u ovaladas, ligeramente pilosas, con bordes dentados, cortamente pecioladas o sésiles; las superiores alternas, las inferiores opuestas"], ["Flores", "Azules, solitarias, pecioladas. en las axilas de las hojas"], ["Fruto", "Cápsula reniforme; semillas ancha mente elípticas, cóncavas en una cara, amando pálidas"]], "ciclo": "Anual; florece desde noviembre a enero", "prop": "Por semillas", "hab": "Frecuente en trigo, raps y hortalizas", "ori": "Europa y Asia", "nota": ""}, {"id": "m62", "pag": 62, "fam": "Euforbiáceas", "com": ["Pichoa", "Pichoga"], "sci": "Euphorbia peplus L.", "ing": "Petty spurge", "partes": [["Tallo", "Erecto, glabro, ramificado desde la base. de 10 a 30 cm de alto, verde a rojizo Hoias: Alternas, obovado-espatuladas. atenuadas en pecíolo; las supenores opuestas. ovaladas"], ["Flores", "Amarillas, reunidas en ciatios formando ctmas d cotómicas"], ["Fruto", "Cápsula de 2 por 2 mm; semillas oblon gas, hexagonales, de 1 5 mm de largo, con tres a cinco alveolos a cada lado"]], "ciclo": "Anual; florece desde noviembre a diciembre", "prop": "Por semillas", "hab": "Se le encuentra en praderas degradadas, aunque con poca frecuencia", "ori": "Europa", "nota": "Venenosa para ios animales y el hombre, al estado fresco o seco, detxdo a que contiene eufortxna, sustancia venenosa de"}, {"id": "m63", "pag": 63, "fam": "Euforbiáceas", "com": ["Pichoa", "Pichoga"], "sci": "Euphorbia helioscopia L.", "ing": "Sun spurge", "partes": [["Tallo", "Erecto, generalmente simple, ramoso en la parte superior, de 10 a 50 cm de alto, glabrescente, verde"], ["Hojas", "O bovado-espatuladas, obtusas, aserradas en la mitad superior, verde claras"], ["Flores", "Amanllas, reunidas en datios"], ["Fruto", "Cápsula de 2.5 por 3.5 mm; semillas de 2 mm de largo, reticuladas, rugosas"]], "ciclo": "Anual: florece desde diciembre a enero", "prop": "Por semillas", "hab": "Se le encuentra en praderas degradadas, aun que con poca frecuencia", "ori": "Europa", "nota": "Venenosa para ios animales y el hombre, al estado fresco o seco, debido a que contiene eutorbma. sustancia venenosa del tipo de ios resinoides y otras desconocidas"}, {"id": "m64", "pag": 64, "fam": "Geraniáceas", "com": ["Core - Core", "Habi Tat"], "sci": "Geranium core-core Steud.", "ing": "", "partes": [["Raíz", "Gruesa y leñosa"], ["Tallo", "Ramificado, tendido o decumbente, de 15 a 30 cm de largo, cubierto de pelos recosta dos"], ["Hojas", "Largamente peaoladas. acortándose hacia el extremo de los tallos; lámina circular con cinco a siete lóbulos profundamente trífidos. con forma de cuna en la base, obtusos y dentados en el ápice, glabros o pubescentes"], ["Flores", "violáceas, dispuestas sobre peduncu los bifloros en la axila de las hojas"], ["Fruto", "Con cinco nuecesillas, con una semilla cada una, finamente reticulada"]], "ciclo": "Perenne: florece desde septiembre a octubre", "prop": "Por semillas", "hab": "", "ori": "Chile", "nota": ""}, {"id": "m65", "pag": 65, "fam": "Hipericáceas", "com": ["Hierba de San Juan", "Alfalfa Argentina"], "sci": "Hypericum perforatum L.", "ing": "Common St. John's-wort", "partes": [["Raíz", "Profundizados"], ["Tallo", "Numeroso, erecto a decumbente, de 30 a 80 cm de alto, glabro, ramificado, condos aristas prominentes, con nudos rodeados por un anillo"], ["Hojas", "Sésiles o casi sésiles, opuestas, aovadas a lineares, de 1 a 2.5 cm de largo, glabras, con pequeños puntos traslúcidos"], ["Flores", "Amarillas, reunidas en cimas"], ["Fruto", "Cápsula trilocular; semillas cilindricas. de 1 mm de largo, cubiertas de filas longitudina les de pequeñas depresiones, cafó oscuro a n an as"]], "ciclo": "Perenne: florece desde diciembre a enero", "prop": "Por semillas y estolones", "hab": "Frecuente en trigo y praderas de secano", "ori": "Europa", "nota": "Maleza prohibida según la Ley do Semillas vigente; su ingestión por los anímeles hace que lleguen a ser extremadamente sensibles a la luz. especialmente los de color Diana"}, {"id": "m66", "pag": 66, "fam": "Juncáceas", "com": ["Junquillo"], "sci": "Juncus bufonius L.", "ing": "Toad rush", "partes": [["Tallo", "Corto, subterráneo, transformado en rizoma"], ["Hojas", "Básales, estrechamente lineares, de 3 a 15 cm de largo, con la base envainadora"], ["Flores", "Dispuestas en panículas cortas, sobre ejes redondeados, verdes, de 10 a 45 cm de alto"], ["Fruto", "Cápsula pequeña, aovada-elíptica; semillas obovoídeas. de 0.35 a 0 45 mm de largo"]], "ciclo": "Anual; florece desde noviembre a didembre", "prop": "Por semillas", "hab": "Se le encuentra a menudo en praderas recién establecidas, especialmente en suelos arcillo sos, húmedos y compactados, donde el crecimiento de las especies forrajeras se resiente; en los últimos años se ha encontrado con fre cuencia en cultivos de raps y trigo", "ori": "Cosmopolita", "nota": "Hasta antes de la a panoón de la panícula, a menudo es contundida por una Gramínea, tas seminas son muy pe quenas, con alrededor de SO m illones por kilogramo"}, {"id": "m67", "pag": 67, "fam": "Juncáceas", "com": ["Junquillo"], "sci": "Juncus procerus E. Mey.", "ing": "Rush", "partes": [["Tallo", "Corto subterráneo, transformado en rizoma"], ["Hojas", "Básales, frecuentemente reducidas a vainas, coriáceas, café claras"], ["Flores", "Dispuestas en panículas cortas, sobre ejes redondeados, verdes, de 30 a 120 cm de largo o más. terminados en un largo apéndice apical punzante"], ["Fruto", "Cápsula pequeña, aovado-elíptica; se m illas ovaladas, de 0.4 mm de largo"]], "ciclo": "", "prop": "Por semillas y rizomas: florece desde noviembre a diciembre", "hab": "Frecuente en praderas, pnnclpalmente en sue los con mal drenaje o napa freática alta, donde forma matas densas y apretadas", "ori": "Sudamérlca 67", "nota": ""}, {"id": "m68", "pag": 68, "fam": "Labiadas (Lamiáceas)", "com": ["Gallito"], "sci": "Lamium amplexicaule L.", "ing": "Henbit", "partes": [["Tallo", "Decumbente, tetragonaJ, de hasta 30 cm de alto, con numerosas ramificaciones básales, glabro en la base y pubescente en la parte superior, frecuentemente con raíces en los nudos nfariorM"], ["Hojas", "Redondas, profundamente crenadas, pubescentes en ambas caras; las inferiores pedoladas. las superiores sésiles, amplexicaules"], ["Flores", "Rosadas, púrpuras, dispuestas en fal sos verticilos"], ["Fruto", "Formado por cuatro nuecesillas, de 2 mm de largo, cafesosas. con semillas pequeñas encerradas por la nuez"]], "ciclo": "Anual: florece desde diciembre a enero", "prop": "Por semillas y tallos rastreros", "hab": "Se le encuentra en cultivos escardados, aunque con poca frecuencia", "ori": "Europa y oeste de Asia", "nota": ""}, {"id": "m69", "pag": 69, "fam": "Labiadas (Lamiáceas)", "com": ["Hierba Mora", "Hierba Negra", "Bruñela"], "sci": "Prunella vulgaris L.", "ing": "Heal-all", "partes": [["Tallo", "Decumbente, ramificado, de hasta 50 cm de largo, más o menos pubescente"], ["Hojas", "Opuestas, aovadas a aovado-rombicas. enteras o crenadas, cuneiformes, pecioladas. más o menos pubescentes"], ["Flores", "Azules, rara vez blancas, agrupadas en espigas terminales, generalmente sustenta das por hojas"], ["Fruto", "Nuez: semilla obovoídea, de 1 6 a 2.2 mm de largo, ligeramente aplanada y angulosa terminada en una carúncula aguda y blanca superficie lisa"]], "ciclo": "Perenne, florece desde diciembre a febrero", "prop": "Por semillas y estolones", "hab": "Frecuente en praderas, especialmente en sue los pesados y húmedos", "ori": "Europa", "nota": ""}, {"id": "m70", "pag": 70, "fam": "Leguminosas (Fabáceas)", "com": ["Arvejilla"], "sci": "Vicia benghalensis L.", "ing": "", "partes": [["Tallo", "Erecto, de 30 a 80 cm de alto, piloso Ho|as: Pubescentes, con cinco a nueve pares de folíolos de 10 a 25 mm de largo, lineares hasta largamente ovales, en el ápice corta mente mucronados"], ["Flores", "Azul-púrpura, de tres a diez que se abren casi todas al mismo tiempo, en racimos alargados, cortamente pediceladas"], ["Fruto", "Legumbre, de 2.5 a 4 cm de largo por 1 cm de ancho, café, pilosa, afilada hacia el ápice, con tres a cinco semillas en su interior"]], "ciclo": "Anual o perenne; florece desde noviembre a enero", "prop": "Por semillas", "hab": "Frecuente en leguminosas de grano, trigo y raps", "ori": "Europa", "nota": ""}, {"id": "m71", "pag": 71, "fam": "Leguminosas (Fabáceas)", "com": ["Arvejilla"], "sci": "Vicia sativa L.", "ing": "Common vetch", "partes": [["Hojas", "Compuestas, con cuatro a ocho pares de folíolos, con raquis terminado en zarcillo; folíolos obovado-oblongos, pubescentes, de 0.5 a 2 mm de largo, con una escotadura, trun cados o apicuiados en el ápice"], ["Flores", "Rojo-violaceo, dispuestas en racimos de una a tres flores, sesiies, en las axilas de las hojas"], ["Fruto", "Legumbre dehiscente, café-amanlk) a negro, glabro o pubescente; semillas redondea das, angulosas, de 4 mm de diámetro"]], "ciclo": "Anual; florece desde diciembre a enero", "prop": "Por semillas", "hab": "Frecuente en cereales de grano pequeño, legumiñosas de grano y raps", "ori": "Europa", "nota": ""}, {"id": "m72", "pag": 72, "fam": "Leguminosas (Fabáceas)", "com": ["Arvejilla"], "sci": "Vicia hirsuta (L.) S.F. Gray", "ing": "Tiny vetch", "partes": [["Tallo", "Trepador, débil, de 20 a 70 cm de largo"], ["Hojas", "Compuestas, con cuatro a diez pares de folíolos lineares o aovado-oblongos, de 5 a 10 mm de largo por 1 a 3 mm de ancho"], ["Flores", "Blancas, con manchas de un ligero tinte púrpura, dispuestas en racimos"], ["Fruto", "Legumbre de 6 a 11 mm de largo por 3 a 5 mm de ancho, negra, generalmente pubes cente y oondos semillas"]], "ciclo": "Anual, florece desde diciembre a enero", "prop": "Por semillas", "hab": "Frecuente en trigo y raps", "ori": "Europa", "nota": ""}, {"id": "m73", "pag": 73, "fam": "Leguminosas (Fabáceas)", "com": ["Galega"], "sci": "Galega officinalis L.", "ing": "Goat's-rue", "partes": [["Tallo", "Ramificado, erecto, de 50 a 150 cm de alto, glabro o ralamente pubescente"], ["Hojas", "Compuestas, con seis o doce pares de folíolos enteros, linear-elípticos, terminados en una punta aguda y alargada, opuestos o casi opuestos"], ["Flores", "Azules, en racimos axilares y terminales en cada rama"], ["Fruto", "Legumbre; semillas linear-oblongas. de 3 a 4 mm de largo, lisas"]], "ciclo": "Perenne; florece desde diciembre a febrero", "prop": "Por semillas", "hab": "Se le encuentra en praderas naturales, especialmente en terrenos húmedos", "ori": "Europa", "nota": "M a le ra prohibía"}, {"id": "m74", "pag": 74, "fam": "Leguminosas (Fabáceas)", "com": ["Pica-Pica", "Carrumba", "Espinillo-Aliaga"], "sci": "Ulex europaeus L.", "ing": "Gorse", "partes": [["Raíz", "Pro fun diza do s"], ["Tallo", "Principal erecto ascendente, leñoso, de 1 a 3 m de alto, de hasta 10 cm de diámetro. densamente ramoso en las partes más jovenes y descubierto en la base; ramas jóvenes pubes cernee"], ["Hojas", "Reducidas a un pecíolo espinoso, estipulas ausentes"], ["Flores", "Amarillas"], ["Fruto", "Legumbre dehiscente, densamente pilo sa; semillas bnllantes, de 2 a 3 mm de largo con una pequeña ranura donde va un apéndice de color mas claro"]], "ciclo": "Perenne; florece desde abril a noviembre", "prop": "Por semillas", "hab": "Frecuente en suelos donde se desarrolla una ganadería de tipo extensivo, suelos de aptitud forestal e improductivos, donde forma matorrales densos", "ori": "Europa", "nota": "Introducida al país a principios del siglo pasado para ser utilizada como ton ajera y cerco vivo; es una de las malezas arbustivas de m ayor impó rtan os en la VIII, IX y X Ramonea"}, {"id": "m75", "pag": 75, "fam": "Leguminosas (Fabáceas)", "com": ["Retamillo", "Lluvia de Oro", "Genista"], "sci": "Teline monspessulana (L.) K. Koch (sin. Cytisus monspessulanus)", "ing": "Montpellier broom", "partes": [["Tallo", "Leñoso, erecto, de h asta 4 m de altura"], ["Hojas", "Compuestas, de 8 a 20 mm de largo, pecioladas; folíolos anchos, obovados, alter nos. con pelos ralos o densos en ambas super ficies, especialmente el envés"], ["Flores", "Amarillas, en pequeñas umbelas"], ["Fruto", "Legumbre pilosa, semillas redondo-cuadrangulares, de 2 a 3 mm de diámetro"]], "ciclo": "Perenne; florece desde abril a noviembre", "prop": "Por semillas", "hab": "Frecuente en suelos de aptitud forestal, en suelos donde se desarrolla una ganadería de tipo extensivo e Improductivos", "ori": "Europa", "nota": ""}, {"id": "m76", "pag": 76, "fam": "Liliáceas", "com": ["Pasto Ajo", "Ajo Silvestre", "Ajillo"], "sci": "Allium vineale L.", "ing": "Wild garlic", "partes": [["Tallo", "Transformado en un bulbo carnoso, subterráneo"], ["Hojas", "Angostas, huecas, céreas, redondeadas, en número dedos a cuatro"], ["Flores", "Azules, en inflorescencias umbeladas, de 2 a 5 cm de diámetro, sobre escapos de 30 a 90 cm de alto, lisos y céreos Cuando jóvenes rodeadas por una bráctea y en la madurez, se forman numerosos bulbillos aéreos"], ["Fruto", "Cápsula, de 3 a 3.5 mm de largo, con semilla que se forma sólo ocasionalmente; negra"]], "ciclo": "Perenne; florece desde noviembre a diciembre", "prop": "Por bulbos aéreos, bulbos subterráneos y ocasionalmente por semillas", "hab": "Frecuente en cultivos establecidos en otoño e Invierno, especialmente trigo; también es frecuente en praderas., ORIGEN: Probablemente del área del Mar Me diterráneo", "ori": "Probablemente del área del Mar Me diterr", "nota": "Maleza prohibida según la Ley d e Senv lias vigente actualmente es una de las malezas da mayor importancia en tngo en la IX Región, debido a que los butoos ádreos son ditlcites de separar de los granos, a los que transmite un olor y sabor a a|o. que impide su comercialización, este olor y sabor a ajo tamtxen puede transmitirse a la carne, la leche y sus derivados"}, {"id": "m77", "pag": 77, "fam": "Papaveráceas", "com": ["Dedal de Oro", "Amapola"], "sci": "Eschscholzia californica Cham.", "ing": "California poppy", "partes": [["Raíz", "Gruesa y leñosa"], ["Tallo", "Glabro, de 20 a 50 cm de alto, contemendo un látex amargo"], ["Hojas", "Largamente pecioladas; lámina de 2 a 6 cm de largo, dividida en pequeños segmentos lineares u oblongos"], ["Flores", "Amarillas, solitarias, sobre pedúnculos en las axilas de las hojas"], ["Fruto", "Cápsula dehiscente; semillas globosas. de 2 mm de diámetro, de superficie reticulada"]], "ciclo": "Anual o perenne; florece desde diciembre a marzo", "prop": "Por semillas", "hab": "Frecuente en los terraplenes de la linea férrea desde donde invade terrenos cultivados", "ori": "Norteaménca", "nota": "En la IX Región píeseme principalmente en la pro vinoB óe Malleco"}, {"id": "m78", "pag": 78, "fam": "Plantagináceas", "com": ["Llanten", "Siete Venas Mayor"], "sci": "Plantago major L.", "ing": "Broadleaf plantain", "partes": [["Tallo", "Corto, reducido, que no alcanza la superficie"], ["Hojas", "En roseta, aovado-elípticas, enteras o irregularmente dentadas, glabras, con cinco a siete venas prominentes, pecíolos anchos, alados, frecuentemente más cortos que la lámina"], ["Flores", "En espiga terminal densa, sobre escapos de 20 a 40 cm de largo"], ["Fruto", "Cápsula muy pequeña de dehiscencia transversal; semillas pardas, de i a 1.5 mm de largo, con líneas radiales hacia el centro de una cicatriz"]], "ciclo": "Perenne; florece desde diciembre a febrero", "prop": "Por semillas", "hab": "Se le encuentra en praderas, aunque con poca frecuencia", "ori": "Europa", "nota": "Sus semillas son difíciles de separar de las de Legu minosas forrajeras"}, {"id": "m79", "pag": 79, "fam": "Plantagináceas", "com": ["Siete Venas", "Llanten"], "sci": "Plantago lanceolata L.", "ing": "Buckhorn plantain", "partes": [["Tallo", "Corto, reducido, que no alcanza ¡a superficie"], ["Hojas", "Dispuestas en roseta, peciolo canalicu lado; lámina lanceolada u oblongo-lanceolada, entera o denticulada, recorrida generalmente por tres o cinco venas"], ["Flores", "En espiga terminal densa, ovoides o allndncas, sobre escapos de 10 a 60 cm de largo"], ["Fruto", "Cápsula muy pequeña de dehiscencia transversal; semillas en lorma de bote, de 1 a 2 mm de largo, con una cicatriz en el centro, pardas"]], "ciclo": "Perenne; florece desde octubre a febrero", "prop": "Por semillas", "hab": "Frecuente en praderas y en cultivos, principalmente trigo", "ori": "Europa y norte de Asia", "nota": "Sus semilles son difíciles de separar de las semillas de Gramíneas y de Leguminosas forrajeras"}, {"id": "m80", "pag": 80, "fam": "Poligonáceas", "com": ["Duraznillo"], "sci": "Polygonum persicaria L.", "ing": "Ladysthumb", "partes": [["Tallo", "Erecto o decumbente, de 20 a 80 cm de alto, glabro, rojizo"], ["Hojas", "Alternas, generalmente con manchas triangulares o lunares en la mitad del haz. lanceoladas, ciliadas en el margen y el nervio central; ócreas ciliadas"], ["Flores", "Rojas o blancas, en espigas terminales"], ["Fruto", "Nuez; semillas aplanadas, anchamente ovaladas en la base, piramidales en el ápice, de 2 a 2.5 mm de largo negras, brillantes"]], "ciclo": "Anual; florece desde diciembre a marzo", "prop": "Por semillas", "hab": "Frecuente en toda clase de cultivos y praderas recién establecidas", "ori": "Europa", "nota": "Actualmente, ampliamente distribuida en la IX y X Regiones, donde compile fuertemente con Ws cultivos, prmcipamente establecidos en pnmsvera"}, {"id": "m81", "pag": 81, "fam": "Poligonáceas", "com": ["Enredadera", "Porotillo"], "sci": "Polygonum convolvulus L. (sin. Bilderdykia convolvulus)", "ing": "Wild buckwheat", "partes": [["Tallo", "Débil estriado, de hasta más de 1 m de largo, que se enrosca alrededor de un sosten"], ["Hojas", "Alternas, pecioladas, de 2 a 5 cm de largo, en forma de punta de flecha, con lóbulos divergentes en la base. Ocreas pequeñas y glabras"], ["Flores", "Blanco-verdosas, pequeñas, dispuestas en racimos sueltos, ampliamente dispersas a través del tallo"], ["Fruto", "Nuez con tres ángulos; semillas negras, delados convexos, de 3 a 4 mm de largo"]], "ciclo": "Anual: florece desde diciembre a febrero", "prop": "Por semillas", "hab": "Frecuente en toda clase de cultivos y praderas recién establecidas", "ori": "Europa", "nota": ""}, {"id": "m82", "pag": 82, "fam": "Poligonáceas", "com": ["Romaza"], "sci": "Rumex crispus L.", "ing": "Curly dock", "partes": [["Raíz", "Gruesa y profundizadora"], ["Tallo", "Erecto, de 50 a 100 cm de alto, glabro"], ["Hojas", "Largamente pecíoladas; las básales cuatro a cinco veces más largas que anchas, estrechamente lanceoladas, agudas, generalmente cuneiformes en la base, crespas en el margen"], ["Flores", "En glomérulos aproximados formando en conjunto una panícula densa, generalmente sin hojas, de color verde a rojizo"], ["Fruto", "Nuez triangular, de 2 mm de largo, con brácteas m embranosas y aladas"]], "ciclo": "Perenne; florece desde noviembre a enero", "prop": "Por semillas y trozos de raíces", "hab": "Frecuente en praderas y cultivos establecidos después de praderas, principalmente trigo", "ori": "Europa", "nota": ""}, {"id": "m83", "pag": 83, "fam": "Poligonáceas", "com": ["Romaza"], "sci": "Rumex pulcher L.", "ing": "Fiddle dock", "partes": [["Raíz", "Gruesa y profundizados"], ["Tallo", "Ramtficado. de 30 a 60 cm de alto, glaora"], ["Hojas", "Pecioladas; las Inferiores oblongas, esnanguiadas hacia su mitad en forma de víolin obtusas; las superiores linear-lanceoladas -V"], ["Flores", "\\ En glomérulos y axilares, V a Idispuestos en \\JL' una panícula laxa de ramas divergentes, verde < !% j ? 1 • a rojiza - V"], ["Fruto", "Nuez triangular, de 2.5 a 3 mm de largo, lisa, valvas del fruto con cinco a diez dientes marginales"]], "ciclo": "Perenne; florece desde noviembre a diciembre", "prop": "Por semillas y trozos de ralees", "hab": "Frecuente en praderas y cultivos establecidos después de praderas, principalmente trigo", "ori": "Europa", "nota": ""}, {"id": "m84", "pag": 84, "fam": "Poligonáceas", "com": ["Sanguinaria", "Pasto del Pollo"], "sci": "Polygonum aviculare L.", "ing": "Prostrate knotweed", "partes": [["Tallo", "Rastrero o decumbente, de 5 a 30 cm de largo, rara vez erecto, ramificado, con nudos prominentes cubiertos por una estructura m embranosa"], ["Hojas", "Alternas, lanceoladas o aovado-lanceoladas. con peciolo muy corto; las del tallo prin cipal más largas que las de las ramas"], ["Flores", "Blanco-verdosas a blanco-rojizas, muy pequeñas, en las axilas de las hojas"], ["Fruto", "Nuez con tres ángulos; semilla brillante, lisa, café-rojiza a café oscura, de 2.5 a 3 mm de largo"]], "ciclo": "Anual; florece desde diciembre a marzo", "prop": "Por semillas", "hab": "Frecuente en cualquier época del arto, en toda dase de cultivos y praderas redén establecidas", "ori": "Europa", "nota": "Actualmente, es una de las m a le ras de ho|a ancha m ás difundidas en la IX y X Regiones"}, {"id": "m85", "pag": 85, "fam": "Poligonáceas", "com": ["Vinagrillo", "Romacilla"], "sci": "Rumex acetosella L.", "ing": "Red sorrel", "partes": [["Tallo", "Numeroso, erecto o decumbente, de 20 a 60 cm de alto, glabro, con ramificaciones ba sales a nivel del suelo, rastrero que da ongen a nuevas plantas"], ["Hojas", "Largamente pecioladas, lanceoladas, de 2 a 6 cm de largo, condos lóbulos divergentes en la base, con Ocreas membranosas"], ["Flores", "En panículas desprovistas de nojas mictalmente verde y luego rojiza a amanllenta"], ["Fruto", "Nuez con tres ángulos; semilla lisa, brl liante, café-rojiza, de 1 a 1.3 mm de largo"]], "ciclo": "Perenne; florece desde diciembre a enero", "prop": "Por semillas y rizomas", "hab": "Frecuente en praderas y en toda clase de culBV06", "ori": "Europa y Asia", "nota": "Es una de las malezas de hoja ancha mas difundidas en (a IX y X Regiones, se le considera indicadora de suelos ácidos, persistente en suelos con mal drenaje y ba|a fertilidad. su semilla es (Xilo id e separar de las de Leguminosas tórratetas"}, {"id": "m86", "pag": 86, "fam": "Portulacáceas", "com": ["Ver DO Lag A"], "sci": "Portulaca oleracea L.", "ing": "Purslane", "partes": [["Tallo", "Tendido, ramoso, de 10 a 30 cm de largo suculento"], ["Hojas", "Sésiles, espatuladas gruesas y suculentas, de 5 a 25 mm de largo; las inferiores alternas, las superiores opuestas"], ["Flores", "Amarillas, sésiles,en las axilas de las hojas, solitarias o en número dedos o tres, pequeñas"], ["Fruto", "Pixidio; semillas rugosas, cóncavas en su parte angosta, anchamente ovaladas, de 0.7 mm de diámetro, negras"]], "ciclo": "Anual; florece desde enero a abril", "prop": "Por semillas", "hab": "Frecuente en cultivos hortícolas establecidos en pnmavera y verano", "ori": "Europa", "nota": "Las floro» so abroo solamente durante un corto periodo da tiempo en la» macanas soleadas"}, {"id": "m87", "pag": 87, "fam": "Portulacáceas", "com": ["Vinagrillo", "Lengua de Serpiente"], "sci": "Calandrinia compressa Schrad.", "ing": "Calandrinia", "partes": [["Tallo", "Uno o varios, erectos o tendidos en la base, hasta 20 cm de alto, con hojas pequeñas y angostas"], ["Hojas", "Inferiores en roseta, gruesas, espátulado - lineares, de 5 a 10 cm de largo; las superio res lineares"], ["Flores", "Púrpura, hacia el extremo de los tallos, de 1 a 2 cm de diámetro"], ["Fruto", "Cápsulas; semillas negras, punteadas, lustrosas, comprimidas"]], "ciclo": "Anual; florece desde octubre a noviembre", "prop": "Por semillas", "hab": "Se le encuentra en trigo, leguminosas de grano y praderas recién establecidas, aunque en niveles de infestación bajos", "ori": "América, 87", "nota": ""}, {"id": "m88", "pag": 88, "fam": "Primuláceas", "com": ["Pimpinela Escarlata"], "sci": "Anagallis arvensis L.", "ing": "Scarlet pimpernel", "partes": [["Tallo", "Numeroso, saliendo desde la base, postrado o ascendente, de 10 a 25 cm de largo. glabro, con cuatro ángulos"], ["Hojas", "Sésiles, opuestas, enteras, aovadas, de 1 a 2 cm de largo"], ["Flores", "Naranjo o rojo, axilares, pedunculadas. solitarias"], ["Fruto", "Pixidio; semillas elípticas, con tres ángulos, de 1 mm de largo, superficie rugosa, cafó"]], "ciclo": "Anual; florece desde noviembre a enero", "prop": "Por semillas", "hab": "Se le encuentra en praderas recién establecí das y en cultivos de trigo, aunque con poca frecuencia", "ori": "Europa", "nota": ""}, {"id": "m89", "pag": 89, "fam": "Ranunculáceas", "com": ["Boton de Oro"], "sci": "Ranunculus repens L.", "ing": "Creeping buttercup", "partes": [["Tallo", "Hueco, grácil, erecto o decumbente, de 20 a 50 cm de largo, glabrescente. estriado, con estolones largos que arraigan en los nudos"], ["Hojas", "Básales aovado-triangulares. con pe cíolos largos y ensanchados, con lóbulos aserrados o dentados; hojas caullnares semejantes a las básales, pero más pequeras y con seg mentos menos divididos, hasta enteros, pubescentes. Florea: Amanllas. brtllantes, en cimas con po cas flores"], ["Fruto", "Compuesto de numerosos aquenios, de 2 mm de largo, redondos"]], "ciclo": "Perenne; florece desde diciembre a enero", "prop": "Por semillas y estolones", "hab": "Frecuente en praderas permanentes, especialmente en suelos húmedos", "ori": "Europa. 89", "nota": ""}, {"id": "m90", "pag": 90, "fam": "Rosáceas", "com": ["Zarzamora", "Mora", "Murra"], "sci": "Rubus ulmifolius Schott", "ing": "Blackberry", "partes": [["Tallo", "Leñoso, anguloso, de hasta varios metros de largo, cubierto con numerosas espinas"], ["Hojas", "Compuestas, con tres a cinco folíolos, alternas: folíolos aovados, aserrados en el m ar gen. terminados en una punta aguda y alargada, con el envés albo y cubierto de pelos lano sos m uy apretados"], ["Flores", "Blancas o rosadas, en panículas terminales"], ["Fruto", "Redondeado, de 1.5 a 2.5 cm de diámetro, formado por numerosas drupas pequeñas"]], "ciclo": "Perenne: florece desde diciembre a enero", "prop": "Por semillas y rizomas", "hab": "Frecuente en bosques artificiales, praderas naturales y terrenos improductivos", "ori": "Europa", "nota": "Introducida al pata on el año 1859 para ser utilizada como cerco vivo, actualmente, ampliamente distribuida en la IX y X Regiones sus frutos son comesltblos"}, {"id": "m91", "pag": 91, "fam": "Rubiáceas", "com": ["Azulillo"], "sci": "Sherardia arvensis L.", "ing": "Field madder", "partes": [["Tallo", "Ramoso, tendido, de 30 cm de largo. pubescente, aristado"], ["Hojas", "Insertas en el tallo en número de cuatro a seis en un mismo nivel, linear-lanceoladas, agudas y punzantes en el ápice, pubescentes pequeñas"], ["Flores", "Lila claro, reunidas en cabezuelas y rodeadas por un involucro"], ["Fruto", "Seco, cónico hacia la base, en el ápice rodeado por dientes sobresalientes, cubierto por pelos irregulares, con una semilla en su interior"]], "ciclo": "Anual; florece en diciembre", "prop": "Por semillas", "hab": "Se le encuentra en trigo, aunque con poca fre cuencia y en niveles de infestación bajos", "ori": "Europa y Asia", "nota": ""}, {"id": "m92", "pag": 92, "fam": "Solanáceas", "com": ["Chamico"], "sci": "Datura stramonium L.", "ing": "Jimson weed", "partes": [["Tallo", "Ramoso, erecto, de 40 a 100 cm de alto, glabro"], ["Hojas", "Alternas, lámina de 8 a 12 cm de largo, atenuadas en peciolo, aovadas, desigualmente recortado-dentadas, agudas, cuando nuevas pubescentes en los nervios y márgenes"], ["Flores", "Blancas o violáceas, grandes, solitarias, en la bifurcación del tallo"], ["Fruto", "Cápsula con aguijones gruesos, no ma yores de 1 cm; semillas de superficie irregular, de forma semicircular hasta reniformes, de 4 mm de largo, negras"]], "ciclo": "Anual; florece desde diciembre a febrero", "prop": "Por semillas", "hab": "Frecuente en cultivos escardados establecidos en primavera y verano", "ori": "Cosmopolita", "nota": "Venenosa pera los animales y el nombre, al estado fresco o seco, debido a que contine atropina, ruosoamm a y vanos oíros compuestos venenosos del upo de ios alcaloides"}, {"id": "m93", "pag": 93, "fam": "Solanáceas", "com": ["Hierba Mora", "Llague", "Tomatillo"], "sci": "Solanum nigrum L.", "ing": "Black nightshade", "partes": [["Hojas", "Alternas, pecloladas, aovadas o aovado-lanceoladas, enteras o sinuoso-dentadas. base cuneiforme"], ["Flores", "Blancas, en cimas axilares"], ["Fruto", "Baya globosa, negra; semillas finamente reticuladas. con una muesca en el ápice, aovadas de 1 7 a 2.2 mm de ancho, amarillas"]], "ciclo": "Anual; florece desde diciembre a marzo", "prop": "Por semillas", "hab": "Frecuente en cultivos hortícolas establecidos en primavera y verano", "ori": "Europa", "nota": "Venenosa para K» ammaies y el hombre (hojas y fruto verde), debido a que contiene solanina. sustancia vene nosa del tipo de los quenaleatolde"}, {"id": "m94", "pag": 94, "fam": "Umbelíferas (Apiáceas)", "com": ["Cicuta", "Barraco"], "sci": "Conium maculatum L.", "ing": "Poison-hemlock", "partes": [["Raíz", "Profunda y leñosa"], ["Tallo", "Hueco, glabro, erecto, de 1 a 2 m de alto, ramificado con manchas oscuras"], ["Hojas", "Pínnaticompuestas. glabras, de 5 a 60 cm de largo, con folíolos pínnatilobados y segmentos aserrados"], ["Flores", "Blancas, en umbela compuesta. Fruto Formado pordos mericarpos indehiscentes, cada uno de 2 a 3 mm de largo, aovado pentagonal, compnmido lateralmente, con eos tillas prominentes"]], "ciclo": "Anual; florece desde octubre a diciembre", "prop": "Por semillas", "hab": "Se le encuentra ocasionalmente en praderas principalmente en suelos fértiles. O R IG EN Europa", "ori": "", "nota": "La planta entera, ai oslado fresco o seco, es vene nosa para loa animales y el hombre, debido a que contiene corvina y vanos otros compuestos venenosos del tipo de los alcaloides"}, {"id": "m95", "pag": 95, "fam": "Umbelíferas (Apiáceas)", "com": ["Zanahoria Silvestre"], "sci": "Daucus carota L.", "ing": "Wild carrot", "partes": [["Raíz", "Gruesa"], ["Tallo", "Erecto, ramoso, de 40 a 100 cm de alto, hueco, cubierto de pelos tiesos y rígidos, estriado"], ["Hojas", "Radicales con peciolo largo, pinnatisectas; las caulinares con pecíolo corto envaina dor"], ["Flores", "Blancas o amarillas, dispuestas en umbela compuesta"], ["Fruto", "Formado pordos mericarpos, con un lado plano y el otro cubierto por dos costillas principales cerdosas y cuatro costillas secunda rias"]], "ciclo": "Anual: florece desde diciembre a marzo", "prop": "Por semillas", "hab": "Se le encuentra en praderas, aunque con poca frecuencia", "ori": "Europa. 95", "nota": ""}, {"id": "m96", "pag": 96, "fam": "Verbenáceas", "com": ["Verbena"], "sci": "Verbena litoralis H.B.K.", "ing": "Verbena", "partes": [["Tallo", "Con cuatro ángulos, erecto, de 100 a 200 cm de alto, ramificado en la parte superior, áspero en los ángulos, glabro o con pelos ralos"], ["Hojas", "Sésiles, oblongo-lanceoladas, atenuadas hacia la base, terminadas en una punta aguda y alargada, las interiores aserradas, las superiores enteras y más cortas"], ["Flores", "Azules, en espigas terminales"], ["Fruto", "Compuesto de cuatro nueces, lineares, de 2 mm de largo cada una"]], "ciclo": "Perenne; florece desde diciembre a marzo", "prop": "Por semillas", "hab": "Frecuente en los bordes de terrenos cultivados", "ori": "América", "nota": ""}, {"id": "m97", "pag": 97, "fam": "Violáceas", "com": ["Violeta", "Pensamiento", "Trinitaria"], "sci": "Viola arvensis Murray", "ing": "Field violet", "partes": [["Tallo", "Ramoso o simple, de 10 a 30 cm de alto, piloso"], ["Hojas", "Alternas, simples, pecioladas, oblongoíanceoladas a aovadas, suavemente crenadoaserradas, de 1.5 a 3 cm de largo, cuneiformes en la base, cortamente pecioladas"], ["Flores", "Am arillo-pálidas, axilares, solitarias, pequeñas, sobre pedúnculos de 5 a 8 cm de largo"], ["Fruto", "Cápsula globosa, glabra; semillas de 1.5 a 1.7 mm de largo"]], "ciclo": "Anual; florece desde octubre a enero", "prop": "Por semillas", "hab": "Frecuente en cualquier época del año. en toda clase de cultivos y praderas recién establecidas", "ori": "Europa. 97", "nota": ""}];
  G.MALEZAS.forEach(m => {
    const nom = m.com.length ? m.com[0] : m.sci;
    const ciclo = /perenne/i.test(m.ciclo) ? 'perenne' : /bianual|bienal/i.test(m.ciclo) ? 'bianual' : /anual/i.test(m.ciclo) ? 'anual' : '';
    m.tipo = /Gram[ií]neas|Junc/.test(m.fam) ? 'angosta' : 'ancha';
    m.cicloTipo = ciclo;
    const fl = (m.partes.find(p => /Flor|Inflorescencia/.test(p[0])) || [, ''])[1].toLowerCase();
    m.color = ['amarill', 'blanc', 'azul', 'lila', 'violá', 'violeta', 'rosad', 'roj', 'púrpura', 'verde'].filter(c => fl.includes(c)).map(c => ({ 'violá': 'violeta', 'roj': 'rojo', 'amarill': 'amarillo', 'blanc': 'blanco', 'rosad': 'rosado' }[c] || c));
    F.push({ id: 'maleza-' + m.id, cat: 'malezas-id', t: nom, sci: m.sci + (m.com.length > 1 ? ' · también: ' + m.com.slice(1).join(', ') : ''),
      res: `${m.fam}. ${m.ciclo ? m.ciclo.charAt(0).toUpperCase() + m.ciclo.slice(1) + '.' : ''} ${m.hab ? 'Hábitat: ' + m.hab + '.' : ''}`.trim(),
      sec: [{ h: 'Cómo reconocerla', p: m.partes.map(p => `${p[0]}: ${p[1]}.`) }, { h: 'Ciclo y propagación', p: [m.ciclo && 'Ciclo: ' + m.ciclo + '.', m.prop && 'Propagación: ' + m.prop + '.', m.ori && 'Origen: ' + m.ori + '.'].filter(Boolean) }].concat(m.nota ? [{ h: 'Nota del autor', p: [m.nota + '.'] }] : []),
      fuentes: ['malezasSur'], maleza: m.id });
  });
  G.FICHAS.push(...F);
  // síntomas nuevos para "¿Qué tengo?"
  G.SINTOMAS.push(
    { id: 'p_cortadas', c: 'papa', o: 'Flores y tallos', t: 'Plantas cortadas a ras de suelo en la emergencia' },
    { id: 'p_baba', c: 'papa', o: 'Hojas', t: 'Hoyos irregulares en hojas con rastro brillante de baba' },
    { id: 'p_minas', c: 'papa', o: 'Hojas', t: 'Galerías blancas serpenteantes dentro de las hojas (sin daño en tubérculos)' },
    { id: 'p_marchita_verde', c: 'papa', o: 'Flores y tallos', t: 'Plantas que se marchitan verdes con el calor y se recuperan de noche' },
    { id: 'p_marchita_unilateral', c: 'papa', o: 'Flores y tallos', t: 'Marchitez y amarillamiento de un solo lado de la planta o del folíolo' },
    { id: 'p_plantas_debiles', c: 'papa', o: 'Potrero', t: 'Manchones de plantas chicas o amarillas, sin causa en el follaje' },
    { id: 'p_quistes', c: 'papa', o: 'Raíces', t: 'Bolitas blancas, doradas o café del tamaño de una cabeza de alfiler en las raíces' },
    { id: 'p_agallas_raiz', c: 'papa', o: 'Raíces', t: 'Agallas o engrosamientos en las raíces' },
    { id: 'p_anillo_vascular', c: 'papa', o: 'Tubérculos', t: 'Anillo café en el tubérculo cortado, con exudado lechoso en los ojos' },
    { id: 'p_pustulas', c: 'papa', o: 'Tubérculos', t: 'Pústulas redondas que sueltan un polvo café' },
    { id: 'p_tub_agallas', c: 'papa', o: 'Tubérculos', t: 'Tubérculos con verrugas, agallas o tumores' },
    { id: 'p_tub_hoyos2', c: 'papa', o: 'Tubérculos', t: 'Hoyos anchos o cavidades redondas roídas en el tubérculo' }
  );
  G.PREGUNTAS.push(
    { cat: 'norma', p: 'Según la norma de papa, ¿cuántas inspecciones como mínimo tiene un semillero?', o: ['Tres', 'Una', 'Dos', 'Cinco'], r: 0, e: 'Entre emergencia y floración, durante la floración y antes de cosecha (punto 8).', f: 'norma-papa' },
    { cat: 'norma', p: '¿Con cuánta anticipación hay que avisar al SAG una aplicación en un semillero de papa?', o: ['24 horas', 'El mismo día', '7 días', 'No es necesario'], r: 0, e: 'Punto 9.3: fecha, hora, producto y tiempo de reingreso, también en el letrero.', f: 'norma-papa' },
    { cat: 'norma', p: '¿Cuántos años sin papa ni solanáceas exige la norma para un semillero?', o: ['4 años', '1 año', '2 años', '10 años'], r: 0, e: 'Punto 10.1; las plantas voluntarias confirman el incumplimiento.', f: 'norma-papa' },
    { cat: 'norma', p: '¿Cuál es la tolerancia de total virosis en campo para C1?', o: ['1,5 %', '0,15 %', '5 %', '3 %'], r: 0, e: 'Cuadro 2: PB1 0,15; PB2-PB3 0,3; B1 0,5; B2 0,6; C1 1,5; C2 3; C3 5.', f: 'norma-papa' },
    { cat: 'norma', p: 'En cereales, ¿cuándo se inspecciona el semillero?', o: ['Entre grano lechoso y grano pastoso', 'En macolla', 'En la siembra', 'Después de la cosecha'], r: 0, e: 'Punto 8.1, antes de que la planta pierda clorofila.', f: 'norma-cereales' },
    { cat: 'norma', p: '¿Qué maleza es causal de rechazo de un semillero de cereales?', o: ['Ajo silvestre (Allium vineale)', 'Ballica', 'Diente de león', 'Llantén'], r: 0, e: 'Punto 10.10 de la Res. 4852/2022.', f: 'norma-cereales' }
  );
})();

// =====================================================================
// CALENDARIO DE APLICACIONES Y CLIMA: código sin pantalla, lo usan la app y el aviso automático (GitHub)
// =====================================================================
const CAL = (() => {
  const TIPOS_AP = { fungicida: 'Fungicidas', insecticida: 'Insecticidas', herbicida: 'Herbicidas', fertilizante: 'Fertilización', foliar: 'Foliares', desecante: 'Desecación' };
const PROGRAMAS_LOTE = { sur: 'Programa fitosanitario del sur', sur5: 'Fitosanitario + insecticidas cada 5 días', lp: 'Calendario La Pampa' };
function tipoDe(obj, prod) {
  const o = (obj + ' ' + prod).toLowerCase();
  if (/follaje|desec|rebrote|reglone|diquat/.test(o)) return 'desecante';
  if (/maleza|paraquat|metribuzina|herbadox|glifosato/.test(o)) return 'herbicida';
  if (/pulg|insect|vector/.test(o)) return 'insecticida';
  if (/tiz|botri|altern|rizoc|desinfec|fusari|sarna/.test(o)) return 'fungicida';
  if (/cal \+|yeso|muriato|kieserita|mezcla|potasio foliar|urea|fertiliz/.test(o)) return 'fertilizante';
  return 'foliar';
}
function eventosPrograma(prog) {
  const ev = [], add = (ddp, prod, obj, dosis, etapa, por, tipo) => ev.push({ ddp, prod, obj, dosis, etapa: etapa || '', por: por || [], tipo: tipo || tipoDe(obj, prod) });
  if (prog === 'lp') {
    G.CAL_LP.surco.forEach(([p, d, o]) => add(0, p, o || 'Rizoctonia, al surco', d, 'Plantación'));
    G.CAL_LP.fungi.forEach(([d, p, dos]) => add(d, p, 'Tizón tardío', dos, ''));
    G.CAL_LP.insect.forEach(([d, p, dos, ag]) => add(d, p, 'Pulgones', `${dos} en ${ag} L de agua/ha`, ''));
    G.CAL_LP.aceite.forEach(([d, ag, l]) => add(d, 'Aceite mineral', 'Pulgones (barrera contra virus no persistentes)', `${String(l).replace('.', ',')} L/ha en ${ag} L de agua`, '', [], 'insecticida'));
  } else {
    G.PROG_FITO.forEach(b => b.filas.forEach(f => { const t = tipoDe(f[1], f[0]); if (prog === 'sur5' && t === 'insecticida') return; add(b.ddp, f[0], f[1], f[2], b.etapa, b.por, t); }));
    if (prog === 'sur5') G.PROG_INSECT.forEach(([d, e, p, dos]) => add(d, p, 'Pulgones', dos, e, [], 'insecticida'));
  }
  G.PROG_MALEZAS.filter(m => !/Desecante/.test(m[2]) || prog === 'lp').forEach(([d, m, p, dos, por]) => add(d, p, 'Malezas', dos, m, [[por, 'programas']], /Desecante/.test(p) ? 'desecante' : 'herbicida'));
  // Fertilización y foliares (G.FERT_PLAN) ya no entran al calendario de aplicaciones: eran de otro programa y no están en bodega.
  // Siguen disponibles como referencia en Calcular → Fertilización.
  const mom = { 'Preplantación': -7, 'Plantación': 0, 'Emergencia': 30, 'Aporca': 25, 'Post floración': 85 };
  if (false) G.FERT_PLAN.forEach(([m, p, d, por]) => add(mom[m] ?? 0, p, m === 'Emergencia' || m === 'Post floración' ? 'Nutrición foliar' : 'Fertilización', d, m, por ? [[por, 'programas']] : [], /foliar|Aminoácidos|Bioestimulante/i.test(p) ? 'foliar' : 'fertilizante'));
  return ev.sort((a, b) => a.ddp - b.ddp);
}
// Clave de un evento del calendario (para quitarlo de una solicitud: norma.omitir)
const claveEv = e => e.ddp + '|' + String(e.prod || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
function cruzarAplicaciones(l, ev, todas) {
  const om = new Set(((l.norma || {}).omitir) || []); ev.omitidas = [];
  for (let i = ev.length - 1; i >= 0; i--) if (om.has(claveEv(ev[i]))) { ev[i].fecha = M.sumarDias(l.fecha_plantacion, ev[i].ddp); ev.omitidas.unshift(ev[i]); ev.splice(i, 1); }
  const apps = (todas || []).filter(a => a.lote_id === l.id).map(a => Object.assign({}, a, { _usada: false }));
  const pal = s => String(s || '').toLowerCase().split(/[\s(+,/]+/).filter(w => w.length > 3);
  ev.forEach(e => {
    e.fecha = M.sumarDias(l.fecha_plantacion, e.ddp);
    const cands = apps.filter(a => !a._usada && Math.abs(M.difDias(e.fecha, a.fecha)) <= 5 && (a.clase === e.tipo || pal(a.producto).some(w => pal(e.prod).includes(w)) || (e.tipo === 'fungicida' && /tizon|botritis|alternaria/.test(a.objetivo || '')) || (e.tipo === 'insecticida' && /pulg/.test(a.objetivo || ''))));
    cands.sort((x, y) => Math.abs(M.difDias(e.fecha, x.fecha)) - Math.abs(M.difDias(e.fecha, y.fecha)));
    if (cands[0]) { cands[0]._usada = true; e.app = cands[0]; }
  });
  return apps.filter(a => !a._usada);
}

  // Clima (Open-Meteo), igual que la app
  const VARS = 'temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,wind_gusts_10m,et0_fao_evapotranspiration';
  const CLAVES = { temperature_2m: 't', relative_humidity_2m: 'rh', precipitation: 'pp', wind_speed_10m: 'ws', wind_gusts_10m: 'wg', et0_fao_evapotranspiration: 'et0' };
  // Resumen de la semana para un pronóstico horario (h = {time, t, rh, pp, ws, wg})
  function semana(h, hoy, cfg) {
    const A = (cfg || M.CONFIG).aplicacion, dias = {};
    h.time.forEach((t, i) => { const f = t.slice(0, 10); if (f < hoy) return; const d = dias[f] || (dias[f] = { f, pp: 0, vmax: 0, tmax: -99, tmin: 99, ppDia: 0 }); const hr = +t.slice(11, 13); d.pp += h.pp[i] || 0; d.vmax = Math.max(d.vmax, h.ws[i] || 0); d.tmax = Math.max(d.tmax, h.t[i]); d.tmin = Math.min(d.tmin, h.t[i]); if (hr >= 8 && hr <= 18) d.ppDia += h.pp[i] || 0; });
    const lista = Object.values(dias).sort((a, b) => a.f < b.f ? -1 : 1).slice(0, 7);
    return { dias: lista, secos: lista.filter(d => d.pp < 0.5), ventosos: lista.filter(d => d.vmax >= A.vientoMax), recorrer: lista.filter(d => d.ppDia < 0.5), total: lista.reduce((t, d) => t + d.pp, 0) };
  }

  // ---------- Bodega: cruzar el calendario con el stock ----------
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
  const pal1 = s => norm(s).split(/[\s(]/)[0];
  const ACTIVOS = ['fungicida', 'insecticida', 'herbicida', 'desecante'];
  // ¿Este nombre corresponde a este producto de bodega? (nombre, alternativa o ingrediente igual)
  // Mismo nombre comercial: igual, o uno es el otro más la formulación ("Herbadox" = "Herbadox 45 CS", "Moxan" = "Moxan MZ"; "Revus" ≠ "Revus Top")
  const FORMUL = /^[\d\s.,%]*(sc|ec|cs|wg|wp|sl|mz|ew|od|se|ws|fs|sg|ce|pm|gd)?[\s\d]*$/;
  function mismoNombre(a, b) {
    const x = norm(a).replace(/\(.*$/, '').trim(), y = norm(b).replace(/\(.*$/, '').trim();
    if (!x || !y) return false; if (x === y) return true;
    const [c, l] = x.length < y.length ? [x, y] : [y, x];
    return l.startsWith(c + ' ') && FORMUL.test(l.slice(c.length).trim());
  }
  function esProducto(txt, p) {
    const t = norm(txt).replace(/\(.*$/, '').trim();
    if (!t) return false;
    if ([p.nombre, p.alternativa].filter(Boolean).some(n => mismoNombre(t, n) || mismoNombre(t.replace(/\s+\d.*$/, ''), n))) return true;
    return !!p.ingrediente && norm(p.ingrediente) === t.replace(/\s+\d.*$/, '');
  }
  // Dosis por hectárea de un texto del calendario: {q, U: 'L' | 'kg'} ('500 cc/ha', '150 g/hL en 200 L de agua', '1,5-2 L/ha')
  function dosisHa(txt, idx) {
    const t = norm(txt).replace(/(\d),(\d)/g, '$1.$2');
    const agua = +((t.match(/en (\d+) l de agua/) || [])[1] || 0);
    const suma = t.match(/(\d+(?:\.\d+)?)\s*\+\s*(\d+(?:\.\d+)?)\s*(l|kg)\s*\/\s*ha/);
    if (suma) return { q: +suma[(idx || 0) === 0 ? 1 : 2], U: suma[3] === 'kg' ? 'kg' : 'L' };
    const m = t.match(/(\d+(?:\.\d+)?)(?:\s*-\s*(\d+(?:\.\d+)?))?\s*(cc|ml|l|kg|g)\s*\/\s*(ha|hl|100 l)/);
    if (!m) return null;
    let q = +(m[2] || m[1]); const u = m[3];
    if (u === 'cc' || u === 'ml' || u === 'g') q /= 1000;
    const U = u === 'kg' || u === 'g' ? 'kg' : 'L';
    if (m[4] !== 'ha') { if (!agua) return { q: null, U }; q = q * agua / 100; }
    return { q, U };
  }
  // Productos de un evento: "A + B" son los dos; "A o B" / "A (o B)" es uno u otro (el primero que haya en bodega)
  function componentes(e, prods) {
    const bod = (prods || []).filter(p => p.stock != null);
    return String(e.prod).split(/ \+ /).map((c, i) => {
      const alts = c.split(/ o |\(|, /).map(x => x.replace(/^o /, '').replace(/\)/g, '').trim()).filter(Boolean);
      let p = null, alt = alts[0];
      for (const a of alts) { const q = bod.find(x => esProducto(a, x)); if (q) { p = q; alt = a; break; } }
      const propia = /\d/.test(alt) ? dosisHa(alt) : null;
      return { nombre: p ? p.nombre : c.trim().replace(/\s+\d[^)]*\)?$/, ''), p, d: propia || dosisHa(e.dosis, i) };
    });
  }
  const unidadBase = u => /kg|g\//.test(norm(u)) ? 'kg' : 'L';
  // Producto usado en una aplicación registrada (en L o kg)
  function cantidadApp(a, lotes) {
    const l = (lotes || []).find(x => x.id === a.lote_id) || {};
    const sup = a.superficie_ha != null ? +a.superficie_ha : +l.superficie_ha || 0, u = a.unidad || 'L/ha';
    if (a.dosis_ha == null || !sup) return null;
    if (/\/ha/.test(u)) return a.dosis_ha * sup;
    if (a.volumen_ha) return a.dosis_ha * a.volumen_ha * sup / 100 / 1000;
    return null;
  }
  function usado(p, apps, lotes) {
    let q = 0, n = 0, sinDato = 0;
    (apps || []).forEach(a => { if (p.stock_fecha && String(a.fecha).slice(0, 10) < p.stock_fecha) return; if (!esProducto(a.producto, p)) return; const c = cantidadApp(a, lotes); n++; if (c == null) sinDato++; else q += c; });
    return { q, n, sinDato };
  }
  // Balance de bodega contra lo que falta del calendario en los lotes de papa (de hoy hasta 'hasta', o toda la temporada)
  function balance(lotes, apps, prods, hoy, hasta) {
    const filas = {}, sinSup = [], papa = (lotes || []).filter(l => l.activo !== false && l.cultivo === 'papa' && l.fecha_plantacion);
    let ha = 0;
    papa.forEach(l => {
      const ev = eventosPrograma((l.norma || {}).prog || 'lp'); cruzarAplicaciones(l, ev, apps);
      const sup = +l.superficie_ha || 0; if (!sup) sinSup.push(l); ha += sup;
      const ya = {};   // mismo producto en el mismo lote con 2 días o menos de diferencia = alternativas del programa, se cuenta una vez
      ev.forEach(e => {
        if (e.app || e.fecha < hoy || (hasta && e.fecha > hasta)) return;
        componentes(e, prods).forEach(c => {
          if (!c.p && !ACTIVOS.includes(e.tipo)) return;
          const k = c.p ? 'p:' + c.p.id : 'x:' + norm(c.nombre);
          const q = c.d && c.d.q != null ? c.d.q * sup : null, prev = (ya[k] || []).find(x => Math.abs(M.difDias(x.f, e.fecha)) <= 2);
          if (prev) { if (q != null && q > prev.q && filas[k]) { filas[k].necesita += q - prev.q; prev.q = q; } return; }
          (ya[k] = ya[k] || []).push({ f: e.fecha, q: q || 0 });
          const f = filas[k] || (filas[k] = { p: c.p, nombre: c.nombre, tipo: e.tipo, U: c.p ? unidadBase(c.p.stock_unidad || c.p.unidad) : (c.d ? c.d.U : 'L'), necesita: 0, sinDosis: 0, n: 0, lotes: new Set(), desde: null, unidadCal: null });
          f.n++; f.lotes.add(l.id); if (!f.desde || e.fecha < f.desde) f.desde = e.fecha;
          if (c.d && c.d.q != null) { f.necesita += c.d.q * sup; if (c.d.U !== f.U) f.unidadCal = c.d.U; } else f.sinDosis++;
        });
      });
    });
    (prods || []).filter(p => p.stock != null).forEach(p => { if (!filas['p:' + p.id]) filas['p:' + p.id] = { p, nombre: p.nombre, tipo: p.clase, U: unidadBase(p.stock_unidad || p.unidad), necesita: 0, sinDosis: 0, n: 0, lotes: new Set(), desde: null, fuera: true }; });
    const lista = Object.values(filas).map(f => {
      if (f.p) { const u = usado(f.p, apps, lotes); f.stock = +f.p.stock; f.usado = u.q; f.usos = u.n; f.usosSinDato = u.sinDato; f.queda = f.stock - u.q; } else { f.stock = 0; f.usado = 0; f.queda = 0; }
      f.falta = Math.max(0, f.necesita - f.queda); f.nLotes = f.lotes.size; delete f.lotes;
      f.estado = !f.p ? 'sin' : f.fuera ? 'fuera' : f.falta > 0.0001 ? 'falta' : 'alcanza';
      return f;
    });
    const orden = { sin: 0, falta: 1, alcanza: 2, fuera: 3 };
    lista.sort((a, b) => orden[a.estado] - orden[b.estado] || (a.desde || '9') .localeCompare(b.desde || '9') || a.nombre.localeCompare(b.nombre));
    return { filas: lista, sinSup, nPapa: papa.length, ha };
  }
  return { TIPOS_AP, PROGRAMAS_LOTE, tipoDe, eventos: eventosPrograma, cruzar: cruzarAplicaciones, VARS, CLAVES, semana, claveEv, norm, mismoNombre, esProducto, dosisHa, componentes, cantidadApp, usado, balance, unidadBase };
})();
if (typeof module !== 'undefined') module.exports = CAL;

