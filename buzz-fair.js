/* Buzzer justo.
 *
 * Problema que resuelve: antes ganaba el celular cuyo toque llegaba primero a Firebase, así que
 * la señal pesaba más que los reflejos, y los toques de celulares con señal lenta se descartaban
 * como "muy temprano" porque su pantalla se abría tarde.
 *
 * Cómo funciona (todo automático, nadie elige nada):
 *  1. GO sincronizado: el "YA" es countdownStart + countdownMs, en hora del servidor. Cada celular
 *     abre su botón en ese instante sin esperar el mensaje "open" de Firebase.
 *  2. Cada toque mide su reacción contra ese GO: ms = nowServer() - goAt. Se escribe como un hijo
 *     propio (taps/<jugador>), sin transacción: no hay competencia ni reintentos entre celulares.
 *  3. Cuando el toque más viejo cumple WINDOW_MS en el servidor, cualquier celular o conductor
 *     conectado cierra la ventana con una transacción idempotente y ordena la cola por reacción.
 *  4. Anti-trampa: la reacción no puede ser mayor que (llegada - GO) ni menor que
 *     (llegada - GO - MAX_UPLINK_MS), así un celular no puede declarar un tiempo imposible.
 */
(function (root) {
  'use strict';
  const WINDOW_MS = 350;      // cuánto se espera, desde el primer toque, para juntar los que viajan más lento
  const MAX_UPLINK_MS = 300;  // ventaja máxima que se le tolera a un tiempo declarado
  const finite = Number.isFinite;
  const TS = () => root.firebase.database.ServerValue.TIMESTAMP;

  function goAt(d) { return d && finite(d.countdownStart) && finite(d.countdownMs) ? d.countdownStart + d.countdownMs : null; }
  function key(name) { return String(name).replace(/[.#$\/\[\]]/g, '_'); }
  function eligible(fx, name, team) { return !!(fx && Array.isArray(fx.players) && fx.players.some(p => p.name === name && p.side === team)); }
  function effective(t, go) {
    const lim = t.at - go, m = finite(t.ms) ? t.ms : lim;
    return Math.min(Math.max(m, lim - MAX_UPLINK_MS), lim);
  }

  // Toques válidos todavía no ubicados en la cola, ya ordenados por reacción (uno por equipo, el mejor).
  function pending(cur) {
    const go = goAt(cur); if (!cur || go == null || !cur.fixture) return [];
    const inQueue = new Set((Array.isArray(cur.queue) ? cur.queue : []).filter(Boolean).map(q => q.team));
    const best = new Map();
    Object.values(cur.taps || {}).forEach(t => {
      if (!t || t.goAt !== go || !finite(t.at)) return;
      if (!eligible(cur.fixture, t.name, t.team)) return;
      if (cur.blocked && cur.blocked === t.team) return;
      if (inQueue.has(t.team)) return;
      const e = effective(t, go), x = { name: t.name, team: t.team, ms: Math.round(e), at: t.at, e };
      const b = best.get(t.team);
      if (!b || e < b.e || (e === b.e && t.at < b.at)) best.set(t.team, x);
    });
    return [...best.values()].sort((a, b) => a.e - b.e || a.at - b.at || String(a.name).localeCompare(String(b.name)));
  }
  const dueAt = p => Math.min(...p.map(x => x.at)) + WINDOW_MS;

  // Función pura para transacción: cierra la ventana y ubica los toques en la cola.
  function settle(cur, now, stamp) {
    if (!cur || !cur.fixture || !cur.fixture.active) return;
    if (cur.state !== 'open' && cur.state !== 'countdown') return;
    const p = pending(cur); if (!p.length || now < dueAt(p)) return;
    const next = Object.assign({}, cur, { taps: null });
    if (cur.fixture.group) {
      next.queue = (Array.isArray(cur.queue) ? cur.queue.filter(Boolean) : []).concat(p.map(x => ({ name: x.name, team: x.team, ms: x.ms })));
      if (cur.fixture.game === 'qld') {   // ¿Quién lo dijo?: turnos de 30 s para cada equipo
        const turn = Number.isInteger(cur.turn) ? cur.turn : 0;
        if (!cur.winner && next.queue[turn]) { next.winner = next.queue[turn]; next.turnStartedAt = stamp; next.turnMs = (root.QldTurns && root.QldTurns.duration) || 30000; }
      }
      return next;
    }
    const w = p[0];   // cruce de dos equipos: un solo ganador
    next.state = 'won'; next.winner = { team: w.team, name: w.name, ms: w.ms, matchId: cur.fixture.id };
    return next;
  }

  // Envía un toque como hijo propio del nodo del buzzer (sin competir con nadie).
  function send(ref, tap) {
    return ref.child('taps').child(key(tap.name)).set({ name: tap.name, team: tap.team, ms: tap.ms, goAt: tap.goAt, at: TS() });
  }

  // Reloj del servidor para páginas que no tienen el suyo.
  function clockFor(ref) {
    let off = 0;
    try { ref.root.child('.info/serverTimeOffset').on('value', s => { off = Number(s.val() || 0); }); } catch (e) { }
    return () => Date.now() + off;
  }

  // Mira el nodo y, cuando corresponde, cierra la ventana. Lo usan celulares y conductores: el primero
  // que llega la cierra y el resto ve que ya está cerrada (la transacción es idempotente).
  const watchers = new Map();
  function unwatch(ref) { const w = watchers.get(ref.toString()); if (w) { clearTimeout(w.timer); ref.off('value', w.listener); watchers.delete(ref.toString()); } }
  function watch(ref, opts) {
    unwatch(ref);
    const now = (opts && opts.now) || clockFor(ref), w = { timer: null, tries: 0 };
    const run = () => {
      w.timer = null;
      ref.transaction(cur => settle(cur, now(), TS()), (err, committed) => {
        if (!err && !committed && w.last && pending(w.last).length && ++w.tries < 20) w.timer = setTimeout(run, 120);
      }, false);
    };
    w.listener = ref.on('value', snap => {
      const d = snap.val(); w.last = d; clearTimeout(w.timer); w.timer = null;
      if (!d || !d.fixture || !d.fixture.active || (d.state !== 'open' && d.state !== 'countdown')) return;
      const p = pending(d); if (!p.length) { w.tries = 0; return; }
      w.timer = setTimeout(run, Math.max(0, dueAt(p) - now()) + Math.random() * 120);
    });
    watchers.set(ref.toString(), w);
  }

  root.BuzzFair = { WINDOW_MS, MAX_UPLINK_MS, goAt, key, pending, settle, send, watch, unwatch };
})(typeof window === 'undefined' ? globalThis : window);
