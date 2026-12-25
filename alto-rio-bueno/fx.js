// Efectos: polvo en el ripio, humo y huellas al patinar, agua con lluvia, chispas al chocar y vapor del escape
window.armarFx = function (esc, lienzo) {
  const N = 180, P = Array.from({ length: N }, () => ({ t: 1, d: 0 })), pos = new Float32Array(N * 3), col = new Float32Array(N * 4), tam = new Float32Array(N), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('col', new THREE.BufferAttribute(col, 4)); g.setAttribute('tam', new THREE.BufferAttribute(tam, 1));
  const tex = lienzo(64, 64, x => { const r = x.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.45, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); });
  const m = new THREE.ShaderMaterial({ uniforms: { t: { value: tex }, h: { value: 800 }, luz: { value: 1 } }, transparent: true, depthWrite: false,
    vertexShader: 'attribute vec4 col;attribute float tam;varying vec4 c;uniform float h;void main(){c=col;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(tam*h/max(.3,-p.z),h*.45);}',
    fragmentShader: 'uniform sampler2D t;uniform float luz;varying vec4 c;void main(){float a=texture2D(t,gl_PointCoord).a*c.a;if(a<.004)discard;gl_FragColor=vec4(c.rgb*luz,a);}' });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 6; esc.add(o); let ult = 0;
  const TIPO = { polvo: [[.69, .62, .5], .5, 1.1, .5, 2.6, .5], humo: [[.86, .87, .88], .5, 1, .35, 2.2, .8], agua: [[.8, .85, .9], .32, .4, .2, .8, 1.2], vapor: [[.9, .92, .94], .2, .8, .1, .5, .5], chispa: [[1, .72, .25], 1, .4, .06, .03, 1.5], tierra: [[.4, .34, .25], .6, .7, .18, .7, 1.8] };
  // tipo: color, opacidad, vida, tamaño inicial y final, impulso hacia arriba
  const echa = (k, x, y, z, vx = 0, vz = 0) => { const T = TIPO[k], p = P[ult = (ult + 1) % N], r = () => Math.random() - .5; Object.assign(p, { k, T, t: 0, d: T[2] * (.7 + Math.random() * .6), x: x + r() * .25, y, z: z + r() * .25, vx: vx + r() * (k === 'chispa' ? 6 : .9), vy: T[5] * (.4 + Math.random() * .8) * (k === 'chispa' ? 1.6 : 1), vz: vz + r() * (k === 'chispa' ? 6 : .9) }); };
  // huellas: 260 trozos que se van reusando
  const H = 260, hp = new Float32Array(H * 12), ha = new Float32Array(H * 4), hg = new THREE.BufferGeometry(), ix = []; for (let i = 0; i < H; i++) ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3); hg.setAttribute('position', new THREE.BufferAttribute(hp, 3)); hg.setAttribute('a', new THREE.BufferAttribute(ha, 1)); hg.setIndex(ix);
  const hu = new THREE.Mesh(hg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -70, vertexShader: 'attribute float a;varying float v;void main(){v=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float v;void main(){gl_FragColor=vec4(.03,.03,.035,v);}' })); hu.frustumCulled = false; hu.renderOrder = 3; esc.add(hu); let hi = 0; const prev = [null, null];
  const huella = (r, x, y, z, a) => { const q = prev[r]; if (!a) { prev[r] = null; return; } if (!q) { prev[r] = [x, y, z]; return; } const dx = x - q[0], dz = z - q[2], l = Math.hypot(dx, dz); if (l < .3) return; if (l > 4) { prev[r] = [x, y, z]; return; } const nx = -dz / l * .075, nz = dx / l * .075, i = hi = (hi + 1) % H; hp.set([q[0] + nx, q[1] + .025, q[2] + nz, q[0] - nx, q[1] + .025, q[2] - nz, x + nx, y + .025, z + nz, x - nx, y + .025, z - nz], i * 12); ha.fill(a, i * 4, i * 4 + 4); hg.attributes.position.needsUpdate = hg.attributes.a.needsUpdate = true; prev[r] = [x, y, z]; };
  const deuda = {};
  const cada = (k, porSeg, dt, f) => { deuda[k] = (deuda[k] || 0) + porSeg * dt; while (deuda[k] >= 1) { deuda[k]--; f(); } };
  return {
    vivas: () => P.filter(p => p.t < p.d).length, huellas: () => ha.reduce((s, v) => s + (v > 0), 0) / 4,
    chispas(x, y, z, f) { for (let i = 0; i < 6 + f * 16; i++) echa('chispa', x, y, z); for (let i = 0; i < 4; i++) echa('polvo', x, y - .2, z); },
    // e: auto, ripio, lluvia, patina
    paso(e, dt, alto, luz) {
      const A = e.A, c = Math.cos(A.th), s = Math.sin(A.th), v = Math.abs(A.v), en = (f, l) => [A.x + c * f + s * l, A.y, A.z - s * f + c * l], ds = Math.sign(A.v || 1);
      if (!A.pav || e.ripio) { if (v > 2.5) cada('p', Math.min(34, v * 2.6), dt, () => { const [x, y, z] = en(-1.3 * ds, Math.random() < .5 ? .6 : -.6); echa(e.lluvia ? 'tierra' : 'polvo', x, y + .15, z, c * A.v * .25, -s * A.v * .25); }); }
      else if (e.lluvia && v > 7) cada('a', Math.min(38, v * 2), dt, () => { const [x, y, z] = en(-1.4 * ds, Math.random() < .5 ? .6 : -.6); echa('agua', x, y + .12, z, c * A.v * .45, -s * A.v * .45); });
      const pat = A.pav && !e.ripio ? e.patina : 0; if (pat > .3 && !e.lluvia) cada('h', 26 * pat, dt, () => { const [x, y, z] = en(1.18, Math.random() < .5 ? .6 : -.6); echa('humo', x, y + .1, z, c * A.v * .2, -s * A.v * .2); });
      for (const r of [0, 1]) { const [x, y, z] = en(1.18, r ? .6 : -.6); huella(r, x, y, z, pat > .3 && !e.lluvia ? .3 + pat * .35 : 0); }
      if (v < 9) cada('v', 3 + A.gas * 12, dt, () => { const [x, y, z] = en(-1.72, .42); echa('vapor', x, y + .24, z, -c * .9, s * .9); });
      P.forEach((p, i) => { if (p.t >= p.d) { col[i * 4 + 3] = 0; tam[i] = 0; return; } p.t += dt; const u = Math.min(1, p.t / p.d), T = p.T, f = p.k === 'chispa'; if (f || p.k === 'tierra') p.vy -= 9 * dt; else { p.vx *= 1 - dt * 1.6; p.vz *= 1 - dt * 1.6; p.vy *= 1 - dt; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; pos.set([p.x, p.y, p.z], i * 3); col.set([T[0][0], T[0][1], T[0][2], T[1] * (1 - u) * Math.min(1, p.t * 14)], i * 4); tam[i] = T[3] + (T[4] - T[3]) * u; });
      m.uniforms.h.value = alto; m.uniforms.luz.value = luz; for (const k of ['position', 'col', 'tam']) g.attributes[k].needsUpdate = true; }
  };
};

