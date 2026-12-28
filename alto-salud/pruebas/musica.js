// Pruebas de los botones de Spotify, con un Spotify simulado (no se toca la cuenta de nadie)
// node pruebas/musica.js
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
let ok = 0, mal = 0; const pr = (n, c, d) => { console.log('  ' + (c ? 'PASA' : 'FALLA') + '  ' + n + (d ? '  — ' + d : '')); c ? ok++ : mal++; };
(async () => {
  const raiz = path.resolve(__dirname, '..'), srv = http.createServer((q, r) => { const f = path.join(raiz, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(raiz) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css' }[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
  await new Promise(r => srv.listen(0, r)); const URLB = 'http://localhost:' + srv.address().port + '/';
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), cx = await b.newContext({ viewport: { width: 412, height: 915 }, serviceWorkers: 'block' }), pg = await cx.newPage(), errs = [];
  pg.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  const S = { n: 0, suena: true, dorm: false, premium: true, vence: false, llaves: 0, log: [], reto: '', mal: '' }, temas = ['Canción uno', 'Canción <b>dos</b>', 'Canción tres'];
  const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*' }, js = (r, st, d) => r.fulfill({ status: st, headers: cors, contentType: 'application/json', body: d ? JSON.stringify(d) : '' });
  await cx.route('https://accounts.spotify.com/**', async r => { const q = r.request(), u = new URL(q.url());
    if (u.pathname === '/authorize') { S.aut = Object.fromEntries(u.searchParams); S.reto = S.aut.code_challenge; return r.fulfill({ status: 302, headers: { Location: S.aut.redirect_uri + '?code=abc&state=' + encodeURIComponent(S.estado || S.aut.state) } }); }
    const p = new URLSearchParams(q.postData()); S.log.push('tok:' + p.get('grant_type'));
    if (p.get('grant_type') === 'authorization_code') { const c = crypto.createHash('sha256').update(p.get('code_verifier')).digest('base64url'); if (c !== S.reto) return js(r, 400, { error: 'invalid_grant' }); }
    else if (S.vence || p.get('refresh_token') !== 'R' + S.llaves) return js(r, 400, { error: 'invalid_grant' });
    S.llaves++; js(r, 200, { access_token: 'A' + S.llaves, refresh_token: 'R' + S.llaves, expires_in: 3600 }); });
  await cx.route('https://api.spotify.com/**', async r => { const q = r.request(), u = new URL(q.url()), k = q.method() + ' ' + u.pathname.replace('/v1/me/player', ''); if (q.method() === 'OPTIONS') return js(r, 204);
    if (q.headers().authorization !== 'Bearer A' + S.llaves) return js(r, 401, { error: { status: 401, message: 'expired' } });
    if (k !== 'GET ') S.log.push(k); if (k === 'GET /devices') return js(r, 200, { devices: S.sinTel ? [] : [{ id: 'tel', type: 'Smartphone', is_restricted: false }] }); if (k === 'PUT ') { S.dorm = false; S.suena = true; return js(r, 204); }
    if (k !== 'GET ' && !S.premium) return js(r, 403, { error: { status: 403, message: 'Player command failed: Premium required', reason: 'PREMIUM_REQUIRED' } });
    if (S.dorm) return k === 'GET ' ? js(r, 204) : js(r, 404, { error: { status: 404, message: 'No active device', reason: 'NO_ACTIVE_DEVICE' } });
    if (k === 'POST /next') S.n++; if (k === 'POST /previous') S.n--; if (k === 'PUT /pause') S.suena = false; if (k === 'PUT /play') S.suena = true;
    if (k === 'GET ') return js(r, 200, { is_playing: S.suena, progress_ms: 1000, item: { name: temas[(S.n + 3) % 3], duration_ms: 200000, artists: [{ name: 'Banda' }, { name: 'Otra' }] } }); js(r, 204); });
  const tx = () => pg.evaluate(() => document.querySelector('#muInicio .muT').innerText.replace(/\n/g, ' · ')), toca = (k, d = '#muInicio') => pg.click(d + ' [data-mu=' + k + ']'), espera = f => pg.waitForFunction(f, null, { timeout: 5000 }).then(() => true, () => false), foto = n => pg.screenshot({ path: path.join(os.tmpdir(), n) });
  await pg.goto(URLB); await pg.waitForFunction(() => typeof muPintar === 'function' && document.querySelector('#muInicio button'));
  console.log('\n■ conectar la cuenta');
  pr('sin cuenta ofrece conectar y abrir Spotify', await pg.evaluate(() => !!document.querySelector('#muInicio [data-mu=ayuda]') && !!document.querySelector('#muInicio [data-mu=abrir]') && !document.querySelector('#muInicio [data-mu=sig]')));
  await foto('mu-inicio0.png'); await toca('ayuda'); await foto('mu-ayuda.png'); await pg.fill('#muId', 'corto'); await pg.click('#muOk'); pr('avisa si el Client ID está mal', /32/.test(await pg.textContent('#muAv')));
  S.estado = 'otro'; await pg.fill('#muId', 'a'.repeat(32)); await Promise.all([pg.waitForURL(/localhost/), pg.click('#muOk')]); await pg.waitForFunction(() => typeof muUnido === 'function' && !location.search);
  pr('rechaza una vuelta que no pidió', !(await pg.evaluate(() => muUnido()))); S.estado = '';
  await toca('ayuda'); await pg.click('#muOk'); const un = await espera(() => typeof muUnido === 'function' && muUnido() && /uno/.test(document.querySelector('#muInicio').innerText));
  pr('conecta y muestra lo que suena', un, await tx()); pr('pide solo los permisos justos y limpia la dirección', S.aut.scope === 'user-read-playback-state user-modify-playback-state' && S.aut.code_challenge_method === 'S256' && pg.url() === URLB);
  console.log('\n■ cambiar canciones'); await foto('mu-inicio1.png');
  await toca('sig'); pr('siguiente', await espera(() => /dos/.test(document.querySelector('#muInicio').innerText)), await tx()); pr('el nombre se muestra como texto, sin ejecutar nada', await pg.evaluate(() => !document.querySelector('#muInicio .muT b b')));
  await toca('ant'); pr('anterior', await espera(() => /uno/.test(document.querySelector('#muInicio').innerText)));
  await toca('play'); pr('pausa y vuelve', await espera(() => !!document.querySelector('#muInicio [aria-label=Reproducir]')) && !S.suena); await pg.waitForTimeout(800); await toca('play'); await pg.waitForTimeout(800); pr('sigue sonando', S.suena);
  console.log('\n■ cuando algo falla');
  await pg.evaluate(() => { MU.tok.v = 0; }); const l0 = S.llaves; await pg.evaluate(() => Promise.all([muLlave(), muLlave(), muLlave()])); pr('renueva el permiso una sola vez', S.llaves === l0 + 1);
  S.llaves++; S.llaves--; await pg.evaluate(() => { MU.tok.a = 'vieja'; }); await toca('sig'); pr('si la llave no sirve, la cambia y sigue', await espera(() => /dos/.test(document.querySelector('#muInicio').innerText)));
  S.dorm = true; await pg.waitForTimeout(300); await toca('sig'); pr('despierta a Spotify en el teléfono', await espera(() => /tres/.test(document.querySelector('#muInicio').innerText)) && S.log.includes('PUT '));
  S.dorm = true; S.sinTel = true; await toca('sig'); pr('si no aparece, dice qué hacer', await espera(() => /ponle play una vez/.test(document.querySelector('#muInicio').innerText))); S.dorm = S.sinTel = false;
  S.premium = false; await toca('sig'); pr('sin Premium lo explica', await espera(() => /Premium/.test(document.querySelector('#muInicio').innerText))); S.premium = true;
  console.log('\n■ en el Tablero y en el Mapa');
  await pg.evaluate(() => { MU.msgT = 0; muMirar(); }); await pg.setViewportSize({ width: 860, height: 400 }); await pg.evaluate(() => irA('tablero')); await pg.waitForTimeout(500); await pg.click('#tbMus'); await pg.waitForTimeout(400); const n0 = S.n; await foto('mu-tablero.png'); await toca('sig', '#muBar'); await pg.waitForTimeout(900); pr('desde el Tablero', S.n === n0 + 1);
  await pg.click('#tbMus'); pr('se guarda con el mismo botón', !(await pg.isVisible('#muBar'))); await pg.evaluate(() => cerrarTablero(false)); await pg.waitForTimeout(400);
  await pg.evaluate(() => irA('navegar')); await pg.waitForTimeout(900); await pg.click('#ngMus'); await pg.waitForTimeout(400); await foto('mu-mapa-h.png'); await pg.setViewportSize({ width: 412, height: 915 }); await pg.waitForTimeout(500); await foto('mu-mapa.png'); const n1 = S.n; await toca('ant', '#muBar'); await pg.waitForTimeout(900); pr('desde el Mapa', S.n === n1 - 1);
  await pg.evaluate(() => cerrarNaveg(false)); await pg.waitForTimeout(300);
  S.vence = true; await pg.evaluate(() => { muCerrar(); MU.tok.v = 0; return muMirar(); }); pr('si Spotify corta el permiso, vuelve a ofrecer conectar', await espera(() => !!document.querySelector('#muInicio [data-mu=ayuda]')));
  console.log('\n■ abrir Spotify y la ubicación');
  { const c2 = await b.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true, serviceWorkers: 'block', geolocation: { latitude: -40.33, longitude: -72.95 }, userAgent: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36' }), p2 = await c2.newPage(); p2.on('pageerror', e => errs.push(String(e).slice(0, 200)));
    const cdp = await c2.newCDPSession(p2), pide = []; await cdp.send('Network.enable'); await cdp.send('Page.enable'); cdp.on('Page.frameRequestedNavigation', e => pide.push(e.url)); cdp.on('Page.frameScheduledNavigation', e => pide.push(e.url));
    await p2.goto(URLB); await p2.waitForFunction(() => document.querySelector('#muInicio button')); await p2.tap('#muInicio [data-mu=abrir]'); await p2.waitForTimeout(500);
    pr('en Android llama a la app de Spotify y avisa', pide.some(u => /^intent:.*com\.spotify\.music.*browser_fallback_url/.test(u)) && /Abriendo/.test(await p2.textContent('#muInicio')), pide[0]);
    await p2.tap('#muInicio [data-mu=ayuda]'); const l = await p2.evaluate(() => { const a = document.querySelector('#mMu a'), r = a.getBoundingClientRect(); return { h: r.height, ok: document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === a }; }); pr('el enlace a Spotify se aprieta en todo su ancho', l.ok && l.h >= 44); await p2.tap('#muCerrar');
    await p2.evaluate(() => irA('navegar')); await p2.waitForSelector('#ngEstado button', { timeout: 15000 }); await p2.tap('#ngEstado button'); await p2.waitForFunction(() => $('mBt').classList.contains('on'), null, { timeout: 8000 }); await p2.waitForTimeout(300);
    pr('sin permiso, la ayuda se ve encima del mapa', await p2.evaluate(() => { const r = $('bBtOk').getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === $('bBtOk'); })); await p2.screenshot({ path: path.join(os.tmpdir(), 'mu-ubi2.png') }); await p2.tap('#bBtOk'); await p2.screenshot({ path: path.join(os.tmpdir(), 'mu-ubi1.png') });
    await c2.grantPermissions(['geolocation']); await p2.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); pr('al dar el permiso se activa sola', await p2.waitForFunction(() => ng.gps && !$('ngEstado').querySelector('button'), null, { timeout: 8000 }).then(() => true, () => false)); await c2.close(); }
  console.log('\n■ aparato que no entrega ubicación');
  { const c3 = await b.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), p3 = await c3.newPage(); p3.on('pageerror', e => errs.push(String(e).slice(0, 200)));
    await p3.addInitScript(() => { window._w = []; navigator.geolocation.watchPosition = (ok, mal) => { _w.push(ok); setTimeout(() => mal({ code: 3, message: 'Timeout expired' }), 200); return _w.length; }; navigator.geolocation.getCurrentPosition = (ok, mal, o) => { window._baja = window._baja || !o.enableHighAccuracy; if (!o.enableHighAccuracy) window._okBaja = ok; else setTimeout(() => mal({ code: 3, message: 'Timeout expired' }), 200); }; });
    const da = (x, la) => p3.evaluate(([x, la]) => window[x === 'w' ? '_u' : '_okBaja'] === undefined && x !== 'w' ? null : (x === 'w' ? _w[_w.length - 1] : _okBaja)({ coords: { latitude: la, longitude: -72.9, accuracy: x === 'w' ? 8 : 900, speed: 0 } }), [x, la]);
    await p3.goto(URLB); await p3.waitForFunction(() => document.querySelector('#muInicio button')); await p3.evaluate(() => irA('navegar')); await p3.waitForFunction(() => ng.listo && document.querySelectorAll('#ngEstado button').length === 2, null, { timeout: 25000 });
    pr('ofrece elegir en el mapa y prueba la ubicación aproximada', await p3.evaluate(() => _baja === true)); await p3.tap('#ngEstado button'); await p3.waitForTimeout(300);
    const m = await p3.evaluate(() => { const r = $('ngCruz').getBoundingClientRect(), q = $('ngMapa').getBoundingClientRect(), pt = ng.map.unproject([r.x + r.width / 2 - q.x, r.y + r.height / 2 - q.y]), c = ng.map.getCenter(); return Math.abs(pt.lat - c.lat) + Math.abs(pt.lng - c.lng); }); pr('la cruz apunta justo al punto que se guarda', m < 0.0005, m.toFixed(6) + '°');
    await p3.screenshot({ path: path.join(os.tmpdir(), 'mu-elige.png') }); await p3.mouse.move(200, 600); await p3.evaluate(() => ng.map.jumpTo({ center: [-72.95, -40.33] })); await p3.tap('#ngEstado button'); await p3.waitForTimeout(900);
    pr('queda la posición marcada', await p3.evaluate(() => { const p = ngPos(); return p && Math.abs(p.la + 40.33) < 1e-3 && Math.abs(p.lo + 72.95) < 1e-3 && ng.siguiendo && !ng.elige && !document.querySelector('#ngEstado button'); })); await p3.screenshot({ path: path.join(os.tmpdir(), 'mu-aqui.png') });
    await da('b', -39); pr('la aproximada no pisa lo que marcaste', await p3.evaluate(() => Math.abs(ngPos().la + 40.33) < 1e-3)); await da('w', -40.5); pr('si llega el GPS de verdad, manda él', await p3.evaluate(() => Math.abs(ngPos().la + 40.5) < 1e-6 && !ngPos().man)); await c3.close(); }
  pr('ninguna excepción en la página', !errs.length, errs.slice(0, 2).join(' | ')); console.log('\n' + ok + ' PASA · ' + mal + ' FALLA'); await b.close(); srv.close(); process.exit(mal ? 1 : 0);
})().catch(e => { console.log('FALLA  ' + String(e).slice(0, 400)); process.exit(1); });
