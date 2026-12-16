/* Comodines de la Velada: ayuda del público (voto desde los celus) y 50/50.
   Todo viaja por Firebase RTDB (proyecto guessmovie) bajo velada/ayuda/*.
   Cada página elige su rol con Ayuda.init({role}):
     'host'  = pantalla del conductor del juego   → panel chico con barras en vivo
     'tv'    = TV                                  → panel grande con barras en vivo
     'celu'  = celular de un jugador del juego     → aviso + resultado
     'voto'  = celular de alguien del público      → botones para votar
   Los juegos usan: abrirPublico, cincuenta, usos/gastar, pedir/onPedido y los montadores de botones. */
(function (root) {
  'use strict';
  var FB_V = 'https://www.gstatic.com/firebasejs/10.12.0/';
  var CFG = {
    apiKey: 'AIzaSyB37WkRQqBWVYkZ84AE2u17pAOs_9ZCgCg', authDomain: 'guessmovie-905e2.firebaseapp.com',
    databaseURL: 'https://guessmovie-905e2-default-rtdb.firebaseio.com', projectId: 'guessmovie-905e2',
    appId: '1:313601369235:web:f8b28a2ec187a934fa1966'
  };
  var BASE = 'velada/ayuda';
  var SHOW_RESULT_MS = 8000;
  var rt = null, offset = 0, role = 'host', whoFn = function () { return ''; };
  var actual = null, votos = {}, votosOff = null, usosCache = {}, usosOff = {}, tickId = null, miVoto = {};
  var TIPOS = {
    publico: { ico: '👥', nom: 'Ayuda del público' },
    '5050': { ico: '✂️', nom: '50/50' },
    trato: { ico: '🤝', nom: 'Público: ¿trato?' },
    otro: { ico: '🎤', nom: 'Responde el público' }
  };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function key(s) { return String(s == null ? '' : s).replace(/[.#$\[\]\/]/g, '_').trim() || '_'; }
  function now() { return Date.now() + offset; }

  async function fb() {
    if (rt) return rt;
    var m = await Promise.all([import(FB_V + 'firebase-app.js'), import(FB_V + 'firebase-database.js')]);
    var app; try { app = m[0].getApp('ayuda'); } catch (e) { app = m[0].initializeApp(CFG, 'ayuda'); }
    rt = Object.assign({}, m[1], { db: m[1].getDatabase(app) });
    try { rt.onValue(rt.ref(rt.db, '.info/serverTimeOffset'), function (s) { offset = Number(s.val()) || 0; }); } catch (e) {}
    return rt;
  }
  function R(p) { return rt.ref(rt.db, p); }

  /* ---------- estilos (se adaptan a cada juego con theme()) ---------- */
  var cssDone = false;
  function css() {
    if (cssDone) return; cssDone = true;
    var s = document.createElement('style');
    s.textContent =
      ':root{--ay-acc:#f5c842;--ay-bg:rgba(14,14,20,.96);--ay-fg:#f0efe8;--ay-line:rgba(255,255,255,.16);--ay-font:inherit}' +
      '.ay-panel{position:fixed;z-index:9800;color:var(--ay-fg);font-family:var(--ay-font);background:var(--ay-bg);border:2px solid var(--ay-acc);border-radius:20px;box-shadow:0 14px 50px rgba(0,0,0,.6);padding:14px 16px;box-sizing:border-box;transition:opacity .35s,transform .35s;opacity:0;pointer-events:none;transform:translateY(14px)}' +
      '.ay-panel.show{opacity:1;transform:none}' +
      '.ay-panel.tv{left:50%;bottom:4vh;width:min(62vw,1100px);margin-left:calc(min(62vw,1100px)/-2);padding:2vh 2.2vw;font-size:clamp(14px,1.9vw,34px)}' +
      '.ay-panel.host{right:14px;bottom:14px;width:min(330px,calc(100vw - 28px));font-size:13px}' +
      '.ay-panel.celu{left:12px;right:12px;bottom:12px;font-size:13px}' +
      '.ay-panel.voto{left:0;right:0;bottom:0;border-radius:22px 22px 0 0;border-width:2px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom));pointer-events:auto;font-size:15px}' +
      '.ay-k{font-size:.62em;font-weight:900;letter-spacing:.18em;text-transform:uppercase;color:var(--ay-acc)}' +
      '.ay-t{font-size:1.05em;font-weight:900;margin:.2em 0 .6em;line-height:1.2}' +
      '.ay-bar{position:relative;margin:.35em 0;border-radius:10px;overflow:hidden;background:rgba(255,255,255,.07);display:flex;align-items:center;min-height:2.1em}' +
      '.ay-bar i{position:absolute;left:0;top:0;bottom:0;background:color-mix(in srgb,var(--ay-acc) 55%,transparent);transition:width .45s}' +
      '.ay-bar span{position:relative;padding:.2em .7em;font-weight:800;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      '.ay-bar b{position:relative;padding:.2em .7em;font-weight:900;font-variant-numeric:tabular-nums}' +
      '.ay-bar.top{outline:2px solid var(--ay-acc)}' +
      '.ay-left{height:5px;border-radius:9px;background:var(--ay-acc);margin-top:.6em;transform-origin:left;opacity:.85}' +
      '.ay-opt{display:block;width:100%;text-align:left;margin:.4em 0;padding:.85em 1em;border-radius:14px;border:2px solid var(--ay-line);background:rgba(255,255,255,.05);color:inherit;font:800 1em var(--ay-font,system-ui);cursor:pointer}' +
      '.ay-opt.sel{border-color:var(--ay-acc);background:color-mix(in srgb,var(--ay-acc) 22%,transparent)}' +
      '.ay-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(54px,1fr));gap:6px}.ay-grid .ay-opt{text-align:center;margin:0;padding:.7em 0}' +
      '.ay-note{font-size:.8em;opacity:.7;margin-top:.5em}' +
      '.ay-btn{display:inline-flex;align-items:center;gap:.4em;border:1.5px solid var(--ay-acc);background:transparent;color:var(--ay-acc);border-radius:99px;padding:.45em .95em;font:800 13px var(--ay-font,system-ui);cursor:pointer;margin:2px}' +
      '.ay-btn[disabled]{opacity:.35;border-color:var(--ay-line);color:var(--ay-fg);cursor:default;text-decoration:line-through}' +
      '.ay-btn.pide{background:var(--ay-acc);color:#14110a;animation:ayPulse 1.2s infinite}' +
      '@keyframes ayPulse{50%{box-shadow:0 0 0 6px color-mix(in srgb,var(--ay-acc) 35%,transparent)}}' +
      '.ay-bar-host{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:8px 10px;border:1.5px dashed var(--ay-line);border-radius:14px;margin:8px 0;font-size:13px;color:var(--ay-fg)}' +
      '.ay-bar-host .ay-who{font-weight:800;margin-right:4px}' +
      '.ay-sheet{position:fixed;inset:0;z-index:9900;background:rgba(0,0,0,.7);display:none;align-items:flex-end;justify-content:center}.ay-sheet.show{display:flex}' +
      '.ay-sheet>div{width:min(460px,100%);background:var(--ay-bg);color:var(--ay-fg);border:2px solid var(--ay-acc);border-radius:22px 22px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom));font-family:var(--ay-font,system-ui)}' +
      '.ay-pbtn{display:inline-flex;align-items:center;gap:.4em;border:1.5px solid var(--ay-acc);background:transparent;color:var(--ay-acc);border-radius:99px;padding:.55em 1.1em;font:800 14px var(--ay-font,system-ui);cursor:pointer}' +
      '.ay-toast{font-size:12px;opacity:.8;margin-left:6px;color:var(--ay-fg)}';
    document.head.appendChild(s);
  }
  function theme(t) {
    css(); var st = document.documentElement.style; t = t || {};
    if (t.acc) st.setProperty('--ay-acc', t.acc); if (t.bg) st.setProperty('--ay-bg', t.bg);
    if (t.fg) st.setProperty('--ay-fg', t.fg); if (t.font) st.setProperty('--ay-font', t.font);
  }

  /* ---------- panel (barras / votación) ---------- */
  var panelEl = null;
  function panel() {
    css();
    if (!panelEl) { panelEl = document.createElement('div'); panelEl.className = 'ay-panel ' + role; document.body.appendChild(panelEl); }
    return panelEl;
  }
  function conteos() {
    var c = {}; Object.keys(votos || {}).forEach(function (n) { var k = votos[n]; c[k] = (c[k] || 0) + 1; });
    return c;
  }
  function visible(a) {
    if (!a || !a.endsAt) return false;
    var t = now(); return t < a.endsAt + SHOW_RESULT_MS && t > (a.ts || 0) - 5000;
  }
  function soyPublico(a) {
    var yo = String(whoFn() || '').trim(); if (!yo) return false;
    var nz = function (t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); };
    var y = nz(yo), y1 = y.split(' ')[0];
    return !(a.excluir || []).some(function (e) { var n = nz(e); return n && (n === y || n.split(' ')[0] === y1); });
  }
  function barras(a, c, total, final) {
    if (a.top) {
      var ord = (a.opciones || []).map(function (o) { return { o: o, n: c[o.k] || 0 }; }).filter(function (x) { return x.n > 0; }).sort(function (x, y) { return y.n - x.n; }).slice(0, a.top);
      if (!ord.length) return '<div class="ay-note">Esperando votos…</div>';
      var mx = ord[0].n;
      return ord.map(function (x) { var p = total ? Math.round(x.n * 100 / total) : 0;
        return '<div class="ay-bar' + (final && x.n === mx ? ' top' : '') + '"><i style="width:' + p + '%"></i><span>' + esc(x.o.label) + '</span><b>' + p + '%</b></div>'; }).join('');
    }
    var max = 0; (a.opciones || []).forEach(function (o) { if ((c[o.k] || 0) > max) max = c[o.k] || 0; });
    return (a.opciones || []).map(function (o) {
      var n = c[o.k] || 0, p = total ? Math.round(n * 100 / total) : 0;
      return '<div class="ay-bar' + (final && n && n === max ? ' top' : '') + '"><i style="width:' + p + '%"></i><span>' + esc(o.label) + '</span><b>' + p + '%</b></div>';
    }).join('');
  }
  function render() {
    var el = panel(), a = actual;
    if (!visible(a)) { el.classList.remove('show'); return; }
    var abierta = now() < a.endsAt, c = conteos(), total = Object.keys(votos || {}).length;
    var para = a.por && a.por.label ? ' para ' + esc(a.por.label) : '';
    var left = Math.max(0, Math.min(1, (a.endsAt - now()) / (Math.max(1, a.segs || 15) * 1000)));
    var html = '';
    if (a.modo === 'voluntario') {
      var yoV = String(whoFn() || '').trim(), soy = a.elegido && yoV && a.elegido.toLowerCase() === yoV.toLowerCase();
      if (role === 'voto' && !soyPublico(a)) { el.classList.remove('show'); return; }
      if (abierta || (!a.elegido && now() < a.endsAt + 1500)) {
        html = '<div class="ay-k">🎤 Responde el público' + para + '</div><div class="ay-t">¿Quién responde?</div>' +
          (role === 'voto' ? '<button class="ay-opt ay-yo' + (miVoto[a.id] != null ? ' sel' : '') + '">' + (miVoto[a.id] != null ? '✔ Te anotaste' : '🙋 ¡Yo respondo!') + '</button><div class="ay-note">' + (yoV ? 'El primero que toque responde.' : 'Elegí tu jugador en la pestaña “Yo” para participar.') + '</div>'
            : '<div class="ay-note">Esperando que alguien del público levante la mano…</div>') +
          '<div class="ay-left" style="transform:scaleX(' + left + ')"></div>';
      } else {
        html = '<div class="ay-k">🎤 Responde el público' + para + '</div><div class="ay-t">' + (a.elegido ? (soy ? '¡Respondés vos!' : '🎤 Responde ' + esc(a.elegido)) : 'Nadie se animó esta vez') + '</div>' +
          (a.elegido && role !== 'voto' ? '<div class="ay-note">Contesta por ' + esc((a.por && a.por.label) || 'el equipo') + '</div>' : '');
      }
      el.className = 'ay-panel ' + role + ' show'; el.innerHTML = html;
      var by = el.querySelector('.ay-yo'); if (by && miVoto[a.id] == null) by.onclick = function () { votar(a, now() + '|' + yoV); };
      return;
    }
    if (role === 'voto') {
      if (!soyPublico(a)) { el.classList.remove('show'); return; }
      if (abierta) {
        var yo = String(whoFn() || '').trim(), mine = miVoto[a.id];
        html = '<div class="ay-k">' + (TIPOS[a.tipo] ? TIPOS[a.tipo].ico + ' ' : '') + 'El público ayuda' + para + '</div><div class="ay-t">' + esc(a.titulo || 'Elegí una opción') + '</div>' +
          '<div' + (a.grid ? ' class="ay-grid"' : '') + '>' + (a.opciones || []).map(function (o) { return '<button class="ay-opt' + (mine === o.k ? ' sel' : '') + '" data-k="' + esc(o.k) + '">' + esc(o.label) + '</button>'; }).join('') + '</div>' +
          '<div class="ay-note">' + (yo ? (mine != null ? '✔ Votaste. Podés cambiar tu voto mientras dure.' : 'Tocá tu opción.') : 'Elegí tu jugador en la pestaña “Yo” para votar.') + '</div>' +
          '<div class="ay-left" style="transform:scaleX(' + left + ')"></div>';
      } else {
        html = '<div class="ay-k">Resultado del público</div><div class="ay-t">' + esc(a.titulo || '') + '</div>' + barras(a, c, total, true) + '<div class="ay-note">' + total + (total === 1 ? ' voto' : ' votos') + '</div>';
      }
    } else {
      html = '<div class="ay-k">' + (TIPOS[a.tipo] ? TIPOS[a.tipo].ico + ' ' : '') + (abierta ? 'El público está votando' : 'Resultado del público') + para + '</div>' +
        '<div class="ay-t">' + esc(a.titulo || '') + '</div>' + barras(a, c, total, !abierta) +
        '<div class="ay-note">' + total + (total === 1 ? ' voto' : ' votos') + (abierta ? ' · ' + Math.ceil((a.endsAt - now()) / 1000) + ' s' : '') + '</div>' +
        (abierta ? '<div class="ay-left" style="transform:scaleX(' + left + ')"></div>' : '');
    }
    el.className = 'ay-panel ' + role + ' show';
    el.innerHTML = html;
    if (role === 'voto' && abierta) {
      [].forEach.call(el.querySelectorAll('.ay-opt'), function (b) {
        b.onclick = function () { votar(a, b.getAttribute('data-k')); };
      });
    }
  }
  function votar(a, k) {
    var yo = String(whoFn() || '').trim();
    if (!yo) { try { alert('Elegí tu jugador en la pestaña “Yo” para votar.'); } catch (e) {} return; }
    miVoto[a.id] = k; votos[key(yo)] = k; render();
    fb().then(function () { return rt.set(R(BASE + '/votos/' + a.id + '/' + key(yo)), k); }).catch(function () {});
  }

  function escucharActual() {
    fb().then(function () {
      rt.onValue(R(BASE + '/actual'), function (s) {
        var a = s.val(); var cambio = !actual || !a || actual.id !== a.id;
        actual = a;
        if (cambio) {
          if (votosOff) { try { votosOff(); } catch (e) {} votosOff = null; } votos = {};
          if (a && a.id) {
            votosOff = rt.onValue(R(BASE + '/votos/' + a.id), function (vs) {
              var o = vs.val() || {}; var res = {};
              Object.keys(o).forEach(function (n) { res[n] = o[n]; });
              // mi voto local manda sobre lo que tarde en volver del servidor
              var yo = String(whoFn() || '').trim(); if (yo && miVoto[a.id] != null) res[key(yo)] = miVoto[a.id];
              votos = res; render();
            });
          }
        }
        render();
      });
    }).catch(function () {});
    if (!tickId) tickId = setInterval(function () { if (actual && visible(actual)) render(); else if (panelEl) panelEl.classList.remove('show'); }, 500);
  }
  function init(o) {
    o = o || {}; role = o.role || 'host'; if (o.who) whoFn = o.who; if (o.theme) theme(o.theme); css();
    escucharActual();
  }

  /* ---------- host: abrir una votación del público ---------- */
  function abrirPublico(o) {
    // o: {game, titulo, opciones:[{k,label}], por:{label,key,members}, excluir:[nombres], segs}
    return fb().then(function () {
      var id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5), segs = Math.max(5, Math.min(40, o.segs || 15));
      var a = { id: id, game: o.game || '', tipo: o.tipo || 'publico', titulo: o.titulo || '', opciones: o.opciones || [], por: o.por || null,
        modo: o.modo || '', excluir: (o.excluir || []).slice(), grid: !!o.grid, top: o.top || 0, segs: segs, ts: now(), endsAt: now() + segs * 1000 };
      return rt.set(R(BASE + '/actual'), a).then(function () {
        return new Promise(function (ok) {
          var corte = false;
          function cerrar() {
            if (corte) return; corte = true; clearTimeout(t); try { clearInterval(pollV); } catch (e) {}
            var c = {}; Object.keys(votos || {}).forEach(function (n) { c[votos[n]] = (c[votos[n]] || 0) + 1; });
            var total = Object.keys(votos || {}).length;
            ok({ id: id, conteos: c, total: total, opciones: a.opciones });
          }
          var t = setTimeout(cerrar, segs * 1000 + 600), pollV = null;
          if (a.modo === 'voluntario') {
            pollV = setInterval(function () {
              var ks = Object.keys(votos || {}); if (!ks.length || corte) return; clearInterval(pollV);
              setTimeout(function () {   // un instante para que se junten los que tocaron casi a la vez
                var best = null; Object.keys(votos || {}).forEach(function (n) { var p = String(votos[n]).split('|'); var ts = Number(p[0]) || 0; if (!best || ts < best.ts) best = { ts: ts, n: p.slice(1).join('|') || n }; });
                a.elegido = best ? best.n : null; a.endsAt = now();
                rt.set(R(BASE + '/actual/elegido'), a.elegido).catch(function () {}); rt.set(R(BASE + '/actual/endsAt'), a.endsAt).catch(function () {});
                clearInterval(pollV); cerrarV(); }, 1200);
            }, 250);
          }
          function cerrarV() { if (corte) return; corte = true; clearTimeout(t); ok({ id: id, elegido: a.elegido || null, total: Object.keys(votos || {}).length }); }
          abrirPublico._corte = function () { a.endsAt = now(); rt.set(R(BASE + '/actual/endsAt'), a.endsAt).catch(function () {}); setTimeout(cerrar, 700); };
        });
      });
    });
  }
  // El jugador dijo en vivo quién responde: se anuncia en todas las pantallas
  function anunciar(o) {
    return fb().then(function () {
      var id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      return rt.set(R(BASE + '/actual'), { id: id, game: o.game || '', tipo: o.tipo || 'otro', modo: 'voluntario', titulo: '', opciones: [], por: o.por || null,
        excluir: (o.excluir || []).slice(), segs: 8, ts: now(), endsAt: now(), elegido: String(o.elegido || '') });
    });
  }
  // Panel del conductor: elegir de una lista (o escribir un nombre)
  function elegirDeLista(o, cb) {
    css();
    var sh = document.createElement('div'); sh.className = 'ay-sheet show';
    var lista = (o.nombres || []).slice();
    sh.innerHTML = '<div><div class="ay-k">' + esc(o.k || '🎤 Responde el público') + '</div><div class="ay-t">' + esc(o.titulo || '¿Quién responde?') + '</div>' +
      '<div class="ay-grid" style="grid-template-columns:repeat(auto-fill,minmax(110px,1fr))">' + lista.map(function (n, i) { return '<button class="ay-opt" data-i="' + i + '">' + esc(n) + '</button>'; }).join('') + '</div>' +
      '<div style="display:flex;gap:6px;margin-top:8px"><input class="ay-in" placeholder="Otro nombre…" style="flex:1;padding:.7em;border-radius:12px;border:2px solid var(--ay-line);background:rgba(255,255,255,.06);color:inherit;font:inherit">' +
      '<button class="ay-opt ay-ok" style="width:auto;margin:0">Listo</button></div><button class="ay-opt ay-no" style="margin-top:10px">Cancelar</button></div>';
    document.body.appendChild(sh);
    if (o.sinLibre) { var _in = sh.querySelector('.ay-in'); if (_in && _in.parentNode) _in.parentNode.remove(); }
    function fin(v) { sh.remove(); cb(v || null); }
    [].forEach.call(sh.querySelectorAll('[data-i]'), function (b) { b.onclick = function () { fin(lista[Number(b.getAttribute('data-i'))]); }; });
    var _ok = sh.querySelector('.ay-ok'); if (_ok) _ok.onclick = function () { var v = sh.querySelector('.ay-in').value.trim(); if (v) fin(v); };
    sh.querySelector('.ay-no').onclick = function () { fin(null); };
  }
  function cortarVotacion() { if (abrirPublico._corte) abrirPublico._corte(); }
  function ranking(res, limite) {
    var arr = (res.opciones || []).map(function (o) { return { k: o.k, label: o.label, n: res.conteos[o.k] || 0, p: res.total ? Math.round((res.conteos[o.k] || 0) * 100 / res.total) : 0 }; });
    arr.sort(function (x, y) { return y.n - x.n; });
    return limite ? arr.slice(0, limite) : arr;
  }

  /* ---------- 50/50: deja la correcta y una sola equivocada ---------- */
  function cincuenta(keys, correcta) {
    var malas = keys.filter(function (k) { return String(k) !== String(correcta); });
    var sacar = Math.max(0, malas.length - 1);   // queda la correcta y una sola equivocada
    for (var i = malas.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = malas[i]; malas[i] = malas[j]; malas[j] = t; }
    return malas.slice(0, sacar);
  }

  /* ---------- comodines ya usados (por jugador/equipo y por partida) ---------- */
  function escucharUsos(ctxKey, cb) {
    ctxKey = key(ctxKey);
    if (usosOff[ctxKey]) { cb && cb(usosCache[ctxKey] || {}); return; }
    usosOff[ctxKey] = true;
    fb().then(function () {
      rt.onValue(R(BASE + '/usos/' + ctxKey), function (s) { usosCache[ctxKey] = s.val() || {}; (escucharUsos._cbs[ctxKey] || []).forEach(function (f) { try { f(usosCache[ctxKey]); } catch (e) {} }); });
    }).catch(function () {});
    escucharUsos._cbs[ctxKey] = escucharUsos._cbs[ctxKey] || []; if (cb) escucharUsos._cbs[ctxKey].push(cb);
  }
  escucharUsos._cbs = {};
  function suscribirUsos(ctxKey, cb) {
    ctxKey = key(ctxKey); escucharUsos._cbs[ctxKey] = escucharUsos._cbs[ctxKey] || []; escucharUsos._cbs[ctxKey].push(cb);
    escucharUsos(ctxKey); cb(usosCache[ctxKey] || {});
  }
  function usado(ctxKey, porKey, tipo) { var u = usosCache[key(ctxKey)] || {}; return !!(u[key(porKey)] && u[key(porKey)][tipo]); }
  function gastar(ctxKey, porKey, tipo) {
    var u = usosCache[key(ctxKey)] = usosCache[key(ctxKey)] || {}; (u[key(porKey)] = u[key(porKey)] || {})[tipo] = Date.now();
    return fb().then(function () { return rt.set(R(BASE + '/usos/' + key(ctxKey) + '/' + key(porKey) + '/' + tipo), Date.now()); }).catch(function () {});
  }
  function limpiar(ctxKey) {
    usosCache[key(ctxKey)] = {};
    return fb().then(function () { return rt.set(R(BASE + '/usos/' + key(ctxKey)), null); }).catch(function () {});
  }
  function devolver(ctxKey, porKey, tipo) {
    var u = usosCache[key(ctxKey)] || {}; if (u[key(porKey)]) delete u[key(porKey)][tipo];
    return fb().then(function () { return rt.set(R(BASE + '/usos/' + key(ctxKey) + '/' + key(porKey) + '/' + tipo), null); }).catch(function () {});
  }
  function disponibles(ctxKey, porKey, tipos) { return (tipos || []).filter(function (t) { return !usado(ctxKey, porKey, t); }); }

  /* ---------- pedidos de ayuda (celu del jugador → conductor / juego) ---------- */
  function pedir(o) {
    // o: {game, ctx, por:{label,key}, tipo|null, quien}
    return fb().then(function () {
      return rt.set(R(BASE + '/pedido'), { id: Date.now().toString(36), game: o.game || '', ctx: key(o.ctx || ''), por: o.por || null, tipo: o.tipo || null, quien: o.quien || '', extra: o.extra || null, ts: Date.now() });
    });
  }
  function onPedido(game, ctxKeyFn, cb) {
    var vistos = {}, primero = true;
    fb().then(function () {
      rt.onValue(R(BASE + '/pedido'), function (s) {
        var p = s.val(); if (!p || vistos[p.id]) return; vistos[p.id] = 1;
        if (primero) { primero = false; if (Date.now() - (p.ts || 0) > 30000) return; }
        primero = false;
        if (p.game !== game) return;
        var k = typeof ctxKeyFn === 'function' ? ctxKeyFn() : ctxKeyFn;
        if (k != null && key(k) !== p.ctx) return;
        cb(p);
      });
    }).catch(function () {});
  }

  /* ---------- botón del jugador (en el celu de cada juego) ---------- */
  function mountPlayerBtn(host, o) {
    // o: {game, ctx, por:()=>({label,key})|null, tipos:[...], auto:()=>bool, quien:()=>nombre}
    css(); if (!host) return null;
    var wrap = document.createElement('span'), btn = document.createElement('button'), msg = document.createElement('span');
    btn.className = 'ay-pbtn'; btn.type = 'button'; btn.innerHTML = '🙋 Pedir ayuda'; msg.className = 'ay-toast';
    wrap.appendChild(btn); wrap.appendChild(msg); host.appendChild(wrap);
    var sheet = document.createElement('div'); sheet.className = 'ay-sheet'; document.body.appendChild(sheet);
    sheet.onclick = function (e) { if (e.target === sheet) sheet.classList.remove('show'); };
    function ctx() { return typeof o.ctx === 'function' ? o.ctx() : o.ctx; }
    function repaint() {
      var por = o.por && o.por(); var ok = !!por && disponibles(ctx(), por.key, o.tipos).length > 0;
      wrap.style.display = ok ? '' : 'none';
    }
    suscribirUsos(ctx() || '_', repaint); setInterval(repaint, 2500);
    function dec(t) { msg.textContent = t; clearTimeout(dec.h); dec.h = setTimeout(function () { msg.textContent = ''; }, 4000); }
    btn.onclick = function () {
      var por = o.por && o.por(); if (!por) return;
      var disp = disponibles(ctx(), por.key, o.tipos);
      if (!disp.length) return dec('Ya no te quedan comodines');
      if (o.auto && o.auto()) {
        sheet.innerHTML = '<div><div class="ay-k">🙋 Pedir ayuda</div><div class="ay-t">¿Qué comodín usás?</div>' +
          disp.map(function (t) { return '<button class="ay-opt" data-t="' + t + '">' + TIPOS[t].ico + ' ' + esc((o.nombres && o.nombres[t]) || TIPOS[t].nom) + '</button>'; }).join('') +
          '<button class="ay-opt" data-t="">Cancelar</button></div>';
        sheet.classList.add('show');
        [].forEach.call(sheet.querySelectorAll('.ay-opt'), function (b) {
          b.onclick = function () {
            var t = b.getAttribute('data-t'); sheet.classList.remove('show'); if (!t) return;
            function mandar(extra) { pedir({ game: o.game, ctx: ctx(), por: por, tipo: t, quien: o.quien ? o.quien() : '', extra: extra || null }).then(function () { dec('✔ Pedido enviado'); }).catch(function () { dec('No se pudo enviar'); }); }
            if (t === 'otro') { var n = prompt('¿Quién del público responde por vos? Escribí su nombre'); if (!n || !n.trim()) return; mandar({ elegido: n.trim() }); } else mandar(null);
          };
        });
      } else {
        pedir({ game: o.game, ctx: ctx(), por: por, tipo: null, quien: o.quien ? o.quien() : '' }).then(function () { dec('✔ Le avisé al conductor'); }).catch(function () { dec('No se pudo avisar'); });
      }
    };
    return { repaint: repaint };
  }

  /* ---------- barra del conductor: comodines por jugador/equipo ---------- */
  function mountHostBar(host, o) {
    // o: {game, ctx:()=>key, porList:()=>[{label,key,members}], tipos:[...], nombres:{tipo:'Etiqueta'}, auto:()=>bool, run:(tipo, por)=>any}
    css(); if (!host) return null;
    var el = document.createElement('div'); el.className = 'ay-bar-host'; host.appendChild(el);
    var pidiendo = {}, avisoTxt = '', avisoHasta = 0;
    function ctx() { return typeof o.ctx === 'function' ? o.ctx() : o.ctx; }
    function paint() {
      var lista = (o.porList && o.porList()) || [];
      if (!lista.length) { el.style.display = 'none'; return; }
      el.style.display = '';
      el.innerHTML = '<span class="ay-k">🆘 Comodines</span>' + lista.map(function (p) {
        return '<span><span class="ay-who">' + esc(p.label) + '</span>' + (typeof o.tipos === 'function' ? o.tipos(p) : o.tipos).map(function (t) {
          var u = usado(ctx(), p.key, t), nom = (o.nombres && o.nombres[t]) || TIPOS[t].nom;
          return '<button class="ay-btn' + (pidiendo[key(p.key)] && !u ? ' pide' : '') + '" data-p="' + esc(p.key) + '" data-t="' + t + '"' + (u ? ' disabled' : '') + ' title="' + esc(nom) + '">' + TIPOS[t].ico + ' ' + esc(nom) + '</button>';
        }).join('') + (pidiendo[key(p.key)] ? '<small class="ay-toast">🙋 pide ayuda</small>' : '') + '</span>';
      }).join('') + (avisoTxt && Date.now() < avisoHasta ? '<span class="ay-toast">⚠️ ' + esc(avisoTxt) + '</span>' : '');
      [].forEach.call(el.querySelectorAll('.ay-btn'), function (b) {
        b.onclick = function () {
          var pk = b.getAttribute('data-p'), t = b.getAttribute('data-t');
          var por = ((o.porList && o.porList()) || []).filter(function (x) { return String(x.key) === pk; })[0]; if (!por) return;
          usarComodin(por, t);
        };
      });
    }
    function usarComodin(por, t, pedido) {
      if (usado(ctx(), por.key, t)) return;
      delete pidiendo[key(por.key)];
      var r; try { r = o.run && o.run(t, por, pedido); } catch (e) { console.warn('comodín', e); r = false; }
      if (typeof r === 'string') { avisoTxt = r; avisoHasta = Date.now() + 4500; paint(); return; }   // no se pudo usar: se avisa y no se gasta
      if (r === false) { paint(); return; }   // el juego no lo pudo usar ahora: no se gasta
      gastar(ctx(), por.key, t).then(paint);
      paint();
    }
    suscribirUsos(ctx() || '_', paint);
    paint(); setInterval(function () { paint(); }, 3000);
    onPedido(o.game, function () { return ctx(); }, function (p) {
      var lista = (o.porList && o.porList()) || [];
      var por = lista.filter(function (x) { return key(x.key) === key(p.por && p.por.key); })[0] || p.por; if (!por) return;
      if (p.tipo && o.auto && o.auto()) { usarComodin(por, p.tipo, p); return; }
      pidiendo[key(por.key)] = 1; paint();
      try { if (o.onPedido) o.onPedido(por, p); } catch (e) {}
      setTimeout(function () { delete pidiendo[key(por.key)]; paint(); }, 45000);
    });
    return { paint: paint, usar: usarComodin };
  }

  root.Ayuda = { anunciar: anunciar, elegirDeLista: elegirDeLista, init: init, theme: theme, abrirPublico: abrirPublico, cortarVotacion: cortarVotacion, ranking: ranking, cincuenta: cincuenta,
    usado: usado, gastar: gastar, devolver: devolver, limpiar: limpiar, disponibles: disponibles, suscribirUsos: suscribirUsos, pedir: pedir, onPedido: onPedido,
    mountPlayerBtn: mountPlayerBtn, mountHostBar: mountHostBar, TIPOS: TIPOS, key: key, _state: function () { return { actual: actual, votos: votos }; } };
})(typeof window !== 'undefined' ? window : globalThis);
