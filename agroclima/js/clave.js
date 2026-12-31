// Clave de equipo de INIA La Pampa: se escribe una vez por teléfono y viaja en el encabezado x-lp-clave.
// La usan AgroClima y Registro La Pampa. En la nube sólo está guardada su huella, nunca la clave.
const LPClave = (() => {
  const RPC = 'https://gdrnstimuliiyxsmvujq.supabase.co/rest/v1/rpc/lp_clave_ok', PUB = 'sb_publishable_3Ox4PASAN0vgxZdWrUWz9Q_Yt0akP5X';
  let caja = null, alEntrar = () => {}, pospuesta = false;
  const leer = () => { try { return localStorage.getItem('lp_clave') || ''; } catch (e) { return ''; } };
  const poner = v => { try { v ? localStorage.setItem('lp_clave', v) : localStorage.removeItem('lp_clave'); } catch (e) { } };
  const cabecera = () => { const c = leer(); return c ? { 'x-lp-clave': c } : {}; };
  const ordenar = t => t.trim().toLowerCase().replace(/[^a-z0-9]/g, '').replace(/(.{4})(?=.)/g, '$1-');
  async function vale(c) { const r = await fetch(RPC, { method: 'POST', headers: { apikey: PUB, 'Content-Type': 'application/json', 'x-lp-clave': c }, body: '{}' }); if (!r.ok) throw new Error('nube'); return (await r.json()) === true; }
  function pedir(nota) {
    if (caja) return;
    caja = document.createElement('div'); caja.id = 'lpClave';
    caja.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(12,20,16,.72);display:flex;align-items:center;justify-content:center;padding:18px;font-family:system-ui,Roboto,sans-serif';
    caja.innerHTML = '<form role="dialog" aria-label="Clave de equipo" style="background:#fff;color:#182024;border-radius:18px;padding:20px;width:100%;max-width:380px;box-sizing:border-box">' +
      '<div style="font-size:20px;font-weight:800">Clave de equipo</div><p style="margin:8px 0 14px;font-size:15px;line-height:1.45">Escríbela una vez y este teléfono la recuerda. Si no la tienes, pídesela a quien administra la app.</p>' +
      '<input id="lpK" placeholder="xxxx-xxxx-xxxx" autocomplete="off" autocapitalize="none" spellcheck="false" aria-label="Clave" style="width:100%;height:50px;box-sizing:border-box;font:600 18px system-ui;padding:0 12px;border:1px solid #9aa69f;border-radius:12px;background:#fff;color:#182024">' +
      '<div id="lpM" role="status" style="min-height:22px;margin:8px 0;font-size:14px;color:#a12a2a"></div><div style="display:flex;gap:10px"><button type="submit" style="flex:1;min-height:48px;border:0;border-radius:12px;background:#1f3d2b;color:#fff;font:700 16px system-ui">Entrar</button><button type="button" id="lpN" style="min-height:48px;padding:0 16px;border:1px solid #9aa69f;border-radius:12px;background:#fff;color:#182024;font:600 15px system-ui">Ahora no</button></div></form>';
    document.body.appendChild(caja);
    const q = s => caja.querySelector(s), msg = t => { q('#lpM').textContent = t; }; if (nota) msg(nota);
    const cerrar = () => { caja.remove(); caja = null; };
    q('#lpN').onclick = () => { pospuesta = true; cerrar(); };
    q('form').onsubmit = async e => {
      e.preventDefault(); const c = ordenar(q('#lpK').value), b = q('[type=submit]'); if (c.length !== 14) return msg('La clave tiene 12 letras y números.');
      b.disabled = true; msg('');
      try { if (await vale(c)) { poner(c); pospuesta = false; cerrar(); alEntrar(); return; } msg('Esa clave no es. Revísala y prueba de nuevo.'); }
      catch (er) { msg('Sin conexión. Necesitas internet para activarla.'); }
      b.disabled = false;
    };
  }
  // La nube contestó que falta la clave o que cambió: se pide de nuevo, sin tocar los datos del teléfono
  function rechazada(texto) { if (!/clave de equipo/.test(texto || '')) return false; const habia = leer(); poner(''); if (!pospuesta) pedir(habia ? 'La clave cambió. Escribe la nueva.' : ''); return true; }
  return { cabecera, rechazada, pedir, tiene: () => !!leer(), iniciar(f) { alEntrar = f || alEntrar; if (!leer()) pedir(); } };
})();
