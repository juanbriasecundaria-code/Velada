(function(){
  const API = 'https://api.themoviedb.org/3', IMG = 'https://image.tmdb.org/t/p/';
  const KEY_LS = 'gms_tmdb_key', LANG = 'es-AR';
  const T = { tab:'buscar', results:[], sel:new Map(), page:1, total:1, mode:'buscar', q:'', cand:new Map(), step:1, kind:'poster', genres:[] };
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const toast = (m, ms) => (window.showToast || console.log)(m, ms);

  function getKey(){ try{ return localStorage.getItem(KEY_LS) || ''; }catch(e){ return ''; } }
  function setKey(k){
    try{ localStorage.setItem(KEY_LS, k); }catch(e){}
    try{ if(window.fbDb) fbDb.ref('velada/tmdbKey').set(k || null).catch(()=>{}); }catch(e){}
  }
  async function pullKeyFromCloud(){
    if(getKey() || !window.fbDb) return;
    try{ const s = await fbDb.ref('velada/tmdbKey').once('value'); const v = s.val(); if(v){ try{ localStorage.setItem(KEY_LS, v); }catch(e){} render(); } }catch(e){}
  }
  async function api(path, params){
    const key = getKey(); if(!key) throw new Error('Falta la clave de TMDB');
    const u = new URL(API + path), q = Object.assign({ language:LANG }, params || {});
    const bearer = key.length > 60;
    if(!bearer) q.api_key = key;
    Object.keys(q).forEach(k => { if(q[k] !== undefined && q[k] !== '') u.searchParams.set(k, q[k]); });
    let r;
    try{ r = await fetch(u.toString(), bearer ? { headers:{ Authorization:'Bearer ' + key, accept:'application/json' } } : undefined); }
    catch(e){ throw new Error('No se pudo conectar con TMDB (revisá la conexión o si el navegador bloquea la llamada)'); }
    if(r.status === 401) throw new Error('La clave de TMDB no es válida');
    if(r.status === 429) throw new Error('TMDB pide esperar un momento. Probá de nuevo en unos segundos');
    if(!r.ok) throw new Error('TMDB respondió con error ' + r.status);
    return r.json();
  }
  const yearOf = m => (m.release_date || '').slice(0, 4);

  function open(){
    $('tmdb-ov').classList.add('open'); T.step = 1; render(); pullKeyFromCloud();
    if(getKey() && !T.genres.length) api('/genre/movie/list').then(d => { T.genres = d.genres || []; render(); }).catch(()=>{});
  }
  function close(){ $('tmdb-ov').classList.remove('open'); }
  function msg(t, err){ const m = $('tmdb-msg'); if(m){ m.textContent = t || ''; m.style.color = err ? 'var(--red,#ff6b6b)' : 'var(--muted)'; } }

  function render(){
    const body = $('tmdb-body'); if(!body) return;
    const key = getKey();
    if(!key){
      body.innerHTML = `<div class="sheet-sub">Pegá tu clave de TMDB (gratis, la sacás en themoviedb.org → Ajustes → API). Se guarda en este navegador y en tu nube.</div>
        <input class="form-input" id="tmdb-key-in" placeholder="Clave de API (v3) o token de acceso (v4)" autocomplete="off">
        <div class="deck-actions-row"><button class="deck-action-btn" style="border-color:var(--accent);color:var(--accent)" id="tmdb-key-save">Guardar clave</button></div>`;
      $('tmdb-key-save').onclick = () => { const v = $('tmdb-key-in').value.trim(); if(!v) return; setKey(v); T.genres = []; open(); };
      return;
    }
    if(T.step === 2){ renderReview(body); return; }
    const gOpts = '<option value="">Todos los géneros</option>' + T.genres.map(g => `<option value="${g.id}" ${String(T.gen) === String(g.id) ? 'selected' : ''}>${esc(g.name)}</option>`).join('');
    const decs = ['', '2020', '2010', '2000', '1990', '1980', '1970', '1960'];
    const dOpts = decs.map(d => `<option value="${d}" ${T.dec === d ? 'selected' : ''}>${d ? 'Años ' + d : 'Todas las épocas'}</option>`).join('');
    body.innerHTML = `
      <div class="ist-row"><button class="ist-btn ${T.mode === 'buscar' ? 'on' : ''}" data-mode="buscar">🔎 Buscar por título</button><button class="ist-btn ${T.mode === 'descubrir' ? 'on' : ''}" data-mode="descubrir">🧭 Explorar</button></div>
      ${T.mode === 'buscar'
        ? `<div style="display:flex;gap:.4rem"><input class="form-input" id="tmdb-q" placeholder="Ej: Shrek" value="${esc(T.q)}"><button class="deck-action-btn" style="flex:0 0 auto;border-color:var(--accent);color:var(--accent)" id="tmdb-go">Buscar</button></div>`
        : `<div style="display:flex;gap:.4rem;flex-wrap:wrap"><select class="form-input" id="tmdb-gen" style="flex:1 1 130px">${gOpts}</select><select class="form-input" id="tmdb-dec" style="flex:1 1 130px">${dOpts}</select>
           <select class="form-input" id="tmdb-ord" style="flex:1 1 130px"><option value="popularity.desc" ${T.ord !== 'vote_average.desc' ? 'selected' : ''}>Más populares</option><option value="vote_average.desc" ${T.ord === 'vote_average.desc' ? 'selected' : ''}>Mejor calificadas</option></select>
           <button class="deck-action-btn" style="flex:0 0 auto;border-color:var(--accent);color:var(--accent)" id="tmdb-go">Explorar</button></div>`}
      <div id="tmdb-msg" style="font-size:12px;font-weight:700;min-height:1em;color:var(--muted)"></div>
      <div id="tmdb-grid" class="tmdb-grid"></div>
      <div class="deck-actions-row"><button class="deck-action-btn" id="tmdb-more" style="border-color:var(--border2);color:var(--muted);display:none">Cargar más</button></div>
      <div class="ist-row"><button class="ist-btn ${T.kind === 'poster' ? 'on' : ''}" data-kind="poster">🖼 Como póster</button><button class="ist-btn ${T.kind === 'frame' ? 'on' : ''}" data-kind="frame">🎞 Como frames</button></div>
      <div class="deck-actions-row"><button class="deck-action-btn" id="tmdb-next" style="border-color:var(--purple);color:var(--purple)" ${T.sel.size ? '' : 'disabled'}>Siguiente: elegir imágenes (${T.sel.size})</button></div>`;
    body.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { T.mode = b.dataset.mode; T.results = []; render(); });
    body.querySelectorAll('[data-kind]').forEach(b => b.onclick = () => { T.kind = b.dataset.kind; render(); drawGrid(); });
    const go = $('tmdb-go'); if(go) go.onclick = () => run(1);
    const qi = $('tmdb-q'); if(qi) qi.onkeydown = e => { if(e.key === 'Enter') run(1); };
    $('tmdb-more').onclick = () => run(T.page + 1);
    $('tmdb-next').onclick = startReview;
    drawGrid();
  }
  function drawGrid(){
    const g = $('tmdb-grid'); if(!g) return;
    g.innerHTML = T.results.map(m => `<label class="tmdb-card ${T.sel.has(m.id) ? 'on' : ''}" data-id="${m.id}">
        ${m.poster_path ? `<img loading="lazy" src="${IMG}w185${m.poster_path}" alt="">` : '<div class="tmdb-noimg">Sin póster</div>'}
        <div class="tmdb-t">${esc(m.title)}</div><div class="tmdb-y">${esc(yearOf(m))}${isDup(m) ? ' · ya está' : ''}</div></label>`).join('');
    g.querySelectorAll('.tmdb-card').forEach(c => c.onclick = e => {
      e.preventDefault(); const id = +c.dataset.id, m = T.results.find(x => x.id === id);
      if(T.sel.has(id)) T.sel.delete(id); else T.sel.set(id, m);
      drawGrid(); const n = $('tmdb-next'); if(n){ n.disabled = !T.sel.size; n.textContent = `Siguiente: elegir imágenes (${T.sel.size})`; }
    });
    const more = $('tmdb-more'); if(more) more.style.display = T.results.length && T.page < T.total ? '' : 'none';
  }
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  function isDup(m){ return deck.some(c => c.type === 'movie' && (c.tmdbId === m.id || norm(c.title) === norm(m.title))); }

  async function run(page){
    msg('Buscando…');
    try{
      let d;
      if(T.mode === 'buscar'){
        T.q = ($('tmdb-q').value || '').trim(); if(!T.q){ msg('Escribí un título', true); return; }
        d = await api('/search/movie', { query:T.q, page, include_adult:'false' });
      } else {
        T.gen = $('tmdb-gen').value; T.dec = $('tmdb-dec').value; T.ord = $('tmdb-ord').value;
        const p = { page, sort_by:T.ord, include_adult:'false', 'vote_count.gte':T.ord === 'vote_average.desc' ? 1500 : 300 };
        if(T.gen) p.with_genres = T.gen;
        if(T.dec){ p['primary_release_date.gte'] = T.dec + '-01-01'; p['primary_release_date.lte'] = (+T.dec + 9) + '-12-31'; }
        d = await api('/discover/movie', p);
      }
      T.page = d.page || page; T.total = d.total_pages || 1;
      const arr = d.results || [];
      T.results = page === 1 ? arr : T.results.concat(arr.filter(x => !T.results.some(y => y.id === x.id)));
      msg(T.results.length ? '' : 'No se encontraron películas');
      drawGrid();
    }catch(e){ msg(e.message, true); }
  }

  async function startReview(){
    T.step = 2; T.cand = new Map(); render();
    const list = [...T.sel.values()]; let i = 0;
    const worker = async () => {
      while(i < list.length){
        const m = list[i++]; let imgs = null;
        try{ imgs = await api('/movie/' + m.id + '/images', { include_image_language:'null,es,en', language:undefined }); }catch(e){ imgs = { posters:[], backdrops:[], error:e.message }; }
        T.cand.set(m.id, buildCand(m, imgs)); renderReview($('tmdb-body'));
      }
    };
    await Promise.all([worker(), worker(), worker()]);
  }
  function buildCand(m, imgs){
    const rank = arr => (arr || []).slice().sort((a, b) => ((b.iso_639_1 == null) - (a.iso_639_1 == null)) || (b.vote_average - a.vote_average));
    const posters = rank(imgs.posters).slice(0, 8).map(p => ({ path:p.file_path, plain:p.iso_639_1 == null }));
    if(!posters.length && m.poster_path) posters.push({ path:m.poster_path, plain:false });
    const backs = (imgs.backdrops || []).slice().sort((a, b) => ((b.iso_639_1 == null) - (a.iso_639_1 == null)) || (b.vote_average - a.vote_average)).slice(0, 10).map(p => ({ path:p.file_path, plain:p.iso_639_1 == null }));
    const pick = new Set();
    if(T.kind === 'poster'){ if(posters[0]) pick.add(posters[0].path); }
    else backs.filter(b => b.plain).concat(backs.filter(b => !b.plain)).slice(0, 3).forEach(b => pick.add(b.path));
    return { m, posters, backs, pick, error:imgs.error };
  }
  function renderReview(body){
    if(!body) return;
    const list = [...T.sel.values()];
    const rows = list.map(m => {
      const c = T.cand.get(m.id);
      if(!c) return `<div class="tmdb-rev"><div class="tmdb-rt">${esc(m.title)} <span>${esc(yearOf(m))}</span></div><div class="sheet-sub">Buscando imágenes…</div></div>`;
      const arr = T.kind === 'poster' ? c.posters : c.backs, w = T.kind === 'poster' ? 'w185' : 'w300';
      const warn = T.kind === 'poster' && c.pick.size && !(arr.find(x => c.pick.has(x.path)) || {}).plain ? '<span class="tmdb-warn">⚠ el póster tiene texto</span>' : '';
      return `<div class="tmdb-rev"><div class="tmdb-rt">${esc(m.title)} <span>${esc(yearOf(m))}</span> ${warn}${c.error ? '<span class="tmdb-warn">' + esc(c.error) + '</span>' : ''}</div>
        <div class="tmdb-thumbs">${arr.map(p => `<div class="tmdb-th ${c.pick.has(p.path) ? 'on' : ''}" data-m="${m.id}" data-p="${esc(p.path)}"><img loading="lazy" src="${IMG}${w}${p.path}" alt="">${p.plain ? '<b>sin texto</b>' : ''}</div>`).join('') || '<div class="sheet-sub">Sin imágenes disponibles</div>'}</div></div>`;
    }).join('');
    const ready = list.every(m => T.cand.has(m.id));
    body.innerHTML = `<div class="sheet-sub">${T.kind === 'poster' ? 'Elegí el póster de cada película (el primero sin texto viene marcado).' : 'Elegí los frames (podés dejar varios por película).'} Tocá una imagen para marcarla o desmarcarla.</div>
      <div class="tmdb-revlist">${rows}</div>
      <div class="deck-actions-row"><button class="deck-action-btn" id="tmdb-back" style="border-color:var(--border2);color:var(--muted)">← Volver</button><button class="deck-action-btn" id="tmdb-add" style="border-color:var(--accent);color:var(--accent)" ${ready ? '' : 'disabled'}>Agregar al mazo</button></div>`;
    body.querySelectorAll('.tmdb-th').forEach(t => t.onclick = () => {
      const c = T.cand.get(+t.dataset.m); if(!c) return;
      if(T.kind === 'poster'){ c.pick.clear(); c.pick.add(t.dataset.p); } else { if(c.pick.has(t.dataset.p)) c.pick.delete(t.dataset.p); else c.pick.add(t.dataset.p); }
      renderReview(body);
    });
    $('tmdb-back').onclick = () => { T.step = 1; render(); };
    $('tmdb-add').onclick = addAll;
  }
  function addAll(){
    let added = 0, skipped = 0, noImg = 0;
    T.sel.forEach(m => {
      const c = T.cand.get(m.id); if(!c) return;
      if(isDup(m)){ skipped++; return; }
      const paths = [...c.pick];
      if(!paths.length){ noImg++; return; }
      const card = { id:nextId++, type:'movie', title:m.title, img:'', imgData:'', imgKind:T.kind, frames:[], emojis:'', emojiProgressive:false,
        revealMode:_revealMode || 'full', bonusQ:'', bonusOptions:[], bonusCorrect:-1, tmdbId:m.id, year:yearOf(m) };
      if(T.kind === 'poster') card.img = IMG + 'w780' + paths[0]; else card.frames = paths.map(p => IMG + 'w1280' + p);
      deck.push(card); added++;
    });
    if(added){
      saveDeck();
      if(order.length !== deck.length){ order = deck.map((_, i) => i); cardIdx = 0; saveOrder(); renderCondCard(); updateCount(); }
      renderDeckList();
    }
    toast(`${added} película(s) agregada(s)` + (skipped ? ` · ${skipped} ya estaban` : '') + (noImg ? ` · ${noImg} sin imagen elegida` : ''), 3500);
    T.sel.clear(); T.step = 1; if(added) close(); else render();
  }
  window.openTmdbImport = open; window.closeTmdbImport = close;
  window.tmdbChangeKey = () => { try{ localStorage.removeItem(KEY_LS); }catch(e){} render(); };
})();
