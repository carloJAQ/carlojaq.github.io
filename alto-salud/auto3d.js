// El Alto en 3D, listo para dibujar en un teléfono: lo usan Manejar (escena.js) y el juego (juego/juego.js)
// cargarAlto(ruta, grupo, listo, falla): llena el grupo con la carrocería y devuelve las 4 ruedas aparte
window.cargarAlto = function (ruta, auto, listo, falla) {
  const ruedas = [];
    new THREE.GLTFLoader().load(ruta, gl => {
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
        for (const o of R) { const g = juntar(o, o.matrixWorld.clone().invert(), new Set()); o.matrixWorld.decompose(g.position, g.quaternion, g.scale); g.userData = { q: g.quaternion.clone(), s: /derecha/.test(o.name) ? -1 : 1, del: /delantera/.test(o.name) }; ruedas.push(g); auto.add(g); }
        listo(ruedas);
      } catch (e) { falla(String(e)); }
    }, undefined, () => falla('modelo'));
};
