/* ===== TV · pantalla fija por juego =====
 * Una TV (o una pestaña) puede quedar "clavada" en un juego y mostrar sola:
 *   - qué cruce le toca (primer pendiente de ese juego), con equipos y fotos,
 *   - el marcador en vivo (RTDB velada/enVivo/<fase>-<ronda>-<a>-<b>),
 *   - formato y reglas, qué sigue y cómo viene el ranking.
 * Cuando el conductor carga el resultado y pasa de ronda, la pantalla pasa sola
 * al siguiente cruce de ese juego. Nadie tiene que tocar la TV.
 *
 * Elegir pantalla:  tv.html?juego=Erudito   (parte del nombre, sin importar mayúsculas)
 *                   tv.html?juego=auto      (sigue al juego que está sumando puntos)
 *                   o el botón 🎯 de abajo a la izquierda (se recuerda en este equipo).
 * Rockola tiene su propia pantalla (rockola.html?tv): el menú te lleva ahí.
 */
(function () {
  'use strict';
  var KEY = 'ndj_tv_juego';
  var FB_V = 'https://www.gstatic.com/firebasejs/10.12.0/';
  var FB_CFG = {
    apiKey: 'AIzaSyB37WkRQqBWVYkZ84AE2u17pAOs_9ZCgCg',
    authDomain: 'guessmovie-905e2.firebaseapp.com',
    databaseURL: 'https://guessmovie-905e2-default-rtdb.firebaseio.com',
    projectId: 'guessmovie-905e2',
    appId: '1:313601369235:web:f8b28a2ec187a934fa1966'
  };
  var live = {};            // velada/enVivo
  var sel = null;           // null = marcador general · 'auto' · texto del nombre del juego
  var last = { sig: '', cur: '', liveSig: '' };
  var menuOpen = false;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function norm(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} return null; }

  // Selección: URL > recuerdo del equipo
  try {
    var q = new URLSearchParams(location.search).get('juego');
    if (q) { sel = q; ls(KEY, q); } else { sel = ls(KEY) || null; }
    if (q === '' || q === 'general') { sel = null; ls(KEY, null); }
  } catch (e) {}

  function readState() {
    var st = { f1: {}, f2: {} };
    try {
      var raw = (typeof _tvCachedState !== 'undefined' && _tvCachedState) || localStorage.getItem('ndj_state');
      if (raw) st = Object.assign(st, JSON.parse(raw));
    } catch (e) {}
    return st;
  }
  function rulesF2() {
    try { var r = getTVRules(); return (r && r.f2) || []; } catch (e) { return []; }
  }
  function fixture(st) {
    if (st.f2FixtureSnapshot && Array.isArray(st.f2FixtureSnapshot.fixture)) return st.f2FixtureSnapshot.fixture;
    try { return F2_FIXTURE || []; } catch (e) { return []; }
  }
  function teams(st) {
    if (Array.isArray(st.teamsSnapshot) && st.teamsSnapshot.length) return st.teamsSnapshot;
    try { return TEAMS_INIT || []; } catch (e) { return []; }
  }
  function findGame(rules, text) {
    var t = norm(text); if (!t) return -1;
    for (var i = 0; i < rules.length; i++) if (norm(rules[i].name) === t) return i;
    for (var j = 0; j < rules.length; j++) if (norm(rules[j].name).indexOf(t) >= 0) return j;
    return -1;
  }
  function lastLiveEntry() {
    var best = null;
    Object.keys(live).forEach(function (k) {
      var v = live[k]; if (!v || !v.marcador) return;
      if (!best || (v.t || 0) > (best.t || 0)) best = v;
    });
    return best;
  }
  function gameOfMatchId(fx, id) {
    var m = /^f2-(\d+)-(\d+)-(\d+)$/.exec(String(id || '')); if (!m) return -1;
    for (var i = 0; i < fx.length; i++) if (fx[i][0] == m[1] && fx[i][1] == m[2] && fx[i][2] == m[3]) return fx[i][3];
    return -1;
  }

  // ---------- Datos de un juego ----------
  function compute(st) {
    var rules = rulesF2(), fx = fixture(st), tm = teams(st);
    var gi = -1, auto = false;
    if (sel === 'auto') {
      auto = true;
      var e = lastLiveEntry();
      if (e) gi = gameOfMatchId(fx, e.matchId);
      if (gi < 0) { // sin marcador en vivo: el primer cruce pendiente de la partida
        var pend = fx.filter(function (m) { return !(st.f2 && st.f2[m[0] + '-' + m[1] + '-' + m[2]]); })
          .sort(function (a, b) { return a[0] - b[0]; })[0];
        if (pend) gi = pend[3];
      }
    } else if (sel) gi = findGame(rules, sel);
    var r = rules[gi] || null;
    var entries = fx.filter(function (m) { return m[3] === gi; }).sort(function (a, b) { return a[0] - b[0]; });
    var res = function (m) { return (st.f2 || {})[m[0] + '-' + m[1] + '-' + m[2]]; };
    var pending = entries.filter(function (m) { return !res(m); });
    var done = entries.filter(function (m) { return !!res(m); });
    var cur = pending[0] || null;
    var lv = cur ? live['f2-' + cur[0] + '-' + cur[1] + '-' + cur[2]] : null;
    return { rules: rules, gi: gi, r: r, entries: entries, pending: pending, done: done, cur: cur, next: pending[1] || null, live: lv, res: res, teams: tm, st: st, auto: auto };
  }

  function tcolor(name, idx) { try { return tvEntityColor(name, idx); } catch (e) { return '#c8f060'; } }
  function avatar(name, idx) {
    try {
      var photos = {}; try { photos = JSON.parse(localStorage.getItem('ndj_photos') || '{}'); } catch (e) {}
      return tvAvatarHtml(name, idx, photos);
    } catch (e) { return ''; }
  }

  // ---------- Dibujo ----------
  function ensure() {
    var el = document.getElementById('tvj');
    if (!el) {
      el = document.createElement('div'); el.id = 'tvj'; el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    return el;
  }
  function ensureBtn() {
    var b = document.getElementById('tvj-btn');
    if (b) return b;
    b = document.createElement('button'); b.id = 'tvj-btn'; b.type = 'button';
    b.title = 'Elegir qué se proyecta en esta pantalla'; b.innerHTML = '🎯 <span>Pantalla</span>';
    b.onclick = function () { menuOpen = !menuOpen; drawMenu(); };
    document.body.appendChild(b);
    var m = document.createElement('div'); m.id = 'tvj-menu'; document.body.appendChild(m);
    return b;
  }
  function drawMenu() {
    var m = document.getElementById('tvj-menu'); if (!m) return;
    m.classList.toggle('on', menuOpen);
    if (!menuOpen) return;
    var rules = rulesF2();
    var items = [{ k: null, t: '📊 Marcador general', s: 'La TV de siempre' }, { k: 'auto', t: '🔄 Automático', s: 'Sigue al juego que está sumando puntos' }];
    rules.forEach(function (r) { items.push({ k: r.name, t: (r.icon || '🎲') + ' ' + r.name, s: /rockola|bingo|ahorcado/i.test(r.name) ? 'Abre su pantalla propia' : '' }); });
    m.innerHTML = '<div class="tvj-mh">Qué proyecta esta pantalla</div>' + items.map(function (it, i) {
      var on = (it.k == null && !sel) || (it.k != null && sel && norm(sel) === norm(it.k));
      return '<button type="button" data-i="' + i + '" class="' + (on ? 'on' : '') + '">' + esc(it.t) + (it.s ? '<small>' + esc(it.s) + '</small>' : '') + '</button>';
    }).join('');
    Array.prototype.forEach.call(m.querySelectorAll('button'), function (btn) {
      btn.onclick = function () {
        var it = items[+btn.getAttribute('data-i')];
        if (it.k && /rockola/i.test(it.k)) { location.href = 'rockola.html?tv'; return; }
        if (it.k && /bingo/i.test(it.k)) { location.href = 'bingo.html?tv'; return; }
        if (it.k && /ahorcado/i.test(it.k)) { location.href = 'ahorcado.html?tv'; return; }
        sel = it.k; ls(KEY, it.k); menuOpen = false; drawMenu(); last.sig = ''; render();
        try { var u = new URL(location.href); u.searchParams.delete('juego'); history.replaceState(null, '', u); } catch (e) {}
      };
    });
  }

  function teamBlock(st, tm, idx, score, win, side) {
    var name = tm[idx] || '?', col = tcolor(name, idx);
    return '<div class="tvj-team ' + side + (win ? ' win' : '') + '" style="--tc:' + col + '">' +
      '<div class="tvj-av">' + avatar(name, idx) + '</div>' +
      '<div class="tvj-tn">' + esc(String(name).replace(/\s*\/\s*/g, ' & ')) + '</div>' +
      (score == null ? '<div class="tvj-wait">listos</div>' : '<div class="tvj-sc">' + esc(score) + '</div>') + '</div>';
  }

  function render() {
    var st = readState();
    var btn = ensureBtn();
    var el = ensure();
    if (!sel) { // marcador general: no se dibuja nada propio
      document.body.classList.remove('tvj-on'); el.innerHTML = ''; el.style.display = 'none'; last.sig = ''; return;
    }
    var D = compute(st);
    var lvl = D.live && D.live.marcador ? D.live.marcador : null;
    var sig = JSON.stringify([D.gi, D.cur, D.next, D.done.length, lvl, (st.f2 ? Object.keys(st.f2).length : 0), D.auto]);
    if (sig === last.sig) return;
    var firstDraw = !last.sig; last.sig = sig;

    el.style.display = 'flex'; document.body.classList.add('tvj-on');
    if (D.gi < 0 || !D.r) {
      el.innerHTML = '<div class="tvj-empty"><div class="vu-kicker">Pantalla por juego</div><div class="tvj-big">' +
        (D.auto ? 'Esperando que arranque un juego…' : 'No encuentro el juego “' + esc(sel) + '”') + '</div>' +
        '<div class="vu-sub">Usá el botón 🎯 para elegir otro, o volvé al marcador general.</div></div>';
      return;
    }
    var r = D.r, tm = D.teams, c = D.cur;
    var head = '<div class="tvj-top"><span class="vu-kicker">Fase grupal' + (c ? ' · Ronda ' + c[0] : '') + '</span>' +
      (D.auto ? '<span class="vu-chip">🔄 automático</span>' : '') +
      '<span class="vu-chip ' + (lvl ? 'acc' : '') + '">' + (lvl ? '● en vivo' : c ? 'por empezar' : 'terminado') + '</span></div>';
    var title = '<div class="tvj-game"><span class="tvj-ic">' + esc(r.icon || '🎲') + '</span><div><h1 class="vu-title">' + esc(r.name) + '</h1>' +
      (r.format ? '<div class="vu-sub">' + esc(r.format) + '</div>' : '') + '</div></div>';

    var body = '';
    if (c) {
      body = '<div class="tvj-vs">' + teamBlock(st, tm, c[1], lvl ? lvl.a : null, false, 'a') + '<div class="tvj-x">VS</div>' + teamBlock(st, tm, c[2], lvl ? lvl.b : null, false, 'b') + '</div>';
    } else {
      var rows = D.done.map(function (m) {
        var rr = D.res(m) || {}, w = rr.winner;
        var wn = w === 'empate' ? 'Empate' : (tm[w] || '?');
        return '<div class="tvj-row"><span>Ronda ' + m[0] + '</span><b>' + esc(tm[m[1]]) + ' vs ' + esc(tm[m[2]]) + '</b><em>' + (w === 'empate' ? '🤝 Empate' : '🏆 ' + esc(wn)) + '</em></div>';
      }).join('');
      body = '<div class="tvj-done"><div class="tvj-big">¡Este juego ya terminó!</div>' + (rows || '<div class="vu-sub">No tiene cruces en el fixture.</div>') + '</div>';
    }

    var side = '';
    var pts = [];
    if (r.pts_win != null) pts.push('Gana: <b>' + r.pts_win + ' pts</b>');
    if (r.pts_bonus) pts.push('Bonus: <b>+' + r.pts_bonus + '</b>');
    if (r.allow_draw && r.pts_draw != null) pts.push('Empate: <b>' + r.pts_draw + '</b>');
    var rl = (r.rules || []).slice(0, 5).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    side = '<aside class="tvj-side vu-card">' + (r.desc ? '<p class="vu-sub tvj-desc">' + esc(r.desc) + '</p>' : '') +
      (pts.length ? '<div class="vu-row tvj-pts">' + pts.map(function (p) { return '<span class="vu-chip acc">' + p + '</span>'; }).join('') + '</div>' : '') +
      (rl ? '<ul class="tvj-rules">' + rl + '</ul>' : '') + '</aside>';

    var nextTxt = D.next ? 'Sigue · Ronda ' + D.next[0] + ': <b>' + esc(tm[D.next[1]]) + '</b> vs <b>' + esc(tm[D.next[2]]) + '</b>' :
      (c ? 'Es el último cruce de este juego' : '');
    var tot = '';
    try {
      var P = (st.playersSnapshot || (typeof PLAYERS_INIT !== 'undefined' ? PLAYERS_INIT : [])).slice();
      var arr = getPoints('f2', st, P, tm);
      var order = tm.map(function (n, i) { return { n: n, i: i, t: (arr[i] && arr[i].total) || 0 }; }).sort(function (a, b) { return b.t - a.t; });
      tot = '<div class="tvj-rank">' + order.map(function (o, k) {
        return '<span class="tvj-rk" style="--tc:' + tcolor(o.n, o.i) + '"><i>' + (k + 1) + '</i>' + esc(String(o.n).replace(/\s*\/\s*/g, ' & ')) + '<b>' + o.t + '</b></span>';
      }).join('') + '</div>';
    } catch (e) {}

    el.innerHTML = head + title + '<div class="tvj-main">' + '<div class="tvj-center">' + body + '</div>' + side + '</div>' +
      '<div class="tvj-foot">' + (nextTxt ? '<div class="tvj-next">' + nextTxt + '</div>' : '') + tot + '</div>';

    // Sonidos: cruce nuevo = ding; marcador que se mueve = ok; juego terminado = win
    try {
      var curSig = c ? c.join('-') : 'fin';
      if (!firstDraw && curSig !== last.cur) { if (window.VeladaSFX) (c ? VeladaSFX.ding() : VeladaSFX.win()); }
      var lsig = lvl ? lvl.a + ':' + lvl.b : '';
      if (!firstDraw && lsig && lsig !== last.liveSig && window.VeladaSFX) VeladaSFX.ok();
      last.cur = curSig; last.liveSig = lsig;
    } catch (e) {}
  }

  // ---------- RTDB en vivo ----------
  function connectLive() {
    try {
      Promise.all([import(FB_V + 'firebase-app.js'), import(FB_V + 'firebase-database.js')]).then(function (m) {
        var app = m[0].initializeApp(FB_CFG, 'tvjuego');
        var d = m[1], db = d.getDatabase(app);
        d.onValue(d.ref(db, 'velada/enVivo'), function (s) { live = s.val() || {}; render(); }, function () {});
      }).catch(function () {});
    } catch (e) {}
  }

  // ---------- Estilos ----------
  var css = '' +
    '#tvj{position:fixed;inset:0;z-index:8800;display:none;flex-direction:column;gap:clamp(.6rem,1.6vh,1.4rem);padding:clamp(1rem,3.4vh,2.6rem) clamp(1.2rem,4vw,4rem) clamp(1rem,2.4vh,2rem);' +
    'background:radial-gradient(120% 90% at 50% 0%,#17171f 0%,#0a0a0e 62%);color:var(--vu-ink,#f0efe8);overflow:hidden;font-family:inherit}' +
    '#tvj::before{content:"";position:absolute;inset:0;background:radial-gradient(60% 50% at 20% 40%,color-mix(in srgb,var(--tcA,#c8f060) 14%,transparent),transparent 70%),radial-gradient(60% 50% at 80% 40%,color-mix(in srgb,var(--tcB,#60b4f0) 14%,transparent),transparent 70%);pointer-events:none}' +
    '#tvj>*{position:relative}' +
    '.tvj-top{display:flex;gap:.7rem;align-items:center;margin-left:clamp(0rem,7vw,7rem)}' +
    '.tvj-top .vu-kicker{font-size:clamp(.8rem,1.5vw,1.2rem)}.tvj-top .vu-chip{font-size:clamp(.7rem,1.2vw,1rem)}' +
    '.tvj-game{display:flex;align-items:center;gap:clamp(.8rem,2vw,1.8rem)}' +
    '.tvj-ic{font-size:clamp(3rem,9vh,6.5rem);line-height:1;filter:drop-shadow(0 6px 18px rgba(0,0,0,.5))}' +
    '.tvj-game .vu-title{font-size:clamp(2rem,6.4vh,4.8rem)}.tvj-game .vu-sub{font-size:clamp(.9rem,2.2vh,1.5rem);margin-top:.3rem}' +
    '.tvj-main{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1.7fr) minmax(260px,1fr);gap:clamp(1rem,2.4vw,2.4rem);align-items:stretch}' +
    '.tvj-center{display:flex;align-items:center;justify-content:center;min-width:0}' +
    '.tvj-vs{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:clamp(.6rem,2vw,2rem);width:100%}' +
    '.tvj-team{--tc:#c8f060;display:flex;flex-direction:column;align-items:center;gap:.6rem;padding:clamp(.8rem,2.4vh,1.8rem) .6rem;border-radius:26px;background:linear-gradient(180deg,color-mix(in srgb,var(--tc) 20%,transparent),rgba(255,255,255,.03));border:2px solid color-mix(in srgb,var(--tc) 55%,transparent);box-shadow:0 0 0 1px rgba(0,0,0,.4),0 18px 50px color-mix(in srgb,var(--tc) 22%,transparent)}' +
    '.tvj-av{display:flex;justify-content:center;transform:scale(2);transform-origin:center;margin:clamp(.8rem,3vh,2rem) 0 clamp(.6rem,2.4vh,1.6rem)}.tvj-wait{font:800 clamp(.8rem,2vh,1.3rem)/1 system-ui,sans-serif;letter-spacing:.24em;text-transform:uppercase;opacity:.5;padding:clamp(.6rem,3vh,2rem) 0}' +
    '.tvj-tn{font-weight:900;font-size:clamp(1.2rem,3.6vh,2.6rem);text-align:center;letter-spacing:-.01em;color:var(--tc)}' +
    '.tvj-sc{font-weight:900;font-size:clamp(3rem,15vh,10rem);line-height:.95;font-variant-numeric:tabular-nums;text-shadow:0 6px 30px color-mix(in srgb,var(--tc) 55%,transparent)}' +
    '.tvj-x{font-weight:900;font-size:clamp(1.4rem,4vh,3rem);opacity:.55;letter-spacing:.1em}' +
    '.tvj-side{align-self:center;max-height:100%;overflow:hidden;display:flex;flex-direction:column;gap:.9rem;padding:clamp(1rem,2.4vh,1.8rem)}' +
    '.tvj-desc{margin:0;font-size:clamp(.85rem,2vh,1.3rem)}' +
    '.tvj-pts .vu-chip{font-size:clamp(.75rem,1.8vh,1.1rem)}' +
    '.tvj-rules{margin:0;padding-left:1.2rem;display:flex;flex-direction:column;gap:.45rem;font-size:clamp(.8rem,1.9vh,1.2rem);line-height:1.35}' +
    '.tvj-rules li::marker{color:var(--vu-acc,#c8f060)}' +
    '.tvj-foot{display:flex;flex-direction:column;gap:.8rem;margin-bottom:clamp(3.6rem,7vh,5rem);padding-left:5.5rem}' +
    '.tvj-next{font-size:clamp(.85rem,2.1vh,1.4rem);color:var(--vu-mute)}.tvj-next b{color:var(--vu-ink)}' +
    '.tvj-rank{display:flex;flex-wrap:wrap;gap:.6rem}' +
    '.tvj-rk{--tc:#fff;display:inline-flex;align-items:center;gap:.55rem;padding:.4rem .9rem .4rem .45rem;border-radius:99px;font-weight:800;font-size:clamp(.8rem,1.9vh,1.2rem);background:color-mix(in srgb,var(--tc) 14%,transparent);border:1px solid color-mix(in srgb,var(--tc) 50%,transparent)}' +
    '.tvj-rk i{font-style:normal;display:inline-grid;place-items:center;width:1.6em;height:1.6em;border-radius:50%;background:var(--tc);color:#0a0a0e;font-size:.85em}' +
    '.tvj-rk b{font-variant-numeric:tabular-nums;opacity:.9}' +
    '.tvj-done{width:100%;display:flex;flex-direction:column;gap:.7rem}' +
    '.tvj-big{font-weight:900;font-size:clamp(1.6rem,5vh,3.4rem);letter-spacing:-.01em;margin-bottom:.4rem}' +
    '.tvj-row{display:grid;grid-template-columns:7rem 1fr auto;gap:1rem;align-items:center;padding:.7rem 1.1rem;border-radius:14px;background:rgba(255,255,255,.06);font-size:clamp(.9rem,2.2vh,1.5rem)}' +
    '.tvj-row em{font-style:normal;color:var(--vu-acc,#c8f060);font-weight:800}' +
    '.tvj-empty{margin:auto;text-align:center;display:flex;flex-direction:column;gap:.8rem;align-items:center}' +
    '#tvj-btn{position:fixed;right:.9rem;bottom:5.2rem;z-index:9200;display:inline-flex;gap:.4rem;align-items:center;padding:.4rem .8rem;border-radius:99px;border:1px solid rgba(255,255,255,.18);background:rgba(10,10,14,.72);color:#f0efe8;font:800 .78rem/1 system-ui,sans-serif;cursor:pointer;opacity:.55;backdrop-filter:blur(6px);transition:opacity .2s}' +
    '#tvj-btn:hover,#tvj-btn:focus-visible{opacity:1}' +
    'body.tvj-on #tvj-btn{opacity:.8}' +
    '#tvj-menu{position:fixed;right:.9rem;bottom:7.8rem;z-index:9210;width:min(340px,86vw);max-height:62vh;overflow:auto;display:none;flex-direction:column;gap:.25rem;padding:.6rem;border-radius:16px;background:rgba(14,14,20,.96);border:1px solid rgba(255,255,255,.16);box-shadow:0 20px 50px rgba(0,0,0,.6)}' +
    '#tvj-menu.on{display:flex}' +
    '.tvj-mh{font:800 .68rem/1 system-ui,sans-serif;letter-spacing:.18em;text-transform:uppercase;color:#c8f060;padding:.3rem .5rem .5rem}' +
    '#tvj-menu button{text-align:left;padding:.55rem .7rem;border-radius:10px;border:1px solid transparent;background:transparent;color:#f0efe8;font:700 .9rem/1.2 system-ui,sans-serif;cursor:pointer}' +
    '#tvj-menu button small{display:block;font-weight:500;opacity:.6;font-size:.72rem;margin-top:.15rem}' +
    '#tvj-menu button:hover{background:rgba(255,255,255,.07)}#tvj-menu button.on{border-color:#c8f060;background:rgba(200,240,96,.1)}' +
    '@media (max-width:900px){.tvj-main{grid-template-columns:1fr;overflow:auto}.tvj-side{align-self:stretch}.tvj-sc{font-size:clamp(2.6rem,12vw,5rem)}}' +
    '@media (prefers-reduced-motion:no-preference){#tvj .tvj-team{animation:tvjIn .5s cubic-bezier(.2,.8,.2,1) both}#tvj .tvj-team.b{animation-delay:.08s}@keyframes tvjIn{from{opacity:0;transform:translateY(14px) scale(.97)}to{opacity:1;transform:none}}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function boot() {
    ensureBtn();
    render();
    setInterval(function () { try { render(); } catch (e) {} }, 1500);
    window.addEventListener('storage', function () { last.sig = ''; try { render(); } catch (e) {} });
    window.addEventListener('focus', function () { last.sig = ''; try { render(); } catch (e) {} });
    document.addEventListener('click', function (e) {
      if (menuOpen && !e.target.closest('#tvj-menu') && !e.target.closest('#tvj-btn')) { menuOpen = false; drawMenu(); }
    });
    connectLive();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.TVJuego = { elegir: function (k) { sel = k; ls(KEY, k); last.sig = ''; render(); }, estado: function () { return compute(readState()); }, _enVivo: function (o) { live = o || {}; last.sig = ''; render(); } };
})();
