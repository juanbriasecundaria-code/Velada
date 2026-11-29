// Buzzer justo: usa el código real (index.html, qld-turns.js, buzz-fair.js) sobre un Firebase simulado con latencias.
const assert = require('assert'), path = require('path');
const { runRound, load, rng, normal } = require('./sim-buzzer.cjs');
const NEW = load(path.join(__dirname, '..'));
const P = (name, up, down, react, jitter = 4, err = 0) => ({ name, up, down, react, jitter, err });

// 1) Gana el de mejores reflejos aunque tenga la peor señal
let res = runRound(NEW, [P('Rapido', 130, 130, 200), P('Medio', 15, 15, 260), P('Lento', 15, 15, 320)], { seed: 3 });
assert.deepEqual(res.queue, ['Rapido', 'Medio', 'Lento']); assert.equal(res.winner, 'Rapido');

// 2) Seis toques simultáneos: un solo ganador y nadie queda afuera
res = runRound(NEW, ['A', 'B', 'C', 'D', 'E', 'F'].map(n => P(n, 30, 30, 250, 0)), { seed: 5 });
assert.equal(res.queue.length, 6); assert.equal(new Set(res.queue).size, 6); assert(res.winner);

// 3) Quien anticipa el YA con mala señal no pierde el toque como "muy temprano"
res = runRound(NEW, [P('Ana', 15, 15, 100), P('Cami', 120, 120, 100), P('Dani', 250, 250, 100)], { mode: 'anticipate', seed: 11 });
assert.equal(res.queue.length, 3); res.clients.forEach(c => assert.equal(c.earlyDrops, 0));

// 4) Un toque ANTES del YA sí se rechaza como muy temprano
res = runRound(NEW, [P('Ana', 15, 15, -300), P('Beto', 15, 15, 150)], { mode: 'anticipate', seed: 2 });
assert.equal(res.clients[0].earlyDrops, 1); assert.deepEqual(res.queue, ['Beto']);

// 5) Si los celulares no cierran la ventana, el conductor lo hace
res = runRound(NEW, [P('Ana', 15, 15, 300), P('Beto', 40, 40, 250), P('Cami', 80, 80, 320)], { seed: 5, noTapperWatch: true });
assert.deepEqual(res.queue, ['Beto', 'Ana', 'Cami']); assert.equal(res.winner, 'Beto');

// 6) Reparto parejo: 8 celulares con igual reflejo y señales de 10 a 220 ms
const net = [10, 15, 25, 35, 60, 90, 140, 220], r = rng(2026), wins = Array(8).fill(0); let fastest = 0, R = 160;
for (let k = 0; k < R; k++) {
  const react = net.map(() => normal(r, 280, 45));
  const out = runRound(NEW, net.map((n, i) => P('C' + i, n, n, react[i], Math.min(n * .3, 30), normal(r, 0, 20))), { seed: 50 + k });
  wins[+out.winner.slice(1)]++; if (out.winner === 'C' + react.indexOf(Math.min(...react))) fastest++;
}
assert(Math.max(...wins) / R < 0.25, 'ningún celular debería dominar: ' + wins);
assert(Math.min(...wins) / R > 0.04, 'ningún celular debería quedar sin ganar: ' + wins);
assert(fastest / R > 0.85, 'gana el más rápido casi siempre: ' + fastest / R);

// 7) Funciones puras: toque de ronda vieja, jugador ajeno y tiempo inflado/trucho
const fixture = { id: 'q', active: true, group: true, game: 'qld', teams: ['0', '1'], players: [{ name: 'A', side: '0' }, { name: 'B', side: '1' }] };
const base = { fixture, state: 'open', queue: [], turn: 0, winner: null, countdownStart: 1000, countdownMs: 3000 };
const BF = (() => { const c = { firebase: { database: { ServerValue: { TIMESTAMP: 0 } } } }; require('vm').createContext(c); require('vm').runInContext(NEW.fair, c); return c.BuzzFair; })();
const go = 4000;
let cur = { ...base, taps: { A: { name: 'A', team: '0', ms: 100, goAt: 999, at: go + 120 }, X: { name: 'X', team: '0', ms: 10, goAt: go, at: go + 50 }, B: { name: 'B', team: '1', ms: 0, goAt: go, at: go + 900 } } };
let out = BF.settle(cur, go + 5000, 7); assert.equal(out.winner.name, 'B'); assert.equal(out.queue.length, 1);
assert(out.queue[0].ms >= 900 - BF.MAX_UPLINK_MS, 'tiempo trucho acotado');   // B declaró 0 ms pero llegó a +900
assert.equal(BF.settle(cur, go + 100, 7), undefined, 'no cierra antes de la ventana');
console.log('OK: buzzer justo — gana el de mejor reflejo, simultáneos, anticipación sin falsos rechazos, respaldo del conductor, reparto parejo (más rápido gana ' + Math.round(100 * fastest / R) + '%), rondas viejas/ajenos/trucho.');
