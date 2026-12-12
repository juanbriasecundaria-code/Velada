/* Conductor automático — pieza compartida por ¿Quién lo dijo?, Guess Movies & Songs y 100 Argentinos Dicen.
   - El modo (humano / automático) se elige DENTRO del panel del conductor y se guarda en este navegador.
   - Los celulares responden desde index.html (caja de respuesta); el panel del conductor corrige solo.
   - Si hay dudas, el botón "⚖️ Debatir" deja que los dos equipos decidan entre ellos si vale o no.
   Todo lo que se comparte entre dispositivos vive en velada/auto/<juego> (nodo aparte, para que los
   reinicios del buzzer no lo borren). */
(function (root) {
  'use strict';

  // ── Comparador de respuestas ─────────────────────────────────────────────
  var STOP = { el: 1, la: 1, los: 1, las: 1, un: 1, una: 1, de: 1, del: 1, y: 1, a: 1, en: 1, lo: 1 };
  function norm(s) {
    return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
      .replace(/&/g, ' y ').replace(/[^a-z0-9ñ]+/g, ' ').trim().replace(/\s+/g, ' ');
  }
  function tokens(s) { return norm(s).split(' ').filter(function (t) { return t && !STOP[t]; }); }
  function lev(a, b) {
    if (a === b) return 0; if (!a.length) return b.length; if (!b.length) return a.length;
    var prev = [], cur = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur = [i];
      for (j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[b.length];
  }
  function sim(a, b) { a = norm(a); b = norm(b); var m = Math.max(a.length, b.length); return m ? 1 - lev(a, b) / m : 0; }
  // ¿Cada palabra de `small` aparece (casi igual) en `big`?
  function covered(small, big) {
    if (!small.length) return false;
    return small.every(function (t) {
      return big.some(function (u) { return t === u || (t.length >= 4 && u.length >= 4 && 1 - lev(t, u) / Math.max(t.length, u.length) >= 0.8); });
    });
  }
  // judge(respuesta, [aceptadas]) → { ok, maybe, score, best }
  //   ok: la acepto sola · maybe: se parece pero no alcanza (para "Debatir") · score 0..1
  function judge(input, accepted) {
    var ti = tokens(input), best = 0, bestAcc = '';
    if (!ti.length) return { ok: false, maybe: false, score: 0, best: '' };
    (accepted || []).forEach(function (acc) {
      String(acc == null ? '' : acc).split(/\s*[\/|;]\s*/).forEach(function (one) {
        var ta = tokens(one), s = 0;
        if (!ta.length) return;
        if (norm(input) === norm(one)) s = 1;
        else if (covered(ta, ti)) s = 0.95;                                              // "Lionel Messi" ← "messi"
        else if (covered(ti, ta) && ti.join('').length >= 4) s = 0.9;                       // "messi" → "Lionel Messi"
        else s = Math.max(sim(input, one) * 0.97, 0);
        if (s > best) { best = s; bestAcc = one; }
      });
    });
    return { ok: best >= 0.82, maybe: best >= 0.6 && best < 0.82, score: best, best: bestAcc };
  }

  // ── Turno que responde (lo usan el celu y el conductor, así coinciden) ──
  // Etiqueta de la carta/pregunta actual: va dentro de la clave del turno, así cada carta tiene claves nuevas
  // (en rondas grupales la cola se repite igual de una carta a otra y la clave quedaba vieja).
  var tag = '';
  function setTag(t) { tag = String(t == null ? '' : t); }
  function turn(d) {
    if (!d) return null;
    if (d.fixture && d.fixture.group) {
      var q = Array.isArray(d.queue) ? d.queue : [], t = (typeof d.turn === 'number' && d.turn >= 0) ? d.turn : 0, c = q[t];
      if (!c || d.state === 'locked' && !d.winner && d.exhausted) return null;
      return { key: (d.fixture.id || '') + '/' + (d.buzzId || d.countdownStart || '') + '/' + t + '/' + (c.name || c.team) + '#' + tag, name: c.name || String(c.team), team: String(c.team) };
    }
    var w = d.winner; if (!w) return null;
    return { key: (d.buzzId || d.countdownStart || '') + '|' + w.team + '|' + (w.ms == null ? '' : w.ms) + '#' + tag, name: w.name, team: String(w.team) };
  }

  // ── Estado local del modo ────────────────────────────────────────────────
  function isOn(game) { try { return localStorage.getItem('velada_auto_' + game) === '1'; } catch (e) { return false; } }
  function setOn(game, v) { try { localStorage.setItem('velada_auto_' + game, v ? '1' : '0'); } catch (e) {} }
  function autoRef(db, game) { return db.ref('velada/auto/' + game); }

  // ── UI ───────────────────────────────────────────────────────────────────
  var cssDone = false;
  function css() {
    if (cssDone) return; cssDone = true;
    var s = document.createElement('style');
    s.textContent =
      '.ca-switch{display:flex;align-items:center;gap:.7rem;padding:.7rem .9rem;border-radius:14px;border:1.5px solid var(--border2,rgba(255,255,255,.14));background:var(--surface,rgba(255,255,255,.04));margin:.6rem 0;cursor:pointer;user-select:none;text-align:left}' +
      '.ca-switch.on{border-color:var(--accent,#c8f060);background:rgba(200,240,96,.08)}' +
      '.ca-switch .ca-t{flex:1;font-weight:800;font-size:14px;color:var(--text,#f0efe8)}.ca-switch .ca-t small{display:block;font-weight:500;font-size:11px;opacity:.65;margin-top:2px}' +
      '.ca-knob{width:44px;height:26px;border-radius:99px;background:rgba(255,255,255,.18);position:relative;flex-shrink:0;transition:background .2s}' +
      '.ca-knob:after{content:"";position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:transform .2s}' +
      '.ca-switch.on .ca-knob{background:var(--accent,#c8f060)}.ca-switch.on .ca-knob:after{transform:translateX(18px)}' +
      '#ca-pick{position:fixed;inset:0;z-index:9600;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(5,5,9,.88);backdrop-filter:blur(8px)}#ca-pick.show{display:flex}' +
      '.cp-box{width:min(460px,100%);padding:1.4rem;border-radius:22px;border:1.5px solid var(--border2,rgba(255,255,255,.16));background:var(--surface,#15151c);color:var(--text,#f0efe8);text-align:center;font-family:system-ui,sans-serif}' +
      '.cp-k{font-size:11px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;opacity:.6}.cp-t{font-size:22px;font-weight:900;margin:.3rem 0 1rem}' +
      '.cp-opt{display:flex;align-items:center;gap:.9rem;width:100%;text-align:left;margin-top:.6rem;padding:.95rem 1rem;border-radius:16px;border:1.5px solid var(--border2,rgba(255,255,255,.16));background:rgba(255,255,255,.04);color:inherit;cursor:pointer;font:inherit}' +
      '.cp-opt:hover{border-color:var(--accent,#c8f060)}.cp-auto{border-color:var(--accent,#c8f060);background:rgba(200,240,96,.08)}.cp-i{font-size:30px}.cp-opt b{display:block;font-size:16px}.cp-opt small{display:block;font-size:12px;opacity:.7;margin-top:2px}' +
      '#ca-blind{position:fixed;inset:0;z-index:8000;display:none;align-items:center;justify-content:center;padding:16px;background:radial-gradient(ellipse at 50% 30%,#1b1b26,#0a0a10 70%);color:var(--text,#f0efe8);font-family:system-ui,sans-serif;text-align:center}#ca-blind.show{display:flex}' +
      '.cb-box{width:min(520px,100%)}.cb-i{font-size:64px}.cb-t{font-size:26px;font-weight:900;margin:.3rem 0 1rem}.cb-s{font-size:17px;font-weight:700;min-height:3.2em;line-height:1.4;opacity:.92}' +
      '#ca-blind-b{margin:.8rem 0}.cb-act{border:0;border-radius:99px;padding:.8rem 1.6rem;font:800 16px system-ui,sans-serif;background:var(--gold,#f5c842);color:#241a00;cursor:pointer}' +
      '.cb-man{margin-top:1.4rem;border:1.5px solid var(--border2,rgba(255,255,255,.2));background:transparent;color:inherit;border-radius:99px;padding:.6rem 1.2rem;font:700 13px system-ui,sans-serif;cursor:pointer;opacity:.75}' +
      '#ca-hud{position:fixed;left:50%;transform:translateX(-50%);bottom:18px;z-index:9000;display:none;align-items:center;gap:.7rem;max-width:calc(100vw - 24px);padding:.7rem 1rem;border-radius:99px;background:rgba(15,15,19,.94);border:1.5px solid var(--accent,#c8f060);color:var(--text,#f0efe8);font:700 14px system-ui,sans-serif;box-shadow:0 8px 28px rgba(0,0,0,.6)}' +
      '#ca-hud.show{display:flex}#ca-hud button{border:0;border-radius:99px;padding:.55rem 1.1rem;font:800 14px system-ui,sans-serif;cursor:pointer;background:var(--gold,#f5c842);color:#241a00}' +
      '#ca-debate{position:fixed;inset:0;z-index:9500;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.78);padding:1rem}#ca-debate.show{display:flex}' +
      '#ca-debate .cd-box{width:min(520px,100%);background:var(--surface2,#1a1a22);border:1.5px solid var(--gold,#f5c842);border-radius:22px;padding:1.4rem;text-align:center;color:var(--text,#f0efe8);font-family:system-ui,sans-serif}' +
      '#ca-debate .cd-k{font-size:11px;font-weight:900;letter-spacing:.2em;text-transform:uppercase;color:var(--gold,#f5c842)}' +
      '#ca-debate .cd-t{font-size:1.5rem;font-weight:900;margin:.4rem 0 .9rem}' +
      '#ca-debate .cd-row{background:rgba(255,255,255,.06);border-radius:12px;padding:.6rem .8rem;margin:.4rem 0;font-size:14px;text-align:left}#ca-debate .cd-row b{display:block;font-size:10px;letter-spacing:.14em;text-transform:uppercase;opacity:.6;margin-bottom:2px}' +
      '#ca-debate .cd-btns{display:flex;gap:.6rem;margin-top:1rem}#ca-debate .cd-btns button{flex:1;padding:.9rem;border-radius:14px;border:0;font:900 15px system-ui,sans-serif;cursor:pointer}' +
      '#ca-debate .cd-yes{background:var(--accent,#c8f060);color:#10140a}#ca-debate .cd-no{background:#ff5f5f;color:#2a0505}#ca-debate .cd-x{background:none!important;color:inherit;opacity:.6;margin-top:.4rem;width:100%;font:600 12px system-ui,sans-serif!important}';
    document.head.appendChild(s);
  }
  // Interruptor para el panel del conductor. `host` = elemento donde se inserta.
  function mountSwitch(host, game, opts) {
    css(); opts = opts || {};
    if (!host) return null;
    var el = document.createElement('div'); el.setAttribute('data-game', game);
    function paint() { el.className = 'ca-switch' + (isOn(game) ? ' on' : ''); }
    el.innerHTML = '<div class="ca-t">🤖 Conductor automático<small>' + (opts.hint || 'Los celulares responden y el juego corrige y avanza solo. Podés jugar vos también.') + '</small></div><div class="ca-knob"></div>';
    el.onclick = function () { var v = !isOn(game); setOn(game, v); paint(); if (opts.onChange) opts.onChange(v); };
    paint(); host.appendChild(el); return el;
  }
  // ── Elección al entrar al modo conductor: manual (vos) o automático ────────
  var pickedNow = {};
  function picked(game) { return !!pickedNow[game]; }
  function refresh(game) {
    var on = isOn(game);
    [].forEach.call(document.querySelectorAll('.ca-switch[data-game="' + game + '"]'), function (e) { e.classList.toggle('on', on); });
  }
  function pickMode(game, o, cb) {
    css(); o = o || {};
    try { if (o.remember && sessionStorage.getItem('ca_picked_' + game) === '1') { pickedNow[game] = 1; cb(isOn(game)); return; } } catch (e) {}
    var m = document.getElementById('ca-pick');
    if (!m) { m = document.createElement('div'); m.id = 'ca-pick'; document.body.appendChild(m); }
    m.innerHTML = '<div class="cp-box"><div class="cp-k">Modo conductor</div><div class="cp-t">¿Cómo querés conducir?</div>' +
      '<button class="cp-opt cp-man" data-v="0"><span class="cp-i">🎤</span><span><b>Conductor manual</b><small>Vos manejás la partida, como siempre.</small></span></button>' +
      '<button class="cp-opt cp-auto" data-v="1"><span class="cp-i">🤖</span><span><b>Conductor automático</b><small>La app lleva la partida sola y vos podés jugar desde tu celular.</small></span></button></div>';
    m.classList.add('show');
    [].forEach.call(m.querySelectorAll('.cp-opt'), function (b) {
      b.onclick = function () {
        var v = b.getAttribute('data-v') === '1';
        setOn(game, v); pickedNow[game] = 1;
        try { if (o.remember) sessionStorage.setItem('ca_picked_' + game, '1'); } catch (e) {}
        m.classList.remove('show'); refresh(game); cb(v);
      };
    });
  }
  // Pedido de debate desde un celular (botón ⚖️ del buzzer): abre el modal en el conductor.
  function onDebate(aref, fn) {
    var first = true;
    aref.child('debate').on('value', function (sn) {
      if (first) { first = false; return; }
      var v = sn.val(); if (!v) return;
      var msg = null; try { msg = fn(v); } catch (e) { msg = 'No se pudo abrir el debate'; }
      aref.child('debateAck').set({ ts: Date.now(), req: v.ts || 0, msg: msg || 'Debate abierto en la pantalla del conductor' });
    });
  }
  var hudEl = null, hudBtn = null;
  // Modo "a ciegas": con el conductor automático la pantalla del conductor no muestra cartas, respuestas
  // ni botones, así quien conduce también puede jugar sin ver nada. Solo estado, Debatir y "Pasar a manual".
  var blindEl = null, blindGame = null;
  function blind(game, v, onManual) {
    css();
    if (!v) { if (blindEl) blindEl.classList.remove('show'); blindGame = null; return; }
    blindGame = game;
    if (!blindEl) {
      blindEl = document.createElement('div'); blindEl.id = 'ca-blind';
      blindEl.innerHTML = '<div class="cb-box"><div class="cb-i">🤖</div><div class="cb-t">Conductor automático</div><div class="cb-s" id="ca-blind-t">Listo</div><div id="ca-blind-b"></div><button class="cb-man" id="ca-blind-man">Pasar a conductor manual</button></div>';
      document.body.appendChild(blindEl);
    }
    blindEl.querySelector('#ca-blind-man').onclick = function () { if (onManual) onManual(); };
    blindEl.classList.add('show');
    if (hudEl) hudEl.classList.remove('show');
  }
  function hud(text, btn) {
    css();
    if (blindEl && blindEl.classList.contains('show')) {
      var t = blindEl.querySelector('#ca-blind-t'), bb = blindEl.querySelector('#ca-blind-b'); bb.innerHTML = '';
      if (text == null) { t.textContent = 'Listo'; return; }
      t.textContent = text;
      if (btn) { var y = document.createElement('button'); y.textContent = btn.label; y.className = 'cb-act'; y.onclick = btn.onClick; bb.appendChild(y); }
      return;
    }
    if (!hudEl) { hudEl = document.createElement('div'); hudEl.id = 'ca-hud'; hudEl.innerHTML = '<span id="ca-hud-t"></span><span id="ca-hud-b"></span>'; document.body.appendChild(hudEl); }
    if (text == null) { hudEl.classList.remove('show'); return; }
    hudEl.querySelector('#ca-hud-t').textContent = text;
    var b = hudEl.querySelector('#ca-hud-b'); b.innerHTML = '';
    if (btn) { var x = document.createElement('button'); x.textContent = btn.label; x.onclick = btn.onClick; b.appendChild(x); }
    hudEl.classList.add('show');
  }
  // Debate: los dos equipos discuten y cualquiera toca el veredicto en esta pantalla.
  function debate(o) {
    css();
    var m = document.getElementById('ca-debate');
    if (!m) { m = document.createElement('div'); m.id = 'ca-debate'; document.body.appendChild(m); }
    function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    m.innerHTML = '<div class="cd-box"><div class="cd-k">⚖️ Debate</div><div class="cd-t">¿Vale la respuesta?</div>' +
      (o.given != null ? '<div class="cd-row"><b>' + esc(o.who || 'Respondió') + '</b>' + esc(o.given) + '</div>' : '') +
      (o.expected ? '<div class="cd-row"><b>' + esc(o.expectedLabel || 'Respuesta de la carta') + '</b>' + esc(o.expected) + '</div>' : '') +
      '<div style="font-size:12px;opacity:.7;margin-top:.6rem">Pónganse de acuerdo entre los dos equipos y toquen el veredicto.</div>' +
      (o.choices && o.choices.length
        ? '<div style="font-size:12px;opacity:.8;margin:.6rem 0 .3rem">Si vale, ¿a cuál de las respuestas del tablero corresponde?</div><div class="cd-ch" style="display:flex;flex-direction:column;gap:.35rem">' + o.choices.map(function (c, i) { return '<button class="cd-yes cd-pick" data-i="' + i + '" style="width:100%">✓ ' + esc(c) + '</button>'; }).join('') + '</div><div class="cd-btns" style="margin-top:.5rem"><button class="cd-no">✗ No vale</button></div>'
        : '<div class="cd-btns"><button class="cd-yes">✓ Vale</button><button class="cd-no">✗ No vale</button></div>') + '<button class="cd-x">Cerrar sin decidir</button></div>';
    function close() { m.classList.remove('show'); }
    [].forEach.call(m.querySelectorAll('.cd-yes'), function (bt) { bt.onclick = function () { close(); if (o.onYes) o.onYes(bt.getAttribute('data-i') == null ? null : Number(bt.getAttribute('data-i'))); }; });
    m.querySelector('.cd-no').onclick = function () { close(); if (o.onNo) o.onNo(); };
    m.querySelector('.cd-x').onclick = close;
    m.classList.add('show');
  }

  root.ConductorAuto = { norm: norm, sim: sim, judge: judge, turn: turn, isOn: isOn, setOn: setOn, autoRef: autoRef, mountSwitch: mountSwitch, setTag: setTag, pickMode: pickMode, blind: blind, picked: picked, refresh: refresh, onDebate: onDebate, hud: hud, debate: debate };
})(typeof window !== 'undefined' ? window : globalThis);