// Desenfoque de velocidad: copia el cuadro ya dibujado y lo estira desde el horizonte. Por debajo del umbral no cuesta nada.
window.armarBarrido = function (ren) {
  const U = { t: { value: null }, k: { value: 0 }, c: { value: new THREE.Vector2(.5, .5) }, a: { value: 1 }, arriba: { value: 0 }, libre: { value: .1 } }, esc = new THREE.Scene(), cam = new THREE.Camera(), z = new THREE.Vector2(), cero = new THREE.Vector2(); let tex = null;
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: 'uniform sampler2D t;uniform float k,a,arriba,libre;uniform vec2 c;varying vec2 u;void main(){vec2 d=u-c,e=vec2(d.x*a,d.y);float m=smoothstep(libre,libre+.42,length(e));vec2 p=mix(d*.2,vec2(0.,.07),arriba)*m*k;float r=fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.55)-.5;vec3 s=vec3(0.);for(int i=0;i<12;i++)s+=texture2D(t,clamp(u-p*((float(i)+r)/11.-.25),0.,1.)).rgb;gl_FragColor=vec4(s/12.,1.);}' })); q.frustumCulled = false; esc.add(q);
  return (k, x, y, libre, arriba) => { if (k <= .01) { if (tex) { tex.dispose(); tex = null; } return; } ren.getDrawingBufferSize(z); if (!tex || tex.image.width !== z.x || tex.image.height !== z.y) { if (tex) tex.dispose(); tex = new THREE.DataTexture(null, z.x, z.y, THREE.RGBFormat); tex.minFilter = tex.magFilter = THREE.LinearFilter; }
    ren.copyFramebufferToTexture(cero, tex); U.t.value = tex; U.k.value = k; U.c.value.set(x, y); U.a.value = z.x / z.y; U.libre.value = libre; U.arriba.value = arriba ? 1 : 0; const au = ren.autoClear; ren.autoClear = false; ren.render(esc, cam); ren.autoClear = au; };
};
