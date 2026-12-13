(function(){
  const CID_LS = 'gms_spotify_cid', TOK_LS = 'gms_spotify_tok', VER_LS = 'gms_spotify_ver';
  const T = { tab:'buscar', q:'', res:[], items:[], busy:false, pls:null, step:1, nota:'' };
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const toast = (m, ms) => (window.showToast || console.log)(m, ms);
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
  const limpio = s => norm(String(s || '').replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').replace(/ - .*(remaster|version|versión|mono|stereo|live|en vivo|edit|mix|deluxe|bonus).*$/i, ''));
  const redirect = () => location.origin + location.pathname;
  const ls = { get(k){ try{ return localStorage.getItem(k) || ''; }catch(e){ return ''; } }, set(k, v){ try{ localStorage.setItem(k, v); }catch(e){} }, del(k){ try{ localStorage.removeItem(k); }catch(e){} } };
  let audio = null, sonando = null;

  function msg(t, err){ const m = $('song-msg'); if(m){ m.textContent = t || ''; m.style.color = err ? 'var(--red,#ff6b6b)' : 'var(--muted)'; } }
  function open(tab){ $('song-ov').classList.add('open'); if(tab) T.tab = tab; T.step = 1; render(); pullCid(); }
  function close(){ $('song-ov').classList.remove('open'); parar(); }
  function parar(){ if(audio){ try{ audio.pause(); }catch(e){} } sonando = null; }
  function sonar(url, btn){
    if(sonando === url){ parar(); document.querySelectorAll('.song-play').forEach(b => b.textContent = '▶'); return; }
    parar(); document.querySelectorAll('.song-play').forEach(b => b.textContent = '▶');
    audio = audio || new Audio(); audio.src = url; sonando = url; btn.textContent = '⏸';
    audio.onended = () => { btn.textContent = '▶'; sonando = null; };
    audio.play().catch(() => { btn.textContent = '▶'; sonando = null; toast('No se pudo reproducir la vista previa', 2500); });
  }

  async function itunes(term, limit){
    const r = await fetch('https://itunes.apple.com/search?media=music&entity=song&country=AR&limit=' + (limit || 25) + '&term=' + encodeURIComponent(term));
    if(!r.ok) throw new Error('iTunes respondió con error ' + r.status);
    const j = await r.json();
    return (j.results || []).filter(z => z.previewUrl).map(z => ({ title:z.trackName, artist:z.artistName, year:String(z.releaseDate || '').slice(0, 4), preview:z.previewUrl, cover:(z.artworkUrl100 || '').replace('100x100', '200x200'), album:z.collectionName || '' }));
  }
  async function intentar(t, a){
    const lista = await itunes(t + ' ' + a, 12);
    const nt = limpio(t), na = norm(a);
    const artOk = z => { const x = norm(z.artist); return !na || x === na || x.includes(na) || na.includes(x) || na.split(' ').some(w => w.length > 3 && x.includes(w)); };
    let m = lista.find(z => limpio(z.title) === nt && artOk(z));
    if(!m) m = lista.find(z => (limpio(z.title).includes(nt) || nt.includes(limpio(z.title))) && artOk(z));
    return m || null;
  }
  async function resolver(t, a){
    try{
      let m = await intentar(t, a);
      if(!m && a) m = await intentar(a, t);
      return m;
    }catch(e){ return undefined; }
  }
  const dupKey = (t, a) => norm(t) + '|' + norm(a);
  function yaEsta(t, a){
    const k = norm(t);
    return (window.deck || (typeof deck !== 'undefined' ? deck : [])).some(c => c.type === 'song' && (norm(c.title) === k || norm(c.title) === norm(t + ' ' + a) || norm(c.title) === norm(t + ' - ' + a)));
  }
  function deckRef(){ return typeof deck !== 'undefined' ? deck : []; }

  async function cola(pares){
    T.items = pares.map(p => ({ title:p.title, artist:p.artist, state:'busca', sel:false }));
    T.step = 2; render();
    let i = 0, caido = false;
    const worker = async () => {
      while(i < T.items.length){
        const it = T.items[i++];
        const m = await resolver(it.title, it.artist);
        if(m === undefined){ it.state = 'error'; caido = true; }
        else if(m){ Object.assign(it, m, { state:'ok', sel:!yaEsta(m.title, m.artist), dup:yaEsta(m.title, m.artist) }); }
        else it.state = 'no';
        if(T.step === 2) renderItems();
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    if(caido) msg('Algunas búsquedas fallaron (¿iTunes bloqueado en tu red?). Probá de nuevo más tarde.', true);
    render();
  }

  async function cidCloud(){ try{ if(window.fbDb){ const s = await fbDb.ref('velada/spotifyClientId').once('value'); return s.val() || ''; } }catch(e){} return ''; }
  async function pullCid(){ if(ls.get(CID_LS)) return; const v = await cidCloud(); if(v){ ls.set(CID_LS, v); render(); } }
  function setCid(v){ ls.set(CID_LS, v); try{ if(window.fbDb) fbDb.ref('velada/spotifyClientId').set(v || null).catch(() => {}); }catch(e){} }

  const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  async function login(){
    const cid = ls.get(CID_LS); if(!cid) return;
    const ver = b64(crypto.getRandomValues(new Uint8Array(48))), state = b64(crypto.getRandomValues(new Uint8Array(12)));
    const ch = b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ver)));
    ls.set(VER_LS, JSON.stringify({ ver, state }));
    const u = new URL('https://accounts.spotify.com/authorize');
    Object.entries({ response_type:'code', client_id:cid, scope:'playlist-read-private playlist-read-collaborative user-library-read', redirect_uri:redirect(), state, code_challenge_method:'S256', code_challenge:ch }).forEach(([k, v]) => u.searchParams.set(k, v));
    location.href = u.toString();
  }
  async function tokenPost(body){
    const r = await fetch('https://accounts.spotify.com/api/token', { method:'POST', headers:{ 'Content-Type':'application/x-www-form-urlencoded' }, body:new URLSearchParams(body) });
    const j = await r.json().catch(() => ({}));
    if(!r.ok) throw new Error(j.error_description || j.error || 'Spotify rechazó el acceso');
    const old = tokObj();
    ls.set(TOK_LS, JSON.stringify({ at:j.access_token, rt:j.refresh_token || old.rt, exp:Date.now() + (j.expires_in - 60) * 1000 }));
  }
  const tokObj = () => { try{ return JSON.parse(ls.get(TOK_LS) || '{}'); }catch(e){ return {}; } };
  async function volverDeSpotify(){
    const q = new URLSearchParams(location.search), code = q.get('code'), st = q.get('state');
    if(!code && !q.get('error')) return false;
    let saved = {}; try{ saved = JSON.parse(ls.get(VER_LS) || '{}'); }catch(e){}
    if(!saved.state || saved.state !== st) return false;
    const limpiar = () => { try{ history.replaceState(null, '', redirect()); }catch(e){} ls.del(VER_LS); };
    if(q.get('error')){ limpiar(); setTimeout(() => { open('spotify'); msg('Spotify canceló el acceso: ' + q.get('error'), true); }, 1200); return true; }
    try{ await tokenPost({ client_id:ls.get(CID_LS), grant_type:'authorization_code', code, redirect_uri:redirect(), code_verifier:saved.ver }); limpiar(); setTimeout(() => open('spotify'), 1200); }
    catch(e){ limpiar(); setTimeout(() => { open('spotify'); msg(e.message, true); }, 1200); }
    return true;
  }
  async function sp(path, params){
    let t = tokObj(); if(!t.at && !t.rt) throw new Error('Conectá tu cuenta de Spotify');
    if(Date.now() > (t.exp || 0)){
      if(!t.rt) throw new Error('Se venció la sesión de Spotify: conectá de nuevo');
      try{ await tokenPost({ client_id:ls.get(CID_LS), grant_type:'refresh_token', refresh_token:t.rt }); }catch(e){ ls.del(TOK_LS); throw new Error('Se venció la sesión de Spotify: conectá de nuevo'); }
      t = tokObj();
    }
    const u = path.startsWith('http') ? new URL(path) : new URL('https://api.spotify.com/v1' + path);
    Object.entries(params || {}).forEach(([k, v]) => u.searchParams.set(k, v));
    let r; try{ r = await fetch(u.toString(), { headers:{ Authorization:'Bearer ' + t.at } }); }catch(e){ throw new Error('No se pudo conectar con Spotify'); }
    if(r.status === 401){ ls.del(TOK_LS); throw new Error('La sesión de Spotify no es válida: conectá de nuevo'); }
    if(r.status === 403) throw new Error('Spotify no deja leer esta lista (en modo desarrollo solo se pueden leer tus propias listas o las colaborativas, y la cuenta dueña de la app debe tener Premium).');
    if(r.status === 429) throw new Error('Spotify pide esperar un momento. Probá de nuevo en unos segundos');
    if(!r.ok) throw new Error('Spotify respondió con error ' + r.status);
    return r.json();
  }
  async function todos(path, params, max){
    let out = [], next = null, first = true;
    while((first || next) && out.length < max){
      const d = first ? await sp(path, Object.assign({ limit:50 }, params)) : await sp(next);
      first = false; out = out.concat(d.items || []); next = d.next;
    }
    return out;
  }
  async function cargarListas(){
    T.busy = true; render();
    try{ T.pls = await todos('/me/playlists', {}, 200); msg(''); }catch(e){ msg(e.message, true); }
    T.busy = false; render();
  }
  async function importarLista(id, nombre){
    T.busy = true; msg('Leyendo "' + nombre + '"…'); render();
    try{
      let its;
      if(id === 'liked') its = await todos('/me/tracks', {}, 300);
      else { try{ its = await todos('/playlists/' + id + '/items', { market:'from_token' }, 300); }catch(e){ if(/Spotify respondió con error 404/.test(e.message)) its = await todos('/playlists/' + id + '/tracks', { market:'from_token' }, 300); else throw e; } }
      const pares = its.map(x => x.item || x.track).filter(x => x && x.name && x.type !== 'episode').map(x => ({ title:x.name, artist:((x.artists || [])[0] || {}).name || '' }));
      T.busy = false;
      if(!pares.length){ msg('La lista no tiene canciones legibles.', true); render(); return; }
      msg(''); cola(pares);
    }catch(e){ T.busy = false; msg(e.message, true); render(); }
  }

  function parseLista(txt){
    return txt.split(/\n+/).map(l => l.trim()).filter(Boolean).map(l => {
      l = l.replace(/^\d+[\.\)]\s*/, '');
      const m = l.split(/\s+[-–—]\s+|\s*;\s*|\t/);
      if(m.length >= 2) return { title:m[0].trim(), artist:m.slice(1).join(' ').trim(), raw:l };
      return { title:l, artist:'', raw:l };
    });
  }

  function render(){
    const body = $('song-body'); if(!body) return;
    if(T.step === 2){ renderItems(); return; }
    const tabs = [['buscar', '🔎 Buscar'], ['pegar', '📋 Pegar lista'], ['spotify', '🟢 Spotify']];
    let h = '<div class="ist-row">' + tabs.map(t => `<button class="ist-btn ${T.tab === t[0] ? 'on' : ''}" data-tab="${t[0]}">${t[1]}</button>`).join('') + '</div>';
    if(T.tab === 'buscar'){
      h += `<div style="display:flex;gap:.4rem"><input class="form-input" id="song-q" placeholder="Canción o artista (ej: Soda Stereo)" value="${esc(T.q)}"><button class="deck-action-btn" id="song-go" style="flex:0 0 auto;border-color:var(--accent);color:var(--accent)">Buscar</button></div>`;
      h += T.res.length ? listaHTML(T.res, 'res') + addBar() : (T.busy ? '<div class="sheet-sub">Buscando…</div>' : '<div class="sheet-sub">Buscá por canción o artista: cada resultado trae 30 segundos de audio listos para jugar.</div>');
    } else if(T.tab === 'pegar'){
      h += `<div class="sheet-sub">Una canción por línea, como "Artista - Canción" o "Canción - Artista". Busco el audio de cada una.</div><textarea class="form-input" id="song-txt" rows="8" placeholder="Soda Stereo - De música ligera&#10;Los Fabulosos Cadillacs - Matador&#10;Shakira - Waka Waka"></textarea><div class="deck-actions-row"><button class="deck-action-btn" id="song-pegar-go" style="border-color:var(--accent);color:var(--accent)">Buscar audio de la lista</button></div>`;
    } else {
      const cid = ls.get(CID_LS), t = tokObj();
      if(!cid){
        h += `<div class="sheet-sub">1) Entrá a developer.spotify.com/dashboard y creá una app. 2) Agregá esta dirección como Redirect URI: <b style="word-break:break-all;color:var(--text)">${esc(redirect())}</b> 3) Pegá acá el Client ID. (Spotify solo pasa nombre y artista; el audio sale de iTunes.)</div><input class="form-input" id="song-cid" placeholder="Client ID" autocomplete="off"><div class="deck-actions-row"><button class="deck-action-btn" id="song-cid-save" style="border-color:var(--accent);color:var(--accent)">Guardar Client ID</button></div>`;
      } else if(!t.at && !t.rt){
        h += `<div class="sheet-sub">Conectá tu cuenta de Spotify para ver tus listas. <a href="#" id="song-cid-change" style="color:var(--blue)">Cambiar Client ID</a></div><div class="deck-actions-row"><button class="deck-action-btn" id="song-login" style="border-color:#1db954;color:#1db954">🟢 Conectar Spotify</button></div>`;
      } else if(T.pls){
        h += `<div class="sheet-sub">Elegí una lista para importar sus canciones (máx. 300). <a href="#" id="song-logout" style="color:var(--blue)">Desconectar</a></div><div class="song-pls"><button class="song-pl" data-id="liked">❤️ Canciones que te gustan</button>${T.pls.filter(p => p).map(p => `<button class="song-pl" data-id="${esc(p.id)}" data-n="${esc(p.name)}">🎵 ${esc(p.name)}</button>`).join('')}</div>`;
      } else {
        h += `<div class="sheet-sub">${T.busy ? 'Cargando tus listas…' : 'Cuenta conectada.'}</div>`;
        if(!T.busy) setTimeout(cargarListas, 0);
      }
    }
    body.innerHTML = h;
    body.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { T.tab = b.dataset.tab; msg(''); render(); });
    const g = id => $(id);
    if(g('song-go')){ const go = async () => { T.q = g('song-q').value.trim(); if(!T.q) return; T.busy = true; T.res = []; render(); try{ T.res = (await itunes(T.q, 30)).map(x => Object.assign(x, { sel:false, state:'ok', dup:yaEsta(x.title, x.artist) })); msg(T.res.length ? '' : 'Sin resultados con audio.'); }catch(e){ msg(e.message, true); } T.busy = false; render(); }; g('song-go').onclick = go; g('song-q').onkeydown = e => { if(e.key === 'Enter') go(); }; }
    if(g('song-pegar-go')) g('song-pegar-go').onclick = () => { const p = parseLista(g('song-txt').value); if(!p.length){ msg('Pegá al menos una línea.', true); return; } cola(p); };
    if(g('song-cid-save')) g('song-cid-save').onclick = () => { const v = g('song-cid').value.trim(); if(v){ setCid(v); render(); } };
    if(g('song-cid-change')) g('song-cid-change').onclick = e => { e.preventDefault(); setCid(''); ls.del(TOK_LS); render(); };
    if(g('song-login')) g('song-login').onclick = login;
    if(g('song-logout')) g('song-logout').onclick = e => { e.preventDefault(); ls.del(TOK_LS); T.pls = null; render(); };
    body.querySelectorAll('.song-pl').forEach(b => b.onclick = () => importarLista(b.dataset.id, b.dataset.n || 'tus favoritas'));
    bindLista(body, T.res);
  }
  function listaHTML(arr, k){
    return '<div class="song-list">' + arr.map((x, i) => {
      if(x.state === 'busca') return `<div class="song-row"><div class="song-cv"></div><div class="song-tx"><b>${esc(x.title)}</b><span>${esc(x.artist)} · buscando audio…</span></div></div>`;
      if(x.state === 'no' || x.state === 'error') return `<div class="song-row off"><div class="song-cv"></div><div class="song-tx"><b>${esc(x.title)}</b><span>${esc(x.artist)} · ${x.state === 'no' ? 'sin audio encontrado' : 'error de búsqueda'}</span></div><label class="song-ck"><input type="checkbox" data-k="${k}" data-i="${i}" ${x.sel ? 'checked' : ''}> igual</label></div>`;
      return `<div class="song-row ${x.sel ? 'on' : ''}"><img class="song-cv" src="${esc(x.cover)}" alt="" loading="lazy"><div class="song-tx"><b>${esc(x.title)}</b><span>${esc(x.artist)}${x.year ? ' · ' + esc(x.year) : ''}${x.dup ? ' · <i style="color:#ffb347">ya está</i>' : ''}</span></div><button class="song-play" data-u="${esc(x.preview)}">▶</button><label class="song-ck"><input type="checkbox" data-k="${k}" data-i="${i}" ${x.sel ? 'checked' : ''}></label></div>`;
    }).join('') + '</div>';
  }
  function addBar(){ return '<div class="deck-actions-row"><button class="deck-action-btn" id="song-add" style="border-color:var(--accent);color:var(--accent)">➕ Agregar las marcadas al mazo</button></div>'; }
  function bindLista(root, arr){
    root.querySelectorAll('.song-play').forEach(b => b.onclick = () => sonar(b.dataset.u, b));
    root.querySelectorAll('input[data-k]').forEach(c => c.onchange = () => { const x = (c.dataset.k === 'res' ? T.res : T.items)[+c.dataset.i]; if(x){ x.sel = c.checked; c.closest('.song-row').classList.toggle('on', c.checked); } });
    const a = root.querySelector('#song-add'); if(a) a.onclick = () => agregar(arr);
  }
  function renderItems(){
    const body = $('song-body'); if(!body) return;
    const listos = T.items.filter(x => x.state !== 'busca').length;
    const hayBusca = listos < T.items.length;
    const ok = T.items.filter(x => x.state === 'ok').length;
    body.innerHTML = `<div class="sheet-sub">${hayBusca ? 'Buscando audio… ' + listos + '/' + T.items.length : ok + ' de ' + T.items.length + ' con audio. Desmarcá las que no quieras; las que no tienen audio se pueden agregar igual y cargarles el audio después.'}</div>` + listaHTML(T.items, 'it') +
      `<div class="deck-actions-row"><button class="deck-action-btn" id="song-back" style="border-color:var(--border2);color:var(--muted)">← Volver</button><button class="deck-action-btn" id="song-add" ${hayBusca ? 'disabled' : ''} style="border-color:var(--accent);color:var(--accent)">➕ Agregar las marcadas al mazo</button></div>`;
    $('song-back').onclick = () => { T.step = 1; render(); };
    bindLista(body, T.items);
  }
  function agregar(arr){
    const d = deckRef(); let n = 0;
    arr.forEach(x => {
      if(!x.sel) return;
      if(yaEsta(x.title, x.artist) && x.state === 'ok'){ return; }
      d.push({ id:nextId++, type:'song', title:x.title + (x.artist ? ' - ' + x.artist : ''), youtubeId:'', startAt:0, endAt:0, audioData:x.state === 'ok' ? x.preview : '', lyrics:'', lyricTimes:null, songMode:'audio', bonusQ:'', bonusOptions:[], bonusCorrect:-1, artist:x.artist || '', year:x.year || '', cover:x.cover || '' });
      n++;
    });
    if(n){
      saveDeck();
      if(order.length !== d.length){ order = d.map((_, i) => i); cardIdx = 0; saveOrder(); renderCondCard(); updateCount(); }
      renderDeckList();
    }
    toast(n + ' canción(es) agregada(s)', 3000);
    if(n) close();
  }
  window.openSongsImport = open; window.closeSongsImport = close;
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', volverDeSpotify); else volverDeSpotify();
})();
