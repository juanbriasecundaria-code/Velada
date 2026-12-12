/* 100 Argentinos Dicen · conductor automático.
   Va DESPUÉS del script principal. Lleva toda la ronda solo: elige la pregunta al azar, abre el buzzer,
   el equipo que responde escribe desde su celu, la app lo compara con el tablero (acierto → revela,
   error/tiempo → strike), maneja duelo, juego y robo, termina la ronda y pasa a la próxima pregunta.
   El conductor humano sigue funcionando igual. */
(function () {
  'use strict';
  if (typeof ConductorAuto === 'undefined') return;
  var G = 'argentinos', on = false, bound = false;
  var aref = null, seq = 0, sig = '', handled = {}, timers = [], tickT = null, judged = null;
  var ph = { roundQ: null, overAt: 0, startAt: 0, foKey: '', opened: 0, foT: 0 };

  function ready() { return ConductorAuto.picked(G) && typeof MODE !== 'undefined' && MODE === 'conductor' && typeof fbRef !== 'undefined' && fbRef && typeof fbDb !== 'undefined' && fbDb; }
  function later(fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  function status(text, btn) { if (!on) { ConductorAuto.hud(null); return; } ConductorAuto.hud('🤖 ' + text, btn || null); }

  // ¿Quién tiene que responder ahora?
  function turnTeam() {
    if (!round) return null;
    var p = round.phase;
    if (p === 'faceoff' || p === 'faceoff2') return round.responder || null;
    if (p === 'play') return round.controlTeam;
    if (p === 'steal') return other(round.controlTeam);
    return null;
  }
  function publish(team) {
    if (!aref) return;
    if (!on || !round || !team) { aref.child('info').set({ on: on, mode: 'turns', team: null, seq: seq }); return; }
    aref.child('info').set({ on: true, mode: 'turns', team: String(team), seq: seq, prompt: round.q, phase: round.phase });
  }

  function unrevealed() { var r = []; round.a.forEach(function (x, i) { if (!round.revealed[i]) r.push(i); }); return r; }
  // Mejor coincidencia entre las respuestas del tablero
  function match(text, idxs) {
    var best = { i: -1, score: 0, ok: false, maybe: false };
    idxs.forEach(function (i) {
      var r = ConductorAuto.judge(text, [round.a[i].t]);
      if (r.score > best.score) best = { i: i, score: r.score, ok: r.ok, maybe: r.maybe };
    });
    return best;
  }

  function onAnswer(a) {
    if (!on || !ready() || !a || !round || handled[a.key]) return;
    if (a.key !== 'T' + seq) return;
    var team = turnTeam(); if (!team || String(a.team) !== String(team)) return;
    handled[a.key] = 1;
    var phaseAt = round.phase, strikesAt = round.strikes, foIdxAt = round.foIdx;
    var open = unrevealed(), m = match(a.text, open);
    var already = match(a.text, round.a.map(function (x, i) { return i; }).filter(function (i) { return round.revealed[i]; }));
    judged = { team: String(team), text: a.text, best: m.i, ok: m.ok, strike: false, phaseAt: phaseAt, strikesAt: strikesAt, foIdxAt: foIdxAt, idxs: open };
    if (m.ok) {
      status('✓ ' + nameOf(team) + ': «' + a.text + '» → ' + round.a[m.i].t, { label: '⚖️ Debatir', onClick: openDebate });
      judged.hit = m.i;
      tapSlot(m.i);
    } else if (already.ok && !m.maybe) {
      // Repitió una respuesta que ya estaba en el tablero: no cuenta como strike, vuelve a intentar.
      showToast('Esa ya estaba · ' + nameOf(team) + ' sigue');
      status('↺ «' + a.text + '» ya estaba · repite ' + nameOf(team));
      seq++; sig = ''; handled = {};
    } else {
      judged.strike = true;
      status('✗ ' + nameOf(team) + ': «' + a.text + '»' + (m.maybe ? ' (casi)' : ''), { label: '⚖️ Debatir', onClick: openDebate });
      doStrike();
    }
  }

  // ── Debate: vale la respuesta, ¿a cuál del tablero? ────────────────────
  function openDebate() {
    if (!judged || !round) { showToast('Todavía no hay nada para debatir'); return; }
    var j = judged;
    if (!j.strike) {   // se aceptó: el debate solo puede quitarla
      ConductorAuto.debate({
        who: nameOf(j.team) + ' respondió', given: j.text, expected: j.best >= 0 ? round.a[j.best].t : '', expectedLabel: 'La app la tomó como',
        onYes: function () {}, onNo: function () { if (round && round.phase !== 'over' && round.lastReveal === j.hit) { undoReveal(); showToast('Respuesta quitada'); } else showToast('Ya no se puede quitar'); }
      });
      return;
    }
    var idxs = (j.idxs || []).filter(function (i) { return round.revealed[i] === false; });
    if (!idxs.length) { showToast('No quedan respuestas para asignar'); return; }
    idxs.sort(function (x, y) { return (x === j.best ? -1 : 0) - (y === j.best ? -1 : 0); });
    ConductorAuto.debate({
      who: nameOf(j.team) + ' respondió', given: j.text, expected: j.best >= 0 ? round.a[j.best].t : '', expectedLabel: 'Lo más parecido del tablero',
      choices: idxs.map(function (i) { return '#' + (i + 1) + ' · ' + round.a[i].t; }),
      onYes: function (k) {
        if (k == null || !round) return;
        var i = idxs[k]; if (i == null || round.revealed[i]) return;
        if (!undoStrikeFor(j)) { showToast('La ronda ya avanzó: sumala a mano'); return; }
        handled = {}; judged = null;
        tapSlot(i);
      }
    });
  }
  // Deshace el strike de esa respuesta si la ronda todavía está en el mismo punto.
  function undoStrikeFor(j) {
    if (!round || round.phase === 'over') return false;
    if (j.phaseAt === 'play' || j.phaseAt === 'steal') {
      if (round.phase === j.phaseAt && round.strikes > 0) { round.strikes--; }
      else if (j.phaseAt === 'play' && round.phase === 'steal' && round.strikes === 0) { round.strikes = 2; setPhase('play'); }
      else return false;
      renderStrikes(); syncUndoStrikeBtn(); startRoundTimer(); return true;
    }
    if (j.phaseAt === 'faceoff') {
      if (isDuel()) {
        if (round.phase !== 'faceoff2') return false;
        round.foRank[j.team] = undefined; round.responder = j.team;
      } else {
        if (round.phase !== 'faceoff' || round.foIdx !== j.foIdxAt + 1) return false;
        round.foIdx = j.foIdxAt; round.foRank[j.team] = undefined; round.responder = round.buzzOrder[round.foIdx] || j.team;
      }
      setPhase('faceoff'); return true;
    }
    return false;
  }

  // ── Máquina: se mira el estado cada medio segundo ─────────────────────
  function openOverlays() {
    try {
      var mo = document.getElementById('member-overlay'); if (mo && mo.classList.contains('open')) confirmMemberPicker();
      var po = document.getElementById('gm-pair-overlay'); if (po && po.classList.contains('open')) gmConfirmPair();
    } catch (e) { status('⚠️ No pude confirmar el cruce/integrantes: ' + e.message); }
  }
  function startNext() {
    if (!on || round) return;
    if (typeof winState !== 'undefined' && winState) return;
    var act = activeBank(); if (!act.length) { status('No hay preguntas activas en el banco'); return; }
    try { pickRandomQuestion(); } catch (e) { status('Error al elegir pregunta: ' + e.message); return; }   // al azar entre las que no se usaron
    later(openOverlays, 400);
    status('Nueva pregunta…');
  }
  function tick() {
    if (!on || !ready()) return;
    // Partido terminado
    if (typeof winState !== 'undefined' && winState) { status('🏆 ' + nameOf(winState.team) + ' ganó el partido'); return; }
    openOverlays();
    var now = Date.now();
    if (!round) {
      var qp = document.getElementById('qpick-overlay');
      if (qp && qp.classList.contains('open')) { startNext(); return; }   // si se abrió el selector a mano, elige él
      ph.roundQ = null;
      if (!ph.startAt) { ph.startAt = now + 3500; status('Próxima pregunta en unos segundos…'); }
      else if (now >= ph.startAt) { ph.startAt = 0; startNext(); }
      if (sig !== 'none') { sig = 'none'; seq++; handled = {}; publish(null); }
      return;
    }
    ph.startAt = 0;
    if (ph.roundQ !== round.q) { ph.roundQ = round.q; ph.overAt = 0; ph.foKey = ''; judged = null; }
    var p = round.phase;

    if (p === 'over') {
      if (!ph.overAt) {
        ph.overAt = now + 9000;
      }
      var msg = (document.getElementById('round-end-msg') || {}).textContent || 'Ronda terminada';
      status(msg + ' · siguiente en ' + Math.max(0, Math.ceil((ph.overAt - now) / 1000)) + ' s', judged ? { label: '⚖️ Debatir', onClick: openDebate } : null);
      if (sig !== 'over') { sig = 'over'; seq++; publish(null); }
      if (now >= ph.overAt && !(typeof winState !== 'undefined' && winState)) { ph.overAt = 0; closeRound(); }
      return;
    }
    if (p === 'choice') { chooseControl('jugar'); return; }

    if (p === 'faceoff') {
      var fk = round.q + '|' + JSON.stringify(round.members || {});
      if (ph.foKey !== fk) { ph.foKey = fk; ph.opened = 0; ph.foT = now; }
      if (!round.buzzWinner && (_bzState === 'locked') && now - ph.opened > 4000) { ph.opened = now; fbToggle(); }
      if (!round.buzzWinner && now - ph.foT > 60000) { status('Nadie buzzeó · se cambia la pregunta'); finishVoid(); return; }
    }

    var team = turnTeam();
    var s = p + '|' + team + '|' + round.strikes + '|' + round.revealed.filter(Boolean).length + '|' + round.foIdx + '|' + (round.responder || '');
    if (s !== sig) {
      sig = s; seq++; handled = {};
      publish(team);
      // Si el equipo no contesta a tiempo en el duelo, cuenta como error (en el tablero ya lo hace el timer de 40 s)
      var mine = seq;
      if (team && (p === 'faceoff' || p === 'faceoff2')) later(function () { if (on && round && seq === mine && !handled['T' + mine]) { handled['T' + mine] = 1; judged = null; showToast('⏱ Sin respuesta'); doStrike(); } }, 25000);
      if (!team) status('🔔 Buzzer abierto · esperando quién toca primero');
      else if (!judged || p !== 'over') status('Responde ' + nameOf(team) + (p === 'steal' ? ' · ¡robo!' : p === 'play' ? ' · ' + (3 - round.strikes) + ' strike(s) restantes' : ''), judged ? { label: '⚖️ Debatir', onClick: openDebate } : null);
    }
  }

  // ── Encendido / apagado ────────────────────────────────────────────────
  function bind() {
    if (bound || !ready()) return;
    bound = true;
    aref = ConductorAuto.autoRef(fbDb, G);
    aref.child('answer').on('value', function (s) { var a = s.val(); if (a) onAnswer(a); });
    ConductorAuto.onDebate(aref, function () { if (!on) return 'El conductor automático está apagado'; if (!judged) return 'Todavía no hay una respuesta para debatir'; openDebate(); return '⚖️ Debate abierto en la pantalla del conductor'; });
    if (on) start();
  }
  function start() {
    on = true; handled = {}; sig = ''; judged = null; ph.startAt = 0; ConductorAuto.blind(G, true, function () { ConductorAuto.setOn(G, false); ConductorAuto.refresh(G); stop(); });
    if (tickT) clearInterval(tickT);
    tickT = setInterval(tick, 500);
    status('Automático · listo');
  }
  function stop() {
    on = false; ConductorAuto.blind(G, false); clearTimers(); if (tickT) { clearInterval(tickT); tickT = null; }
    if (aref) aref.child('info').set({ on: false });
    ConductorAuto.hud(null);
  }
  function apply(v) { if (v) { if (!bound) { on = true; bind(); } else start(); } else { if (bound) stop(); else on = false; } }
  function mount() {
    var anchor = document.getElementById('start-round-btn');
    if (!anchor) return false;
    if (document.getElementById('ca-arg-switch')) return true;
    var host = document.createElement('div'); host.id = 'ca-arg-switch';
    anchor.parentElement.insertBefore(host, anchor);
    ConductorAuto.mountSwitch(host, G, {
      hint: 'Elige las preguntas, corrige las respuestas de los celulares y lleva el duelo, el juego y el robo solo.',
      onChange: function (v) { if (v) { if (!bound) bind(); start(); } else stop(); }
    });
    return true;
  }
  (function hookMode() {
    if (typeof applyMode !== 'function') return;
    var orig = applyMode;
    applyMode = function (m) {
      var r = orig.apply(this, arguments);
      if (m === 'conductor') setTimeout(function () { ConductorAuto.pickMode(G, { remember: true }, apply); }, 150);
      return r;
    };
  })();
  setInterval(function () {
    if (!ready()) return;
    mount();
    if (!bound) { on = ConductorAuto.isOn(G); bind(); }
  }, 700);
  window.argAuto = { start: start, stop: stop, onAnswer: onAnswer, tick: tick };
})();
