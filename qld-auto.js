/* ¿Quién lo dijo? · conductor automático.
   Va DESPUÉS de qld-timer.js. Usa el buzzer con cola de turnos que ya existe: abre el buzzer solo,
   el equipo con el turno responde desde el celu, se corrige solo (ok → punto, mal → pasa al siguiente
   equipo), revela la respuesta y pasa a la próxima carta. El conductor humano sigue funcionando igual. */
(function () {
  'use strict';
  if (typeof ConductorAuto === 'undefined') return;
  var G = 'quien', on = false, bound = false;
  var aref = null, buzz = {}, handled = {}, ph = null, timers = [], judged = null, held = '';

  function ready() { return ConductorAuto.picked(G) && typeof MODE !== 'undefined' && MODE === 'conductor' && typeof fbBuzzerRef !== 'undefined' && fbBuzzerRef && typeof fbDb !== 'undefined' && fbDb; }
  function later(fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  // Se acepta tanto el autor (quién lo dijo) como lo que dice (cómo termina la cita).
  function acceptedFor(c) {
    if (!c) return [];
    var a = [];
    [c.who, c.ending].forEach(function (x) { x = String(x || '').trim(); if (x && a.indexOf(x) < 0) a.push(x); });
    return a;
  }
  function expected(c) { return acceptedFor(c).join(' / '); }
  // Reproduce el clip/audio de la carta sola (el conductor automático no toca nada).
  function playCardMedia() {
    try {
      if (typeof condYtPlayer !== 'undefined' && condYtPlayer && condYtPlayer.playVideo) { condYtPlayer.playVideo(); return; }
      if (typeof condVideoEl !== 'undefined' && condVideoEl && condVideoEl.play) { var p = condVideoEl.play(); if (p && p.catch) p.catch(function () {}); }
    } catch (e) {}
  }
  function stopCardMedia() {
    try {
      if (typeof condYtPlayer !== 'undefined' && condYtPlayer && condYtPlayer.pauseVideo) condYtPlayer.pauseVideo();
      if (typeof condVideoEl !== 'undefined' && condVideoEl && condVideoEl.pause) condVideoEl.pause();
    } catch (e) {}
  }
  // Cuánto esperar antes de pasar a la próxima carta: si hay clip de revelación (sale a los 5 s), se deja terminar.
  function nextDelay(cb) {
    var c = currentCard(), full = c && Array.isArray(deck) ? deck.find(function (x) { return x && x.id === c.id; }) : null;
    var raw = full && full.revealType && full.revealType !== 'none' ? (full.revealUrl || full.revealData) : '';
    if (!raw) return cb(7000);
    var done = false, el = document.createElement(String(full.revealType).indexOf('video') === 0 ? 'video' : 'audio');
    function fin(sec) { if (done) return; done = true; cb(Math.min(5000 + (sec > 0 ? sec * 1000 : 20000) + 3000, 120000)); }
    el.preload = 'metadata';
    el.onloadedmetadata = function () { fin(el.duration); };
    el.onerror = function () { fin(0); };
    setTimeout(function () { fin(0); }, 3000);
    try { el.src = typeof qPlayable === 'function' ? qPlayable(raw) : raw; } catch (e) { fin(0); }
  }
  function teamOf(idx) { return (typeof teams !== 'undefined' ? teams : []).find(function (t) { return String(t.index) === String(idx); }); }
  function winReached() {
    return (typeof teams !== 'undefined' ? teams : []).find(function (t) { return (teamScores[t.index] || 0) >= WIN_TARGET; });
  }

  function publishInfo() {
    if (!aref) return;
    var c = currentCard();
    if (!on || !c) { ConductorAuto.setTag(''); aref.child('info').set({ on: false }); return; }
    ConductorAuto.setTag(c.id != null ? c.id : cardIdx);
    var opts = (c.optionsFor && typeof normOptions === 'function') ? normOptions(c).map(function (o) { return o.text; }).filter(Boolean) : [];
    aref.child('info').set({
      on: true, card: c.id != null ? c.id : cardIdx, options: opts,
      prompt: !c.who && c.ending ? '¿Cómo termina?' : (c.who && c.ending ? '¿Quién lo dijo? (o cómo termina)' : '¿Quién lo dijo?')
    });
  }
  function status(text, withDebate) {
    if (!on) { ConductorAuto.hud(null); return; }
    ConductorAuto.hud('🤖 ' + text, (withDebate && judged) ? { label: '⚖️ Debatir', onClick: openDebate } : null);
  }

  function resetCard() {
    clearTimers();
    ph = { idx: cardIdx, id: (currentCard() || {}).id, opened: false, done: false };
    judged = null; held = ''; handled = {};
    publishInfo();
  }
  function reveal() { if (!revealed) toggleReveal(); }
  function goNext() {
    if (!on) return;
    var w = winReached();
    if (w) { held = 'win'; ConductorAuto.hud('🏁 ' + w.label + ' llegó a ' + WIN_TARGET + ' · ', { label: 'Finalizar ronda', onClick: function () { finalizeRound(); } }); return; }
    var pend = deck.filter(function (c) { return !c.played; });
    if (!pend.length) { held = 'end'; ConductorAuto.hud('🏁 Se jugaron todas las cartas · ', { label: 'Finalizar ronda', onClick: function () { finalizeRound(); } }); return; }
    var c = currentCard(); if (c && !c.played) { c.played = true; saveDeckLocal(); fbPushDeck(); }
    randomCard();
    resetCard();
    later(playCardMedia, 800);
    later(openBuzzer, 2500);
    status('Próxima carta…');
  }
  function openBuzzer() {
    if (!on || !ph || ph.done || ph.opened) return;
    ph.opened = true; fbOpenBuzzer(); status('Buzzer abierto · esperando');
    // Si nadie toca en un rato, se revela y se sigue.
    later(function () { if (on && ph && !ph.done && !(ConductorAuto.turn(buzz))) finishCard('Nadie respondió'); }, 45000);
  }
  function finishCard(msg, keepVerdict) {
    if (!ph || ph.done) return;
    ph.done = true; clearTimers();
    if (!keepVerdict) fbLockBuzzer();            // si ya hay veredicto en el buzzer, no se pisa (el celu lo está mostrando)
    reveal();
    stopCardMedia();
    status(msg + ' · siguiente carta en unos segundos', true);
    nextDelay(function (ms) { if (on && ph && ph.done) later(goNext, ms); });
  }

  function onAnswer(a) {
    if (!on || !ready() || !a || handled[a.key]) return;
    var t = ConductorAuto.turn(buzz);
    if (!t || a.key !== t.key || ph && ph.done) return;
    handled[a.key] = 1;
    var c = currentCard(), exp = expected(c), r = ConductorAuto.judge(a.text, acceptedFor(c));
    judged = { name: a.name, team: a.team, text: a.text, exp: exp, ok: !!r.ok, maybe: !!r.maybe, awarded: false };
    var team = teamOf(a.team), nm = team ? team.label : a.name;
    if (r.ok) {
      assignAmount = 1; _winnerName = a.name; _winnerTeamIdx = Number(a.team);
      doAssign(Number(a.team));              // suma, avisa al celu (veredicto ✓) y cierra el turno
      judged.awarded = true;
      finishCard('✓ ' + nm + ' acertó', true);
    } else {
      qldMarkFail();                         // pasa al siguiente equipo de la cola, o cierra la pregunta
      status('✗ ' + nm + ': «' + a.text + '»' + (r.maybe ? ' (casi)' : ''), true);
    }
  }

  // Cualquier cambio en el buzzer: ¿se agotó la cola? ¿se abrió a mano?
  function onBuzz(d) {
    buzz = d || {};
    if (!on || !ready()) return;
    if (!ph || ph.idx !== cardIdx || ph.id !== (currentCard() || {}).id) { resetCard(); if (buzz.state === 'locked' || !buzz.state) { later(playCardMedia, 800); later(openBuzzer, 2500); } }
    var t = ConductorAuto.turn(buzz);
    if (t && ph && !ph.done) {
      ph.opened = true;
      var team = teamOf(t.team); status('Responde ' + (team ? team.label : t.name) + ' · ' + t.name);
    }
    if (buzz.exhausted && ph && !ph.done) finishCard('Ningún equipo acertó', true);
  }

  // ── Debate ─────────────────────────────────────────────────────────────
  function openDebate() {
    if (!judged) return;
    var j = judged;
    ConductorAuto.debate({
      who: (teamOf(j.team) ? teamOf(j.team).label : j.name) + ' respondió', given: j.text, expected: j.exp,
      onYes: function () {
        if (j.awarded) return;
        awardDirect(j);
      },
      onNo: function () {
        if (!j.awarded) return;
        var i = Number(j.team);
        teamScores[i] = Math.max(0, (teamScores[i] || 0) - 1); saveTeamScores(); renderScores(); fbPushLive();
        j.awarded = false; j.ok = false; toast('Punto quitado');
      }
    });
  }
  // Da el punto por debate aunque el turno ya haya pasado al otro equipo.
  function awardDirect(j) {
    var i = Number(j.team), t = teamOf(i); if (!t) return;
    clearTimers();
    teamScores[i] = (teamScores[i] || 0) + 1; teamScoresRecent[i] = Date.now();
    saveTeamScores(); renderScores(); fbPushLive();
    try { celebrateScore(t.label, 1); } catch (e) {}
    j.awarded = true; j.ok = true;
    var c = currentCard(); if (c && !c.played) { c.played = true; saveDeckLocal(); fbPushDeck(); }
    if (ph) ph.done = true;
    fbLockBuzzer(); reveal();
    if (typeof fbSendVerdict === 'function') later(function () { fbSendVerdict(j.name, true, 1); }, 400);
    status('⚖️ El debate dio el punto a ' + t.label + ' · siguiente carta en unos segundos', true);
    nextDelay(function (ms) { if (on) later(goNext, ms); });
  }

  // ── Encendido / apagado ────────────────────────────────────────────────
  function bind() {
    if (bound || !ready()) return;
    bound = true;
    aref = ConductorAuto.autoRef(fbDb, G);
    aref.child('answer').on('value', function (s) { var a = s.val(); if (a) onAnswer(a); });
    ConductorAuto.onDebate(aref, function () { if (!on) return 'El conductor automático está apagado'; if (!judged) return 'Todavía no hay una respuesta para debatir'; openDebate(); return '⚖️ Debate abierto en la pantalla del conductor'; });
    fbBuzzerRef.on('value', function (s) { onBuzz(s.val() || {}); });
    if (on) start();
  }
  function start() {
    on = true; handled = {}; ConductorAuto.blind(G, true, function () { ConductorAuto.setOn(G, false); ConductorAuto.refresh(G); stop(); }); resetCard(); later(playCardMedia, 1500); status('Automático · buscando equipos');
    if (buzz && ConductorAuto.turn(buzz)) { ph.opened = true; }
    else if (!buzz.state || buzz.state === 'locked') { if (!revealed && !(currentCard() || {}).played) { randomCard(); resetCard(); } later(openBuzzer, 1500); }
  }
  function stop() { on = false; clearTimers(); publishInfo(); ConductorAuto.blind(G, false); ConductorAuto.hud(null); }
  function mount() {
    var anchor = document.getElementById('buzzer-btn');
    if (!anchor || document.getElementById('ca-qld-switch')) return !!document.getElementById('ca-qld-switch');
    var host = document.createElement('div'); host.id = 'ca-qld-switch';
    anchor.parentElement.parentElement.insertBefore(host, anchor.parentElement);
    ConductorAuto.mountSwitch(host, G, {
      onChange: function (v) { if (v) { if (!bound) bind(); start(); } else stop(); }
    });
    return true;
  }
  setInterval(function () {
    if (!ready()) return;
    mount();
    if (!bound) { on = ConductorAuto.isOn(G); bind(); }
  }, 700);
  function apply(v) { if (v) { if (!bound) { on = true; bind(); } else start(); } else { if (bound) stop(); else on = false; } }
  (function hookMode() {
    if (typeof applyMode !== 'function') return;
    var orig = applyMode;
    applyMode = function (m) {
      var r = orig.apply(this, arguments);
      if (m === 'conductor') setTimeout(function () { ConductorAuto.pickMode(G, { remember: true }, apply); }, 150);
      return r;
    };
  })();
  window.qldAuto = { start: start, stop: stop, onAnswer: onAnswer };
})();
