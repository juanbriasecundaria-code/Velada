// Simula N celulares (+ un conductor) tocando el buzzer de ¿Quién lo dijo? con el código REAL de una carpeta
// (el original o el modificado). Firebase simulado: latencia por celular, caché local con overlay de escrituras
// propias pendientes, ServerValue.TIMESTAMP resuelto por el servidor, transacciones con reintento, timers virtuales.
const fs = require('fs'), vm = require('vm');

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function normal(r, mean, sd) { const u = Math.max(1e-9, r()), v = r(); return mean + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
const extract = (s, a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a)));
const SV = { '.sv': 'timestamp' };

function load(dir) {
  const read = f => fs.readFileSync(dir + '/' + f, 'utf8'), index = read('index.html');
  return {
    turns: read('qld-turns.js'),
    fair: fs.existsSync(dir + '/buzz-fair.js') ? read('buzz-fair.js') : null,
    apply: extract(index, 'function applyGroupBuzz(', '// ── BUZZER LISTENER'),
    dobuzz: extract(index, 'let _legacyBuzzPending=false;', '// ── SPLASH'),
  };
}

const resolve = (v, t) => { if (v && typeof v === 'object') { if (v['.sv'] === 'timestamp') return t; const o = Array.isArray(v) ? [] : {}; for (const k in v) o[k] = resolve(v[k], t); return o; } return v; };
function setPath(root, path, val) { if (!path.length) return val; root = root && typeof root === 'object' ? root : {}; const [h, ...t] = path; root[h] = setPath(root[h], t, val); return root; }

/**
 * players: [{name, up, down, jitter, react, err}]   (ms; err = error del reloj estimado vs servidor)
 * opts.mode: 'local' (la persona toca al ver abrirse SU pantalla) | 'anticipate' (toca siguiendo el 3-2-1)
 * opts.hostRtt: demora del conductor en escribir "open" después del GO
 * opts.noTapperWatch: los celulares no colaboran cerrando la ventana (prueba del respaldo del conductor)
 */
