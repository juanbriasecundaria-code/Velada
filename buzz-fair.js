(function (root) {
  'use strict';
  const WINDOW_MS = 350;
  const MAX_UPLINK_MS = 300;
  const finite = Number.isFinite;
  const TS = () => root.firebase.database.ServerValue.TIMESTAMP;

  function goAt(d) { return d && finite(d.countdownStart) && finite(d.countdownMs) ? d.countdownStart + d.countdownMs : null; }
  function key(name) { return String(name).replace(/[.#$\/\[\]]/g, '_'); }
  function eligible(fx, name, team) { return !!(fx && Array.isArray(fx.players) && fx.players.some(p => p.name === name && p.side === team)); }
  function effective(t, go) {
    const lim = t.at - go, m = finite(t.ms) ? t.ms : lim;
    return Math.min(Math.max(m, lim - MAX_UPLINK_MS), lim);
  }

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

  function settle(cur, now, stamp) {
    if (!cur || !cur.fixture || !cur.fixture.active) return;
    if (cur.state !== 'open' && cur.state !== 'countdown') return;
    const p = pending(cur); if (!p.length || now < dueAt(p)) return;
    const next = Object.assign({}, cur, { taps: null });
    if (cur.fixture.group) {
      next.queue = (Array.isArray(cur.queue) ? cur.queue.filter(Boolean) : []).concat(p.map(x => ({ name: x.name, team: x.team, ms: x.ms })));
      if (cur.fixture.game === 'qld') {
        const turn = Number.isInteger(cur.turn) ? cur.turn : 0;
        if (!cur.winner && next.queue[turn]) { next.winner = next.queue[turn]; next.turnStartedAt = stamp; next.turnMs = (root.QldTurns && root.QldTurns.duration) || 25000; }
      }
      return next;
    }
    const w = p[0];
    next.state = 'won'; next.winner = { team: w.team, name: w.name, ms: w.ms, matchId: cur.fixture.id };
    return next;
  }

  function send(ref, tap) {
    return ref.child('taps').child(key(tap.name)).set({ name: tap.name, team: tap.team, ms: tap.ms, goAt: tap.goAt, at: TS() });
  }

  function clockFor(ref) {
    let off = 0;
    try { ref.root.child('.info/serverTimeOffset').on('value', s => { off = Number(s.val() || 0); }); } catch (e) { }
    return () => Date.now() + off;
  }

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
