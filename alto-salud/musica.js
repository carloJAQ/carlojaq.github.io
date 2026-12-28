'use strict';
// Música: atajo a Spotify y botones para cambiar de canción sin salir de la app.
// Usa la conexión oficial (Web API con PKCE): no hay clave secreta y el permiso queda solo en este teléfono.
// Spotify exige Premium para mandar la reproducción; sin eso queda el botón que abre su app.
const MU = { ver: '', tok: null, pide: null, est: null, falta: 0, h: 0, cierra: 0, msg: '', msgT: 0, ocupado: false };
const MU_AUT = 'https://accounts.spotify.com/', MU_API = 'https://api.spotify.com/v1/me/player';
const MU_IC = { ant: '<path d="M6 5v14M19 5.500v13L9 12z"/>', sig: '<path d="M18 5v14M5 5.500v13L15 12z"/>', play: '<path d="M7 4.500v15L19.500 12z"/>', pausa: '<path d="M8 5v14M16 5v14"/>', abrir: '<path d="M14 5h5v5M19 5l-8 8M10 6H6a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1v-4"/>' };
const muSvg = k => '<svg viewBox="0 0 24 24" aria-hidden="true">' + MU_IC[k] + '</svg>';
const muVuelta = () => location.origin + location.pathname.replace(/index\.html$/, '');
const muUnido = () => !!(MU.tok && MU.tok.r);
const muB64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const muAzar = n => muB64(crypto.getRandomValues(new Uint8Array(n)));
const muLeer = () => { try { MU.tok = JSON.parse(leerAj('muTok') || 'null'); } catch (e) { MU.tok = null; } };
function muGuardar(d) { MU.tok = d && { a: d.access_token, r: d.refresh_token || (MU.tok && MU.tok.r), v: Date.now() + (d.expires_in || 3600) * 1000 - 60000 }; guardarAj('muTok', MU.tok ? JSON.stringify(MU.tok) : ''); }
function muDecir(t, ms) { MU.msg = t; MU.msgT = Date.now() + (ms || 5000); muPintar(); clearTimeout(MU.msgH); MU.msgH = setTimeout(muPintar, (ms || 5000) + 50); }

