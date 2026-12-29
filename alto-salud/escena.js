// Salud Alto · Manejar: el Alto en la ruta, con el clima y la hora de verdad.
// Se carga aparte y tarde: si el teléfono no puede con el 3D, la pantalla sigue igual sin él.
(function () {
  const cargar = u => new Promise((ok, mal) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = mal; document.head.appendChild(s); });
  // cielo arriba, cielo en el horizonte, pasto, luz del sol, luz ambiente, niebla (m)
  const CIELOS = {
    despejado: [0x3f7fc4, 0xcfe0ec, 0x7d9a55, 1.15, .75, 150], nublado: [0x8d99a6, 0xc6cdd3, 0x6f8a52, .45, .95, 120],
    llovizna: [0x7f8a98, 0xb3bcc4, 0x64804b, .3, .9, 85], lluvia: [0x5f6a78, 0x98a3ad, 0x56703f, .2, .8, 65],
    niebla: [0xb4bcc2, 0xc9cfd3, 0x7c8d6c, .25, .95, 32], nieve: [0xa9b4c0, 0xdbe1e6, 0xcdd5d6, .4, 1, 70] };
  const NOCHE = [0x0d1526, 0x33425a, 0x33452c, .35, .6, 90];
  const E = { listo: false, v: 0, clima: 'despejado', dia: true, dentro: false, az: 50, x: 0, raf: 0 };
  window.escena3d = E;

  E.iniciar = async function (cont) {
    if (E.pide) return; E.pide = true;
    try {
      if (typeof THREE === 'undefined') await cargar('tres/three.min.js');
      if (!THREE.GLTFLoader) await cargar('tres/GLTFLoader.js');
      armar(cont);
    } catch (e) { E.error = String(e && e.message || e); cont.classList.add('sin3d'); }
  };

  function armar(cont) {
    const ren = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    ren.setPixelRatio(Math.min(2, devicePixelRatio)); ren.outputEncoding = THREE.sRGBEncoding;
    ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.05;
    cont.prepend(ren.domElement);
    const esc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .05, 600);
    esc.fog = new THREE.Fog(0xffffff, 12, 120);
    const hemi = new THREE.HemisphereLight(0xffffff, 0x59603f, .8), sol = new THREE.DirectionalLight(0xfff1dc, 1);
    sol.position.set(4, 9, -7); esc.add(hemi, sol);
    let azar = 7; const rnd = () => (azar = azar * 16807 % 2147483647) / 2147483647;

    // ---- cielo
    const uC = { a: { value: new THREE.Color() }, h: { value: new THREE.Color() } };
    const domo = () => new THREE.Mesh(new THREE.SphereGeometry(400, 24, 12), new THREE.ShaderMaterial({ uniforms: uC, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform vec3 a,h;varying vec3 d;void main(){float y=normalize(d).y;gl_FragColor=vec4(mix(h,a,smoothstep(0.,.42,y)),1.);\n#include <encodings_fragment>\n}' }));
    esc.add(domo());
    // lo que se refleja en la pintura: ese mismo cielo, el suelo y unas franjas de luz
    const pm = new THREE.PMREMGenerator(ren), escR = new THREE.Scene(); escR.add(domo());
    const suR = new THREE.Mesh(new THREE.CircleGeometry(390, 24), new THREE.MeshBasicMaterial({ color: 0x4b4f46 })); suR.rotation.x = -Math.PI / 2; suR.position.y = -4; escR.add(suR);
    const luzR = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    for (const [x, y, z, w, l] of [[0, 60, -50, 130, 22], [-60, 50, 60, 90, 18]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), luzR); m.position.set(x, y, z); m.lookAt(0, 0, 0); escR.add(m); }
    let envRT = null;

    // ---- camino: el auto está quieto en x=0 y el mundo pasa. El eje de la calzada queda a su izquierda.
    const LARGO = 240, EJE = -1.75;
    const lienzo = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = ren.capabilities.getMaxAnisotropy(); t.encoding = THREE.sRGBEncoding; return t; };
    const grano = (x, w, h, n, col) => { for (let i = 0; i < n; i++) { x.fillStyle = col[Math.floor(rnd() * col.length)]; x.fillRect(rnd() * w, rnd() * h, 1.6, 1.6); } };
    const tCalle = lienzo(512, 512, x => {   // 12 m de largo por 8 m de ancho
      x.fillStyle = '#4b4d51'; x.fillRect(0, 0, 512, 512); grano(x, 512, 512, 9000, ['#55575b', '#424448', '#5f6165', '#3c3e42']);
      x.fillStyle = 'rgba(30,31,34,.22)'; for (const y of [78, 172, 318, 412]) x.fillRect(0, y, 512, 24);
      x.fillStyle = '#e9e9e4'; x.fillRect(0, 24, 512, 7); x.fillRect(0, 481, 512, 7); x.fillRect(0, 252, 190, 8); });
    tCalle.repeat.set(LARGO / 12, 1);
    const calle = new THREE.Mesh(new THREE.PlaneGeometry(LARGO, 8), new THREE.MeshStandardMaterial({ map: tCalle, roughness: .95 })); calle.rotation.x = -Math.PI / 2; calle.position.z = EJE; esc.add(calle);
    const tPasto = lienzo(256, 256, x => { x.fillStyle = '#c8c8c8'; x.fillRect(0, 0, 256, 256); grano(x, 256, 256, 9000, ['#b2b2b2', '#dedede', '#a4a4a4', '#d2d2d2']); }); tPasto.repeat.set(LARGO / 6, LARGO / 6);
    const pasto = new THREE.Mesh(new THREE.PlaneGeometry(LARGO, LARGO), new THREE.MeshLambertMaterial({ map: tPasto })); pasto.rotation.x = -Math.PI / 2; pasto.position.y = -.04; esc.add(pasto);
    // cerros
    const mCerro = new THREE.MeshLambertMaterial({ color: 0x6f8574 }), cerros = [];
    for (let i = 0; i < 22; i++) { const r = 16 + rnd() * 20, m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 9, 0, 7, 0, 1.6), mCerro), a = i / 22 * 6.283; m.scale.y = .3 + rnd() * .22; m.position.set(Math.cos(a) * 95, -1, Math.sin(a) * 95); esc.add(m); cerros.push(m); }
    // árboles y postes que pasan
    const pasan = [], inst = (g, m, lista) => { const o = new THREE.InstancedMesh(g, m, lista.length); o.frustumCulled = false; esc.add(o); pasan.push({ o, lista }); };
    const arb = []; for (let i = 0; i < 70; i++) { const s = rnd() < .5 ? -1 : 1; arb.push([rnd() * LARGO, EJE + s * (11 + rnd() * 34), .8 + rnd() * .9]); }
    const cono = new THREE.ConeGeometry(1.2, 4.2, 9); cono.translate(0, 2.9, 0); const tronco = new THREE.CylinderGeometry(.13, .18, 1, 6); tronco.translate(0, .5, 0);
    inst(cono, new THREE.MeshLambertMaterial({ color: 0x3d5b41 }), arb); inst(tronco, new THREE.MeshLambertMaterial({ color: 0x57473a }), arb);
    const post = []; for (let i = 0; i < LARGO / 12; i++) post.push([i * 12, EJE + 4.7, 1], [i * 12, EJE - 4.7, 1]);
    const palo = new THREE.BoxGeometry(.1, .95, .1); palo.translate(0, .45, 0); inst(palo, new THREE.MeshLambertMaterial({ color: 0xe6e6e0 }), post);
    const cinta = new THREE.BoxGeometry(.11, .14, .11); cinta.translate(0, .76, 0); inst(cinta, new THREE.MeshBasicMaterial({ color: 0xb52a22 }), post);
    const M4 = new THREE.Matrix4();
    const mover = () => { for (const { o, lista } of pasan) { lista.forEach(([x, z, e], i) => { const u = ((x - E.x + LARGO / 2) % LARGO + LARGO) % LARGO - LARGO / 2; M4.makeScale(e, e, e).setPosition(u, 0, z); o.setMatrixAt(i, M4); }); o.instanceMatrix.needsUpdate = true; }
      tCalle.offset.x = E.x / 12 % 1; tPasto.offset.x = E.x / 6 % 1; };

    // ---- sombra blanda bajo el auto
    const tS = lienzo(128, 64, x => { x.filter = 'blur(7px)'; x.fillStyle = '#000'; x.fillRect(16, 15, 96, 34); });
    const sombra = new THREE.Mesh(new THREE.PlaneGeometry(4.7, 2.5), new THREE.MeshBasicMaterial({ map: tS, transparent: true, opacity: .8, depthWrite: false, toneMapped: false })); sombra.rotation.x = -Math.PI / 2; sombra.position.y = .012; esc.add(sombra);

    // ---- agua o nieve
    const NG = 420, gota = new Float32Array(NG * 6), gb = new THREE.BufferGeometry(); gb.setAttribute('position', new THREE.BufferAttribute(gota, 3));
    const semi = Array.from({ length: NG }, () => [rnd() * 16 - 8, rnd() * 7, rnd() * 16 - 8, .8 + rnd() * .4]);
    const lluvia = new THREE.LineSegments(gb, new THREE.LineBasicMaterial({ color: 0xe8eef4, transparent: true, opacity: .42 })); lluvia.frustumCulled = false; esc.add(lluvia);
    const caer = t => { const nieve = E.clima === 'nieve', n = E.clima === 'lluvia' ? NG : E.clima === 'llovizna' ? 170 : nieve ? 300 : 0; lluvia.visible = n > 0; if (!n) return;
      const vy = nieve ? 1.1 : 8, l = nieve ? .03 : .2, inc = Math.min(.6, E.v / 90);
      for (let i = 0; i < n; i++) { const [x, y, z, k] = semi[i], yy = ((y - t * vy * k) % 7 + 7) % 7, xx = ((x + yy * inc + 8) % 16 + 16) % 16 - 8; gota.set([xx, yy, z, xx + l * inc, yy + l * k, z], i * 6); }
      gb.setDrawRange(0, n * 2); gb.attributes.position.needsUpdate = true; };

    // ---- luces
    const tH = lienzo(64, 64, x => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,250,232,1)'); g.addColorStop(.25, 'rgba(255,244,214,.55)'); g.addColorStop(1, 'rgba(255,240,200,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
    const luces = new THREE.Group(); esc.add(luces);
    for (const z of [-.5, .5]) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tH, transparent: true, depthWrite: false, toneMapped: false })); s.position.set(.64, .66, z); s.scale.setScalar(.75); luces.add(s); }
    const foco = new THREE.SpotLight(0xfff0cf, 2.2, 45, .5, .7, 1.2); foco.position.set(.7, .7, 0); foco.target.position.set(14, 0, 0); luces.add(foco, foco.target);

    // ---- el auto
    const auto = new THREE.Group(), ruedas = []; auto.position.x = 1.18; esc.add(auto); auto.add(luces);
    let mVidrio = null, mRojo = [];
    new THREE.GLTFLoader().load('modelos/alto-gl2.glb', gl => {
      try {
        gl.scene.updateMatrixWorld(true);
        // el modelo trae cientos de piezas: se juntan por material para que el teléfono dibuje ~60 cosas y no 500
        const juntar = (raiz, inv, salta) => { const g = new Map(), v = new THREE.Vector3(), nm = new THREE.Matrix3(), mw = new THREE.Matrix4();
          (function ve(o) { if (salta.has(o)) return; if (o.isMesh) { let e = g.get(o.material); if (!e) g.set(o.material, e = { p: [], n: [], i: [], c: 0 });
              mw.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(mw); if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals(); const P = o.geometry.attributes.position, N = o.geometry.attributes.normal, ix = o.geometry.index, dn = P.normalized ? 32767 : 1, dm = N.normalized ? (N.array instanceof Int8Array ? 127 : 32767) : 1;
              for (let k = 0; k < P.count; k++) { v.set(P.getX(k) / dn, P.getY(k) / dn, P.getZ(k) / dn).applyMatrix4(mw); e.p.push(v.x, v.y, v.z); v.set(N.getX(k) / dm, N.getY(k) / dm, N.getZ(k) / dm).applyMatrix3(nm).normalize(); e.n.push(v.x, v.y, v.z); }
              const al = mw.determinant() < 0, n = ix ? ix.count : P.count; for (let k = 0; k < n; k += 3) { const a = ix ? ix.getX(k) : k, b = ix ? ix.getX(k + 1) : k + 1, c = ix ? ix.getX(k + 2) : k + 2; al ? e.i.push(e.c + a, e.c + c, e.c + b) : e.i.push(e.c + a, e.c + b, e.c + c); }
              e.c += P.count; } o.children.forEach(ve); })(raiz);
          const G = new THREE.Group(); g.forEach((e, m) => { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(e.p, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(e.n, 3)); b.setIndex(e.i); const q = new THREE.Mesh(b, m); if (m.transparent) q.renderOrder = 2; G.add(q); }); return G; };
        const R = []; gl.scene.traverse(o => { if (/^Rueda/.test(o.name)) R.push(o); });
        auto.add(juntar(gl.scene, new THREE.Matrix4(), new Set(R)));
        const una = new Map();
        for (const o of R) { const g = juntar(o, o.matrixWorld.clone().invert(), new Set()); o.matrixWorld.decompose(g.position, g.quaternion, g.scale); g.userData = { q: g.quaternion.clone(), s: /derecha/.test(o.name) ? -1 : 1 }; ruedas.push(g); auto.add(g); }
        auto.traverse(o => { const m = o.material; if (!m || !m.name) return; if ('envMapIntensity' in m) m.envMapIntensity = .9; if (m.name === 'glass') mVidrio = m; if (/^red/.test(m.name) && m.emissive) mRojo.push(m); });
        if (mVidrio) { E.op = mVidrio.opacity; }
        E.listo = true; cont.classList.add('listo'); E.ambiente();
      } catch (e) { morir(String(e)); }
    }, undefined, () => morir('modelo'));

    // si no se puede con el 3D se suelta todo: que no le quite tiempo al escáner
    function morir(m) { E.error = m; E.muerta = true; cancelAnimationFrame(E.raf); E.raf = 0; cont.classList.add('sin3d'); ren.domElement.remove(); ren.dispose(); }

    // ---- clima y hora
    E.ambiente = function () {
      if (E.prestado) return;
      const c = CIELOS[E.clima] || CIELOS.despejado, d = E.dia ? c : NOCHE, moj = /llovizna|lluvia/.test(E.clima);
      uC.a.value.setHex(d[0]).convertSRGBToLinear(); uC.h.value.setHex(d[1]).convertSRGBToLinear(); esc.fog.color.copy(uC.h.value); esc.fog.far = Math.min(d[5], c[5] * (E.dia ? 1 : .8)); esc.fog.near = esc.fog.far * .16;
      pasto.material.color.setHex(d[2]).convertSRGBToLinear(); mCerro.color.setHex(E.dia ? (E.clima === 'nieve' ? 0xc3ccd2 : 0x71876f) : 0x202a35).convertSRGBToLinear();
      sol.intensity = d[3]; hemi.intensity = d[4]; sombra.material.opacity = E.dia ? .82 : .5;
      calle.material.color.setHex(moj ? 0x8d929a : 0xffffff).convertSRGBToLinear(); calle.material.roughness = moj ? .38 : .95; calle.material.envMapIntensity = moj ? .8 : .3;
      luzR.color.setScalar(E.dia ? (E.clima === 'despejado' ? 2.2 : 1.2) : .35);
      const enc = !E.dia || E.clima !== 'despejado'; luces.visible = enc; luces.children.forEach(o => { if (o.isSprite) o.material.opacity = E.dia ? .6 : 1; }); foco.intensity = E.dia ? 0 : 2.2;
      mRojo.forEach(m => { m.emissive.setHex(enc ? 0x7a0a08 : 0); m.emissiveIntensity = E.dia ? .5 : 1.1; });
      if (envRT) envRT.dispose(); envRT = pm.fromScene(escR, .02, .1, 900); esc.environment = envRT.texture; sucio = true;
    };

    // ---- cámara
    let sucio = true, W = 0, H = 0;
    const mirar = () => {
      if (E.dentro) { const g = (E.az - 50) * Math.PI / 180; cam.fov = 62; cam.position.set(auto.position.x - 1.42, 1.16, -.33); cam.lookAt(cam.position.x + Math.cos(g) * 5, .92, cam.position.z + Math.sin(g) * 5); }
      else { const a = E.az * Math.PI / 180, d = W / H > 1.45 ? 7.5 : 8.4; cam.fov = 28; cam.position.set(Math.cos(a) * d, 1.75, -Math.sin(a) * d); cam.lookAt(0, .78, 0); }
      cam.updateProjectionMatrix(); };
    const medir = () => { if (E.prestado) return; const r = cont.getBoundingClientRect(); if (!r.width) return; W = r.width; H = r.height; ren.setSize(W, H, false); cam.aspect = W / H; sucio = true; };
    new ResizeObserver(medir).observe(cont); medir();
    E.porDentro = v => { E.dentro = v; E.az = 50; if (mVidrio) mVidrio.opacity = v ? .07 : E.op; sucio = true; };
    let toque = null; const cv = ren.domElement; cv.style.touchAction = 'pan-y';
    cv.addEventListener('pointerdown', e => { toque = [e.clientX, E.az]; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => { if (!toque) return; E.az = toque[1] + (e.clientX - toque[0]) * (E.dentro ? -.25 : .5); if (E.dentro) E.az = Math.max(-40, Math.min(140, E.az)); sucio = true; });
    ['pointerup', 'pointercancel'].forEach(k => cv.addEventListener(k, () => { toque = null; }));

    // ---- a 30 cuadros, y quieto si nada se mueve: la pantalla va prendida todo el viaje
    let ant = 0, ang = 0, minimo = 31, lentos = 0, seguidos = 0;
    const paso = t => {
      if (!E.activa || document.hidden) { E.raf = 0; return; }
      E.raf = requestAnimationFrame(paso); const dt = t - ant; if (dt < minimo) return; ant = t; const s = Math.min(.1, dt / 1000), llueve = /llovizna|lluvia|nieve/.test(E.clima);
      if (!E.listo) return; if (!(E.v > .5 || llueve || sucio)) { seguidos = 0; return; }
      // teléfono lento: primero menos nitidez, después menos cuadros
      if (++seguidos > 5) { lentos = lentos * .9 + dt * .1; if (seguidos > 30 && lentos > minimo * 2) { if (ren.getPixelRatio() > 1) { ren.setPixelRatio(1); medir(); } else minimo = Math.min(200, minimo * 2); seguidos = 0; lentos = 0; } }
      E.x = (E.x + E.v / 3.6 * s) % (LARGO * 60); ang += E.v / 3.6 * s / .266; const qz = new THREE.Quaternion();
      for (const r of ruedas) r.quaternion.copy(r.userData.q).multiply(qz.setFromAxisAngle(new THREE.Vector3(0, 0, 1), ang * r.userData.s));
      mover(); caer(t / 1000); mirar(); ren.render(esc, cam); sucio = false; E.cuadros = (E.cuadros || 0) + 1; E.llamadas = ren.info.render.calls;
    };
    // ---- préstamo: Paisaje (en Viajes) usa este mismo dibujante y este mismo auto
    E.prestar = () => { E.activa = false; E.prestado = true; return { ren, auto, luces, foco, mRojo, rodar: (v, s) => { ang += v / 3.6 * s / .266; const z = new THREE.Quaternion(); for (const u of ruedas) u.quaternion.copy(u.userData.q).multiply(z.setFromAxisAngle(new THREE.Vector3(0, 0, 1), ang * u.userData.s)); } }; };
    E.devolver = () => { if (!E.prestado) return; E.prestado = false; esc.add(auto); auto.position.set(1.18, 0, 0); auto.rotation.set(0, 0, 0); cont.prepend(ren.domElement); ren.setPixelRatio(Math.min(2, devicePixelRatio)); if (W) ren.setSize(W, H, false); E.ambiente(); medir(); };
    // ---- retrato: solo el Alto, sin fondo, visto con la misma inclinación que el mapa (Viajes)
    // pitch: 0 = desde arriba, 90 = a ras de suelo · gira: hacia dónde mira la cámara respecto del auto
    const camF = new THREE.PerspectiveCamera(28, 1, .5, 60);
    E.retrato = (lienzo, px, pitch, gira, s) => {
      if (!E.listo || E.muerta || E.prestado || !W) return false;
      const pr = ren.getPixelRatio(), n = Math.floor(Math.min(px / pr, W, H)), q = Math.round(n * pr), p = pitch * Math.PI / 180, g = gira * Math.PI / 180, mx = Math.cos(g), mz = Math.sin(g), D = 10;
      camF.position.set(-mx * Math.sin(p) * D, .3 + Math.cos(p) * D, -mz * Math.sin(p) * D); camF.up.set(mx * Math.cos(p), Math.sin(p), mz * Math.cos(p)); camF.lookAt(0, .3, 0);
      if (s) { ang += E.v / 3.6 * s / .266; const z = new THREE.Quaternion(); for (const u of ruedas) u.quaternion.copy(u.userData.q).multiply(z.setFromAxisAngle(new THREE.Vector3(0, 0, 1), ang * u.userData.s)); }
      const tapa = esc.children.filter(o => o.visible && o !== auto && o !== sombra && !o.isLight).concat(E.dia ? luces.children.filter(o => o.isSprite && o.visible) : []), f = [esc.fog.near, esc.fog.far]; tapa.forEach(o => { o.visible = false; }); esc.fog.near = 900; esc.fog.far = 1000;
      ren.setClearColor(0, 0); ren.setScissorTest(true); ren.setScissor(0, 0, n, n); ren.setViewport(0, 0, n, n); ren.render(esc, camF);
      ren.setScissorTest(false); ren.setViewport(0, 0, W, H); tapa.forEach(o => { o.visible = true; }); [esc.fog.near, esc.fog.far] = f; sucio = true;
      if (lienzo.width !== q) lienzo.width = lienzo.height = q;
      const x = lienzo.getContext('2d'); x.clearRect(0, 0, q, q); x.drawImage(ren.domElement, 0, ren.domElement.height - q, q, q, 0, 0, q, q); return true;
    };
    E.encender = v => { if (E.prestado) return; E.activa = v; if (v && !E.muerta) { sucio = true; if (!E.raf) E.raf = requestAnimationFrame(paso); } };
    document.addEventListener('visibilitychange', () => { if (!document.hidden && E.activa) E.encender(true); });
    E.ambiente(); E.encender(E.activa !== false);
  }
})();