function runRound(code, players, opts = {}) {
  const { mode = 'local', seed = 1, hostRtt = 80 } = opts;
  const r = rng(seed);
  let T = 0, seq = 0; const evs = [];
  const at = (t, fn) => { const e = { t, seq: seq++, fn, dead: false }; evs.push(e); return e; };
  const names = players.map(p => p.name);
  const fixture = { id: 'pregunta', active: true, group: true, game: 'qld', teams: names.map((_, i) => String(i)), players: players.map((p, i) => ({ name: p.name, side: String(i) })) };
  const server = { data: null };
  const clients = [], lastDeliver = new Map();
  const jit = p => (r() - .5) * 2 * p.jitter;

  function makeClient(p, isHost) {
    const c = { p, isHost, cache: null, pending: [], listeners: [], earlyDrops: 0, sounds: 0, taps: [], armed: false, txAborts: 0 };
    const view = () => { let v = c.cache == null ? null : structuredClone(c.cache); c.pending.forEach(w => { v = setPath(v, w.path, resolve(w.value, T + p.err)); }); return v; };
    const fire = () => { const v = view(); c.listeners.slice().forEach(fn => fn({ val: () => structuredClone(v) })); };
    const mkRef = path => ({
      toString: () => 'sim://buzzer/' + path.join('/'),
      child: k => mkRef(path.concat(String(k))),
      on(type, fn) { c.listeners.push(fn); if (c.cache != null || c.pending.length) fn({ val: () => structuredClone(view()) }); return fn; },
      off(type, fn) { c.listeners = c.listeners.filter(f => f !== fn); },
      get root() { return { child: () => ({ on() { } }) }; },
      set(value) {
        const w = { path, value }; c.pending.push(w); fire();
        return new Promise(res => at(T + Math.max(1, p.up + jit(p)), () => {
          server.data = setPath(server.data, path, resolve(value, T)); broadcast(c, w);
          at(T + p.down, () => res());
        }));
      },
      transaction(fn, cb) {
        let tries = 0;
        const attempt = () => {
          const out = fn(view());
          if (out === undefined) { c.txAborts++; cb && cb(null, false, { val: () => view() }); return; }
          const expected = JSON.stringify(c.cache);
          at(T + Math.max(1, p.up + jit(p)), () => {
            if (JSON.stringify(server.data) === expected) {
              server.data = resolve(structuredClone(out), T); broadcast(c);
              at(T + p.down, () => cb && cb(null, true, { val: () => structuredClone(server.data) }));
            } else {
              const sd = structuredClone(server.data);
              at(T + p.down, () => { c.cache = sd; fire(); if (++tries > 25) cb && cb(new Error('max retries')); else attempt(); });
            }
          });
        };
        attempt();
      },
    });
    c.ref = mkRef([]); c.fire = fire; c.view = view; c.mkRef = mkRef;
    return c;
  }
  function broadcast(origin, w) {
    clients.forEach(c => {
      const p = c.p, snap = structuredClone(server.data);
      let t = T + Math.max(1, p.down + jit(p)); t = Math.max(t, (lastDeliver.get(p.name) || 0) + 0.001); lastDeliver.set(p.name, t);
      at(t, () => { c.cache = snap; if (w && c === origin) c.pending = c.pending.filter(x => x !== w); c.fire(); });
    });
  }

  const status = () => ({ textContent: '', className: '' });
  players.forEach(p => {
    const c = makeClient(p, false), st = status(), button = { classList: { add() { }, remove() { } } };
    const M = Object.create(Math); M.random = r;
    const ctx = {
      console, JSON, Math: M, Date: { now: () => T + p.err }, window: null, currentGame: 'quien', bzTeam: p.name, bzMyName: null,
      GAME_META: { quien: { individual: true } }, _bzPhase: 'waiting', _openedAt: null, _remoteBuzzConnected: true, _confirmedBuzzFixture: 'pregunta',
      _gTurnBuzzed: null, _resultShownFor: null, _earlyTaps: 0, navigator: {}, document: { getElementById: () => st },
      nowServer: () => T + p.err, hideResult() { }, hideBzCountdown() { }, showBzCountdown() { }, showEarlyWarning() { c.earlyDrops++; ctx._earlyTaps++; },
      sfxTin() { c.sounds++; }, checkSpeedRecord() { },
      setTimeout: (fn, ms) => at(T + Math.max(0, ms), fn), clearTimeout: e => { if (e) e.dead = true; },
      fbRef: c.ref, firebase: { database: { ServerValue: { TIMESTAMP: SV } } },
    };
    ctx.window = ctx; vm.createContext(ctx);
    vm.runInContext(code.turns, ctx); if (code.fair) vm.runInContext(code.fair, ctx);
    vm.runInContext(code.apply, ctx); vm.runInContext(code.dobuzz, ctx);
    c.ctx = ctx; c.st = st;
    c.ref.on('value', snap => ctx.applyGroupBuzz(snap.val() || {}, button, st));          // = bzListener de startBuzzListener
    if (code.fair && !opts.noTapperWatch) ctx.BuzzFair.watch(c.ref, { now: ctx.nowServer }); // = primera línea de startBuzzListener
    clients.push(c);
  });
  let host = null;
  if (code.fair) {   // conductor: respaldo que también cierra la ventana (qld-timer.js hace BuzzFair.watch)
    host = makeClient({ name: '__host__', up: 20, down: 20, jitter: 2, err: 0 }, true);
    const M = Object.create(Math); M.random = r;
    const ctx = { console, JSON, Math: M, Date: { now: () => T }, setTimeout: (fn, ms) => at(T + Math.max(0, ms), fn), clearTimeout: e => { if (e) e.dead = true; }, firebase: { database: { ServerValue: { TIMESTAMP: SV } } } };
    ctx.window = ctx; vm.createContext(ctx); vm.runInContext(code.turns, ctx); vm.runInContext(code.fair, ctx);
    ctx.BuzzFair.watch(host.ref, { now: () => T });
    clients.push(host);
  }

  // Conductor: abre el buzzer con cuenta regresiva de 3 s (countdownStart lo resuelve el servidor) y luego escribe "open".
  server.data = { fixture, state: 'countdown', queue: [], turn: 0, winner: null, turnStartedAt: null, turnMs: 30000, countdownStart: 0, countdownMs: 3000 };
  const GO = 3000;
  broadcast(null);
  at(GO + hostRtt, () => { if (server.data.state === 'countdown') { server.data.state = 'open'; broadcast(null); } });

  const tappers = clients.filter(c => !c.isHost);
  if (mode === 'anticipate') tappers.forEach(c => at(GO + c.p.react, () => { c.taps.push(T); c.ctx.doBuzz(); }));

  let guard = 0, winnerAt = null;
  while (evs.length && guard++ < 200000) {
    let bi = 0; for (let i = 1; i < evs.length; i++) if (evs[i].t < evs[bi].t || (evs[i].t === evs[bi].t && evs[i].seq < evs[bi].seq)) bi = i;
    const e = evs.splice(bi, 1)[0]; if (e.dead) continue; T = e.t; e.fn();
    if (winnerAt === null && server.data && server.data.winner) winnerAt = T;
    if (mode === 'local') tappers.forEach(c => { if (!c.armed && c.ctx._bzPhase === 'open') { c.armed = true; at(T + c.p.react, () => { c.taps.push(T); c.ctx.doBuzz(); }); } });
  }
  const q = ((server.data && server.data.queue) || []).filter(Boolean);
  return { queue: q.map(x => x.name), qms: q.map(x => x.ms), winner: server.data && server.data.winner ? server.data.winner.name : null, clients: tappers, server, T, winnerAt, GO };
}

module.exports = { runRound, load, rng, normal };