// ---- conectar la cuenta ----
async function muConectar() {
  const id = $('muId').value.trim();
  if (!/^[0-9a-f]{32}$/i.test(id)) { $('muAv').textContent = 'El Client ID son 32 letras y números. Cópialo entero desde la página de Spotify.'; return; }
  if (typeof conectado !== 'undefined' && conectado && !confirm('Para conectar Spotify hay que salir un momento de la app y se corta el escáner. ¿Seguir?')) return;
  guardarAj('muId', id);
  const ver = muAzar(48), est = muAzar(12), reto = muB64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ver)));
  guardarAj('muPaso', JSON.stringify({ ver, est, t: Date.now() }));
  location.href = MU_AUT + 'authorize?' + new URLSearchParams({ client_id: id, response_type: 'code', redirect_uri: muVuelta(), scope: 'user-read-playback-state user-modify-playback-state', state: est, code_challenge_method: 'S256', code_challenge: reto });
}
async function muPedirTok(datos) {
  const r = await fetch(MU_AUT + 'api/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(Object.assign({ client_id: leerAj('muId') || '' }, datos)) });
  const d = await r.json().catch(() => ({})); if (!r.ok || !d.access_token) throw Object.assign(new Error(d.error || 'http ' + r.status), { cod: d.error, st: r.status }); muGuardar(d);
}
// vuelta desde la página de Spotify: ?code=…&state=…
async function muVolver() {
  const q = new URLSearchParams(location.search), cod = q.get('code'), err = q.get('error'), est = q.get('state'); if (!est || (!cod && !err)) return;
  let p = null; try { p = JSON.parse(leerAj('muPaso') || 'null'); } catch (e) {}
  history.replaceState(history.state, '', location.pathname); guardarAj('muPaso', '');
  if (!p || p.est !== est || Date.now() - p.t > 900000) { toast('Esa conexión con Spotify venció. Prueba de nuevo', 4500); return; }
  if (err) { toast('Spotify no se conectó: no diste el permiso', 4500); return; }
  try { await muPedirTok({ grant_type: 'authorization_code', code: cod, redirect_uri: muVuelta(), code_verifier: p.ver }); toast('Spotify conectado'); muPintar(); muMirar(); }
  catch (e) { toast('No pude conectar Spotify (' + e.message + ')', 5000); }
}
async function muLlave() {
  if (!muUnido()) throw new Error('sin cuenta');
  if (Date.now() < MU.tok.v) return MU.tok.a;
  // una sola renovación a la vez: Spotify puede cambiar la llave en cada una
  if (!MU.pide) MU.pide = muPedirTok({ grant_type: 'refresh_token', refresh_token: MU.tok.r }).finally(() => { MU.pide = null; });
  try { await MU.pide; } catch (e) { if (e.cod === 'invalid_grant') { muGuardar(null); MU.est = null; muDecir('Spotify pide conectarse de nuevo', 8000); } throw e; }
  return MU.tok.a;
}
async function muApi(met, ruta, cuerpo, otra) {
  const a = await muLlave(), r = await fetch(MU_API + ruta, { method: met, headers: Object.assign({ Authorization: 'Bearer ' + a }, cuerpo ? { 'Content-Type': 'application/json' } : {}), body: cuerpo ? JSON.stringify(cuerpo) : undefined });
  if (r.status === 401 && !otra) { MU.tok.v = 0; return muApi(met, ruta, cuerpo, true); }
  if (r.status === 429) MU.falta = Date.now() + 1000 * Math.max(5, +r.headers.get('Retry-After') || 30);
  const t = await r.text(); let d = null; try { d = t ? JSON.parse(t) : null; } catch (e) {}
  if (!r.ok) throw Object.assign(new Error((d && d.error && d.error.message) || 'http ' + r.status), { st: r.status, cod: d && d.error && d.error.reason });
  return d;
}

// ---- mandar ----
async function muMandar(que) {
  if (MU.ocupado) return; if (!muUnido()) { muAyuda(); return; } MU.ocupado = true; muTiempo();
  const E = MU.est, suena = E && E.is_playing, op = { sig: ['POST', '/next'], ant: ['POST', '/previous'], play: ['PUT', suena ? '/pause' : '/play'] }[que];
  try {
    try { await muApi(op[0], op[1]); }
    catch (e) {
      if (e.st !== 404) throw e;
      // Spotify quedó dormido: se le devuelve la reproducción a este teléfono, si todavía aparece
      const L = ((await muApi('GET', '/devices')) || {}).devices || [], x = L.find(d => d.type === 'Smartphone' && !d.is_restricted) || L.find(d => !d.is_restricted); if (!x) throw e;
      await muApi('PUT', '', { device_ids: [x.id], play: true }); if (que !== 'play') { await new Promise(r => setTimeout(r, 700)); await muApi(op[0], op[1]); }
    }
    if (que === 'play' && E) { E.is_playing = !suena; muPintar(); }
    setTimeout(muMirar, 600);
  } catch (e) { muDecir(muFalla(e), 7000); } finally { MU.ocupado = false; }
}
function muFalla(e) {
  if (e.st === 404) return 'Abre Spotify y ponle play una vez';
  if (e.st === 403) return e.cod === 'PREMIUM_REQUIRED' || /premium/i.test(e.message) ? 'Spotify pide Premium para esto' : /regist|allowlist|developer/i.test(e.message) ? 'Tu cuenta no está autorizada en la página de Spotify' : 'Spotify no deja hacer eso ahora';
  if (e.st === 429) return 'Muy seguido: espera un momento';
  return navigator.onLine === false || e instanceof TypeError ? 'Sin internet' : 'Spotify no respondió';
}
// qué está sonando: solo mientras los botones están a la vista
const muVisible = () => !document.hidden && (!!MU.ver || (vista === 'inicio' && !tb.abierto && !ng.abierto));
async function muMirar() {
  clearTimeout(MU.h); if (!muUnido()) return; let ms = 12000;
  if (muVisible() && Date.now() > MU.falta) {
    try { MU.est = await muApi('GET', '?additional_types=track,episode'); const E = MU.est; if (E && E.is_playing && E.item) ms = Math.min(ms, Math.max(1500, E.item.duration_ms - E.progress_ms + 800)); else if (!E) ms = 20000; }
    catch (e) { ms = 30000; if (e.st === 403) muDecir(muFalla(e), 7000); }
    muPintar();
  }
  clearTimeout(MU.h); MU.h = setTimeout(muMirar, ms);
}

// ---- pantalla ----
function muHtml() {
  const u = muUnido(), E = MU.est, x = E && E.item, m = Date.now() < MU.msgT ? MU.msg : '';
  const t = m || (!u ? 'Spotify' : x ? x.name : 'Nada sonando'), s = m ? '' : !u ? 'Cambia canciones desde aquí' : x ? (x.artists ? x.artists.map(a => a.name).join(', ') : x.show ? x.show.name : '') : 'Abre Spotify y ponle play';
  return { t, s, u, suena: !!(E && E.is_playing) };
}
function muPintar() {
  const d = muHtml(), b = (k, ic, n, c) => '<button data-mu="' + k + '" aria-label="' + n + '" title="' + n + '"' + (c ? ' class="' + c + '"' : '') + '>' + muSvg(ic) + '</button>';
  const bot = (d.u ? b('ant', 'ant', 'Canción anterior') + b('play', d.suena ? 'pausa' : 'play', d.suena ? 'Pausar' : 'Reproducir') + b('sig', 'sig', 'Canción siguiente', 'pri') : '<button data-mu="ayuda" class="tx">Conectar</button>') + b('abrir', 'abrir', 'Abrir Spotify');
  for (const e of [$('muInicio'), $('muBar')]) {
    if (e.dataset.b !== bot) { e.innerHTML = '<div class="muT"><b></b><small></small></div><div class="muB">' + bot + '</div>'; e.dataset.b = bot; }
    const [q, w] = e.firstChild.children; if (q.textContent !== d.t) q.textContent = d.t; if (w.textContent !== d.s) w.textContent = d.s; w.style.display = d.s ? '' : 'none';
  }
}
function muTiempo() { clearTimeout(MU.cierra); if (MU.ver) MU.cierra = setTimeout(muCerrar, 9000); }
function muBarra(donde) { if (MU.ver === donde) { muCerrar(); return; } MU.ver = donde; $(donde === 'tablero' ? 'tbDash' : 'naveg').appendChild($('muBar')); $('muBar').className = 'on ' + donde; muPintar(); muTiempo(); muMirar(); }
function muCerrar() { clearTimeout(MU.cierra); MU.ver = ''; $('muBar').className = ''; }
function muAyuda() {
  if (MU.ver) { muDecir('Se conecta una vez, desde Inicio', 6000); return; }
  $('muId').value = leerAj('muId') || ''; $('muUri').textContent = muVuelta(); $('muAv').textContent = ''; $('muFuera').style.display = muUnido() ? '' : 'none'; $('mMu').classList.add('on'); history.pushState({ m: 1 }, '');
}
// En Android se llama a la app por su nombre; si no está instalada, el mismo llamado cae en la página de Spotify
function muAbrir() {
  const web = 'https://open.spotify.com/';
  if (/Android/i.test(navigator.userAgent)) { muDecir('Abriendo Spotify…', 2500); location.href = 'intent://#Intent;scheme=spotify;package=com.spotify.music;S.browser_fallback_url=' + encodeURIComponent(web) + ';end'; }
  else window.open(web, '_blank', 'noopener');
}
function muToque(e) { const b = e.target.closest('[data-mu]'); e.stopPropagation(); muTiempo(); if (!b) return; const k = b.dataset.mu; if (k === 'abrir') muAbrir(); else if (k === 'ayuda') muAyuda(); else muMandar(k); }
(() => {
  muLeer(); $('muInicio').onclick = $('muBar').onclick = muToque;
  $('tbMus').onclick = e => { e.stopPropagation(); muBarra('tablero'); }; $('ngMus').onclick = e => { e.stopPropagation(); muBarra('naveg'); };
  $('bMuAj').onclick = () => { $('mAj').classList.remove('on'); muAyuda(); };
  $('muCerrar').onclick = () => $('mMu').classList.remove('on'); $('mMu').onclick = e => { if (e.target === $('mMu')) $('mMu').classList.remove('on'); };
  $('muOk').onclick = muConectar; $('muFuera').onclick = () => { muGuardar(null); MU.est = null; clearTimeout(MU.h); $('mMu').classList.remove('on'); muPintar(); toast('Spotify desconectado de esta app'); };
  $('muCopia').onclick = () => { const t = muVuelta(); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Dirección copiada'), () => { $('muAv').textContent = 'Mantén apretada la dirección para copiarla.'; }); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (!MU.pide) muLeer(); muPintar(); muMirar(); } });
  muPintar(); muVolver().then(muMirar);
})();
