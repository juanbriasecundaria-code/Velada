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
  var live = {};
  var sel = null;
  var rotCur = null, rotAt = 0, rotIdx = -1, ROT_KEY = 'ndj_tv_rot_s2';
  var rotSecs = (function () { try { return +localStorage.getItem(ROT_KEY) || 12; } catch (e) { return 12; } })();
  var rulesShown = {}, seenMatch = null, rulesTimer = null;
  function effSel() { if (sel !== 'rotar') return sel; if (!rotCur || rotCur.indexOf('#') === 0) return null; return rotCur; }
  var last = { sig: '', cur: '', liveSig: '' };
  var menuOpen = false;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function norm(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} return null; }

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

  function compute(st) {
    var rules = rulesF2(), fx = fixture(st), tm = teams(st);
    var gi = -1, auto = false, S = effSel();
    if (S === 'auto') {
      auto = true;
      var e = lastLiveEntry();
      if (e) gi = gameOfMatchId(fx, e.matchId);
      if (gi < 0) {
        var pend = fx.filter(function (m) { return !(st.f2 && st.f2[m[0] + '-' + m[1] + '-' + m[2]]); })
          .sort(function (a, b) { return a[0] - b[0]; })[0];
        if (pend) gi = pend[3];
      }
    } else if (S) gi = findGame(rules, S);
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

  function ensure() {
    var el = document.getElementById('tvj');
    if (!el) {
      el = document.createElement('div'); el.id = 'tvj'; el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    if (!document.getElementById('tvj-back')) {
      var bk = document.createElement('button'); bk.id = 'tvj-back'; bk.type = 'button'; bk.innerHTML = '⬅ Volver al marcador';
      bk.onclick = function () { sel = null; ls(KEY, null); last.sig = ''; closeRules(); render(); };
      document.body.appendChild(bk);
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
    var items = [{ k: null, t: '📊 Marcador general', s: 'La TV de siempre' }, { k: 'rotar', t: '🔁 Rotar pantallas', s: 'Marcadores, gráfico, datos, fotos, apuestas y juegos terminados, cada ' + rotSecs + ' s' }, { k: 'auto', t: '🔄 Automático', s: 'Sigue al juego que está sumando puntos' }, { k: 'apuestas', t: '🔮 Apuestas', s: 'Mejores apostadores y quién eligió a quién' }, { k: '__rules', t: '📜 Mostrar reglas ahora', s: 'Pantalla de reglas del juego en curso (10 s)' }];
    rules.forEach(function (r) { items.push({ k: r.name, t: (r.icon || '🎲') + ' ' + r.name, s: '' }); });
    var secs = [8, 12, 20, 30].map(function (n) { return '<button type="button" class="tvj-sec' + (rotSecs === n ? ' on' : '') + '" data-sec="' + n + '">' + n + ' s</button>'; }).join('');
    m.innerHTML = '<div class="tvj-mh">Qué proyecta esta pantalla</div>' + items.map(function (it, i) {
      var on = (it.k == null && !sel) || (it.k != null && it.k !== '__rules' && sel && norm(sel) === norm(it.k));
      return '<button type="button" data-i="' + i + '" class="' + (on ? 'on' : '') + '">' + esc(it.t) + (it.s ? '<small>' + esc(it.s) + '</small>' : '') + '</button>';
    }).join('') + '<div class="tvj-mh" style="margin-top:.4rem">Cambiar cada…</div><div class="tvj-secs">' + secs + '</div>';
    Array.prototype.forEach.call(m.querySelectorAll('button[data-sec]'), function (b) {
      b.onclick = function (e) { e.stopPropagation(); rotSecs = +b.getAttribute('data-sec'); try { localStorage.setItem(ROT_KEY, String(rotSecs)); } catch (x) {} drawMenu(); };
    });
    Array.prototype.forEach.call(m.querySelectorAll('button[data-i]'), function (btn) {
      btn.onclick = function () {
        var it = items[+btn.getAttribute('data-i')];
        if (it.k === '__rules') { menuOpen = false; drawMenu(); var cg = compute(readState()); if (cg.r) showRules(cg.r); else toast('Elegí un juego o esperá a que arranque uno'); return; }
        sel = it.k; ls(KEY, it.k); menuOpen = false; drawMenu(); last.sig = ''; if (sel === 'rotar') { rotIdx = -1; rotAt = 0; rotTick(true); } else render();
        try { var u = new URL(location.href); u.searchParams.delete('juego'); history.replaceState(null, '', u); } catch (e) {}
      };
    });
  }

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
    if (!effSel()) {
      document.body.classList.remove('tvj-on'); el.innerHTML = ''; el.style.display = 'none'; last.sig = ''; return;
    }
    if (effSel() === 'apuestas') { drawApuestas(st, el); return; }
    var D = compute(st);
    var lvl = D.live && D.live.marcador ? D.live.marcador : null;
    var sig = JSON.stringify([D.gi, D.cur, D.next, D.done.length, lvl, (st.f2 ? Object.keys(st.f2).length : 0), D.auto]);
    if (sig === last.sig) return;
    var firstDraw = !last.sig; last.sig = sig; el.removeAttribute('data-sig');

    el.style.display = 'flex'; document.body.classList.add('tvj-on');
    if (D.gi < 0 || !D.r) {
      el.innerHTML = '<div class="tvj-empty"><div class="vu-kicker">Pantalla por juego</div><div class="tvj-big">' +
        (D.auto ? 'Esperando que arranque un juego…' : 'No encuentro el juego “' + esc(effSel()) + '”') + '</div>' +
        '<div class="vu-sub">Usá el botón 🎯 para elegir otro, o volvé al marcador general.</div></div>';
      return;
    }
    var r = D.r, tm = D.teams, c = D.cur;
    var stats = gameStats(D, tm);
    var colA = '#c8f060', colB = '#60b4f0';
    if (c) { colA = tcolor(tm[c[1]], c[1]); colB = tcolor(tm[c[2]], c[2]); }
    else if (stats.length) { colA = tcolor(tm[stats[0].i], stats[0].i); colB = tcolor(tm[(stats[1] || stats[0]).i], (stats[1] || stats[0]).i); }
    el.style.setProperty('--tcA', colA); el.style.setProperty('--tcB', colB);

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
      (D.auto ? '<span class="vu-chip">🔄 automático</span>' : (sel === 'rotar' ? '<span class="vu-chip">🔁 rotando</span>' : '')) +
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

    try {
      var curSig = c ? c.join('-') : 'fin';
      if (!firstDraw && curSig !== last.cur) { if (window.VeladaSFX) (c ? VeladaSFX.ding() : VeladaSFX.win()); }
      var lsig = lvl ? lvl.a + ':' + lvl.b : '';
      if (!firstDraw && lsig && lsig !== last.liveSig && window.VeladaSFX) VeladaSFX.ok();
      last.cur = curSig; last.liveSig = lsig;
    } catch (e) {}
  }

  function connectLive() {
    try {
      Promise.all([import(FB_V + 'firebase-app.js'), import(FB_V + 'firebase-database.js')]).then(function (m) {
        var app = m[0].initializeApp(FB_CFG, 'tvjuego');
        var d = m[1], db = d.getDatabase(app);
        d.onValue(d.ref(db, 'velada/enVivo'), function (s) { live = s.val() || {}; try { checkNewMatch(); } catch (e) {} render(); }, function () {});
      }).catch(function () {});
    } catch (e) {}
  }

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
  st.textContent += '' +
    '#tvj-back{position:fixed;left:1rem;top:1rem;z-index:9250;display:none;padding:.55rem 1rem;border-radius:99px;border:1px solid rgba(255,255,255,.3);background:rgba(10,10,14,.8);color:#f0efe8;font:800 .9rem system-ui,sans-serif;cursor:pointer}' +
    'body.tvj-on #tvj-back{display:inline-flex}#tvj-back:hover{border-color:#c8f060;color:#c8f060}' +
    '.tva{width:100%;display:grid;grid-template-columns:1fr 1fr;gap:clamp(1rem,3vw,3rem);padding:clamp(3.5rem,9vh,5.5rem) clamp(1rem,4vw,4rem) 2rem;color:#f0efe8;font-family:system-ui,sans-serif;align-content:start;overflow:auto}' +
    '.tva h2{margin:0 0 1rem;font-size:clamp(1.3rem,3.6vh,2.4rem);color:#f5c842}.tva-col{display:flex;flex-direction:column;gap:.55rem}' +
    '.tva-row{display:flex;align-items:center;gap:.8rem;padding:.6rem 1rem;border-radius:14px;background:rgba(255,255,255,.06);font-size:clamp(1rem,2.6vh,1.7rem)}.tva-row i{font-style:normal;width:1.6em;text-align:center;font-weight:900;color:#c8f060}.tva-n{flex:1;font-weight:800}.tva-row em{font-style:normal;opacity:.7;font-size:.8em}.tva-row b{color:#c8f060;min-width:2.2em;text-align:right}.tva-fire{color:#ff9a3c;font-weight:800;font-size:.8em}' +
    '.tva-card{padding:.9rem 1.1rem;border-radius:16px;background:rgba(255,255,255,.06)}.tva-vs{display:flex;gap:.6rem;align-items:center;justify-content:center;font-size:clamp(1rem,2.6vh,1.7rem)}.tva-vs em{opacity:.5;font-style:normal;font-size:.7em}' +
    '.tva-bar{height:.55rem;border-radius:99px;background:#c060e8;margin:.6rem 0;overflow:hidden}.tva-bar i{display:block;height:100%;background:#c8f060}.tva-who{display:flex;justify-content:space-between;gap:1rem;font-size:clamp(.8rem,2vh,1.2rem);opacity:.85}.tva-who span:last-child{text-align:right}' +
    '.tva-empty,.tva-note{opacity:.6;font-size:clamp(.85rem,2vh,1.2rem)}' +
    '@media (max-width:900px){.tva{grid-template-columns:1fr}}' +
    '#tvj-rules{position:fixed;inset:0;z-index:9300;display:none;align-items:center;justify-content:center;padding:3vh 4vw;background:radial-gradient(120% 90% at 50% 0%,#1c1c28 0%,#0a0a0e 70%);color:#f0efe8;font-family:inherit;cursor:pointer}' +
    '#tvj-rules.on{display:flex;animation:tvrIn .5s ease both}@keyframes tvrIn{from{opacity:0;transform:scale(1.03)}to{opacity:1;transform:none}}' +
    '.tvr-box{width:min(1100px,100%);display:flex;flex-direction:column;align-items:center;text-align:center;gap:clamp(.5rem,1.8vh,1.4rem)}' +
    '.tvr-k{font:900 clamp(.8rem,2vh,1.3rem)/1 system-ui,sans-serif;letter-spacing:.3em;text-transform:uppercase;color:#c8f060}' +
    '.tvr-ic{font-size:clamp(3.5rem,12vh,8rem);line-height:1;filter:drop-shadow(0 8px 24px rgba(0,0,0,.5))}' +
    '.tvr-t{margin:0;font-weight:900;font-size:clamp(2.2rem,8vh,5.6rem);letter-spacing:-.02em;color:#f5c842}' +
    '.tvr-f{font-weight:700;font-size:clamp(1rem,2.6vh,1.7rem);opacity:.85}' +
    '.tvr-d{margin:0;max-width:60ch;font-size:clamp(.95rem,2.4vh,1.6rem);line-height:1.4;opacity:.9}' +
    '.tvr-p{display:flex;gap:.7rem;flex-wrap:wrap;justify-content:center}.tvr-p span{padding:.4rem 1rem;border-radius:99px;background:rgba(200,240,96,.12);border:1px solid rgba(200,240,96,.4);font-size:clamp(.9rem,2.3vh,1.5rem)}' +
    '.tvr-l{margin:.2rem 0 0;padding:0;list-style:none;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,30rem),1fr));gap:.5rem 1.2rem;text-align:left;width:100%}' +
    '.tvr-l li{padding:.55rem .9rem;border-radius:14px;background:rgba(255,255,255,.06);font-size:clamp(.85rem,2.1vh,1.35rem);line-height:1.3}' +
    '.tvr-bar{width:min(520px,70%);height:.5rem;border-radius:99px;background:rgba(255,255,255,.1);overflow:hidden;margin-top:clamp(.4rem,1.6vh,1.2rem)}.tvr-bar i{display:block;height:100%;width:100%;background:#c8f060}' +
    '.tvj-secs{display:flex;gap:.3rem;padding:0 .4rem .3rem}.tvj-secs button{flex:1;text-align:center!important;padding:.4rem!important}.tvj-secs button.on{border-color:#c8f060!important;background:rgba(200,240,96,.1)!important}' +
    '.tvj-toast{position:fixed;left:50%;bottom:6rem;transform:translateX(-50%);z-index:9400;padding:.6rem 1.2rem;border-radius:99px;background:rgba(0,0,0,.85);color:#fff;font:700 .95rem system-ui,sans-serif;border:1px solid rgba(255,255,255,.2)}';


  function drawApuestas(st, el) {
    var P = (window._tvLastPlayers && window._tvLastPlayers.length ? window._tvLastPlayers : (st.playersSnapshot || [])).slice();
    var T = (window._tvLastTeams && window._tvLastTeams.length ? window._tvLastTeams : (st.teamsSnapshot || [])).slice();
    var ap = [];
    try { ap = Puntos.apostadores({ state: st, players: P, teams: T, qldTeamPoints: st.qldTeamPoints || {}, fullNames: (typeof FULL_NAMES_TV !== 'undefined' ? FULL_NAMES_TV : {}) }); } catch (e) {}
    var bets = st.betsF2 || {}, f2 = st.f2 || {};
    var pend = Object.keys(bets).filter(function (k) { return k.indexOf('g:') !== 0 && !f2[k] && Object.keys(bets[k] || {}).length; }).slice(-4);
    var sigv = JSON.stringify([ap.map(function (x) { return [x.name, x.net, x.hits, x.racha]; }), pend.map(function (k) { return [k, bets[k]]; })]);
    if (el.getAttribute('data-sig') === sigv && el.style.display === 'flex') return;
    el.setAttribute('data-sig', sigv); last.sig = '';
    el.style.display = 'flex'; document.body.classList.add('tvj-on');
    var rows = ap.slice(0, 8).map(function (x, i) {
      var fire = x.racha >= 2 ? '<span class="tva-fire">🔥 ' + x.racha + ' seguidas</span>' : '';
      return '<div class="tva-row"><i>' + (i === 0 ? '🔮' : i + 1) + '</i><span class="tva-n">' + esc(String(x.name).split('/')[0]) + '</span>' + fire +
        '<em>' + x.hits + '✓ ' + x.misses + '✕</em><b>' + (x.net > 0 ? '+' : '') + x.net + '</b></div>';
    }).join('') || '<div class="tva-empty">Todavía no hay apuestas resueltas</div>';
    var cards = pend.map(function (k) {
      var parts = k.split('-').map(Number), a = T[parts[1]] || ('Eq. ' + parts[1]), b = T[parts[2]] || ('Eq. ' + parts[2]);
      var A = [], B = [];
      Object.keys(bets[k]).forEach(function (who) { (bets[k][who] === parts[1] ? A : B).push(String(who).split('/')[0].split(' ')[0]); });
      var tot = Math.max(1, A.length + B.length), pa = Math.round(A.length / tot * 100);
      return '<div class="tva-card"><div class="tva-vs"><b>' + esc(String(a).split('/')[0]) + '</b><em>vs</em><b>' + esc(String(b).split('/')[0]) + '</b></div>' +
        '<div class="tva-bar"><i style="width:' + pa + '%"></i></div>' +
        '<div class="tva-who"><span>' + A.map(esc).join(', ') + '</span><span>' + B.map(esc).join(', ') + '</span></div></div>';
    }).join('') || '<div class="tva-empty">No hay apuestas abiertas en este momento</div>';
    el.innerHTML = '<div class="tva"><div class="tva-col"><h2>🔮 Mejores apostadores</h2>' + rows + '<p class="tva-note">Acertar contra la mayoría (≤25% eligió ese lado) vale +1 extra 🎯</p></div>' +
      '<div class="tva-col"><h2>🃏 Quién apostó a quién</h2>' + cards + '</div></div>';
  }
  function toast(t) { var d = document.createElement('div'); d.className = 'tvj-toast'; d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 3200); }
  function doneGames() {
    var st = readState(), rules = rulesF2(), fx = fixture(st), out = [];
    rules.forEach(function (r, gi) {
      var entries = fx.filter(function (m) { return m[3] === gi; });
      if (!entries.length) return;
      var pend = entries.filter(function (m) { return !(st.f2 && st.f2[m[0] + '-' + m[1] + '-' + m[2]]); });
      if (!pend.length) out.push(r.name);
    });
    return out;
  }
  function $(id) { return document.getElementById(id); }
  function slides() {
    var out = [], tabs = [];
    try { tabs = Array.prototype.map.call(document.querySelectorAll('#tv-phase-tabs .tv-phase-tab'), function (b) { return b.getAttribute('data-view'); }); } catch (e) {}
    var both = document.body.classList.contains('phase-both') && tabs.length;
    if (both) tabs.forEach(function (v) { out.push('#m:' + v); }); else out.push('#m:');
    out.push('#evo');
    out.push('#datos');
    try { if (typeof _tvWall !== 'undefined' && _tvWall && _tvWall.length) out.push('#fotos'); } catch (e) {}
    out.push('apuestas');
    doneGames().forEach(function (g) { out.push(g); });
    return out;
  }
  function limpiarExtras() {
    ['tv-idle', 'tv-evo', 'tv-wall'].forEach(function (id) { var e = $(id); if (e) e.classList.remove('show'); });
  }
  function applySlide(c) {
    window._tvRotating = true;
    limpiarExtras();
    if (!c || c.indexOf('#') !== 0) { render(); return; }
    render();
    try {
      if (c.indexOf('#m:') === 0) { var v = c.slice(3); if (v && typeof setTVBothView === 'function') setTVBothView(v); }
      else if (c === '#evo') { if (typeof renderEvoChart === 'function') { renderEvoChart(); $('tv-evo').classList.add('show'); } }
      else if (c === '#fotos') { if (typeof tickWall === 'function') tickWall(); }
      else if (c === '#datos') {
        var f = buildIdleFacts(window._tvLastState || readState(), window._tvLastPlayers || [], window._tvLastTeams || []);
        var box = $('tv-idle');
        if (f.length && box) { var x = f[Math.floor(Math.random() * f.length)];
          box.innerHTML = '<div class="tv-idle-lbl">Mientras tanto…</div><div class="tv-idle-big">' + x.big + '</div><div class="tv-idle-mid">' + x.lbl + '</div><div class="tv-idle-sub">' + x.sub + '</div>'; box.classList.add('show'); }
      }
    } catch (e) { console.warn('rotación:', e); }
  }
  function rotTick(force) {
    if (sel !== 'rotar') { if (window._tvRotating) { window._tvRotating = false; limpiarExtras(); } return; }
    if (menuOpen) return;
    var now = Date.now();
    var e = lastLiveEntry();
    if (e && now - (e.t || 0) < 90000) {
      var g = gameOfMatchId(fixture(readState()), e.matchId), rl = rulesF2()[g];
      if (rl && rotCur !== rl.name) { rotCur = rl.name; rotAt = now; last.sig = ''; limpiarExtras(); render(); }
      return;
    }
    if (!force && now - rotAt < rotSecs * 1000) return;
    var list = slides();
    rotIdx = (rotIdx + 1) % list.length;
    rotCur = list[rotIdx]; rotAt = now; last.sig = '';
    applySlide(rotCur);
    render();
  }
  function showRules(r) {
    if (!r) return;
    var el = document.getElementById('tvj-rules');
    if (!el) { el = document.createElement('div'); el.id = 'tvj-rules'; document.body.appendChild(el); el.onclick = function () { closeRules(); }; }
    var pts = [];
    if (r.pts_win != null) pts.push('Gana: <b>' + r.pts_win + ' pts</b>');
    if (r.pts_bonus) pts.push('Bonus: <b>+' + r.pts_bonus + '</b>');
    if (r.allow_draw && r.pts_draw != null) pts.push('Empate: <b>' + r.pts_draw + '</b>');
    if (r.pts_lose) pts.push('Pierde: <b>' + r.pts_lose + '</b>');
    el.innerHTML = '<div class="tvr-box"><div class="tvr-k">Próximo juego</div><div class="tvr-ic">' + esc(r.icon || '🎲') + '</div><h1 class="tvr-t">' + esc(r.name) + '</h1>' +
      (r.format ? '<div class="tvr-f">' + esc(r.format) + '</div>' : '') + (r.desc ? '<p class="tvr-d">' + esc(r.desc) + '</p>' : '') +
      (pts.length ? '<div class="tvr-p">' + pts.map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div>' : '') +
      ((r.rules || []).length ? '<ul class="tvr-l">' + r.rules.slice(0, 6).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
      '<div class="tvr-bar"><i></i></div></div>';
    el.classList.add('on');
    var bar = el.querySelector('.tvr-bar i'); if (bar) { bar.style.transition = 'none'; bar.style.width = '100%'; void bar.offsetWidth; bar.style.transition = 'width 10s linear'; bar.style.width = '0%'; }
    clearTimeout(rulesTimer); rulesTimer = setTimeout(closeRules, 10000);
    try { if (window.VeladaSFX) VeladaSFX.ding(); } catch (e) {}
  }
  function closeRules() { clearTimeout(rulesTimer); var el = document.getElementById('tvj-rules'); if (el) el.classList.remove('on'); }
  function checkNewMatch() {
    var st = readState(), fx = fixture(st), rules = rulesF2(), now = Date.now();
    var ids = Object.keys(live).filter(function (k) { return live[k] && live[k].matchId; });
    if (seenMatch === null) { seenMatch = {}; ids.forEach(function (k) { seenMatch[live[k].matchId] = 1; }); return; }
    ids.forEach(function (k) {
      var v = live[k]; if (seenMatch[v.matchId]) return; seenMatch[v.matchId] = 1;
      if (now - (v.t || now) > 60000) return;
      var g = gameOfMatchId(fx, v.matchId), r = rules[g];
      if (!r) return;
      if (rulesShown[r.name] && now - rulesShown[r.name] < 600000) return;
      rulesShown[r.name] = now; showRules(r);
    });
  }

  function boot() {
    ensureBtn();
    render();
    setInterval(function () { try { render(); } catch (e) {} }, 1500);
    setInterval(function () { try { rotTick(false); } catch (e) {} }, 1000);
    if (sel === 'rotar') { rotAt = 0; }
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
