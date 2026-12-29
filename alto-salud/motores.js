// Sonidos de motores, calculados explosión por explosión en el teléfono. No usa grabaciones.
// El mismo archivo sirve para la página (lista de motores), para el hilo de audio (AudioWorklet) y para las pruebas (node).
//
// Cada motor: a qué ángulo del cigüeñal abre el escape de cada cilindro y a qué lado va (banco 0 o 1),
// cuánto demora el gas en llegar al colector (ms), y el largo y la forma del escape.
(function (G) {
  'use strict';
  const parejo = (n, bancos, t) => Array.from({ length: n }, (_, i) => ({ a: 720 / n * i, b: bancos[i % bancos.length], t: t[i % t.length] }));
  const MOTORES = [
    { id: 'l3t', nom: '3 en línea turbo', des: 'Ronco y corto, con soplido', cil: 3, idle: 850, max: 7000, gira: .75, fue: parejo(3, [0], [1.1, 1.9, 1.4]),
      suelto: .10, caida: 3.6, prim: .55, tubo: 2.5, reb: .55, corte: [1035, 3900, .20], res: [[118, 2.2, .9], [330, 2, .7], [980, 1.6, .35]], filo: .55, sucio: 1.5, adm: [210, 2, .25], turbo: { n: 1, desde: 1700, lleno: 3000, demora: .38, tono: 1.1, v: .8, escape: 'soplo' }, pop: .10 },
    // mismo rango de vueltas del Alto (850 a 6.300): el cambio de levas cae en la rpm de verdad, a las 4.000, donde su motor deja el torque (69 Nm a 3.000) y empieza la potencia (47 HP a 6.000)
    { id: 'l3v', nom: '3 en línea VTEC', des: 'Aspirado: suave abajo, grita desde las 4.000', cil: 3, idle: 850, max: 6300, gira: .7, fue: parejo(3, [0], [.9, 1.5, 1.15]), peso: [1, .92, 1.06],
      suelto: .07, caida: 2.7, prim: .62, tubo: 2.2, reb: .6, corte: [1100, 5200, .36], res: [[140, 2.2, .75], [420, 2.3, 1], [1350, 1.9, .6]], filo: .68, sucio: 1.3, adm: [300, 2.4, .95], leva: 4000, brama: 1, grito: .04, pop: .3 },
    { id: 'l5t', nom: '5 en línea turbo', des: 'El canto disparejo de rally', cil: 5, idle: 850, max: 7800, gira: .8, fue: parejo(5, [0], [.8, 2.6, 1.3, 3.1, 1.9]), peso: [1, .8, 1.12, .78, 1.06],
      suelto: .07, caida: 2.7, prim: .7, tubo: 3.0, reb: .62, corte: [1150, 5700, .28], res: [[150, 2.4, .8], [430, 2.3, 1], [1250, 1.7, .55]], filo: .7, sucio: 2, adm: [260, 2, .3], turbo: { n: 1, desde: 2400, lleno: 4000, demora: .6, tono: .9, v: 1, escape: 'aleteo' }, pop: .5 },
    { id: 'l6t', nom: '6 en línea turbo', des: 'Parejo, grita arriba, con aleteo', cil: 6, idle: 900, max: 8200, gira: .8, fue: parejo(6, [0], [.9, 1.5, 1.1, 1.7, 1.2, 1.4]), peso: [1, .93, 1.05, .95, 1.04, .97],
      suelto: .05, caida: 2.3, prim: .8, tubo: 3.4, reb: .6, corte: [1092, 6450, .30], res: [[130, 2.2, .8], [520, 2.2, .9], [1500, 1.8, .5]], filo: .7, sucio: 1.8, adm: [300, 2.2, .35], turbo: { n: 1, desde: 3000, lleno: 4700, demora: .75, tono: .75, v: 1.15, escape: 'aleteo' }, pop: .45 },
    // 2.5 de seis en línea con dos turbos chicos en paralelo: un seis en línea se equilibra solo: explosiones cada 120° exactos y casi iguales, así que manda una sola nota limpia (rpm / 20) con sus múltiplos, sin retumbo
    { id: 'jz', nom: '6 en línea tipo 1JZ', des: '2.5 biturbo: salida bloqueada, sin blow-off: su-tututututú', cil: 6, idle: 700, max: 7400, gira: .62, fue: parejo(6, [0], [1, 1.12, 1.04, 1.16, 1.02, 1.1]), peso: [1, .985, 1.01, .98, 1.015, .99], dis: .25,
      suelto: .018, caida: 1.9, prim: .42, tubo: 2.9, reb: .5, corte: [1500, 7600, .42], res: [[230, 1.5, .8], [560, 2, 1.05], [1250, 2, .75]], filo: .85, sucio: 1.35, adm: [330, 2.2, .45], turbo: { n: 2, desde: 1900, lleno: 3300, demora: .4, tono: 1.05, v: .9, escape: 'sututu' }, pop: .12 },
    { id: 'v6', nom: 'V6', des: 'Metálico, aspirado', cil: 6, idle: 750, max: 7500, gira: .7, fue: parejo(6, [0, 1], [.8, 1.0, 1.6, 1.9, 1.2, 1.4]), peso: [1, .96, .86, 1.08, 1.1, .9],
      suelto: .06, caida: 2.6, prim: .5, tubo: 2.8, reb: .6, cruce: .45, corte: [977, 5400, .30], res: [[125, 2, .8], [380, 2.4, 1], [1120, 2, .55]], filo: .65, sucio: 1.7, adm: [240, 2.4, .7], pop: .25 },
    // V6 3.5 aspirado con escape doble: cada lado recibe un pulso cada 240° por caños de largo distinto. Las dos voces no calzan justo, y de ese roce sale su raspado metálico, como de trompeta
    { id: 'vq', nom: 'V6 tipo VQ35', des: '3.5 aspirado: rasposo y metálico, como trompeta', cil: 6, idle: 650, max: 6800, gira: .66, fue: parejo(6, [0, 1], [.7, 1.75, .95, 2.05, .8, 1.6]), peso: [1.08, .94, .9, 1.06, 1.02, .88],
      suelto: .085, caida: 1.5, prim: .36, tubo: 2.45, reb: .52, cruce: .3, corte: [1400, 8200, .5], res: [[165, 1.8, .7], [640, 2.6, 1.3], [1900, 2.4, 1.35]], filo: .97, sucio: 2.7, adm: [265, 2.8, .85], pop: .3 },
    // Rotativo de dos rotores: cada rotor da una explosión por vuelta del eje. No tiene válvulas: la lumbrera de escape se abre de golpe, por eso zumba tan filudo y truena.
    // En ralentí las caras del rotor no queman todas igual y suena a tandas: «brap, brap, brap»
    { id: 'rot', nom: 'Rotativo 2 rotores', des: 'Turbo: brap-brap abajo y zumbido filudo arriba', cil: 4, idle: 950, max: 8800, gira: .4, fue: parejo(4, [0], [.5, .8]), peso: [1, .93, 1, .93], dis: .2, brap: [1.6, 1.3, .75, .22, .12, .4],
      suelto: .05, caida: 1.25, prim: .34, tubo: 2.7, reb: .66, corte: [1350, 8600, .52], res: [[170, 1.8, .85], [520, 2.6, 1.2], [1500, 2.4, 1.15]], filo: 1, sucio: 2.6, adm: [290, 2.2, .35], turbo: { n: 1, desde: 2600, lleno: 4200, demora: .5, tono: .95, v: .95, escape: 'soplo' }, pop: 1 },
    { id: 'v6bt', nom: 'V6 twin turbo', des: 'Dos turbos chicos, responde al tiro', cil: 6, idle: 750, max: 7200, gira: .65, fue: parejo(6, [0, 1], [.8, 1.0, 1.6, 1.9, 1.2, 1.4]), peso: [1, .96, .86, 1.08, 1.1, .9],
      suelto: .06, caida: 3, prim: .4, tubo: 2.6, reb: .52, cruce: .4, corte: [919, 4050, .24], res: [[110, 2, 1], [310, 2.2, .9], [900, 1.8, .4]], filo: .5, sucio: 1.8, adm: [220, 2, .25], turbo: { n: 2, desde: 1600, lleno: 2700, demora: .3, tono: 1.3, v: .8, escape: 'soplo' }, pop: .45 },
    // cigüeñal cruzado: explosiones parejas cada 90°, pero cada lado del escape las recibe a 90-180-270-180. De ahí sale el gorgoteo.
    { id: 'v8', nom: 'V8 americano', des: 'Gorgoteo grueso de cigüeñal cruzado', cil: 8, idle: 680, max: 6600, gira: .75, fue: parejo(8, [0, 1, 1, 0, 1, 0, 0, 1], [1.0, 1.6, 1.3, 2.0, 1.1, 1.5, 1.9, 1.2]), peso: [1.1, .9, 1.04, .88, 1.08, .95, 1, .92],
      suelto: .13, caida: 4.2, prim: .6, tubo: 3.2, reb: .58, cruce: .12, corte: [862, 4050, .26], res: [[78, 1.8, 1.2], [235, 2, 1], [700, 1.7, .45]], filo: .6, sucio: 2.2, adm: [170, 2, .5], pop: .4 },
    { id: 'v8p', nom: 'V8 plano de pista', des: 'Cigüeñal plano: grita agudo', cil: 8, idle: 1000, max: 9000, gira: .42, fue: parejo(8, [0, 1], [.7, .9, .8, 1.0, .75, .95, .85, 1.05]), peso: [1, .97, .94, 1.04, 1.03, .96, .98, 1.02],
      suelto: .05, caida: 1.7, prim: .55, tubo: 1.9, reb: .62, cruce: .3, corte: [1265, 8400, .42], res: [[190, 2, .6], [620, 2.4, 1], [1850, 2, .7]], filo: .85, sucio: 2.2, adm: [340, 2.5, .8], pop: .4 },
    { id: 'v8bt', nom: 'V8 twin turbo', des: 'Trueno grave con dos turbos', cil: 8, idle: 700, max: 7000, gira: .65, fue: parejo(8, [0, 1, 1, 0, 1, 0, 0, 1], [1.0, 1.6, 1.3, 2.0, 1.1, 1.5, 1.9, 1.2]), peso: [1.1, .9, 1.04, .88, 1.08, .95, 1, .92],
      suelto: .09, caida: 3.8, prim: .4, tubo: 2.8, reb: .52, cruce: .45, corte: [804, 3750, .24], res: [[85, 1.9, 1.2], [260, 2, 1], [820, 1.8, .45]], filo: .55, sucio: 2.4, adm: [190, 2, .25], turbo: { n: 2, desde: 1700, lleno: 2900, demora: .36, tono: 1.05, v: .85, escape: 'soplo' }, pop: .8 },
    { id: 'v10', nom: 'V10', des: 'Aullido ronco de superdeportivo', cil: 10, idle: 900, max: 8700, gira: .42, fue: parejo(10, [0, 1], [.8, 1.0, 1.7, 1.4, 1.1, 2.0, 1.9, 1.2, 1.3, 1.6]), peso: [1, .96, .84, 1.05, 1.08, .88, .86, 1.06, 1.04, .93],
      suelto: .05, caida: 1.8, prim: .55, tubo: 1.8, reb: .62, cruce: .35, corte: [1092, 7800, .40], res: [[165, 2, .7], [540, 2.4, 1], [1600, 2, .65]], filo: .8, sucio: 2, adm: [320, 2.6, .9], pop: .45 },
    { id: 'v12', nom: 'V12', des: 'Suave abajo, canta arriba', cil: 12, idle: 850, max: 8800, gira: .45, fue: parejo(12, [0, 1], [.9, 1.0, 1.2, 1.1, 1.0, 1.25, 1.15, .95, 1.05, 1.2, 1.1, 1.0]), peso: [1, .97, .95, 1.03, 1.02, .98, .96, 1.02, 1.03, .97, .99, 1.01],
      suelto: .035, caida: 1.6, prim: .6, tubo: 2.08, reb: .66, cruce: .3, corte: [1150, 8400, .42], res: [[175, 2, .5], [680, 2.6, 1], [1950, 2.2, .7]], filo: .75, sucio: 1.6, adm: [380, 2.8, 1], pop: .25 },
    { id: 'f1', nom: 'F1 V10', des: 'Fórmula de los 2000: 18.000 rpm', cil: 10, idle: 4200, max: 18000, gira: .22, fue: parejo(10, [0, 1], [.40, .42, .46, .44, .41, .48, .47, .43, .42, .45]), peso: [1, .98, .94, 1.02, 1.03, .96, .95, 1.02, 1.01, .98],
      suelto: .04, caida: .75, prim: .38, tubo: .75, reb: .5, cruce: .15, corte: [3679, 16500, .5], res: [[420, 1.8, .4], [1500, 2, .8], [3300, 1.8, .7]], filo: 1, sucio: 2.6, adm: [760, 2.4, .7], engrane: .5, pop: .9, tiron: 1 },
    { id: 'f1t', nom: 'F1 V6 turbo', des: 'Híbrido actual: más grave, silba', cil: 6, idle: 3500, max: 12500, gira: .24, fue: [0, 90, 240, 330, 480, 570].map((a, i) => ({ a, b: i % 2, t: [.5, .55, .6, .52, .58, .54][i] })), peso: [1, .92, .96, 1.05, 1.03, .95],
      suelto: .05, caida: 1.2, prim: .35, tubo: 1.1, reb: .5, cruce: .8, corte: [2300, 9750, .4], res: [[300, 1.8, .7], [950, 2, .9], [2500, 1.8, .5]], filo: .8, sucio: 2.2, adm: [500, 2.2, .3], engrane: .7, turbo: { n: 1, desde: 3500, lleno: 7000, demora: .22, tono: 1.5, v: 1, escape: 'soplo' }, pop: .7, tiron: 1 },
    // diésel: pocas vueltas, golpeteo de la inyección (golpe) y turbo que manda. freno = freno de motor por compresión; aire = válvulas neumáticas
    { id: 'tractor', nom: 'Tractor turbo', des: 'Diésel de 4 cilindros, golpea y sopla', cil: 4, idle: 750, max: 2400, gira: 1.1, fue: parejo(4, [0], [1.2, 2.4, 1.6, 2.8]), peso: [1, .88, 1.06, .92],
      suelto: .10, caida: 7, prim: .7, tubo: 1.6, reb: .5, corte: [900, 2300, .3], res: [[95, 1.8, .8], [240, 2, 1.2], [640, 1.8, 1]], filo: .85, sucio: 2.4, adm: [170, 2, .3], golpe: [1.7, 780, 2100], turbo: { n: 1, desde: 950, lleno: 1700, demora: .7, tono: .85, v: 1.1, escape: 'soplo' }, pop: 0, marchas: [2.2, 2.6, 3.2], baja: .62, cambio: .5 },
    { id: 'camion', nom: 'Camión caja Fuller', des: 'Diésel turbo, cambios con aire y freno de motor', cil: 6, idle: 600, max: 2100, gira: .9, fue: parejo(6, [0], [1.5, 2.6, 1.9, 3.0, 2.1, 2.4]), peso: [1, .9, 1.05, .92, 1.04, .95],
      suelto: .07, caida: 8, prim: .8, tubo: 3.6, reb: .56, corte: [800, 2300, .3], res: [[72, 1.8, .8], [190, 2, 1.2], [520, 1.8, 1.1]], filo: .85, sucio: 2.6, adm: [140, 2, .3], golpe: [1.35, 640, 1750], turbo: { n: 1, desde: 850, lleno: 1450, demora: .65, tono: .7, v: 1.25, escape: 'soplo' }, pop: 0, freno: 1, aire: 1, marchas: [.9, 1, 1.15, 1.3, 1.6, 2], baja: .52, cambio: .42 },
    // para sumarse al motor de verdad: 3 cilindros suave a las rpm del Alto. La wastegate externa lleva sus propios golpes,
    // [ángulo, fuerza, demora en ms]: bóxer 4 de múltiple desigual, dos caños cortos y dos largos, que es lo que traquetea
    { id: 'blow', nom: 'Solo turbo', des: 'Refuerza tu motor: wastegate, blow-off y golpe VTEC a las 4.500', solo: .8, cil: 3, idle: 850, max: 6500, gira: .8, fue: parejo(3, [0], [1.1, 1.9, 1.4]),
      suelto: .03, caida: 3.4, prim: .3, tubo: 2.3, reb: .35, corte: [330, 500, .05], res: [[110, 1.4, 1.3], [200, 1.6, .8], [420, 1.6, .18]], filo: .12, sucio: .8, adm: [230, 2, .08],
      wv: { abre: .3, dec: .0032, gol: .08, emp: 1.3, vol: .10, ciclo: .3, res15: 8, hondo: .72, res: [[600, 1, .6], [1100, 1, .65], [2000, 1.1, 1], [3100, 1, .45]] },
      waste: [[0, 1.12, .9], [180, 1, 1.3], [360, .68, 4.3], [540, .74, 4.9]], leva: 4500, brama: 2.3, turbo: { n: 1, desde: 1300, lleno: 2700, demora: .34, tono: 1, v: 1.2, sil: .5, escape: 'soplo', dura: .27 }, pop: .35 }
  ];

  // lo mismo más un compresor movido por la correa: empuja desde abajo y suelta el embrague cuando el turbo ya tomó el relevo.
  // y una caja de competición: dientes rectos, que cantan con las rpm y la marcha, y enganche metálico
  // vueltas: cuánto gira por cada vuelta del motor · lob: lóbulos · suelta: rpm en que se va desconectando · arm: fuerza de cada armónico
  // dien y tim: altura y timbre de cada marcha (medidos en una caja secuencial y un compresor de verdad)
  { const b = MOTORES.find(m => m.id === 'blow'); MOTORES.push(Object.assign({}, b, { id: 'doble', nom: 'Compresor + turbo', des: 'Compresor abajo, turbo arriba, VTEC a las 4.500 y caja de competición',
    comp: { vueltas: 4.75, lob: 4, suelta: [3500, 4300], v: .25, aire: 2.2, arm: [1, .28, .1, .07, .03] },
    caja: { v: .12, dien: [17.4, 24.3, 21.2, 19.1, 20.9], tim: [[1, .4, .2], [1, .25, .1], [.35, 1, .2], [.25, 1, .15], [1, .3, .5]], rel: [3.4, 2, 1.35, 1, .82], pin: 15 }, marchas: [1.5, 1.8, 2.1, 2.5], baja: .62, cambio: .1, turbo: Object.assign({}, b.turbo, { desde: 2500, lleno: 3900 }) })); }

  const R0 = (sr, f, q) => { const w = 2 * Math.PI * f / sr, r = Math.exp(-w / (2 * q)); return [2 * r * Math.cos(w), -r * r, (1 - r * r) * .9]; };
  class MotorDSP {
    constructor(sr, id) {
      this.sr = sr; this.s = 1234567; this.N = 8192; this.i = 0;
      this.imp = [new Float32Array(this.N), new Float32Array(this.N)]; this.eco = new Float32Array(this.N);
      this.fase = 0; this.sig = 0; this.rpm = 0; this.rpm1 = 0; this.rpmO = 0; this.gas = 0; this.gasO = 0; this.on = false; this.pasos = 0; this.pasG = 0; this.rpmF = 0; this.gasF = 0; this.sal = [0, 0]; this.vive = 0; this.arr = 0;
      this.boost = 0; this.fT = [0, .37]; this.fG = [0, 0]; this.bov = 0; this.bovT = 0; this.corta = false; this.reloj = 0; this.nivel = .12; this.cta = 0; this.gasPas = 0; this.bTop = 0; this.bTopU = 0; this.popE = [0, 0]; this.popA = [.35, .35]; this.popK = [.99, .99]; this.pisa = 0; this.calor = 0; this.pN = 0; this.pT = 0; this.pF = 0; this.frioO = 0; this.frio = 0; this.forzO = 0; this.forz = 0; this.cT = -1; this.cF = 0; this.cFa = 0; this.cR = 0; this.cL = 0; this.rTic = 0;
      this.b = [0, 1].map(() => ({ e3: 0, e1: 0, e2: 0, c1: new Float32Array(2048), c2: new Float32Array(4096), i1: 0, i2: 0, l1: 0, l2: 0, p1: 0, p2: 0, x: 0, w: new Float32Array(256), wi: 0, av: 0, r: [0, 1, 2].map(() => [0, 0]), hp: 0, hx: 0, pl: 0, d: 0 }));
      this.cal = [1033, 1427, 1801, 2371].map(n => ({ b: new Float32Array(Math.round(n * sr / 44100)), i: 0, l: 0 })); this.a = [0, 0, 0, 0]; this.ol1 = 0; this.ol2 = 0; this.vai = 1; this.fza = 1; this.lv = 0; this.lvO = 0; this.lw = [0, 0, 0, 0]; this.lh = 0; this.LV = [R0(sr, 560, 2.2), R0(sr, 1150, 2.4)]; this.mar = 3; this.cg = 3; this.engr = 0; this.rueda = 0; this.vG = 0; this.vR = 0; this.fE = 0; this.fR = 0; this.clk = 0; this.cL2 = 0; this.cK2 = 1 - Math.exp(-2 * Math.PI * 2200 / sr); this.cq = [0, 0, 0, 0]; this.CK = [R0(sr, 1150, 3), R0(sr, 2700, 4)]; this.sc = 0; this.scF = 0; this.scA = 0; this.scT = new Float64Array(6); this.scG = new Float64Array(6); this.scD = 0; this.scB = [0, 0, 0, 0]; this.scK = .1; this.scC = 1; this.wg = 0; this.wgO = 0; this.wgA = 0; this.wE = 0; this.wL = 0; this.fW = 0; this.sW = 0; this.imW = new Float32Array(1024); this.w = [0, 0, 0, 0, 0, 0, 0, 0]; this.tuO = 0; this.tuV = 1; this.tuN = 0; this.tuI = 0; this.tuT = 0; this.tuA = 0; this.tuE = 0; this.tuG = 0; this.tuP = 0; this.tuS = [0, 0, 0, 0, 0, 0]; this.tuK = 2 * Math.sin(Math.PI * Math.min(.17, 5700 / sr)); this.tuL = 2 * Math.sin(Math.PI * 1700 / sr); this.kTu = 1 - Math.exp(-1 / (.0022 * sr));
      this.vO = 0; this.pieL = 0; this.tip = 0; this.ret = 0; this.cil = [1, .955, 1.035, .975, 1.05, .965, 1.02, .985, 1.04, .95, 1.015, .97];      // cada cilindro es un poquito distinto, siempre el mismo: da el gruñido de media vuelta
      this.jk = 0; this.jT = 0; this.gol = 0; this.gR = [0, 0, 0, 0]; this.air = 0; this.airS = 0; this.aL = 0; this.aH = 0; this.h = [0, 0, 0, 0]; this.poner(id);
    }
    azar() { this.s = (this.s * 16807) % 2147483647; return this.s / 1073741823.5 - 1; }
    poner(id) {
      const m = this.m = MOTORES.find(x => x.id === id) || MOTORES[0], sr = this.sr;
      this.fase = 0; this.sig = 0; this.bov = 0; this.boost = 0; this.bTop = 0; this.gasPas = 0; this.nivel = .5; this.nuevo = 1; this.vive = 0;
      this.d1 = Math.max(4, Math.min(2047, Math.round(2 * m.prim / 520 * sr))); this.d2 = Math.max(8, Math.min(4095, Math.round(2 * m.tubo / 500 * sr)));
      const R = (f, q) => { const w = 2 * Math.PI * f / sr, r = Math.exp(-w / (2 * q)); return [2 * r * Math.cos(w), -r * r, (1 - r * r) * .9]; };
      this.G = m.golpe ? [R(m.golpe[1], 3), R(m.golpe[2], 4)] : null; this.jk = 0; this.jT = 0; this.gol = 0; this.gR.fill(0);
      this.R = m.res.map(([f, q, g]) => [...R(f, q), g]); this.A = R(m.adm[0], m.adm[1]);
      this.b.forEach(b => { b.c1.fill(0); b.c2.fill(0); b.i1 = b.i2 = 0; b.e3 = 0; b.e1 = b.e2 = b.l1 = b.l2 = b.p1 = b.p2 = 0; b.r.forEach(r => r[0] = r[1] = 0); }); this.imp.forEach(x => x.fill(0));
      this.par();
    }
    // rpm y gas (0 a 1) que se quieren oír; corta = limitador; arr = motor de partida girando
    // en = segundos para llegar: el escáner lee unas 6 veces por segundo y así el tono sube seguido, no a saltos
    objetivo(e) {
      if (!Number.isFinite(e.rpm) || !Number.isFinite(e.gas)) return;
      this.mar = e.mar == null ? 3 : Math.max(0, Math.min(5, e.mar | 0)); this.frioO = e.frio || 0; this.forzO = e.forz || 0; this.rpmF = e.rpm; this.gasF = Math.max(0, Math.min(1, e.gas)); const ya = !this.vive || this.rpmO < 1;
      // Lectura del escáner: se sabe cuándo la midió el motor (edad). Se lleva al presente con la tendencia de las dos últimas lecturas
      // y de ahí se sigue al motor de forma continua, sin repartirla en la espera de la siguiente, que es lo que lo atrasaba.
      if (e.med) {
        const T = this.seg, D = Math.max(.03, Math.min(.6, e.dt || .25)); const pasa = T ? T.t - (e.edad || 0) + T.e : 0; let v = T && !ya ? pasa < .045 && Math.abs(e.rpm - T.z) < 5 ? T.vr : (e.rpm - T.z) / Math.max(.03, pasa) : 0;      // la misma lectura, que llega en dos partes, no borra la tendencia
        const vr = v; if (T && T.t > 1.2) v = 0;
        if (this.gasF < .05 && v > 0) v = 0; if (this.gasF > .5 && v < 0 && !e.cambia) v = 0;      // sin bencina no sube; a fondo no baja
        // si las dos últimas lecturas van para el mismo lado, el motor viene subiendo (o bajando) de verdad y se sigue esa velocidad completa, promediada y sin saltos;
        // si recién cambió, sólo la mitad: es lo que mejor calza con 22.810 lecturas del propio Alto
        const w0 = T ? T.vr : 0, firme = !e.fe && w0 * v > 0, par = Math.min(Math.abs(w0), Math.abs(v)); let vs = firme ? Math.sign(v) * Math.min((Math.abs(w0) + Math.abs(v)) / 2, par * 1.6) : v * (e.fe || .5);
        if (firme && T.v * v > 0) vs += (T.v - vs) * .3; v = Math.max(-3e4, Math.min(3e4, vs));
        const ad = v * Math.min(.25, (e.edad || 0) + (e.sal || 0)), lim = this.m.max * 1.03;
        this.seg = { z: e.rpm, e: e.edad || 0, v, vr, o: Math.max(200, Math.min(lim, e.rpm + ad)), t: 0, D, lim, H: D * (firme ? 1.5 : .7) }; if (ya) { this.rpmO = e.rpm; this.vO = 0; }
        // el pie: un cambio de verdad entra al tiro; el temblor chico de la admisión se reparte, que si no se oye como tartamudeo
        this.pasos = 0; const dg = Math.abs(this.gasF - this.gasO), lento = ya || e.fe ? 0 : D * Math.max(0, 1 - dg / .09); this.pasG = Math.round(lento * this.sr / 32); if (this.pasG) this.dG = (this.gasF - this.gasO) / this.pasG; else this.gasO = this.gasF; this.on = !!e.on; this.corta = !!e.corta; this.arr = e.arr && !this.m.solo ? 1 : 0; return;
      }
      this.seg = null;
      this.pasos = ya ? 0 : Math.round((e.en || 0) * this.sr / 32); this.pasG = ya ? 0 : Math.round((e.enG == null ? e.en || 0 : e.enG) * this.sr / 32);
      if (this.pasos) this.dR = (this.rpmF - this.rpmO) / this.pasos; else this.rpmO = this.rpmF;
      if (this.pasG) this.dG = (this.gasF - this.gasO) / this.pasG; else this.gasO = this.gasF;
      this.on = !!e.on; this.corta = !!e.corta; this.arr = e.arr && !this.m.solo ? 1 : 0; if (e.ya) { this.rpm = this.rpm1 = e.rpm; this.gas = e.gas; } }
    // enganche de una marcha: corte cortito, golpe de la transmisión y empujón. f = qué tan brusco fue el cambio
    cambio(f) { this.cF = Math.max(.2, Math.min(1, f)); this.cT = 0; this.cFa = 0; }
    // explosión de bencina en el escape: ninguna igual a otra (fuerza, tono y largo)
    popea(f) { const q = this.m.fue[this.sig].b, u = (this.azar() + 1) / 2, v = (this.azar() + 1) / 2; this.popA[q] = .1 + .42 * u; this.popK[q] = Math.exp(-1 / ((.004 + .013 * v) * this.sr)); this.popE[q] += f * Math.exp(.55 * this.azar()) * Math.sqrt(.35 / this.popA[q]); }
    aire(v) { this.airS = Math.max(this.airS, v); }     // soplido de las válvulas de la caja o de los frenos
    // lo que cambia lento: se recalcula cada 32 muestras
    revivir() { const e = { rpm: this.rpmF, gas: this.gasF, med: !!this.seg, on: this.on, corta: this.corta, frio: this.frioO, forz: this.forzO, mar: this.mar }, id = this.m.id, sr = this.sr; Object.assign(this, new MotorDSP(sr, id)); this.objetivo(e); this.rpm = this.rpm1 = e.rpm; this.revivio = 1; }
    par() {
      const Q = this.seg; if (Q) {      // la tendencia vale hasta la próxima lectura; si no llega, se apaga sola
        const h = 32 / this.sr, k = Q.t < Q.H ? 1 : Math.exp(-(Q.t - Q.H) / .06); Q.t += h; const vo = Q.v * k; Q.o = Math.max(200, Math.min(Q.lim, Q.o + vo * h));
        // el tono tiene inercia, como el volante del motor: alcanza al objetivo sin saltos de velocidad. Si la diferencia es grande, apura
        const er = Q.o - this.rpmO, w = 14 + 40 * Math.min(1, Math.abs(er) / (this.m.max * .12)); this.vO += (w * w * er + 2 * w * (vo - this.vO)) * h; this.rpmO += this.vO * h;
      } else if (this.pasos > 0 && --this.pasos) this.rpmO += this.dR; else this.rpmO = this.rpmF;
      if (!Q) this.vO = 0;
      if (this.pasG > 0 && --this.pasG) this.gasO += this.dG; else this.gasO = this.gasF;      // al llegar se copia el valor justo: con la pura suma quedaba en -1e-17 y mataba el sonido
      const m = this.m, sr = this.sr, dt = 32 / sr, r = Math.max(120, this.rpm), n = Math.max(0, Math.min(1, (r - m.idle) / (m.max - m.idle)));
      this.gas = Math.max(0, Math.min(1, this.gas + (this.gasO - this.gas) * (1 - Math.exp(-dt / (this.gasO < this.gas ? .075 : .008)))));      // pisar entra al tiro; al soltar, el escape demora un poco en vaciarse this.nuevo *= Math.exp(-dt / .12); if (!this.on && this.vive < .01) { this.nuevo = 1; this.nivel = .5; }
      this.vive += ((this.on ? 1 : 0) - this.vive) * (1 - Math.exp(-dt / (this.on ? .02 + .1 * this.nuevo : .12)));
      // lo que cambia el pie, aparte de dónde está: pisar rápido abre la garganta de golpe y se oye antes de que suban las rpm; soltar la cierra
      this.pieL += (this.gas - this.pieL) * (1 - Math.exp(-dt / .16)); this.tip = Math.max(-1, Math.min(1, (this.gas - this.pieL) * 2.6)); const tp = Math.max(0, this.tip);
      this.kn = (1 + 9 * this.nuevo + 3 * Math.max(0, -this.tip)) / (.35 * sr);      // al soltar, el nivel se acomoda rápido: baja de una vez, sin hundirse y volver
      // retención: sin bencina el motor solo bombea aire. Suena hueco y disparejo, y se oyen más los fierros
      this.ret += ((this.on && !this.arr && this.gas < .05 && n > .1 ? Math.min(1, (n - .1) * 2.5) : 0) - this.ret) * (1 - Math.exp(-dt / .05));
      const ral = .42 * Math.max(0, 1 - n / .12);           // en ralentí también quema
      // freno de motor: al soltar arriba, cada cilindro suelta su compresión de golpe al escape
      this.jT = m.freno && this.on && !this.arr && this.gas < .06 && n > .2 ? this.jT + dt : 0; this.jk += ((this.jT > .16 ? Math.min(1, .55 + n * .6) : 0) - this.jk) * (1 - Math.exp(-dt / .04));
      this.air += (this.airS - this.air) * (1 - Math.exp(-dt / .012)); this.airS *= Math.exp(-dt / .11);
      this.carga = Math.min(1.12, Math.max(this.gas, ral, .13 + .09 * this.ret, this.jk) + .2 * tp); this.n = n;
      this.frio += (this.frioO - this.frio) * dt * .8; this.forz += (this.forzO - this.forz) * (1 - Math.exp(-dt / .12));
      // al soltar viniendo de arriba: primero una ráfaga despareja y después alguna suelta. Con el escape caliente hay más
      this.calor += (this.gas * n - this.calor) * dt / (this.gas > .2 ? 2.5 : 7); this.pisa = Math.max(this.gas, this.pisa * Math.exp(-dt / .5));
      if (m.pop && this.on && !this.arr) {
        if (this.pisa > .45 && this.gas < .1) { this.pF = this.pisa * n * (.55 + this.calor); this.pisa = 0; this.pN = n > .28 ? Math.round(m.pop * 10 * this.pF * (1 + .7 * this.azar())) : 0; this.pT = .05 + .11 * (this.azar() + 1); }
        if (this.gas > .15) this.pN = 0;
        else if (this.pN > 0) { if ((this.pT -= dt) <= 0) { this.pN--; this.popea(.75 + .8 * this.pF); const u = (this.azar() + 1) / 2; this.pT = u > .86 ? .16 + .2 * (this.azar() + 1) / 2 : .024 + .075 * u; } }
        else if (this.gas < .06 && n > .3 && (this.azar() + 1) / 2 < dt * m.pop * 3.2 * n * (.35 + this.calor)) this.popea(.5 + .6 * n);
      }
      const cD = m.caja ? .1 : .045; if (this.cT >= 0) { if (m.caja) { if (!this.cT) this.clk = .7 * this.cF; if (this.cT < cD && this.cT + dt >= cD) this.clk = this.cF; } this.cT += dt; if (this.cT > .5) this.cT = -1; }
      this.corte1 = this.cT >= 0 && this.cT < cD ? 1 - .8 * this.cF : 1; this.empuja = this.cT > cD ? 1 + .22 * this.cF * Math.exp(-(this.cT - cD) / .13) : 1; this.cR = this.cT > cD ? .34 * this.cF * Math.min(1, (this.cT - cD) / .004) * Math.exp(-(this.cT - cD) / .055) : 0;
      this.ol1 += (this.azar() - this.ol1) * dt * 2.2; this.ol2 += (this.azar() - this.ol2) * dt * 14;
      this.vai = 1 + (this.ol1 * .22 + this.ol2 * .05) * (.25 + .75 * Math.max(0, 1 - n / .15)) * (.6 + 4 * m.suelto) * .6 * (1 + 1.3 * this.frio + this.forz);
      this.fza += (1 + this.ol2 * .9 * (.4 + 3 * m.suelto) - this.fza) * .1;
      const T = 120 / r;                                       // un ciclo completo, s
      const cae = Math.min(m.caida / 1000 * (.75 + .5 * this.carga) * (1 - .62 * this.jk) * (1 + .45 * this.forz), T * .11), sube = Math.min(.00036, T * .0055) * (1.5 - .95 * m.filo * this.carga);
      this.kd = Math.exp(-1 / (cae * sr)); this.k3 = Math.exp(-1 / (cae * .2 * sr)); this.kr = Math.exp(-1 / (Math.max(sube, .7 / sr) * sr)); this.nor = 1 / Math.max(.05, 1 - (sube / cae));
      const fc = Math.min(sr * .42, m.corte[0] * 1.9 + m.corte[1] * this.carga * (.45 + .55 * n) + m.corte[2] * r * .5); this.lp = 1 - Math.exp(-2 * Math.PI * fc / sr);
      this.bri = (1 + .9 * this.frio) * m.filo * (.4 + 2.6 * this.carga * (.5 + .5 * n)); this.dr = m.sucio * (.5 + 1.5 * this.carga) * (1 + .5 * this.forz); this.turb = (.13 + .14 * this.carga) * (1 - .55 * n) + .22 * Math.max(0, 1 - n / .25) + .1 * this.frio + .1 * this.forz + .16 * this.ret;
      this.emp = Math.min(110, sr * (.00012 + .0007 * m.filo * this.carga)); this.eK = 6 * this.carga;
      this.vA = m.adm[2] * (Math.pow(this.gas, 1.15) * (.35 + .65 * n) + .55 * tp); this.kA = Math.exp(-1 / (Math.min(.006, T * .1) * sr));
      // cambio de levas: pisando sobre esas rpm el motor respira más y cambia de voz de golpe
      if (m.leva) { this.lvO = this.gas > .3 && r > (this.lvO ? m.leva - 350 : m.leva) ? 1 : 0; this.lv += (this.lvO - this.lv) * (1 - Math.exp(-dt / (this.lvO ? .03 : .11)));
this.lp = 1 - (1 - this.lp) * (1 - .55 * this.lv); this.dr *= 1 + 1.1 * this.lv; this.bri += .55 * this.lv; this.emp *= 1 + 3 * this.lv; this.kd = Math.pow(this.kd, 1 + .8 * this.lv); }
      // compresor: va con la correa, así que el tono sigue a las rpm sin demora; al soltar se abre el desvío y se calla casi entero
      if (m.comp) { const [a, b] = m.comp.suelta, q = 1 - Math.max(0, Math.min(1, (r - a) / (b - a))), o = this.on && !this.arr ? q * q * (3 - 2 * q) * (.04 + .96 * Math.pow(this.gas, .9)) * Math.min(1, .3 + .7 * r / 2200) : 0; this.sc += (o - this.sc) * (1 - Math.exp(-dt / (o > this.sc ? .1 : .07)));
        // primero entra el aire y después crece el tono. Nada es parejo: cada armónico tiembla por su cuenta y la altura se corre un poquito
        this.scA += (o - this.scA) * (1 - Math.exp(-dt / (o > this.scA ? .035 : .1)));
        for (let k = 0; k < 6; k++) this.scT[k] += (this.azar() - this.scT[k]) * dt * 95; this.scD += (this.azar() - this.scD) * dt * 120;
        const f = r / 60 * m.comp.vueltas * m.comp.lob, u = (f - 1000) / 380; this.scC = .62 + .5 * Math.exp(-u * u);      // el ducto de admisión resuena cerca de 1.000 Hz
        this.scK = 2 * Math.sin(Math.PI * Math.min(.15, Math.max(500, f * 1.15) / sr)); }
      // caja de dientes rectos: un tono de la marcha puesta (salta en cada cambio) y otro del diferencial, que sigue la velocidad del auto.
      // En neutro o con el embrague abajo la marcha casi se calla y queda el otro
      if (m.caja) {
        const K = m.caja, g = this.mar; if (g) { this.cg = g; const o = r / K.rel[g - 1]; this.rueda += (o - this.rueda) * (1 - Math.exp(-dt / .05)); } else this.rueda *= Math.exp(-dt / 4);
        const va = this.on && !this.arr ? 1 : 0; this.engr += ((g ? va : 0) - this.engr) * (1 - Math.exp(-dt / .015));
        this.vG = K.v * (.06 + .94 * this.engr) * va * (.2 + .8 * Math.max(this.gas, .35 * n)) * Math.min(1, r / 3500); this.vR = K.v * .35 * va * (.45 + .55 * this.gas * this.engr) * Math.min(1, this.rueda / 2600);
      }
      const t = m.turbo; this.vT = 0;
      if (t) {
        const q = Math.max(0, Math.min(1, (r - t.desde) / (t.lleno - t.desde))), obj = q * Math.pow(this.gas, .8);
        this.boost += (obj - this.boost) * (1 - Math.exp(-dt / (obj > this.boost ? t.demora * (1.35 - .6 * n) : .22)));
        // al soltar con presión: la válvula descarga, o el aire vuelve por el compresor y aletea
        // (tiene que ser una soltada de verdad: que quede bajo la mitad de lo que venía pisando)
        this.bTop = Math.max(this.boost, this.bTop * Math.exp(-dt / .5));
        if (this.gasPas > .28 && (t.escape === 'sututu' ? this.gasO : this.gas) < this.gasPas * .5 && this.bTop > .16) { this.bov = Math.min(1, this.bTop * 1.1); this.bovT = 0; this.wgO = 0; this.bTopU = this.bov; this.gasPas = Math.min(this.gas, this.gasO); this.bTop = 0; if (t.escape === 'sututu') { this.tuN = Math.round(8 + 26 * this.bov); this.tuI = 0; this.tuT = .012; this.tuA = .3 + .7 * this.bov; this.tuV = .7 + .46 * this.bov; this.tuE = 0; } }
        this.giro = Math.max(.12, .25 + .75 * Math.max(this.boost, .55 * n * this.gas)); this.vT = (.010 * n + .075 * this.boost * this.giro) * t.v * (t.sil || 1);
        this.bovT += dt; this.bov *= Math.exp(-dt / (t.dura ? t.dura * (.6 + .5 * this.bTopU) : t.escape === 'aleteo' ? .22 : .16));
        const f0 = t.escape === 'aleteo' ? 1500 : 2700, f = f0 * (.45 + .75 * Math.min(1, this.bov * 1.4)); this.bK = 2 * Math.sin(Math.PI * Math.min(.2, f / sr));
        // sututú: con la salida bloqueada (sin válvula de descarga) el aire comprimido no tiene por dónde salir y rebota contra las aspas del compresor.
        // No son golpes: son soplidos de aire muy parejos, uno cada 80 ms que se van juntando hasta 66 ms, por unos 2,5 segundos. Cada uno crece en 14 ms y se apaga suave
        // Con poca presión van más rápidos y duran menos; mientras más se apretó, más aire hay que devolver: van más lentos y separados
        // (ritmo, forma y tono medidos en un 1JZ de verdad; el sonido se calcula aquí)
        if (this.tuN > 0) {
          if (this.gasO > .4) this.tuN = 0;
          else if ((this.tuT -= dt) <= 0) { const i = this.tuI++; this.tuN--; this.tuE = this.tuA * (Math.exp(-i / 17) + .25 * Math.exp(-i / 2)) * (1 + .1 * this.azar()) * Math.min(1, (this.tuN + 1) / 5); this.tuP = 0; this.tuT = this.tuV * (.066 + .014 * Math.exp(-i / 11)) * (1 + .035 * this.azar()); }
        }
        if (this.tuE > 0) { this.tuP += dt; const an = Math.min(1, this.tuV), q = this.tuP / an - .014, s = Math.sin(1.5708 * Math.min(1, this.tuP / an / .014)); this.tuO = this.tuE * (q < 0 ? s * s : Math.exp(-q * q / .00028)); if (q > .06) this.tuE = 0; } else this.tuO = 0;
        this.bV = this.bov > .004 && t.escape !== 'sututu' ? this.bov * (t.escape === 'aleteo' ? .1 + .9 * Math.pow(.5 + .5 * Math.sin(2 * Math.PI * (24 * this.bovT - 11 * this.bovT * this.bovT)), 2.5) : 1) * t.v : 0;
        // wastegate externa: con el turbo lleno y el pie a fondo bota el gas directo al aire
        if (m.waste) { this.wgO = this.boost > (this.wgO ? .5 : .62) && this.gas > .5 ? 1 : 0; this.wg += (this.wgO * (.68 + .32 * n) - this.wg) * (1 - Math.exp(-dt / (this.wgO ? m.wv.abre : .018))); this.wgA += (this.azar() * 1.5 - this.wgA) * dt * 90; }
      } else this.bV = 0;
      this.gasPas = Math.max(m.turbo && m.turbo.escape === 'sututu' ? this.gasO : this.gas, this.gasPas * Math.exp(-dt / .7));
      this.reloj += dt; this.mudo = this.corta && (this.reloj * (m.tiron ? 24 : 19)) % 1 < .34;
      // volumen: que todos los motores suenen parecido de fuerte, más con el pie abajo
      const quiere = (.085 + .09 * Math.max(this.gas, this.jk * .95) + .045 * n + .045 * tp + .022 * this.ret) * (this.arr ? .5 : 1); this.amp = Math.min(14, Math.pow(quiere / Math.max(.004, this.nivel), .85) * Math.pow(quiere, .15) * 1.35);
      if (this.g == null) this.g = this.amp; this.g += (this.amp - this.g) * (1 - Math.exp(-dt / .014));
    }
    explota(c, cruza) {
      const m = this.m, f = m.fue[c], sr = this.sr; let a = (m.peso ? m.peso[c] : 1) * (1 + (this.cil[c % 12] - 1) * (m.dis == null ? 1 : m.dis)) * (1 + this.azar() * (m.suelto + .05 * this.ret) * (1 + 2.6 * Math.max(0, 1 - this.n / .18) + 2 * this.frio + 2.5 * this.forz)) * (.16 + .84 * this.carga) * this.fza * (1 + this.forz * (c & 1 ? -.22 : .18)) * (this.frio > .02 ? 1 + this.frio * (.45 * this.azar() - ((this.azar() + 1) / 2 < .09 ? .6 : 0)) : 1);   // frío: quema disparejo y a veces casi falla
      if (m.brap) { this.bra = ((this.bra | 0) + 1) % m.brap.length; const q = Math.max(0, 1 - this.n / .3) * Math.max(0, 1 - 2.2 * this.gas); a *= 1 + (m.brap[this.bra] * (1 + .18 * this.azar()) - 1) * q; }
      if (this.arr) a *= .35;
      else if (this.mudo) a *= .5;
      const pos = this.i + f.t / 1000 * sr + cruza, k = Math.floor(pos), u = pos - k, B = this.imp[f.b];
      B[k & (this.N - 1)] += a * (1 - u); B[(k + 1) & (this.N - 1)] += a * u;
      this.a[0] += .5 + .5 * this.carga; this.rTic = 1; if (m.golpe && !this.arr) this.gol = (.7 + .45 * this.azar()) * (1 - .8 * this.jk);
      // bencina que se prende en el escape: al soltar arriba, o al cortar el limitador
      const p = this.arr ? 0 : this.mudo ? m.pop * .05 : 0;
      if (p && (this.azar() + 1) / 2 < p) this.popea(1.1);
    }
    bloque(L, D, n) {
      this.kG = Math.exp(-1 / (.0016 * this.sr)); this.kW = Math.exp(-1 / (.0030 * this.sr));
      const m = this.m, sr = this.sr, M = this.N - 1, kS = 1 - Math.exp(-1 / (.004 * sr)), cr = m.cruce || 0, dos = m.fue.some(f => f.b), eng = m.engrane || 0;
      for (let s = 0; s < n; s++) {
        if ((this.cta++ & 31) === 0) this.par();
        this.rpm1 += (this.rpmO - this.rpm1) * kS; this.rpm += (this.rpm1 - this.rpm) * kS;
        const w = this.rpm * this.vai * 6 / sr * (this.forz > .01 ? 1 + .07 * this.forz * Math.cos(this.fase * m.cil * .0087266) : 1); this.fase += w;
        if (this.vive > .01) while (this.fase >= m.fue[this.sig].a) {
          this.explota(this.sig, 1 - (this.fase - m.fue[this.sig].a) / Math.max(1e-6, w));
          if (++this.sig >= m.fue.length) { this.sig = 0; this.fase -= 720; break; }
        } else if (this.fase >= 720) { this.fase -= 720; this.sig = 0; }
        const sal = this.sal; sal[0] = sal[1] = 0;
        for (let q = 0; q < (dos ? 2 : 1); q++) {
          const b = this.b[q], I = this.imp[q], x0 = I[this.i & M]; I[this.i & M] = 0;
          b.e1 = b.e1 * this.kd + x0; b.e2 = b.e2 * this.kr + x0;
          b.e3 = b.e3 * this.k3 + x0; const z = this.azar(); let x = (b.e1 * .55 + b.e3 * 1.15 - b.e2 * 1.7) * this.nor * (1 + z * this.turb);
          if (this.popE[q] > .002) { b.pl += (z - b.pl) * this.popA[q]; x += this.popE[q] * (b.pl * 2.4 + .5); this.popE[q] *= this.popK[q]; }
          // caño individual y tubo de escape: la onda rebota invertida en la punta abierta
          b.l1 += (b.c1[b.i1] - b.l1) * .55; x -= b.l1 * .42; b.c1[b.i1] = x; if (++b.i1 >= this.d1) b.i1 = 0;
          b.l2 += (b.c2[b.i2] - b.l2) * .34; x -= b.l2 * m.reb; b.c2[b.i2] = x; if (++b.i2 >= this.d2) b.i2 = 0;
          // en un escape de verdad la parte fuerte de la onda viaja más rápido y la alcanza: el frente se empina y raspa
          b.av += (x - b.av) * .002; b.w[b.wi] = x; const e = x - b.av, dl = this.emp * (1 - e * this.eK / (1 + Math.abs(e * this.eK))), p = b.wi - dl + 256, pi = Math.floor(p), pf = p - pi;
          x = b.w[pi & 255] * (1 - pf) + b.w[(pi + 1) & 255] * pf; b.wi = (b.wi + 1) & 255;
          b.x = x;
        }
        for (let q = 0; q < (dos ? 2 : 1); q++) {
          const b = this.b[q], x = dos ? b.x * (1 - cr * .5) + this.b[1 - q].x * cr * .5 : b.x; let o = 0;
          b.p1 += (x - b.p1) * this.lp; b.p2 += (b.p1 - b.p2) * this.lp;
          for (let k = 0; k < 3; k++) { const c = this.R[k], r = b.r[k], y = c[0] * r[0] + c[1] * r[1] + c[2] * b.p1; r[1] = r[0]; r[0] = y; o += y * c[3]; }
          const y = b.p2 * .55 + o * .9 + (b.p1 - b.p2) * this.bri; b.hp += (y - b.hp) * .0045; const yy = y - b.hp;
          const rad = yy * .13 + (yy - b.d) * (3 + 9 * m.filo); b.d += (yy - b.d) * .30;    // el aire libre realza lo agudo
          const d = rad * this.dr, sat = d / (1 + Math.abs(d) * .55); b.hx += (sat - b.hx) * .0035; sal[q] = sat - b.hx;
        }
        if (!dos) sal[1] = sal[0];
        // aspiración
        this.a[0] *= this.kA; const zi = this.azar(), ai = this.a[0] * (.8 + .22 * zi) * this.vA, A = this.A, ya = A[0] * this.a[1] + A[1] * this.a[2] + A[2] * ai; this.a[2] = this.a[1]; this.a[1] = ya;
        this.a[3] += (ya - this.a[3]) * .006; let c = (ya - this.a[3]) * 1.6;
        if (this.lv > .002) { const e = this.a[0] * (.75 + .35 * zi) * this.lv, q = this.lw, [A1, A2] = this.LV, y1 = A1[0] * q[0] + A1[1] * q[1] + A1[2] * e, y2 = A2[0] * q[2] + A2[1] * q[3] + A2[2] * e; q[1] = q[0]; q[0] = y1; q[3] = q[2]; q[2] = y2; this.lh += (y1 + y2 - this.lh) * .02; c += (y1 + y2 * 1.1 - this.lh) * m.brama; }
        // válvulas y engranajes
        this.rTic *= .991; this.h[3] += (zi - this.h[3]) * .5; c += (zi - this.h[3]) * this.rTic * (.010 + .018 * this.n + .012 * this.ret) * (1 + 2.2 * this.frio);
        if (this.G) {
          this.gol *= this.kG; const g = this.gol * zi, q = this.gR, [A1, A2] = this.G, y1 = A1[0] * q[0] + A1[1] * q[1] + A1[2] * g, y2 = A2[0] * q[2] + A2[1] * q[3] + A2[2] * g; q[1] = q[0]; q[0] = y1; q[3] = q[2]; q[2] = y2;
          c += (y1 + y2 * .8) * m.golpe[0] * (2.2 + 1.6 * this.gas);
        }
        if (eng) { for (let k = 0; k < 2; k++) { this.fG[k] += this.rpm / 60 * [9.37, 14.2][k] / sr; this.fG[k] -= Math.floor(this.fG[k]); } c += (Math.sin(6.2832 * this.fG[0]) + .6 * Math.sin(6.2832 * this.fG[1])) * eng * .045 * this.n; }
        const mono = (sal[0] + sal[1]) * .5 + c; this.nivel += (Math.abs(mono) * 1.2 - this.nivel) * this.kn * (this.on ? 1 : 0);
        const gm = this.g * (m.solo || 1) * (1 + (m.grito || .32) * this.lv) * this.corte1 * this.empuja * (1 + .12 * this.forz) * (1 + .18 * this.sc); let l = (sal[0] * .72 + sal[1] * .28 + c) * gm, r = (sal[1] * .72 + sal[0] * .28 + c) * gm;
        // compresor: los lóbulos cortan el aire. Un tono que tiembla, envuelto en el soplido de la admisión
        if (this.scA > .001) {
          const K = m.comp, w = this.rpm * this.vai / 60 * K.vueltas / sr * (1 + .055 * this.scD); this.scF += w; if (this.scF >= 1) this.scF -= 1;
          const R = 6.2832 * this.scF, x = R * K.lob + .08 * Math.sin(R), G = this.scG, B = this.scB, za = this.azar(); let v = 0;
          for (let k = 0; k < K.arm.length; k++) { G[k] += (Math.max(.1, 1 + 4.2 * this.scT[k]) - G[k]) * .006; v += K.arm[k] * G[k] * Math.sin((k + 1) * x + k * 1.3); }
          B[0] += this.scK * B[1]; const h1 = za - B[0] - 1.1 * B[1]; B[1] += this.scK * h1; B[2] += (za - B[2]) * .3; B[3] += (B[2] - B[3]) * .1;      // aire cerca del tono, y otro poco más arriba
          const ai = (B[1] * 1.15 + (B[2] - B[3]) * .3) * (.75 + .25 * Math.sin(x)) * (1 + 1.2 * this.scT[5]);
          v = (v * this.scC * this.sc + ai * K.aire * this.scA) * K.v; l += v; r += v * .92;
        }
        if (m.caja) {
          const K = m.caja; this.fE += this.rpm * this.vai / 60 * K.dien[this.cg - 1] / sr; this.fE -= Math.floor(this.fE); this.fR += this.rueda / 60 * K.pin / sr; this.fR -= Math.floor(this.fR);
          const a = 6.2832 * this.fE, b = 6.2832 * this.fR, eje = 1 + .1 * Math.sin(this.fase * .017453);
          const H = K.tim[this.cg - 1]; let v = (H[0] * Math.sin(a) + H[1] * Math.sin(2 * a + .7) + H[2] * Math.sin(3 * a + 2)) * eje * this.vG + (Math.sin(b) + .5 * Math.sin(2 * b + 1)) * this.vR; this.cL2 += (v - this.cL2) * this.cK2; v = this.cL2 * 1.15;      // la carrocería se come lo más agudo
          // enganche: golpe de metal corto
          if (this.clk > .001) { this.clk *= .998; const e = zi * this.clk, q = this.cq, [A1, A2] = this.CK, y1 = A1[0] * q[0] + A1[1] * q[1] + A1[2] * e, y2 = A2[0] * q[2] + A2[1] * q[3] + A2[2] * e; q[1] = q[0]; q[0] = y1; q[3] = q[2]; q[2] = y2; v += (y1 + y2 * .8) * 1.5; }
          l += v * .94; r += v;
        }
        // turbo: silbido de las aspas y aire
        if (m.turbo && (this.vT > .0005 || this.bV > .001 || this.tuG > .001 || this.tuE > 0)) {
          const t = m.turbo; for (let k = 0; k < t.n; k++) {
            this.fT[k] += (900 + 6400 * this.giro * this.giro) * t.tono * (k ? 1.035 : 1) * (1 + zi * .02) / sr; this.fT[k] -= Math.floor(this.fT[k]);
            const v = (Math.sin(6.2832 * this.fT[k]) * .62 + Math.sin(12.5664 * this.fT[k]) * .12 + (zi - this.h[3]) * .55) * this.vT * (t.n > 1 ? .7 : 1); if (t.n > 1) { if (k) r += v; else l += v; } else { l += v; r += v; } }
          if (this.tuE > 0 || this.tuG > .001) {      // aire agudo (5 a 9 kHz) más el «u» de la toma de aire (1,7 kHz)
            this.tuG += (this.tuO - this.tuG) * this.kTu; const q = this.tuS, z = this.azar(); q[0] += this.tuK * q[1]; const h = z - q[0] - .8 * q[1]; q[1] += this.tuK * h;
            q[2] += this.tuL * q[3]; const g = z - q[2] - .45 * q[3]; q[3] += this.tuL * g; q[4] += (q[1] - q[4]) * .5; q[5] += (q[4] - q[5]) * .5; const v = (q[5] * 1.7 + q[3] * .72) * this.tuG; l += v; r += v * .9; }
          if (this.bV > .001) { const z = this.azar(); this.h[0] += this.bK * this.h[1]; const hi = z - this.h[0] - .8 * this.h[1]; this.h[1] += this.bK * hi; const v = (this.h[1] * .75 + hi * .12) * this.bV * .42; l += v; r += v; }
        }
        if (this.cR > .002) { this.cFa += (62 - 14 * Math.min(1, this.cT * 6)) / sr; this.cL += (zi - this.cL) * .06; const v = (Math.sin(6.2832 * this.cFa) + this.cL * 1.6) * this.cR; l += v; r += v; }
        if (this.arr) { this.fG[0] += 196 / sr * (1 + .12 * Math.sin(this.fase * .0262)); this.fG[0] -= Math.floor(this.fG[0]); this.h[2] += ((this.fG[0] * 2 - 1) + zi * .5 - this.h[2]) * .16; const v = this.h[2] * .11; l += v; r += v; }
        if (this.wg > .002) {
          this.fW += this.rpm * 6 / sr; const P = m.waste;
          if (this.fW >= P[this.sW][0]) { this.imW[(this.i + Math.round(P[this.sW][2] / 1000 * sr)) & 1023] += P[this.sW][1] * Math.exp(this.azar() * .55); if (++this.sW >= P.length) { this.sW = 0; this.fW -= 720; } }
          const q = this.i & 1023; if (this.imW[q]) { this.wE = Math.min(1.8, this.wE + this.imW[q] * 1.15); this.imW[q] = 0; }
          // es gas a presión saliendo por un caño corto, encima del motor y sin taparlo (ajustado con tres wastegates externas de verdad)
          const V = m.wv; if (V !== this.wV) { this.wV = V; this.W = V.res.map(q => R0(sr, q[0], q[1])); this.wK = Math.exp(-1 / (V.dec * sr)); this.wP = 0; this.wF = 0; this.wJ = 0; }
          this.wE *= this.wK; const z = this.azar(), u = this.azar();
          // respira: el aire que sale (medio) y el que entra (agudo) se van turnando sin callarse ninguno, unas 15 veces por segundo y nunca igual
          this.wJ += (u - this.wJ) * .0006; this.wF += V.res15 * (1 + this.wJ * 14) * (.75 + .5 * this.n) / sr; if (this.wF > 1) this.wF -= 1;
          const q1 = .5 + .5 * Math.sin(6.2832 * this.wF), ci = .5 + .5 * Math.cos(this.fase * .0087266), sale = 1 - V.hondo * q1, entra = 1 - V.hondo * (1 - q1);
          const g = .45 + .55 * this.wE, e = (z * .75 + (u > .9 ? z * 1.4 : 0)) * g * (1 - V.ciclo * ci), w = this.w, W = this.W; let y = 0;
          for (let k = 0; k < 4; k++) { const c = W[k], v = c[0] * w[k * 2] + c[1] * w[k * 2 + 1] + c[2] * (e + (k < 2 ? this.wE * V.gol : 0)); w[k * 2 + 1] = w[k * 2]; w[k * 2] = v; y += v * V.res[k][2] * (k < 2 ? sale : entra); }
          this.wL += (y - this.wL) * .03; y = (y - this.wL) * V.emp; y = y / (1 + Math.abs(y) * .5); const v = y * this.wg * V.vol; l += v * (.75 + .25 * sale); r += v * (.75 + .25 * entra);
        }
        if (this.air > .002) { const z = this.azar(); this.aL += (z - this.aL) * .5; this.aH += (this.aL - this.aH) * .16; const v = (this.aL - this.aH) * this.air * .42; l += v; r += v * .85; }
        l *= this.vive; r *= this.vive;
        // un poco de calle alrededor
        const E = this.eco, i = this.i; E[i & M] = (l + r) * .5; l += E[(i - 311) & M] * .13; r += E[(i - 457) & M] * .12;    // el piso
        const C = this.cal, v0 = C[0].b[C[0].i], v1 = C[1].b[C[1].i], v2 = C[2].b[C[2].i], v3 = C[3].b[C[3].i], me = (v0 + v1 + v2 + v3) * .5, en = E[(i - 700) & M] * .5;
        const u0 = v0 - me, u1 = v1 - me, u2 = v2 - me, u3 = v3 - me;
        C[0].l += (u0 - C[0].l) * .42; C[1].l += (u1 - C[1].l) * .42; C[2].l += (u2 - C[2].l) * .42; C[3].l += (u3 - C[3].l) * .42;
        for (let k = 0; k < 4; k++) { const c = C[k]; c.b[c.i] = en + c.l * .68; if (++c.i >= c.b.length) c.i = 0; }
        l += (v0 + v2) * .15; r += (v1 + v3) * .15;
        L[s] = Math.tanh(l * 1.06); D[s] = Math.tanh(r * 1.06); this.i = (this.i + 1) & M;
      }
      if (!Number.isFinite(L[n - 1] + this.gas + this.rpm + this.boost + this.nivel + this.g)) { L.fill(0); D.fill(0); this.revivir(); }
    }
  }

  G.MOTORES = MOTORES; G.MotorDSP = MotorDSP;
  if (typeof registerProcessor === 'function') registerProcessor('motor-alto', class extends AudioWorkletProcessor {
    constructor(o) { super(); this.d = new MotorDSP(sampleRate, o.processorOptions && o.processorOptions.id); this.port.onmessage = e => { const m = e.data; if (m.fin) this.fin = true; if (m.id) this.d.poner(m.id); if (m.e) this.d.objetivo(m.e); if (m.aire) this.d.aire(m.aire); if (m.cambio) this.d.cambio(m.cambio); if (m.ver != null) this.ver = m.ver; }; }
    // avisa que está vivo; con el diagnóstico abierto manda además lo que de verdad está sonando, unas 25 veces por segundo
    process(_, sal) {
      const o = sal[0], n = o[0].length; this.d.bloque(o[0], o[1] || o[0], n); this.n = (this.n || 0) + 1;
      // cortes: si el reloj del audio pierde terreno contra el reloj de verdad, el teléfono no alcanzó a entregar sonido. Se compara el mínimo de cada medio segundo, que no se confunde con atrasos sueltos
      const dif = Date.now() / 1000 - currentTime; this.min = Math.min(this.min == null ? 1e9 : this.min, dif);
      if (currentTime - (this.tM || 0) > .5) { if (this.ref != null && this.min > this.ref + .012 && this.min < this.ref + 2) this.cortes = (this.cortes || 0) + 1; this.ref = this.min; this.min = null; this.tM = currentTime; }
      if (this.n % (this.ver ? 14 : 200) === 0) this.port.postMessage({ rpm: this.d.rpm, gas: this.d.gas, seg: currentTime, cortes: this.cortes || 0 });
      return !this.fin;
    }
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = { MOTORES, MotorDSP };
})(typeof globalThis !== 'undefined' ? globalThis : self);
