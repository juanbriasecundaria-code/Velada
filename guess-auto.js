/* Guess Movies & Songs · conductor automático.
   Va DESPUÉS del script principal. Muestra la carta, abre el buzzer, el que buzzea contesta desde su celu,
   la app corrige sola (✓ punto / ✗ pasa al otro equipo), muestra la respuesta y pasa a la próxima carta.
   Sirve para 2 equipos (a/b) y para modo grupal. El conductor humano sigue funcionando igual. */
(function () {
  'use strict';
  if (typeof ConductorAuto === 'undefined') return;
  var G = 'movies', on = false, bound = false;
  var aref = null, buzz = {}, handled = {}, ph = null, timers = [], judged = null;

  function ready() { return ConductorAuto.picked(G) && typeof MODE !== 'undefined' && MODE === 'conductor' && typeof fbRef !== 'undefined' && fbRef && typeof fbDb !== 'undefined' && fbDb; }
  function later(fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  function accepted(c) {
    if (!c) return [];
    var t = String(c.title || ''), out = [t];
    var s = t.replace(/\s*[\(\[].*?[\)\]]\s*/g, ' ').trim(); if (s && s !== t) out.push(s);
    var col = t.split(/\s*[:\-–—]\s*/)[0]; if (col && col.length > 2 && col !== t) out.push(col);
    if (c.artist) out.push(String(c.artist));
    return out;
  }
  function hasBonus(c) { return !!(c && (c.type === 'movie' || c.type === 'song') && c.bonusQ && String(c.bonusQ).trim() && c.bonusOptions && c.bonusOptions.length); }
  function label(team) {
    if (GROUP) return String(team);
    return team === 'a' ? nameA : nameB;
  }
  function publishInfo() {
    if (!aref) return;
    var c = currentCard();
    if (!on || !c) { ConductorAuto.setTag(''); aref.child('info').set({ on: false }); return; }
    if (ph && ph.stage === 'bonus' && hasBonus(c)) {
      ConductorAuto.setTag((c.id != null ? c.id : cardIdx) + '-bonus');
      aref.child('info').set({ on: true, card: (c.id != null ? c.id : cardIdx) + '-bonus', options: c.bonusOptions.slice(), prompt: '🎯 Bonus: ' + c.bonusQ });
      return;
    }
    ConductorAuto.setTag(c.id != null ? c.id : cardIdx);
    aref.child('info').set({ on: true, card: c.id != null ? c.id : cardIdx, options: [], prompt: c.type === 'song' ? '¿Qué canción es?' : '¿Qué película es?' });
  }
  function status(text, withDebate) {
    if (!on) { ConductorAuto.hud(null); return; }
    ConductorAuto.hud('🤖 ' + text, (withDebate && judged) ? { label: '⚖️ Debatir', onClick: openDebate } : null);
  }
  function resetCard() {
    clearTimers();
    ph = { id: (currentCard() || {}).id, done: false, opened: false, stage: 'main' };
    judged = null; handled = {}; publishInfo();
  }
  function reveal() { if (!revealed) toggleReveal(); }

  function goNext() {
    if (!on) return;
    nextAfterReveal();
    if (order.length > 1) randomCard();   // las cartas salen al azar
    if (!order.length) { ConductorAuto.hud('🏁 Se jugaron todas las cartas'); return; }
    if (order.length > 1) randomCard();   // carta al azar entre las que quedan
    resetCard(); status('Próxima carta…');
    later(function () { if (on && !revealed) { toggleReveal(); ph.opened = true; status('Buzzer abierto · esperando'); armIdle(); } }, 2500);
  }
  function armIdle() {
    later(function () { if (on && ph && !ph.done && !ConductorAuto.turn(buzz) && phase === 'idle') finishNone('Nadie respondió'); }, 45000);
  }
  // Se termina la carta sin punto: se muestra la respuesta y se sigue.
  function finishNone(msg) {
    if (!ph || ph.done) return;
    ph.done = true; clearTimers(); stopTimer();
    var c = currentCard();
    phase = 'reveal'; activeBuzzer = null; fbLock(); syncPhaseUI(); sendState();
    status(msg + (hasBonus(c) ? ' · ahora la pregunta bonus' : ' · siguiente en 7 s'), true);
    advance();
  }
  function finishOk(msg) {
    if (!ph || ph.done) return;
    ph.done = true; clearTimers();
    status(msg + (hasBonus(currentCard()) ? ' · ahora la pregunta bonus' : ' · siguiente en 7 s'), true);
    advance();
  }
  // Después de la película/canción: si la carta tiene pregunta bonus, va la bonus; si no, a la próxima.
  function advance() {
    if (ph && ph.stage === 'main' && hasBonus(currentCard())) later(startBonus, 4500);
    else later(goNext, 7000);
  }
  function startBonus() {
    if (!on || !ph) return;
    var c = currentCard(); if (!hasBonus(c)) return goNext();
    clearTimers(); stopTimer();
    ph.stage = 'bonus'; ph.done = false; ph.opened = true; judged = null;
    phase = 'idle'; activeBuzzer = null;
    if (!bonusShown) toggleBonusShown();          // la pregunta aparece en la pantalla de participantes
    syncPhaseUI(); sendState();
    publishInfo();
    fbOpenBuzzer();
    status('🎯 Pregunta bonus · buzzer abierto');
    later(function () { if (on && ph && ph.stage === 'bonus' && !ph.done && !ConductorAuto.turn(buzz)) bonusNobody('Nadie respondió la bonus'); }, 45000);
  }
  function bonusDone(msg) {
    if (!ph || ph.done) return;
    ph.done = true; clearTimers();
    if (typeof _bonusAdvanceTimer !== 'undefined' && _bonusAdvanceTimer) { clearTimeout(_bonusAdvanceTimer); _bonusAdvanceTimer = null; }
    status(msg + ' · siguiente en 6 s', true);
    later(goNext, 6000);
  }
  function bonusNobody(msg) {
    var c = currentCard(); fbLock(); stopTimer(); phase = 'idle'; activeBuzzer = null;
    bonusAnswer(null);
    bonusDone(msg);
  }

  function wrong(name, team, text, maybe) {
    var both = !GROUP && _buzzBlocked && _buzzBlocked !== team;
    var lastInGroup = GROUP && (gTurn + 1 >= gQueue.length) && (gTeams.length - gQueue.length) <= 0;
    markWrong();
    var bonus = ph && ph.stage === 'bonus';
    if (both || lastInGroup) { status('✗ ' + label(team) + ' falló', true); later(function () { bonus ? bonusNobody('Nadie acertó la bonus') : finishNone('Nadie acertó'); }, 600); }
    else status('✗ ' + label(team) + (text ? ': «' + text + '»' : ' sin respuesta') + (maybe ? ' (casi)' : ''), true);
  }
  function onAnswer(a) {
    if (!on || !ready() || !a || handled[a.key]) return;
    var t = ConductorAuto.turn(buzz);
    if (!t || a.key !== t.key || !ph || ph.done) return;
    if (!(phase === 'playing_a' || phase === 'playing_b' || phase === 'playing_g')) return;
    handled[a.key] = 1;
    var c = currentCard();
    if (ph.stage === 'bonus' && hasBonus(c)) {
      var corr = String(c.bonusOptions[c.bonusCorrect] || '');
      var okb = ConductorAuto.norm(a.text) === ConductorAuto.norm(corr);
      judged = { name: a.name, team: a.team, text: a.text, exp: corr, ok: okb, awarded: false, bonus: true };
      if (okb) {
        stopTimer(); phase = 'idle'; activeBuzzer = null; judged.awarded = true;
        bonusAnswer(GROUP ? a.team : a.team);      // +1 y revela la correcta
        if (GROUP) { try { gPatch({ state: 'locked', queue: null, turn: null, verdict: { team: a.team, name: a.name, ok: true, pts: 1, ts: Date.now() } }); } catch (e) {} }
        else gmsSendVerdict(a.team, true, 1);
        bonusDone('✓ ' + label(a.team) + ' acertó la bonus');
      } else wrong(a.name, a.team, a.text, false);
      return;
    }
    var r = ConductorAuto.judge(a.text, accepted(c));
    judged = { name: a.name, team: a.team, text: a.text, exp: c ? c.title : '', ok: !!r.ok, awarded: false };
    if (r.ok) {
      markCorrect(); judged.awarded = true;
      finishOk('✓ ' + label(a.team) + ' acertó');
    } else wrong(a.name, a.team, a.text, r.maybe);
  }
  // Tiempo agotado en un turno sin respuesta
  function watchTurn() {
    var t = ConductorAuto.turn(buzz);
    if (!t || !ph || ph.done || ph.turnKey === t.key) return;
    ph.turnKey = t.key;
    status('Responde ' + label(t.team) + ' · ' + t.name);
    var key = t.key;
    later(function () {
      if (!on || !ph || ph.done || handled[key]) return;
      var cur = ConductorAuto.turn(buzz); if (!cur || cur.key !== key) return;
      handled[key] = 1; judged = null;
      wrong(t.name, t.team, '', false);
    }, (timerDefault + 8) * 1000);
  }
  function onBuzz(d) {
    buzz = d || {};
    if (!on || !ready()) return;
    var c = currentCard();
    if (!ph || ph.id !== (c || {}).id) resetCard();
    watchTurn();
  }

  // ── Debate ─────────────────────────────────────────────────────────────
  function bump(team, d) {
    if (GROUP) { gScores[team] = Math.max(0, (gScores[team] || 0) + d); gSave(); gRenderBoard(); }
    else { if (team === 'a') scoreA = Math.max(0, scoreA + d); else scoreB = Math.max(0, scoreB + d); saveScore(); syncScoreUI(); }
    sendState();
  }
  function openDebate() {
    if (!judged) return;
    var j = judged;
    ConductorAuto.debate({
      who: label(j.team) + ' respondió', given: j.text || '(sin respuesta)', expected: j.exp,
      onYes: function () {
        if (j.awarded) return;
        bump(j.team, 1); j.awarded = true; j.ok = true;
        try { gmsCelebrate(label(j.team), 1); } catch (e) {}
        clearTimers(); if (ph) ph.done = true; stopTimer();
        phase = 'reveal'; activeBuzzer = null; fbLock(); syncPhaseUI(); sendState();
        status('⚖️ El debate dio el punto a ' + label(j.team), true);
        if (j.bonus) { try { bonusAnswer(null); } catch (e) {} later(goNext, 6000); } else advance();
      },
      onNo: function () {
        if (!j.awarded) return;
        bump(j.team, -1); j.awarded = false; j.ok = false; showToast('Punto quitado');
      }
    });
  }

  // ── Encendido / apagado ────────────────────────────────────────────────
  function bind() {
    if (bound || !ready()) return;
    bound = true;
    aref = ConductorAuto.autoRef(fbDb, G);
    aref.child('answer').on('value', function (s) { var a = s.val(); if (a) onAnswer(a); });
    ConductorAuto.onDebate(aref, function () { if (!on) return 'El conductor automático está apagado'; if (!judged) return 'Todavía no hay una respuesta para debatir'; openDebate(); return '⚖️ Debate abierto en la pantalla del conductor'; });
    fbRef.on('value', function (s) { onBuzz(s.val() || {}); });
    if (on) start();
  }
  function start() {
    on = true; handled = {}; ConductorAuto.blind(G, true, function () { ConductorAuto.setOn(G, false); ConductorAuto.refresh(G); stop(); }); resetCard(); status('Automático · listo');
    if (!revealed && phase === 'idle') { if (order.length > 1) randomCard(); resetCard(); }
    if (!revealed && phase === 'idle') later(function () { if (on && !revealed) { toggleReveal(); ph.opened = true; status('Buzzer abierto · esperando'); armIdle(); } }, 1500);
    else watchTurn();
  }
  function stop() { on = false; clearTimers(); publishInfo(); ConductorAuto.blind(G, false); ConductorAuto.hud(null); }
  function mount() {
    var anchor = document.getElementById('act-idle');
    if (!anchor) return false;
    if (document.getElementById('ca-gms-switch')) return true;
    var host = document.createElement('div'); host.id = 'ca-gms-switch';
    anchor.parentElement.insertBefore(host, anchor);
    ConductorAuto.mountSwitch(host, G, { onChange: function (v) { if (v) { if (!bound) bind(); start(); } else stop(); } });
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
      if (m === 'conductor') setTimeout(function () { ConductorAuto.pickMode(G, { remember: false }, apply); }, 150);
      return r;
    };
  })();
  window.gmsAuto = {  start: start, stop: stop, onAnswer: onAnswer };
})();
