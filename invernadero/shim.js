/* Puente entre la app y Supabase.
   La app usa la misma interfaz que tenía como artifact de Claude (window.claude.use('db'|'user'|'downloads')).
   Aquí esa interfaz se implementa con Supabase: una tabla "docs" (col, id, data) con tiempo real. */
(function(){
  const cfg = window.INVERNADERO_CONFIG || {};
  const configured = cfg.supabaseUrl && !/TU-PROYECTO/.test(cfg.supabaseUrl) && cfg.supabaseKey && !/TU-CLAVE/.test(cfg.supabaseKey);
  const sb = configured ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, {auth:{persistSession:true, autoRefreshToken:true, detectSessionInUrl:true}}) : null;
  window.__sb = sb;

  /* ---------- Sesión: ingreso con correo y código ---------- */
  let sessionResolve; const sessionReady = new Promise(r => sessionResolve = r);
  let member = null;
  async function checkMember(session){
    if(!session) return false;
    const {data, error} = await sb.from('inv_miembros').select('email').limit(1);
    return !error && data && data.length > 0;
  }
  function el(html){const d=document.createElement('div');d.innerHTML=html.trim();return d.firstChild}
  function loginUI(msg){
    let box = document.getElementById('login-box');
    if(!box){
      box = el(`<div id="login-box" class="login-wrap"><div class="login-card">
        <h2>Invernadero Máfil</h2>
        <p class="small muted">Entra con tu correo y tu contraseña. La primera vez, crea tu contraseña con "Crear mi cuenta".</p>
        <form id="lg-f" class="login-form">
          <label class="fld">Correo<input id="lg-mail" type="email" autocomplete="email" required inputmode="email"></label>
          <label class="fld">Contraseña<input id="lg-pass" type="password" autocomplete="current-password" minlength="6" required></label>
          <button class="btn primary" type="submit">Entrar</button>
          <button class="btn" type="button" id="lg-new">Crear mi cuenta (primera vez)</button>
        </form>
        <p class="small" id="lg-msg"></p></div></div>`);
      document.body.appendChild(box);
      const m = box.querySelector('#lg-msg'), mail = () => box.querySelector('#lg-mail').value.trim(), pass = () => box.querySelector('#lg-pass').value;
      box.querySelector('#lg-f').addEventListener('submit', async e => { e.preventDefault(); m.textContent = 'Entrando…';
        try{localStorage.setItem('inv-mail', mail())}catch(_){}
        const {error} = await sb.auth.signInWithPassword({email: mail(), password: pass()});
        if(error) m.textContent = /invalid/i.test(error.message) ? 'Correo o contraseña incorrectos. Si es tu primera vez, usa "Crear mi cuenta".' : /confirm/i.test(error.message) ? 'Falta desactivar "Confirm email" en Supabase (Authentication → Sign In / Providers → Email).' : 'No se pudo entrar: ' + error.message; });
      box.querySelector('#lg-new').addEventListener('click', async () => {
        if(!mail() || pass().length < 6){ m.textContent = 'Escribe tu correo y una contraseña de al menos 6 caracteres.'; return }
        m.textContent = 'Creando cuenta…';
        const {data, error} = await sb.auth.signUp({email: mail(), password: pass()});
        if(error){ m.textContent = /registered|exists/i.test(error.message) ? 'Ese correo ya tiene cuenta: usa "Entrar".' : 'No se pudo crear: ' + error.message; return }
        if(!data.session) m.textContent = 'Cuenta creada, pero Supabase pide confirmar el correo. Desactiva "Confirm email" en Authentication → Sign In / Providers → Email, o confirma desde el correo.';
      });
      try{const mm=localStorage.getItem('inv-mail');if(mm)box.querySelector('#lg-mail').value=mm}catch(_){}
    }
    box.hidden = false; if(msg) box.querySelector('#lg-msg').textContent = msg;
  }
  function addLogout(email){
    if(document.getElementById('lg-out')) return;
    const wrap = document.querySelector('header.top .wrap'); if(!wrap) return;
    const b = el(`<button class="btn sm" id="lg-out" type="button" title="${email}">Salir</button>`);
    b.addEventListener('click', async () => {await sb.auth.signOut(); location.reload()});
    wrap.appendChild(b);
  }
  async function onSession(session){
    if(!session){ if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',()=>loginUI()); else loginUI(); return }
    member = await checkMember(session);
    const box = document.getElementById('login-box');
    if(!member){ loginUI(`El correo ${session.user.email} no está autorizado. Hay que agregarlo a la tabla "inv_miembros" en Supabase.`); await sb.auth.signOut(); return }
    if(box) box.hidden = true;
    const go = () => addLogout(session.user.email);
    document.readyState==='loading' ? document.addEventListener('DOMContentLoaded', go) : go();
    sessionResolve(session);
  }
  if(sb){
    let started = false;
    sb.auth.onAuthStateChange((ev, session) => { if(ev==='SIGNED_IN' && !started){started=true; onSession(session)} if(ev==='SIGNED_OUT'){started=false} });
    sb.auth.getSession().then(({data}) => { if(!started){ if(data.session) started=true; onSession(data.session)} });
  }

  /* ---------- Base de datos estilo documento sobre la tabla docs ---------- */
  const cache = new Map();          // col -> Map(id -> data)
  const loaded = new Map();         // col -> Promise
  const subs = new Set();           // {col, id?, next}
  let channel = null;
  const err = (code, message) => ({code, message});
  function snapDoc(col, id){const m=cache.get(col);const d=m&&m.get(id);return {id, exists:!!d, data:()=>d, metadata:{fromCache:false, hasPendingWrites:false}}}
  function snapCol(col){const m=cache.get(col)||new Map();const docs=[...m.keys()].sort().map(id=>snapDoc(col,id));return {docs, size:docs.length, empty:!docs.length, docChanges:()=>[], metadata:{fromCache:false, hasPendingWrites:false}}}
  function notify(col){subs.forEach(s=>{if(s.col!==col)return; try{s.next(s.id!=null?snapDoc(col,s.id):snapCol(col))}catch(e){console.error(e)}})}
  async function loadCol(col, force){
    if(loaded.has(col) && !force) return loaded.get(col);
    const p = (async () => {
      const {data, error} = await sb.from('inv_docs').select('id,data').eq('col', col);
      if(error) throw err('unavailable', error.message);
      cache.set(col, new Map(data.map(r => [r.id, r.data])));
    })();
    loaded.set(col, p); return p;
  }
  function ensureChannel(){
    if(channel) return;
    channel = sb.channel('docs-rt').on('postgres_changes', {event:'*', schema:'public', table:'inv_docs'}, payload => {
      const row = payload.eventType==='DELETE' ? payload.old : payload.new; if(!row || !row.col) return;
      if(!cache.has(row.col)) return;
      if(payload.eventType==='DELETE') cache.get(row.col).delete(row.id); else cache.get(row.col).set(row.id, row.data);
      notify(row.col);
    }).subscribe();
  }
  document.addEventListener('visibilitychange', async () => {
    if(document.visibilityState!=='visible' || !sb) return;
    for(const col of [...cache.keys()]){ try{await loadCol(col, true); notify(col)}catch(_){} }
  });
  const split = path => { const p = String(path).split('/'); return p; };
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
      async get(){await sessionReady; await loadCol(col); return snapDoc(col,id)},
      async set(data){await sessionReady; await write(col, id, JSON.parse(JSON.stringify(data)))},
      async update(data){await sessionReady; await loadCol(col); const cur=cache.get(col).get(id); if(!cur) throw err('invalid_argument','El documento no existe'); await write(col, id, merge(cur, JSON.parse(JSON.stringify(data))))},
      async delete(){await sessionReady; const prev=cache.get(col)?.get(id); cache.get(col)?.delete(id); notify(col);
        const {error} = await sb.from('inv_docs').delete().eq('col', col).eq('id', id);
        if(error){ if(prev!==undefined){cache.get(col).set(id,prev);notify(col)} throw err('invalid_argument', error.message)}},
      onSnapshot(next, onErr){const s={col, id, next}; subs.add(s);
        sessionReady.then(()=>loadCol(col)).then(()=>{ensureChannel(); next(snapDoc(col,id))}).catch(e=>onErr&&onErr(e.code?e:err('unavailable',String(e))));
        return () => subs.delete(s)},
      collection(){throw new TypeError('Subcolecciones no soportadas')}};
  }
  function colRef(col){
    return {path: col,
      doc(id){return docRef(col, id || (Date.now().toString(36)+Math.random().toString(36).slice(2,10)))},
      async add(data){const r=this.doc(); await r.set(data); return r},
      async get(){await sessionReady; await loadCol(col); return snapCol(col)},
      onSnapshot(next, onErr){const s={col, next}; subs.add(s);
        sessionReady.then(()=>loadCol(col)).then(()=>{ensureChannel(); next(snapCol(col))}).catch(e=>onErr&&onErr(e.code?e:err('unavailable',String(e))));
        return () => subs.delete(s)},
      where(){return this}, orderBy(){return this}, limit(){return this}};
  }
  const db = {
    doc(path){const p=split(path); if(p.length!==2) throw new TypeError('Ruta de documento inválida: '+path); return docRef(p[0], p[1])},
    collection(path){const p=split(path); if(p.length!==1) throw new TypeError('Ruta de colección inválida: '+path); return colRef(p[0])}
  };
  const user = {
    async can(){await sessionReady; return member},
    async canEdit(){await sessionReady; return member},
    async isOwner(){return false},
    async id(){const s=await sessionReady; return s.user.id},
    async me(){const s=await sessionReady; return {id:s.user.id, name:s.user.email, email:s.user.email}}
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
    if(!sb) return null;
    if(name==='db'){ await sessionReady; return db }
    if(name==='user'){ await sessionReady; return user }
    return null;
  }};
  if(!sb) document.addEventListener('DOMContentLoaded', () => {
    const n = document.createElement('div'); n.className='ro-banner';
    n.textContent = 'Falta configurar Supabase en config.js. La guía funciona, pero los registros no se guardan.';
    document.querySelector('main')?.prepend(n);
  });
  if('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(()=>{}));
})();
