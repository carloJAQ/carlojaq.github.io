/* Puente entre la app y Supabase.
   La app usa la misma interfaz que tenía como artifact de Claude (window.claude.use('db'|'user'|'downloads')).
   Aquí esa interfaz se implementa con Supabase: una tabla "inv_docs" (col, id, data).
   Acceso: clave del invernadero, que se escribe una vez por teléfono y viaja en el encabezado x-inv-clave;
   las reglas (RLS) de la base solo dejan leer y escribir con la clave correcta. La clave NO está en este código. */
(function(){
  const cfg = window.INVERNADERO_CONFIG || {};
  const configured = cfg.supabaseUrl && !/TU-PROYECTO/.test(cfg.supabaseUrl) && cfg.supabaseKey && !/TU-CLAVE/.test(cfg.supabaseKey);
  let sb = null;
  const LS = {get:k=>{try{return localStorage.getItem(k)}catch(_){return null}}, set:(k,v)=>{try{localStorage.setItem(k,v)}catch(_){}}, del:k=>{try{localStorage.removeItem(k)}catch(_){}}};
  const makeClient = clave => window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, {
    auth:{persistSession:false, autoRefreshToken:false, detectSessionInUrl:false},
    global:{headers:{'x-inv-clave': clave}}});

  /* ---------- Entrada con la clave del invernadero ---------- */
  let readyResolve; const ready = new Promise(r => readyResolve = r);
  function el(html){const d=document.createElement('div');d.innerHTML=html.trim();return d.firstChild}
  const onDom = fn => document.readyState==='loading' ? document.addEventListener('DOMContentLoaded', fn) : fn();
  async function probar(clave){
    const c = makeClient(clave);
    const {data, error} = await c.from('inv_docs').select('id').limit(1);
    if(error) return {ok:false, err:error.message};
    return {ok: data.length > 0, c};
  }
  function loginUI(msg){
    let box = document.getElementById('login-box');
    if(!box){
      box = el(`<div id="login-box" class="login-wrap"><div class="login-card">
        <h2>Invernadero Máfil</h2>
        <p class="small muted">Escribe la clave del invernadero. Se pide una sola vez en este teléfono.</p>
        <form id="lg-f" class="login-form">
          <label class="fld">Clave<input id="lg-pass" type="password" autocomplete="current-password" required autocapitalize="off" autocorrect="off" spellcheck="false"></label>
          <label class="fld chk" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" id="lg-ver" style="width:auto"> Mostrar clave</label>
          <button class="btn primary" type="submit">Entrar</button>
        </form>
        <p class="small" id="lg-msg"></p></div></div>`);
      document.body.appendChild(box);
      const m = box.querySelector('#lg-msg'), inp = box.querySelector('#lg-pass');
      box.querySelector('#lg-ver').addEventListener('change', e => inp.type = e.target.checked ? 'text' : 'password');
      box.querySelector('#lg-f').addEventListener('submit', async e => { e.preventDefault(); m.textContent = 'Revisando…';
        const clave = inp.value.trim(); const r = await probar(clave);
        if(r.ok){ LS.set('inv-clave', clave); box.hidden = true; entrar(r.c) }
        else m.textContent = r.err ? 'No hay conexión con la base de datos. Revisa internet e intenta de nuevo.' : 'Clave incorrecta. Revisa mayúsculas y minúsculas.';
      });
      setTimeout(()=>inp.focus(), 100);
    }
    box.hidden = false; if(msg) box.querySelector('#lg-msg').textContent = msg;
  }
  function addSalir(){
    if(document.getElementById('lg-out')) return;
    const wrap = document.querySelector('header.top .wrap'); if(!wrap) return;
    const b = el(`<button class="btn sm" id="lg-out" type="button">Salir</button>`);
    b.addEventListener('click', () => { LS.del('inv-clave'); location.reload() });
    wrap.appendChild(b);
  }
  async function quienSoy(){
    if(LS.get('inv-yo')) return;
    const {data} = await sb.from('inv_docs').select('data').eq('col','config').eq('id','main').limit(1);
    const ps = (data && data[0] && Array.isArray(data[0].data.personas)) ? data[0].data.personas : [];
    if(!ps.length) return;
    const box = el(`<div class="login-wrap"><div class="login-card"><h2>¿Quién eres?</h2><p class="small muted">Así tus trabajos y puntos quedan a tu nombre en este teléfono. Se cambia en Ajustes.</p><div class="login-form" id="qs"></div></div></div>`);
    ps.forEach(p => { const b = el(`<button class="btn" type="button"></button>`); b.textContent = p;
      b.addEventListener('click', () => { LS.set('inv-yo', p); box.remove(); document.querySelectorAll('#r-pers,#s-pers,#c-yo').forEach(s => { if([...s.options].some(o => o.value===p)) s.value = p }); try{ if(typeof fillPersonas==='function') fillPersonas() }catch(_){} }); box.querySelector('#qs').appendChild(b) });
    document.body.appendChild(box);
  }
  function entrar(client){ sb = client; window.__sb = sb; onDom(()=>{ addSalir(); quienSoy() }); readyResolve(true) }
  if(configured){
    const params = new URLSearchParams(location.search); const enUrl = params.get('clave');
    const guardada = enUrl || LS.get('inv-clave');
    if(enUrl){ params.delete('clave'); history.replaceState(null, '', location.pathname + (params.toString()?'?'+params:'') + location.hash) }
    if(guardada) probar(guardada).then(r => { if(r.ok){ LS.set('inv-clave', guardada); entrar(r.c) } else onDom(()=>loginUI(r.err ? 'Sin conexión: revisa internet.' : 'La clave cambió. Escribe la nueva.')) });
    else onDom(()=>loginUI());
  }

  /* ---------- Base de datos estilo documento sobre la tabla inv_docs ---------- */
  const cache = new Map();          // col -> Map(id -> data)
  const loaded = new Map();         // col -> Promise
  const subs = new Set();           // {col, id?, next}
  const err = (code, message) => ({code, message});
  const sig = m => JSON.stringify([...m.entries()].sort());
  function snapDoc(col, id){const m=cache.get(col);const d=m&&m.get(id);return {id, exists:!!d, data:()=>d, metadata:{fromCache:false, hasPendingWrites:false}}}
  function snapCol(col){const m=cache.get(col)||new Map();const docs=[...m.keys()].sort().map(id=>snapDoc(col,id));return {docs, size:docs.length, empty:!docs.length, docChanges:()=>[], metadata:{fromCache:false, hasPendingWrites:false}}}
  function notify(col){subs.forEach(s=>{if(s.col!==col)return; try{s.next(s.id!=null?snapDoc(col,s.id):snapCol(col))}catch(e){console.error(e)}})}
  async function fetchCol(col){
    const {data, error} = await sb.from('inv_docs').select('id,data').eq('col', col);
    if(error) throw err('unavailable', error.message);
    return new Map(data.map(r => [r.id, r.data]));
  }
  // Colecciones pesadas (fotos): se lee solo el documento pedido y no se refrescan cada 15 s
  const SOLO_DOC = new Set(['fotos']);
  async function loadDoc(col, id){
    if(cache.get(col)?.has(id)) return;
    const {data, error} = await sb.from('inv_docs').select('data').eq('col', col).eq('id', id).limit(1);
    if(error) throw err('unavailable', error.message);
    if(!cache.has(col)) cache.set(col, new Map());
    if(data[0]) cache.get(col).set(id, data[0].data);
  }
  async function loadCol(col, force){
    if(loaded.has(col) && !force) return loaded.get(col);
    const p = fetchCol(col).then(m => { cache.set(col, m) });
    loaded.set(col, p); return p;
  }
  // Sin tiempo real con clave: se actualiza cada 15 s y al volver a la app
  let busy = false;
  async function refrescar(){
    if(busy || !sb || document.visibilityState==='hidden') return; busy = true;
    try{ for(const col of [...cache.keys()].filter(c => !SOLO_DOC.has(c))){ const m = await fetchCol(col); if(sig(m)!==sig(cache.get(col)||new Map())){ cache.set(col, m); notify(col) } } }catch(_){}
    busy = false;
  }
  setInterval(refrescar, 15000);
  document.addEventListener('visibilitychange', () => { if(document.visibilityState==='visible') refrescar() });
  const split = path => String(path).split('/');
  function isObj(x){return x && typeof x==='object' && !Array.isArray(x)}
  function merge(a, b){const o={...a};Object.entries(b).forEach(([k,v])=>{o[k]=isObj(v)&&isObj(a[k])?merge(a[k],v):v});return o}
  async function write(col, id, data){
    const prev = cache.get(col)?.get(id);
    if(!cache.has(col)) cache.set(col, new Map());
    cache.get(col).set(id, data); notify(col);
    const {error} = await sb.from('inv_docs').upsert({col, id, data, updated_at:new Date().toISOString()});
    if(error){ if(prev===undefined) cache.get(col).delete(id); else cache.get(col).set(id, prev); notify(col);
      throw err(/row-level|42501|permission/i.test(error.message+error.code) ? 'invalid_argument' : 'unavailable', error.message) }
  }
  function docRef(col, id){
    return {id, path: col+'/'+id,
      async get(){await ready; if(SOLO_DOC.has(col)) await loadDoc(col, id); else await loadCol(col); return snapDoc(col,id)},
      async set(data){await ready; await write(col, id, JSON.parse(JSON.stringify(data)))},
      async update(data){await ready; await loadCol(col); const cur=cache.get(col).get(id); if(!cur) throw err('invalid_argument','El documento no existe'); await write(col, id, merge(cur, JSON.parse(JSON.stringify(data))))},
      async delete(){await ready; const prev=cache.get(col)?.get(id); cache.get(col)?.delete(id); notify(col);
        const {error} = await sb.from('inv_docs').delete().eq('col', col).eq('id', id);
        if(error){ if(prev!==undefined){cache.get(col).set(id,prev);notify(col)} throw err('invalid_argument', error.message)}},
      onSnapshot(next, onErr){const s={col, id, next}; subs.add(s);
        ready.then(()=>loadCol(col)).then(()=>next(snapDoc(col,id))).catch(e=>onErr&&onErr(e.code?e:err('unavailable',String(e))));
        return () => subs.delete(s)},
      collection(){throw new TypeError('Subcolecciones no soportadas')}};
  }
  function colRef(col){
    return {path: col,
      doc(id){return docRef(col, id || (Date.now().toString(36)+Math.random().toString(36).slice(2,10)))},
      async add(data){const r=this.doc(); await r.set(data); return r},
      async get(){await ready; await loadCol(col); return snapCol(col)},
      onSnapshot(next, onErr){const s={col, next}; subs.add(s);
        ready.then(()=>loadCol(col)).then(()=>next(snapCol(col))).catch(e=>onErr&&onErr(e.code?e:err('unavailable',String(e))));
        return () => subs.delete(s)},
      where(){return this}, orderBy(){return this}, limit(){return this}};
  }
  const db = {
    doc(path){const p=split(path); if(p.length!==2) throw new TypeError('Ruta de documento inválida: '+path); return docRef(p[0], p[1])},
    collection(path){const p=split(path); if(p.length!==1) throw new TypeError('Ruta de colección inválida: '+path); return colRef(p[0])}
  };
  const devId = () => { let v = LS.get('inv-dev'); if(!v){ v = 'd'+Date.now().toString(36)+Math.random().toString(36).slice(2,8); LS.set('inv-dev', v) } return v };
  const user = {
    async can(){await ready; return true}, async canEdit(){await ready; return true}, async isOwner(){return false},
    async id(){return devId()}, async me(){return {id:devId(), name:LS.get('inv-yo')||'', email:null}}
  };
  const downloads = {
    async save({filename, data}){
      const blob = data instanceof Blob ? data : new Blob([data], {type: /\.csv$/i.test(filename) ? 'text/csv;charset=utf-8' : 'application/octet-stream'});
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename;
      document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href); a.remove()}, 1000);
    }
  };
  window.claude = { use: async name => {
    if(name==='downloads') return downloads;
    if(!configured) return null;
    if(name==='db'){ await ready; return db }
    if(name==='user'){ await ready; return user }
    return null;
  }};
  if(!configured) onDom(() => {
    const n = document.createElement('div'); n.className='ro-banner';
    n.textContent = 'Falta configurar Supabase en config.js. La guía funciona, pero los registros no se guardan.';
    document.querySelector('main')?.prepend(n);
  });
  if('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(()=>{}));
})();
