/* Rockola · modo "Ordená la línea".
   Cada ronda: 5 canciones mezcladas (A–E). Todos los equipos las ordenan por año en su celu, a la vez.
   Cada carta bien ubicada pasa a la línea del equipo. Gana el primero que llega a la meta.
   El conductor reparte las canciones y hace sonar un fragmento de cada una; los celus pueden pedir escucharlas de nuevo.
   Host, TV y celus dibujan la misma pantalla (#og) a partir del estado que publica el conductor. */
(function () {
  'use strict';
  var N = 5, FRAG = 6000;
  var og = null, tourId = 0, recv = null, mine = null, arrastrando = false, ultPlay = 0;
  var tickH = null;

  function $q(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function wait(ms, my) { return new Promise(function (r) { setTimeout(r, ms); }).then(function () { return my === tourId; }); }
  var LET = 'ABCDE';

  /* ---------- estilos ---------- */
  var st = document.createElement('style');
  st.textContent = [
    '#og{position:fixed;inset:0;z-index:80;display:flex;flex-direction:column;gap:.8rem;padding:clamp(.7rem,2vw,1.6rem);overflow:auto;color:#fff3d6;font-family:var(--texto,system-ui);',
    'background:radial-gradient(circle at 50% 0%,#5a2a14 0,#2a1208 55%,#150a05 100%)}',
    '#og[hidden]{display:none}',
    '#og .og-top{display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap}',
    '#og h2{margin:0;font:400 clamp(1.5rem,3.4vw,3rem)/1 var(--display,inherit);color:var(--ambar,#ffb53d);text-shadow:0 3px 0 #000}',
    '#og .og-sub{font-weight:800;letter-spacing:.14em;text-transform:uppercase;font-size:.8rem;color:#ffe2a8}',
    '#og .og-reloj{font:400 clamp(2rem,5vw,4.4rem)/1 var(--display,inherit);color:var(--ambar,#ffb53d);padding:.1em .5em;border-radius:99px;border:2px solid var(--ambar,#ffb53d);background:#0008;min-width:2.4em;text-align:center}',
    '#og .og-reloj.bajo{color:#ff5a4d;border-color:#ff5a4d;animation:ogLat .8s ease-in-out infinite}',
    '@keyframes ogLat{50%{transform:scale(1.08)}}',
    '#og .og-eqs{display:flex;gap:.5rem;flex-wrap:wrap}',
    '#og .og-eq{display:flex;align-items:center;gap:.5rem;padding:.35rem .8rem;border-radius:99px;background:#0006;border:1.5px solid #ffffff30;font-weight:800;font-size:clamp(.85rem,1.6vw,1.3rem)}',
    '#og .og-eq.ok{border-color:#4ecb7e;color:#b8ffd0}',
    '#og .og-eq b{color:var(--ambar,#ffb53d)}',
    '#og .og-cartas{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:clamp(.5rem,1.4vw,1.2rem);flex:1;align-content:center}',
    '#og .og-c{position:relative;display:flex;flex-direction:column;gap:.35rem;justify-content:center;padding:.9rem .8rem;border-radius:14px;background:#fff6dc;color:#2a1608;border:3px solid #7a4a00;box-shadow:0 6px 0 #4a2a00;min-height:7rem}',
    '#og .og-c .l{position:absolute;top:-.7rem;left:.7rem;width:2rem;height:2rem;border-radius:50%;background:var(--ambar,#ffb53d);color:#2a1608;display:grid;place-items:center;font-weight:900;border:2px solid #7a4a00}',
    '#og .og-c .t{font-weight:900;font-size:clamp(1rem,1.9vw,1.7rem);line-height:1.15}',
    '#og .og-c .a{font-size:clamp(.8rem,1.4vw,1.2rem);opacity:.8}',
    '#og .og-c .y{font:400 clamp(1.6rem,3.2vw,3rem)/1 var(--display,inherit);color:#a3171f}',
    '#og .og-c.son{outline:4px solid #4ecb7e;animation:ogSon .9s ease-in-out infinite}',
    '@keyframes ogSon{50%{transform:translateY(-6px)}}',
    '#og .og-c button.pl{align-self:flex-start;border:2px solid #7a4a00;background:#ffd37a;color:#2a1608;border-radius:99px;font-weight:800;padding:.25rem .8rem;cursor:pointer}',
    '#og .og-tabla{display:grid;gap:.35rem;font-weight:800}',
    '#og .og-fila{display:flex;align-items:center;gap:.5rem;flex-wrap:wrap;padding:.4rem .7rem;border-radius:12px;background:#0006}',
    '#og .og-fila .n{min-width:8rem;flex:0 0 auto}',
    '#og .og-m{width:2rem;height:2rem;border-radius:8px;display:grid;place-items:center;font-weight:900}',
    '#og .og-m.b{background:#2f6b45;color:#eaffee}#og .og-m.x{background:#7a1f26;color:#ffd6d6}',
    '#og .og-pts{margin-left:auto;font:400 1.5rem/1 var(--display,inherit);color:var(--ambar,#ffb53d)}',
    '#og .og-pie{display:flex;gap:.6rem;flex-wrap:wrap;justify-content:center}',
    '#og .og-pie button{min-height:3rem;padding:.4rem 1.3rem;border-radius:.9rem;font-weight:800;font-size:1rem;cursor:pointer;border:2px solid #0000}',
    '#og .og-pie .ok{background:linear-gradient(180deg,#4ecb7e,#1f9d55);color:#06240f}',
    '#og .og-pie .no{background:#ffffff18;color:#ffe2a8;border-color:#ffffff30}',
    '#og .og-pie button:disabled{opacity:.45}',
    '#og>*{flex-shrink:0}#og>.og-live{flex-shrink:1}',
    '#og .og-msg{text-align:center;font-weight:800;color:#ffe2a8;min-height:1.4em}',
    '#og .og-lista{display:flex;flex-direction:column;gap:.5rem}',
    '#og{-webkit-overflow-scrolling:touch;overscroll-behavior:contain;touch-action:pan-y}','#og .og-it{display:flex;align-items:center;gap:.5rem;padding:.4rem .5rem;border-radius:12px;background:#fff6dc;color:#2a1608;border:3px solid #7a4a00}',
    '#og .og-it.drag{opacity:.85;transform:scale(1.03);box-shadow:0 10px 24px #000a}',
    '#og .og-it .pos{width:1.8rem;height:1.8rem;border-radius:50%;background:#2a1608;color:#ffd37a;display:grid;place-items:center;font-weight:900;flex:0 0 auto}',
    '#og .og-it .tx{flex:1;min-width:0}#og .og-it .tx b{display:block;line-height:1.1}#og .og-it .tx span{font-size:.8rem;opacity:.8}',
    '#og .og-it .h{font-size:1.8rem;cursor:grab;padding:.3rem .7rem;margin:-.3rem -.3rem -.3rem 0;touch-action:none;user-select:none}',
    '#og .og-it .mv{display:flex;gap:.25rem}',
    '#og .og-it .mv button,#og .og-it .pl{border:2px solid #7a4a00;background:#ffd37a;color:#2a1608;border-radius:8px;font:900 1rem/1 system-ui;cursor:pointer;width:2.3rem;height:2.3rem;min-width:0;min-height:0;padding:0;box-shadow:none}','#og .og-it .tx b{font-size:.95rem}','#og .og-cel-pie{position:sticky;bottom:0;padding:.5rem 0 .2rem;background:linear-gradient(180deg,#0000,#150a05 40%)}','#og .og-cel-pie button{width:100%}','#og .og-live{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.7fr);gap:clamp(.6rem,1.6vw,1.6rem);flex:1;min-height:0}','#og .og-jb{display:flex;flex-direction:column;gap:.7rem;padding:1rem;border-radius:20px;border:3px solid #c88a2c;background:linear-gradient(180deg,#6a3416,#2c1409);box-shadow:inset 0 0 40px #000a,0 0 30px #ffb53d33;min-height:0;overflow:auto}','#og .og-jb h3{margin:0;text-align:center;font:400 clamp(1.1rem,2.2vw,2rem)/1 var(--display,inherit);letter-spacing:.2em;color:var(--ambar,#ffb53d);text-shadow:0 0 14px #ffb53d88}','#og .og-disco{align-self:center;width:clamp(4rem,8vw,7.5rem);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,#c8312d 0 17%,#111 18% 22%,#222 23% 30%,#111 31% 46%,#222 47% 55%,#0b0b0b 56%);border:3px solid #000;box-shadow:0 6px 18px #000a}','#og .og-disco.gira{animation:ogGira 2.4s linear infinite}@keyframes ogGira{to{transform:rotate(360deg)}}','#og .og-np{text-align:center;font-weight:800;min-height:2.6em;color:#ffe2a8;font-size:clamp(.85rem,1.5vw,1.3rem)}','#og .og-jl{display:flex;flex-direction:column;gap:.4rem}','#og .og-jc{display:flex;align-items:center;gap:.6rem;padding:.45rem .6rem;border-radius:12px;background:#0007;border:2px solid #ffffff22}','#og .og-jc.son{border-color:#4ecb7e;background:#12351f;box-shadow:0 0 18px #4ecb7e66}','#og .og-jc .l{width:2rem;height:2rem;flex:0 0 auto;border-radius:50%;background:var(--ambar,#ffb53d);color:#2a1608;display:grid;place-items:center;font-weight:900}','#og .og-jc .x{flex:1;min-width:0;line-height:1.15}#og .og-jc .x b{display:block;font-size:clamp(.85rem,1.5vw,1.3rem)}#og .og-jc .x span{font-size:clamp(.7rem,1.2vw,1rem);opacity:.75}','#og .og-jc button{border:2px solid #7a4a00;background:#ffd37a;color:#2a1608;border-radius:8px;font-weight:900;cursor:pointer;padding:.2rem .6rem}','#og .og-teams{display:flex;gap:clamp(.4rem,1.2vw,1rem);min-height:0}','#og .og-tc{flex:1;min-width:0;display:flex;flex-direction:column;gap:.4rem;padding:.6rem;border-radius:18px;background:#0006;border:2px solid #ffffff25;transition:border-color .3s,box-shadow .3s}','#og .og-tc.ok{border-color:#4ecb7e;box-shadow:0 0 22px #4ecb7e55}','#og .og-tc .tn{display:flex;justify-content:space-between;gap:.4rem;font-weight:900;font-size:clamp(.9rem,1.8vw,1.6rem)}#og .og-tc .tn em{font-style:normal;font-size:.75em;color:#b8ffd0}','#og .og-tl{position:relative;flex:1;min-height:20rem}','#og .og-tr{position:absolute;left:0;right:0;top:0;height:19%;display:flex;align-items:center;gap:.5rem;padding:0 .6rem;border-radius:12px;background:#fff6dc;color:#2a1608;border:3px solid #7a4a00;transition:transform .55s cubic-bezier(.3,1.4,.5,1),box-shadow .4s,opacity .3s;overflow:hidden}','#og .og-tc.pend .og-tr{opacity:.45}','#og .og-tr .pn{width:1.7em;height:1.7em;flex:0 0 auto;border-radius:50%;background:#2a1608;color:#ffd37a;display:grid;place-items:center;font-weight:900;font-size:clamp(.8rem,1.5vw,1.3rem)}','#og .og-tr .lt{font:400 clamp(1.2rem,2.4vw,2.2rem)/1 var(--display,inherit);color:#a3171f;flex:0 0 auto}','#og .og-tr .tt{min-width:0;font-weight:900;line-height:1.1;font-size:clamp(.75rem,1.4vw,1.25rem)}#og .og-tr .tt span{display:block;font-weight:600;opacity:.7;font-size:.8em}','#og .og-tr.sube{box-shadow:0 0 0 4px #4ecb7e,0 0 22px #4ecb7e}#og .og-tr.baja{box-shadow:0 0 0 4px #ff7a4d,0 0 22px #ff7a4d}','@media (max-width:900px){#og .og-live{grid-template-columns:1fr}#og .og-teams{overflow-x:auto}#og .og-tc{min-width:9rem}}',
    'body.tvmode #og .og-c{min-height:12rem;padding:1.4rem 1rem}'
  ].join('');
  document.head.appendChild(st);

  var st2 = document.createElement('style');
  st2.textContent = [
    '#og .og-rv{display:flex;align-items:center;gap:.5rem;padding:.4rem .6rem;border-radius:12px;background:#fff6dc;color:#2a1608;border:3px solid #7a4a00}',
    '#og .og-rv .y{font:400 clamp(1.2rem,2.4vw,2.2rem)/1 var(--display,inherit);color:#a3171f;flex:0 0 auto}',
    '#og .og-rv .tt{flex:1;min-width:0;font-weight:900;line-height:1.1;font-size:clamp(.75rem,1.4vw,1.2rem)}#og .og-rv .tt span{display:block;font-weight:600;opacity:.7;font-size:.8em}',
    '#og .og-rv.b{border-color:#2f9d55;background:#e4ffe9}#og .og-rv.x{border-color:#b3333a;background:#ffe5e5}',
    '#og .og-rv .mk{font-weight:900;font-size:1.2rem}',
    '#og .og-col{display:flex;flex-direction:column;gap:.4rem;flex:1}',
    '#og .og-ln{display:flex;flex-direction:column;gap:.3rem;overflow:auto}',
    '#og .og-ln .og-rv{padding:.25rem .5rem}',
    '#og .og-tr .pl{border:2px solid #7a4a00;background:#ffd37a;color:#2a1608;border-radius:8px;font-weight:900;cursor:pointer;padding:.1rem .5rem;flex:0 0 auto}',
    '#og .og-tr.son{outline:4px solid #4ecb7e}'
  ].join('');
  document.head.appendChild(st2);

  var ORD = [0, 1, 2, 3, 4];
  function tiempoRonda() { return Math.round(45 + eq.length * N * FRAG / 1000); }

  /* ---------- host: estado ---------- */
  function sincronizar() { try { publicar(); } catch (e) {} renderHost(); }
  window.ogIniciar = function () {
    og = { ronda: 0, n: 0, fase: 'listo', eqs: [], res: null, resp: {}, son: { e: -1, k: -1 }, msg: '', fin: 0, total: 0 };
    tourId++; sincronizar(); arrancarTick();
  };
  window.ogReset = function () { og = null; tourId++; mostrar(null); };

  window.ogPub = function () {
    if (!og) return null;
    var rev = og.fase === 'revelado' || og.fase === 'fin';
    return {
      ronda: og.ronda, n: og.n, fase: og.fase, resta: og.fase === 'ordenando' ? Math.max(0, og.fin - Date.now()) : 0, total: og.total,
      son: og.son, msg: og.msg || '',
      eqs: og.eqs.map(function (t) { return t.cartas.map(function (c) { return { t: c.x.t, a: c.x.a, y: rev ? c.x.y : null }; }); }),
      listos: eq.map(function (_, i) { return !!(og.resp[i] && og.resp[i].ok); }),
      ords: eq.map(function (_, i) { return og.resp[i] ? og.resp[i].orden : null; }),
      res: rev && og.res ? { c: og.res.filas.map(function (f) { return f.correcto; }), f: og.res.filas.map(function (f) { return { o: f.orden, k: f.ok, p: f.pts }; }) } : null
    };
  };

  async function nueva() {
    if (!og || og.busy) return;
    og.busy = true; tourId++; og.msg = 'Eligiendo canciones…'; renderHost();
    try {
      var usados = new Set(), eqs = [], total = eq.length * N, hechas = 0;
      for (var e = 0; e < eq.length; e++) {
        var xs = [], anios = new Set(), intentos = 0;
        while (xs.length < N && intentos < 120) {
          intentos++;
          var x = robar();
          if ((anios.has(x.y) || (intentos < 60 && usados.has(x.t + '|' + x.a))) ) continue;
          var t = null;
          try { t = await resolver(x, false); } catch (er) { t = null; }
          if (!t) continue;
          if (window.rkAnioAuto) { og.msg = 'Verificando años… ' + (hechas + 1) + '/' + total; renderHost(); await window.rkAnioAuto(x); if (!(og && og.busy)) return; if (anios.has(x.y)) continue; }
          anios.add(x.y); usados.add(x.t + '|' + x.a); xs.push({ x: x, t: t }); hechas++;
          og.msg = 'Eligiendo canciones… ' + hechas + '/' + total; renderHost();
        }
        if (xs.length < N) { og.msg = 'No pude armar la ronda (Spotify). Probá de nuevo.'; og.busy = false; renderHost(); return; }
        var disp = xs.slice();
        for (var k = 0; k < 6; k++) {
          disp.sort(function () { return Math.random() - .5; });
          var yrs = disp.map(function (d) { return d.x.y; }), srt = yrs.slice().sort(function (a, b) { return a - b; });
          if (yrs.some(function (y, i) { return y !== srt[i]; })) break;
        }
        var cartas = disp.map(function (d, i) { return { id: i, x: d.x, tema: d.t }; });
        var correcto = cartas.map(function (c) { return c.id; }).sort(function (a, b) { return cartas[a].x.y - cartas[b].x.y; });
        eqs.push({ cartas: cartas, correcto: correcto });
      }
      ronda = Date.now(); nTema++; og.n++; og.ronda = ronda; og.eqs = eqs; og.resp = {}; og.res = null; og.msg = ''; og.lastPlay = 0;
      og.fase = 'ordenando'; og.total = tiempoRonda() * 1000; og.fin = Date.now() + og.total; og.busy = false; og.son = { e: -1, k: -1 };
      sincronizar(); tour();
    } catch (er) { og.msg = 'Error: ' + er.message; og.busy = false; renderHost(); }
  }

  async function parar() { try { await api('/me/player/pause', { method: 'PUT' }); } catch (e) {} }
  async function tour() {
    var my = ++tourId;
    for (var e = 0; e < eq.length; e++) {
      for (var i = 0; i < N; i++) {
        if (my !== tourId || !og || og.fase !== 'ordenando') return;
        og.son = { e: e, k: i }; sincronizar();
        try { await sonar(og.eqs[e].cartas[i].tema); if (og.msg) og.msg = ''; } catch (er) { og.msg = '⚠️ Spotify no pudo reproducir: ' + (er && er.message || er); sincronizar(); }
        if (!(await wait(FRAG, my))) return;
      }
    }
    if (my === tourId && og) { og.son = { e: -1, k: -1 }; await parar(); sincronizar(); }
  }
  async function reproducir(e, k) {
    if (!og || og.fase !== 'ordenando' || !og.eqs[e] || !og.eqs[e].cartas[k]) return;
    var my = ++tourId;
    og.son = { e: e, k: k }; sincronizar();
    try { await sonar(og.eqs[e].cartas[k].tema); og.msg = ''; } catch (er) { og.msg = '⚠️ Spotify no pudo reproducir: ' + (er && er.message || er); sincronizar(); }
    if (!(await wait(FRAG, my))) return;
    og.son = { e: -1, k: -1 }; await parar(); sincronizar();
  }

  window.ogResp = function (v) {
    if (!og || !v) return;
    if (v.play && v.play.ronda === og.ronda && v.play.t !== og.lastPlay) {
      og.lastPlay = v.play.t;
      if (og.fase === 'ordenando' && v.play.k >= 0 && v.play.k < N && og.eqs[v.play.e]) reproducir(+v.play.e, +v.play.k);
    }
    if (og.fase !== 'ordenando') return;
    var cambio = false;
    eq.forEach(function (q, i) {
      var r = v['e' + i];
      if (!r || r.ronda !== og.ronda || !Array.isArray(r.orden) || r.orden.length !== N) return;
      var o = r.orden.map(Number);
      if (o.slice().sort().join() !== '0,1,2,3,4') return;
      var prev = og.resp[i];
      if (!prev || prev.t !== r.t) { og.resp[i] = { orden: o, ok: !!r.ok, t: r.t }; cambio = true; }
    });
    if (cambio) {
      sincronizar();
      if (eq.every(function (_, i) { return og.resp[i] && og.resp[i].ok; })) setTimeout(function () { if (og && og.fase === 'ordenando') revelar(); }, 1200);
    }
  };

  function revelar() {
    if (!og || og.fase !== 'ordenando') return;
    tourId++; parar();
    var filas = eq.map(function (q, i) {
      var t = og.eqs[i], yrs = t.cartas.map(function (c) { return c.x.y; });
      var r = og.resp[i], orden = r ? r.orden : ORD.slice();
      var ok = orden.map(function (id, p) { return yrs[id] === yrs[t.correcto[p]]; });
      return { orden: orden, ok: ok, pts: ok.filter(Boolean).length, correcto: t.correcto };
    });
    filas.forEach(function (f, i) {
      f.orden.forEach(function (id, p) {
        var x = og.eqs[i].cartas[id].x, bien = f.ok[p];
        if (bien) ins(eq[i].l, x);
        hist.push({ turno: i, c: x, bien: bien, pos: bien, robado: false, ladron: null });
      });
    });
    og.res = { filas: filas }; og.fase = 'revelado'; og.son = { e: -1, k: -1 }; og.msg = '';
    var mejor = Math.max.apply(null, filas.map(function (f) { return f.pts; }));
    try { sfx(mejor >= 3 ? 'bien' : 'mal'); if (mejor === N) confeti(1.2); } catch (e) {}
    sincronizar();
  }

  function siguiente() {
    if (!og) return;
    if (og.fase === 'revelado') {
      var llegaron = eq.map(function (_, i) { return i; }).filter(function (i) { return eq[i].l.length >= meta; });
      if (llegaron.length) {
        var mx = Math.max.apply(null, llegaron.map(function (i) { return eq[i].l.length; }));
        var tope = llegaron.filter(function (i) { return eq[i].l.length === mx; });
        if (tope.length === 1) { ganador = tope[0]; og.fase = 'fin'; sincronizar(); mostrar(null); try { pintar(); finDePartida(); } catch (e) {} return; }
        og.msg = '⚖️ Empate arriba: se juega otra ronda';
      }
    }
    nueva();
  }

  function arrancarTick() {
    if (tickH) return;
    tickH = setInterval(function () {
      var el = document.querySelector('#og .og-reloj');
      if (og) {
        var ms = og.fase === 'ordenando' ? Math.max(0, og.fin - Date.now()) : 0;
        if (og.fase === 'ordenando' && ms <= 0) { revelar(); return; }
        if (el && og.fase === 'ordenando') pintarReloj(el, ms);
      } else if (recv && el) {
        pintarReloj(el, Math.max(0, recv.resta - (performance.now() - recv.at)));
      }
    }, 250);
  }
  function pintarReloj(el, ms) { var n = Math.ceil(ms / 1000); el.textContent = n; el.classList.toggle('bajo', n <= 10 && n > 0); }

  /* ---------- dibujo común ---------- */
  function overlay() {
    var el = $q('og');
    if (!el) { el = document.createElement('div'); el.id = 'og'; el.hidden = true; document.body.appendChild(el); }
    return el;
  }
  function mostrar(s) {
    var el = overlay();
    if (!s) { el.hidden = true; el.innerHTML = ''; el.removeAttribute('data-live'); el.removeAttribute('data-cel'); recv = null; return null; }
    el.hidden = false; return el;
  }
  function eqChips(s, nombres, meta) {
    return nombres.map(function (q, i) {
      return '<div class="og-eq' + (s.listos && s.listos[i] && s.fase === 'ordenando' ? ' ok' : '') + '">' + esc(q.n) + ' <b>' + q.l + '/' + meta + '</b>' + (s.listos && s.listos[i] && s.fase === 'ordenando' ? ' ✔' : '') + '</div>';
    }).join('');
  }
  function cabecera(s, nombres, meta) {
    var tit = s.fase === 'listo' ? 'Ordená la línea' : 'Ordená la línea · Ronda ' + s.n;
    return '<div class="og-top"><div><h2>🎶 ' + tit + '</h2><div class="og-sub">' + (s.fase === 'ordenando' ? 'Ordená de la más vieja a la más nueva' : s.fase === 'revelado' ? 'Así era' : 'Cada equipo recibe sus 5 canciones') + '</div></div>' +
      (s.fase === 'ordenando' ? '<div class="og-reloj">' + Math.ceil(s.resta / 1000) + '</div>' : '') + '</div><div class="og-eqs">' + eqChips(s, nombres, meta) + '</div>';
  }
  function lineaHTML(q) {
    var l = (q.lin || []).slice().sort(function (a, b) { return a.y - b.y; });
    if (!l.length) return '<div class="og-rv"><div class="tt">Todavía sin canciones</div></div>';
    return l.map(function (x) { return '<div class="og-rv"><span class="y">' + x.y + '</span><div class="tt">' + esc(x.t) + '<span>' + esc(x.a) + '</span></div></div>'; }).join('');
  }
  function jukebox(np, dis) {
    return '<div class="og-jb"><h3>★ ROCKOLA ★</h3><div class="og-disco' + (dis ? ' gira' : '') + '" id="og-disco"></div><div class="og-np" id="og-np">' + esc(np || '') + '</div></div>';
  }
  function colsEstado(s, nombres, meta) {
    // listo / revelado
    return nombres.map(function (q, i) {
      var cuerpo;
      if (s.fase === 'revelado' && s.res) {
        var f = s.res.f[i];
        cuerpo = s.res.c[i].map(function (id, p) {
          var c = s.eqs[i][id], b = f.k[p];
          return '<div class="og-rv ' + (b ? 'b' : 'x') + '"><span class="y">' + c.y + '</span><div class="tt">' + esc(c.t) + '<span>' + esc(c.a) + '</span></div><span class="mk">' + (b ? '✔' : '✘') + '</span></div>';
        }).join('');
        return '<div class="og-tc"><div class="tn"><span>' + esc(q.n) + ' <small>' + q.l + '/' + meta + '</small></span><em style="font-size:1.4em;color:var(--ambar,#ffb53d)">+' + f.p + '</em></div><div class="og-ln">' + cuerpo + '</div></div>';
      }
      return '<div class="og-tc"><div class="tn"><span>' + esc(q.n) + ' <small>' + q.l + '/' + meta + '</small></span></div><div class="og-ln">' + lineaHTML(q) + '</div></div>';
    }).join('');
  }

  var prevPos = {};
  function liveRender(role, s, nombres, meta) {
    var el = mostrar(s); if (!el) return;
    recv = { resta: s.resta, at: performance.now() };
    var key = role + ':' + s.ronda + ':' + nombres.length;
    if (el.getAttribute('data-live') !== key) {
      el.setAttribute('data-live', key); prevPos = {};
      var cols = nombres.map(function (q, i) {
        var rows = (s.eqs[i] || []).map(function (c, k) {
          return '<div class="og-tr" data-t="' + i + '" data-c="' + k + '"><span class="pn"></span><span class="lt">' + LET[k] + '</span><div class="tt">' + esc(c.t) + '<span>' + esc(c.a) + '</span></div>' + (role === 'host' ? '<button class="pl" data-e="' + i + '" data-k="' + k + '">▶</button>' : '') + '</div>';
        }).join('');
        return '<div class="og-tc pend" id="og-tc' + i + '"><div class="tn"><span>' + esc(q.n) + ' <small>' + q.l + '/' + meta + '</small></span><em></em></div><div class="og-tl">' + rows + '</div></div>';
      }).join('');
      el.innerHTML = '<div class="og-top"><div><h2>🎶 Ordená la línea · Ronda ' + s.n + '</h2><div class="og-sub">Cada equipo tiene SUS 5 canciones · mirá cómo las mueven</div></div><div class="og-reloj">' + Math.ceil(s.resta / 1000) + '</div></div>' +
        '<div class="og-msg" id="og-lm"></div>' +
        '<div class="og-live">' + jukebox('', false) + '<div class="og-teams">' + cols + '</div></div>' +
        (role === 'host' ? '<div class="og-pie"><button class="ok" data-a="rev">⏭ Revelar ya</button><button class="no" data-a="nueva">Nueva partida</button></div>' : '');
      [].forEach.call(el.querySelectorAll('.pl'), function (x) { x.onclick = function () { reproducir(+x.getAttribute('data-e'), +x.getAttribute('data-k')); }; });
      [].forEach.call(el.querySelectorAll('[data-a]'), function (x) {
        x.onclick = function () { var a = x.getAttribute('data-a'); if (a === 'rev') revelar(); else if (a === 'nueva') { window.ogReset(); $q('nueva').click(); } };
      });
    }
    var lm = $q('og-lm'); if (lm) lm.textContent = s.msg || '';
    var np = $q('og-np'), dk = $q('og-disco'), sn = s.son || { e: -1, k: -1 };
    var sonando = sn.e >= 0 && s.eqs[sn.e] && s.eqs[sn.e][sn.k];
    if (np) np.textContent = sonando ? '🔊 ' + nombres[sn.e].n + ' · ' + LET[sn.k] + ' · ' + s.eqs[sn.e][sn.k].t : '🔇 Tocá ▶ para escuchar una canción';
    if (dk) dk.classList.toggle('gira', !!sonando);
    nombres.forEach(function (q, i) {
      var tc = $q('og-tc' + i); if (!tc) return;
      var ord = (s.ords && s.ords[i]) || ORD;
      tc.classList.toggle('pend', !(s.ords && s.ords[i]));
      tc.classList.toggle('ok', !!s.listos[i]);
      tc.querySelector('.tn em').textContent = s.listos[i] ? '✔ LISTO' : (s.ords && s.ords[i] ? 'ordenando…' : 'pensando…');
      ord.forEach(function (id, pos) {
        var row = tc.querySelector('[data-c="' + id + '"]'); if (!row) return;
        row.style.transform = 'translateY(' + (pos * 105) + '%)';
        row.querySelector('.pn').textContent = pos + 1;
        row.classList.toggle('son', sn.e === i && sn.k === id);
        var kk = i + ':' + id, before = prevPos[kk];
        if (before != null && before !== pos) {
          row.classList.remove('sube', 'baja'); void row.offsetWidth; row.classList.add(pos < before ? 'sube' : 'baja');
          (function (r) { setTimeout(function () { r.classList.remove('sube', 'baja'); }, 1100); })(row);
        }
        prevPos[kk] = pos;
      });
    });
    arrancarTick();
  }

  function renderVista(role, s, nombres, meta) {
    var el0 = $q('og');
    if (role !== 'celu' && s.fase === 'ordenando') { liveRender(role, s, nombres, meta); return; }
    if (el0) { el0.removeAttribute('data-live'); el0.removeAttribute('data-cel'); }
    var el = mostrar(s); if (!el) return;
    var html = cabecera(s, nombres, meta) + '<div class="og-msg">' + esc(s.msg || '') + '</div>';
    if (role === 'celu') {
      html += '<div class="og-teams" style="flex-direction:column">' + colsEstado(s, nombres, meta) + '</div>';
    } else {
      html += '<div class="og-live">' + jukebox(s.fase === 'listo' ? 'Cada ronda: 5 canciones por equipo' : '', false) + '<div class="og-teams">' + colsEstado(s, nombres, meta) + '</div></div>';
    }
    if (role === 'host') {
      var b = '';
      if (s.fase === 'listo') b = '<button class="ok" data-a="sig">▶ Empezar la primera ronda</button>';
      else if (s.fase === 'revelado') b = '<button class="ok" data-a="sig">Siguiente ▶</button>';
      html += '<div class="og-pie">' + b + '<button class="no" data-a="nueva">Nueva partida</button></div>';
    }
    el.innerHTML = html;
    if (role === 'host') {
      [].forEach.call(el.querySelectorAll('[data-a]'), function (x) {
        x.onclick = function () {
          var a = x.getAttribute('data-a');
          if (a === 'sig') siguiente(); else if (a === 'nueva') { window.ogReset(); $q('nueva').click(); }
        };
      });
    }
    arrancarTick();
  }

  function nombresDe(arr) { return arr.map(function (q) { var l = q.l || []; return { n: q.n, l: l.length, lin: l }; }); }
  function renderHost() {
    if (!og || typeof ganador === 'undefined' || ganador !== null) { mostrar(null); return; }
    if (typeof MODO_TV !== 'undefined' && (MODO_TV || MODO_CELU)) return;
    var s = window.ogPub();
    if (og.busy) s.msg = og.msg;
    renderVista('host', s, nombresDe(eq), meta);
  }
  window.ogTV = function (s) {
    if (!s || (typeof ganador !== 'undefined' && ganador !== null)) { mostrar(null); return; }
    renderVista('tv', s, nombresDe(eq), meta);
  };

  /* ---------- celu ---------- */
  window.ogCelu = function (s, e, cod) {
    var o = s && s.og;
    if (!o || s.ganador != null) { mostrar(null); return false; }
    var nombres = nombresDe(s.eq || []), meta = s.meta || 10;
    if (o.fase === 'ordenando' && (!mine || mine.ronda !== o.ronda)) mine = { ronda: o.ronda, orden: ORD.slice(), ok: false, t: 0, play: 0 };
    if (o.fase === 'ordenando') {
      if (arrastrando) { recv = { resta: o.resta, at: performance.now() }; return true; }
      celuOrdenar(o, e, cod, nombres, meta);
    } else {
      renderVista('celu', o, nombres, meta);
    }
    return true;
  };

  function celuOrdenar(o, e, cod, nombres, meta) {
    var el = mostrar(o); recv = { resta: o.resta, at: performance.now() };
    var kc = o.ronda + ':' + e;
    if (el.getAttribute('data-cel') === kc) {
      var chips = el.querySelector('.og-eqs'); if (chips) chips.innerHTML = eqChips(o, nombres, meta);
      var mm0 = $q('og-m'); if (mm0 && o.msg) mm0.textContent = o.msg;
      return;
    }
    el.setAttribute('data-cel', kc); el.scrollTop = 0;
    var mias = (o.eqs && o.eqs[e]) || [];
    var lista = mine.orden.map(function (id, p) {
      var c = mias[id] || { t: '', a: '' };
      return '<div class="og-it" data-id="' + id + '"><span class="pos">' + (p + 1) + '</span><div class="tx"><b>' + LET[id] + ' · ' + esc(c.t) + '</b><span>' + esc(c.a) + '</span></div>' +
        '<button class="pl" data-play="' + id + '" aria-label="Escuchar ' + LET[id] + '">▶</button>' +
        '<div class="mv"><button data-up="1" aria-label="Subir">▲</button><button data-dn="1" aria-label="Bajar">▼</button></div><span class="h" aria-hidden="true">≡</span></div>';
    }).join('');
    el.innerHTML = cabecera(o, nombres, meta) +
      '<div class="og-msg" id="og-m">' + (mine.ok ? '✅ Orden enviado. Podés cambiarlo hasta que termine el tiempo.' : 'Estas son TUS 5 canciones. Arrastrá (≡) o usá ▲▼: arriba la más vieja, abajo la más nueva.') + '</div>' +
      '<div class="og-lista" id="og-l">' + lista + '</div>' +
      '<div class="og-cel-pie"><button class="ok" id="og-ok" style="min-height:3rem;border-radius:.9rem;font-weight:800;font-size:1.05rem;border:0;cursor:pointer;background:linear-gradient(180deg,#4ecb7e,#1f9d55);color:#06240f">' + (mine.ok ? '✅ Enviado · tocá para reenviar' : '✅ Confirmar orden') + '</button></div>';
    var L = $q('og-l');
    function leer() { return [].map.call(L.children, function (n) { return +n.getAttribute('data-id'); }); }
    function numerar() { [].forEach.call(L.children, function (n, i) { n.querySelector('.pos').textContent = i + 1; }); }
    function enviar(ok) {
      mine.orden = leer(); mine.ok = ok; mine.t = Date.now();
      try { rt.set(rf('rockola/' + cod + '/og/e' + e), { ronda: o.ronda, orden: mine.orden, ok: ok, t: mine.t }); } catch (x) {}
    }
    function ajustarBoton() {
      var b = $q('og-ok'), m = $q('og-m');
      if (b) b.textContent = mine.ok ? '✅ Enviado · tocá para reenviar' : '✅ Confirmar orden';
      if (m) m.textContent = mine.ok ? '✅ Orden enviado. Podés cambiarlo hasta que termine el tiempo.' : 'Estas son TUS 5 canciones. Arrastrá (≡) o usá ▲▼: arriba la más vieja, abajo la más nueva.';
    }
    [].forEach.call(L.children, function (n) {
      n.querySelector('[data-up]').onclick = function () { if (n.previousElementSibling) { L.insertBefore(n, n.previousElementSibling); numerar(); enviar(false); ajustarBoton(); } };
      n.querySelector('[data-dn]').onclick = function () { if (n.nextElementSibling) { L.insertBefore(n.nextElementSibling, n); numerar(); enviar(false); ajustarBoton(); } };
      n.querySelector('[data-play]').onclick = function () {
        var ahora = Date.now(); if (ahora - mine.play < 3000) return; mine.play = ahora;
        try { rt.set(rf('rockola/' + cod + '/og/play'), { ronda: o.ronda, k: +n.getAttribute('data-id'), e: e, t: ahora }); } catch (x) {}
        var mm = $q('og-m'); if (mm) { mm.textContent = '🔊 Pedido enviado: suena en la Rockola (el parlante principal), no en tu celu.'; setTimeout(ajustarBoton, 4000); }
      };
      var h = n.querySelector('.h');
      h.addEventListener('pointerdown', function (ev) {
        ev.preventDefault(); arrastrando = true; n.classList.add('drag'); try { h.setPointerCapture(ev.pointerId); } catch (x) {}
        function mover(m) {
          var y = m.clientY, hermanos = [].filter.call(L.children, function (c) { return c !== n; }), destino = null;
          for (var i = 0; i < hermanos.length; i++) { var r = hermanos[i].getBoundingClientRect(); if (y < r.top + r.height / 2) { destino = hermanos[i]; break; } }
          if (destino) L.insertBefore(n, destino); else L.appendChild(n);
          numerar();
        }
        function fin() {
          h.removeEventListener('pointermove', mover); h.removeEventListener('pointerup', fin); h.removeEventListener('pointercancel', fin);
          n.classList.remove('drag'); arrastrando = false; enviar(false); ajustarBoton();
        }
        h.addEventListener('pointermove', mover); h.addEventListener('pointerup', fin); h.addEventListener('pointercancel', fin);
      });
    });
    $q('og-ok').onclick = function () { enviar(true); ajustarBoton(); };
    arrancarTick();
  }
})();
