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
  function expected(c) {
    if (!c) return '';
    return String((c.optionsFor === 'ending' ? c.ending : (c.who || c.ending)) || '');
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
      prompt: c.optionsFor === 'ending' || (!c.who && c.ending) ? '¿Cómo termina?' : '¿Quién lo dijo?'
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
    status(msg + ' · siguiente en 7 s', true);
    later(goNext, 7000);
  }

  function onAnswer(a) {
    if (!on || !ready() || !a || handled[a.key]) return;
    var t = ConductorAuto.turn(buzz);
    if (!t || a.key !== t.key || ph && ph.done) return;
    handled[a.key] = 1;
    var c = currentCard(), exp = expected(c), r = ConductorAuto.judge(a.text, [exp]);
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
    if (!ph || ph.idx !== cardIdx || ph.id !== (currentCard() || {}).id) { resetCard(); if (buzz.state === 'locked' || !buzz.state) later(openBuzzer, 2500); }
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
    status('⚖️ El debate dio el punto a ' + t.label + ' · siguiente en 7 s', true);
    later(goNext, 7000);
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
    on = true; handled = {}; ConductorAuto.blind(G, true, function () { ConductorAuto.setOn(G, false); ConductorAuto.refresh(G); stop(); }); resetCard(); status('Automático · buscando equipos');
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
