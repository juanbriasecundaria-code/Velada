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
    rules.forEach(function (r) { items.push({ k: r.name, t: (r.icon || '🎲') + ' ' + r.name, s: /rockola|bingo|ahorcado|deal or no deal|reflejos/i.test(r.name) ? 'Abre su pantalla propia' : '' }); });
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
        if (it.k && /deal or no deal/i.test(it.k)) { location.href = 'deal_or_no_deal.html?tv'; return; }
        if (it.k && /reflejos/i.test(it.k)) { location.href = 'reflejos_tv.html?tv'; return; }
        sel = it.k; ls(KEY, it.k); menuOpen = false; drawMenu(); last.sig = ''; render();
        try { var u = new URL(location.href); u.searchParams.delete('juego'); history.replaceState(null, '', u); } catch (e) {}
      };
    });
  }

  // ---------- Avatares propios (tamaño por CSS, una foto por integrante) ----------
  function members(name) { return String(name || '').split('/').map(function (s) { return s.trim(); }).filter(Boolean); }
  function photosMap() { try { return JSON.parse(localStorage.getItem('ndj_photos') || '{}'); } catch (e) { return {}; } }
  function av(name, idx, size) {
    var ph = photosMap(), parts = members(name); if (!parts.length) parts = [String(name || '?')];
    return '<span class="tvj-avs s-' + (size || 'm') + '" style="--tc:' + tcolor(name, idx) + '">' + parts.slice(0, 4).map(function (m, i) {
      var p = ph[m] || (i === 0 ? ph[name] : null);
      return p ? '<img src="' + esc(p) + '" alt="">' : '<i>' + esc((m.trim()[0] || '?').toUpperCase()) + '</i>';
    }).join('') + '</span>';
  }
  var nice = function (n) { return esc(String(n).replace(/\s*\/\s*/g, ' & ')); };

  function teamBlock(st, tm, idx, score, lead, side) {
    var name = tm[idx] || '?', col = tcolor(name, idx);
    return '<div class="tvj-team ' + side + (lead ? ' lead' : '') + '" style="--tc:' + col + '">' +
      '<div class="tvj-av">' + av(name, idx, 'xl') + '</div>' +
      '<div class="tvj-tn">' + nice(name) + '</div>' +
      (score == null ? '<div class="tvj-wait">listos</div>' : '<div class="tvj-sc">' + esc(score) + '</div>') + '</div>';
  }

  // Resultados del juego: victorias y puntos que dejó a cada equipo
  function gameStats(D, tm) {
    var r = D.r, wins = {}, pts = {}, played = {};
    D.done.forEach(function (m) {
      var rr = D.res(m) || {}, w = rr.winner;
      [m[1], m[2]].forEach(function (i) { played[i] = 1; if (pts[i] == null) { pts[i] = 0; wins[i] = 0; } });
      if (w === 'empate') { pts[m[1]] += +r.pts_draw || 0; pts[m[2]] += +r.pts_draw || 0; }
      else if (w != null && w !== '' && pts[w] != null) {
        wins[w]++; pts[w] += (+r.pts_win || 0) + (rr.bonus ? (+r.pts_bonus || 0) : 0);
        var l = (w == m[1]) ? m[2] : m[1]; pts[l] += +r.pts_lose || 0;
      }
    });
    return Object.keys(played).map(function (i) { return { i: +i, w: wins[i], p: pts[i] }; })
      .sort(function (a, b) { return b.p - a.p || b.w - a.w; });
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
    var stats = gameStats(D, tm);
    var colA = '#c8f060', colB = '#60b4f0';
    if (c) { colA = tcolor(tm[c[1]], c[1]); colB = tcolor(tm[c[2]], c[2]); }
    else if (stats.length) { colA = tcolor(tm[stats[0].i], stats[0].i); colB = tcolor(tm[(stats[1] || stats[0]).i], (stats[1] || stats[0]).i); }
    el.style.setProperty('--tcA', colA); el.style.setProperty('--tcB', colB);

    // Progreso de cruces del juego
    var total = D.entries.length;
    var prog = '';
    if (total) {
      prog = '<div class="tvj-prog"><span class="tvj-pl">' + (c ? 'Cruce ' + (D.done.length + 1) + ' de ' + total : total + (total === 1 ? ' cruce jugado' : ' cruces jugados')) + '</span>' +
        D.entries.map(function (m) {
          var rr = D.res(m), isCur = c && m === c;
          var w = rr && rr.winner !== 'empate' && rr.winner != null ? rr.winner : null;
          var col = w != null ? tcolor(tm[w], w) : '';
          return '<i class="tvj-pg ' + (rr ? 'done' : isCur ? 'cur' : '') + '"' + (col ? ' style="--pc:' + col + '"' : '') + '></i>';
        }).join('') + '</div>';
    }
    var head = '<div class="tvj-top"><span class="vu-kicker">Fase grupal' + (c ? ' · Ronda ' + c[0] : '') + '</span>' +
      (D.auto ? '<span class="vu-chip">🔄 automático</span>' : '') +
      '<span class="vu-chip ' + (lvl ? 'acc live' : '') + '">' + (lvl ? '● en vivo' : c ? 'por empezar' : '🏁 terminado') + '</span></div>';
    var title = '<div class="tvj-game"><span class="tvj-ic">' + esc(r.icon || '🎲') + '</span><div class="tvj-gt"><h1 class="vu-title">' + esc(r.name) + '</h1>' +
      (r.format ? '<div class="vu-sub">' + esc(r.format) + '</div>' : '') + '</div>' + prog + '</div>';

    var body = '';
    if (c) {
      var la = lvl && lvl.a != null ? +lvl.a : null, lb = lvl && lvl.b != null ? +lvl.b : null;
      var both = la != null && lb != null, tot = (la || 0) + (lb || 0);
      var pa = both && tot > 0 ? Math.round(la / tot * 100) : 50;
      body = '<div class="tvj-vs">' + teamBlock(st, tm, c[1], lvl ? lvl.a : null, both && la > lb, 'a') +
        '<div class="tvj-x"><span>VS</span></div>' + teamBlock(st, tm, c[2], lvl ? lvl.b : null, both && lb > la, 'b') + '</div>' +
        (both ? '<div class="tvj-lead"><i style="width:' + pa + '%;background:' + colA + '"></i><i style="width:' + (100 - pa) + '%;background:' + colB + '"></i></div>' : '');
      body = '<div class="tvj-live">' + body + '</div>';
    } else {
      var medals = ['🥇', '🥈', '🥉'];
      var podium = stats.length ? '<div class="tvj-podium">' + stats.slice(0, 3).map(function (s, k) {
        var nm = tm[s.i]; return '<div class="tvj-pod p' + (k + 1) + '" style="--tc:' + tcolor(nm, s.i) + '"><div class="tvj-medal">' + medals[k] + '</div>' +
          '<div class="tvj-av">' + av(nm, s.i, k === 0 ? 'xl' : 'l') + '</div><div class="tvj-tn">' + nice(nm) + '</div>' +
          '<div class="tvj-pp"><b>+' + s.p + '</b> pts · ' + s.w + (s.w === 1 ? ' victoria' : ' victorias') + '</div></div>';
      }).join('') + '</div>' : '';
      var cards = D.done.map(function (m) {
        var rr = D.res(m) || {}, w = rr.winner, emp = w === 'empate';
        var side = function (i) {
          var cls = emp ? 'draw' : (w == i ? 'win' : 'lose');
          return '<div class="tvj-mt ' + cls + '" style="--tc:' + tcolor(tm[i], i) + '">' + av(tm[i], i, 's') + '<span>' + nice(tm[i]) + '</span>' + (cls === 'win' ? '<em>🏆</em>' : '') + '</div>';
        };
        return '<div class="tvj-mc">' + side(m[1]) + '<div class="tvj-mv">vs</div>' + side(m[2]) +
          '<div class="tvj-mr">Ronda ' + m[0] + ' · ' + (emp ? '🤝 Empate' : '🏆 ' + nice(tm[w] || '?')) + (rr.bonus ? ' · ⭐ bonus' : '') + '</div></div>';
      }).join('');
      body = '<div class="tvj-done"><div class="tvj-big">🏁 ¡Este juego ya terminó!</div>' + podium +
        (cards ? '<div class="tvj-cards">' + cards + '</div>' : '<div class="vu-sub">No tiene cruces en el fixture.</div>') + '</div>';
    }

    var side = '';
    var pts = [];
    if (r.pts_win != null) pts.push('Gana: <b>' + r.pts_win + ' pts</b>');
    if (r.pts_bonus) pts.push('Bonus: <b>+' + r.pts_bonus + '</b>');
    if (r.allow_draw && r.pts_draw != null) pts.push('Empate: <b>' + r.pts_draw + '</b>');
    var rl = (r.rules || []).slice(0, 5).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    side = '<aside class="tvj-side vu-card"><div class="tvj-sh">📜 Cómo se juega</div>' + (r.desc ? '<p class="vu-sub tvj-desc">' + esc(r.desc) + '</p>' : '') +
      (pts.length ? '<div class="vu-row tvj-pts">' + pts.map(function (p) { return '<span class="vu-chip acc">' + p + '</span>'; }).join('') + '</div>' : '') +
      (rl ? '<ul class="tvj-rules">' + rl + '</ul>' : '') + '</aside>';

    var nextTxt = D.next ? 'Sigue · Ronda ' + D.next[0] + ': <b>' + nice(tm[D.next[1]]) + '</b> vs <b>' + nice(tm[D.next[2]]) + '</b>' :
      (c ? 'Es el último cruce de este juego' : '');
    var tot = '';
    try {
      var P = (st.playersSnapshot || (typeof PLAYERS_INIT !== 'undefined' ? PLAYERS_INIT : [])).slice();
      var arr = getPoints('f2', st, P, tm);
      var order = tm.map(function (n, i) { return { n: n, i: i, t: (arr[i] && arr[i].total) || 0 }; }).sort(function (a, b) { return b.t - a.t; });
      var mx = Math.max(1, order[0] ? order[0].t : 1);
      tot = '<div class="tvj-rank" style="--n:' + Math.min(6, order.length) + '">' + order.map(function (o, k) {
        var playing = c && (o.i === c[1] || o.i === c[2]);
        return '<div class="tvj-rk' + (playing ? ' playing' : '') + '" style="--tc:' + tcolor(o.n, o.i) + ';--w:' + Math.round(o.t / mx * 100) + '%">' +
          '<i class="tvj-pos">' + (k + 1) + '</i>' + av(o.n, o.i, 's') +
          '<span class="tvj-rn">' + nice(o.n) + '</span><b>' + o.t + '</b><u></u></div>';
      }).join('') + '</div>';
    } catch (e) {}

    el.innerHTML = head + title + '<div class="tvj-main">' + '<div class="tvj-center">' + body + '</div>' + side + '</div>' +
      '<div class="tvj-foot">' + (nextTxt ? '<div class="tvj-next">' + nextTxt + '</div>' : '') + (tot ? '<div class="tvj-rkt">Ranking de la fase grupal</div>' : '') + tot + '</div>';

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
    '#tvj-btn{position:fixed;right:8.6rem;bottom:2.6rem;z-index:9200;display:inline-flex;gap:.4rem;align-items:center;padding:.4rem .8rem;border-radius:99px;border:1px solid rgba(255,255,255,.18);background:rgba(10,10,14,.72);color:#f0efe8;font:800 .78rem/1 system-ui,sans-serif;cursor:pointer;opacity:.55;backdrop-filter:blur(6px);transition:opacity .2s}' +
    '#tvj-btn:hover,#tvj-btn:focus-visible{opacity:1}' +
    'body.tvj-on #tvj-btn{opacity:.8}' +
    '#tvj-menu{position:fixed;right:.9rem;bottom:5.6rem;z-index:9210;width:min(340px,86vw);max-height:62vh;overflow:auto;display:none;flex-direction:column;gap:.25rem;padding:.6rem;border-radius:16px;background:rgba(14,14,20,.96);border:1px solid rgba(255,255,255,.16);box-shadow:0 20px 50px rgba(0,0,0,.6)}' +
    '#tvj-menu.on{display:flex}' +
    '.tvj-mh{font:800 .68rem/1 system-ui,sans-serif;letter-spacing:.18em;text-transform:uppercase;color:#c8f060;padding:.3rem .5rem .5rem}' +
    '#tvj-menu button{text-align:left;padding:.55rem .7rem;border-radius:10px;border:1px solid transparent;background:transparent;color:#f0efe8;font:700 .9rem/1.2 system-ui,sans-serif;cursor:pointer}' +
    '#tvj-menu button small{display:block;font-weight:500;opacity:.6;font-size:.72rem;margin-top:.15rem}' +
    '#tvj-menu button:hover{background:rgba(255,255,255,.07)}#tvj-menu button.on{border-color:#c8f060;background:rgba(200,240,96,.1)}' +
    '@media (max-width:900px){.tvj-main{grid-template-columns:1fr;overflow:auto}.tvj-side{align-self:stretch}.tvj-sc{font-size:clamp(2.6rem,12vw,5rem)}}' +
    '@media (prefers-reduced-motion:no-preference){#tvj .tvj-team{animation:tvjIn .5s cubic-bezier(.2,.8,.2,1) both}#tvj .tvj-team.b{animation-delay:.08s}@keyframes tvjIn{from{opacity:0;transform:translateY(14px) scale(.97)}to{opacity:1;transform:none}}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var css2 = '' +
    '.tvj-avs{display:inline-flex;align-items:center;flex-shrink:0}.tvj-avs.s-s{--s:clamp(20px,3.6vh,46px)}.tvj-avs.s-m{--s:clamp(34px,7vh,90px)}.tvj-avs.s-l{--s:clamp(44px,10.5vh,150px)}.tvj-avs.s-xl{--s:clamp(60px,17vh,240px)}' +
    '.tvj-avs>*{width:var(--s);height:var(--s);border-radius:50%;object-fit:cover;background:var(--tc);color:#0a0a0e;display:grid;place-items:center;font:900 calc(var(--s)*.46)/1 system-ui,sans-serif;font-style:normal;border:max(2px,calc(var(--s)*.05)) solid var(--tc);box-shadow:0 0 0 max(2px,calc(var(--s)*.035)) #0a0a0e,0 8px 22px rgba(0,0,0,.45);box-sizing:border-box}' +
    '.tvj-avs>*+*{margin-left:calc(var(--s)*-.3)}' +
    '#tvj{background:radial-gradient(120% 90% at 50% 0%,#191924 0%,#0a0a0e 62%);background-size:100% 100%}' +
    '#tvj::before{animation:tvjDrift 14s ease-in-out infinite alternate}@keyframes tvjDrift{from{transform:translate3d(-2%,-1%,0) scale(1)}to{transform:translate3d(2%,1.5%,0) scale(1.08)}}' +
    '.tvj-top .vu-chip.live{animation:tvjLive 1.4s ease-in-out infinite}@keyframes tvjLive{50%{box-shadow:0 0 0 6px rgba(200,240,96,.18);opacity:.85}}' +
    '.tvj-gt{min-width:0}.tvj-game{margin-right:0}' +
    '.tvj-prog{margin-left:auto;display:flex;align-items:center;gap:.55rem;padding:.55rem 1rem;border-radius:99px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12)}' +
    '.tvj-pl{font:800 clamp(.75rem,1.9vh,1.2rem)/1 system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;opacity:.75;margin-right:.3rem}' +
    '.tvj-pg{width:clamp(.7rem,1.8vh,1.2rem);height:clamp(.7rem,1.8vh,1.2rem);border-radius:50%;border:2px solid rgba(255,255,255,.3)}' +
    '.tvj-pg.done{background:var(--pc,#c8f060);border-color:var(--pc,#c8f060)}.tvj-pg.cur{border-color:#c8f060;animation:tvjLive 1.2s infinite;background:rgba(200,240,96,.35)}' +
    '.tvj-main{grid-template-columns:minmax(0,1.9fr) minmax(300px,1fr);overflow:hidden}' +
    '.tvj-live{width:100%;display:flex;flex-direction:column;gap:clamp(.8rem,2.4vh,1.8rem)}' +
    '.tvj-team{border-radius:32px;position:relative;overflow:hidden}' +
    '.tvj-team::after{content:"";position:absolute;inset:0;background:radial-gradient(80% 55% at 50% 0%,color-mix(in srgb,var(--tc) 26%,transparent),transparent 70%);pointer-events:none}' +
    '.tvj-team.lead{transform:translateY(-6px) scale(1.025);box-shadow:0 0 0 3px var(--tc),0 22px 70px color-mix(in srgb,var(--tc) 50%,transparent);transition:transform .4s,box-shadow .4s}' +
    '.tvj-av{transform:none;margin:clamp(.2rem,1.2vh,1.2rem) 0 clamp(.1rem,.8vh,.8rem)}' +
    '.tvj-tn{font-size:clamp(1.3rem,4.2vh,3.2rem)}' +
    '.tvj-x{display:grid;place-items:center}.tvj-x span{display:grid;place-items:center;width:clamp(3.2rem,9vh,6.4rem);height:clamp(3.2rem,9vh,6.4rem);border-radius:50%;background:rgba(255,255,255,.07);border:2px solid rgba(255,255,255,.22);font-size:clamp(1.2rem,3.6vh,2.6rem);opacity:1;animation:tvjPulse 2.4s ease-in-out infinite}@keyframes tvjPulse{50%{transform:scale(1.08);box-shadow:0 0 40px rgba(255,255,255,.18)}}' +
    '.tvj-lead{display:flex;height:clamp(.6rem,1.6vh,1.1rem);border-radius:99px;overflow:hidden;background:rgba(255,255,255,.08)}.tvj-lead i{display:block;transition:width .6s var(--vu-ease,ease)}' +
    '.tvj-done{gap:clamp(.7rem,2vh,1.5rem)}.tvj-big{margin:0}' +
    '.tvj-podium{display:flex;align-items:flex-end;justify-content:center;gap:clamp(.6rem,2vw,2rem)}' +
    '.tvj-pod{--tc:#c8f060;flex:1;max-width:30%;display:flex;flex-direction:column;align-items:center;gap:.2rem;padding:clamp(.4rem,1.6vh,.9rem) .6rem clamp(.5rem,1.8vh,1rem);border-radius:24px;text-align:center;background:linear-gradient(180deg,color-mix(in srgb,var(--tc) 22%,transparent),rgba(255,255,255,.03));border:2px solid color-mix(in srgb,var(--tc) 55%,transparent)}' +
    '.tvj-pod.p1{padding-bottom:clamp(.8rem,2.6vh,1.6rem);box-shadow:0 0 0 2px var(--tc),0 22px 60px color-mix(in srgb,var(--tc) 40%,transparent)}.tvj-pod.p1 .tvj-medal{font-size:clamp(1.6rem,5.4vh,4rem)}' +
    '.tvj-pod .tvj-av{margin:.1rem 0}.tvj-pod .tvj-tn{font-size:clamp(1rem,2.8vh,2rem)}' +
    '.tvj-medal{font-size:clamp(1.2rem,4vh,3rem);line-height:1}' +
    '.tvj-pp{font-size:clamp(.8rem,1.9vh,1.3rem);opacity:.85}.tvj-pp b{color:var(--tc);font-size:1.3em}' +
    '.tvj-cards{max-height:100%;overflow:hidden;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,34rem),1fr));gap:clamp(.5rem,1.4vh,1rem)}' +
    '.tvj-mc{display:grid;grid-template-columns:1fr auto 1fr;gap:.25rem .8rem;align-items:center;padding:clamp(.4rem,1.4vh,.8rem) 1rem;border-radius:18px;background:rgba(255,255,255,.055);border:1px solid rgba(255,255,255,.1)}' +
    '.tvj-mt{--tc:#fff;display:flex;align-items:center;gap:.6rem;min-width:0;font-weight:800;font-size:clamp(.85rem,2.1vh,1.4rem)}.tvj-mt span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.tvj-mt:last-of-type{flex-direction:row-reverse;text-align:right}' +
    '.tvj-mt.lose{opacity:.45;filter:saturate(.5)}.tvj-mt.win{color:var(--tc)}.tvj-mt em{font-style:normal;animation:tvjCrown 1.8s ease-in-out infinite}@keyframes tvjCrown{50%{transform:translateY(-4px) rotate(-8deg)}}' +
    '.tvj-mv{opacity:.45;font-weight:900;font-size:clamp(.7rem,1.6vh,1rem);text-transform:uppercase;letter-spacing:.14em}' +
    '.tvj-mr{grid-column:1/-1;text-align:center;font-size:clamp(.75rem,1.8vh,1.15rem);color:var(--vu-acc,#c8f060);font-weight:800;border-top:1px solid rgba(255,255,255,.09);padding-top:.45rem}' +
    '.tvj-side{align-self:stretch;justify-content:center;gap:clamp(.5rem,2vh,1.6rem);padding:clamp(.8rem,2.6vh,2.4rem);border-radius:24px}' +
    '.tvj-sh{font:900 clamp(.8rem,2vh,1.3rem)/1 system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:var(--vu-acc,#c8f060)}' +
    '.tvj-desc{font-size:clamp(.8rem,2.3vh,1.6rem);line-height:1.35;color:var(--vu-ink,#f0efe8)}' +
    '.tvj-pts .vu-chip{font-size:clamp(.85rem,2.1vh,1.4rem);padding:.35rem .8rem}' +
    '.tvj-rules{font-size:clamp(.75rem,2vh,1.5rem);gap:clamp(.3rem,1.2vh,.7rem)}.tvj-side{overflow:hidden}' +
    '.tvj-foot{gap:.6rem;padding-left:0}' +
    '.tvj-rkt{font:900 clamp(.7rem,1.7vh,1.1rem)/1 system-ui,sans-serif;letter-spacing:.18em;text-transform:uppercase;opacity:.6}' +
    '.tvj-rank{display:grid;grid-template-columns:repeat(var(--n,6),minmax(0,1fr));gap:clamp(.4rem,1vw,.9rem)}' +
    '.tvj-rk{--tc:#fff;--w:0%;position:relative;overflow:hidden;display:flex;align-items:center;gap:.55rem;padding:.55rem .8rem .75rem .6rem;border-radius:16px;background:color-mix(in srgb,var(--tc) 12%,rgba(255,255,255,.03));border:1px solid color-mix(in srgb,var(--tc) 45%,transparent);font-size:clamp(.8rem,2vh,1.35rem)}' +
    '.tvj-rk .tvj-pos{font-style:normal;font-weight:900;opacity:.8;min-width:1.1em;text-align:center}' +
    '.tvj-rn{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:800}' +
    '.tvj-rk b{font-size:1.35em;font-variant-numeric:tabular-nums}' +
    '.tvj-rk u{position:absolute;left:0;bottom:0;height:.28rem;width:var(--w);background:var(--tc);border-radius:0 3px 0 0;transition:width .8s var(--vu-ease,ease)}' +
    '.tvj-rk.playing{box-shadow:0 0 0 2px var(--tc),0 10px 30px color-mix(in srgb,var(--tc) 40%,transparent);animation:tvjLive 1.6s ease-in-out infinite}' +
    '@media (max-width:900px){.tvj-prog{display:none}.tvj-podium{gap:.4rem}}' +
    "@media (max-height:820px){.tvj-medal{display:none}.tvj-big{font-size:1.5rem!important}.tvj-pp{font-size:.8rem}.tvj-cards{grid-template-columns:repeat(auto-fit,minmax(min(100%,26rem),1fr))}.tvj-mc{padding:.3rem .8rem}.tvj-mr{padding-top:.2rem}.tvj-rules li:nth-child(n+4){display:none}.tvj-foot{margin-bottom:5.2rem!important}.tvj-rk .tvj-avs{display:none}}" +
    '.tvj-foot{margin-bottom:clamp(4.4rem,8vh,5.2rem)}' +
    '@media (prefers-reduced-motion:reduce){#tvj *,#tvj::before{animation:none!important}}';
  st.textContent += css2;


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
