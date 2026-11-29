// Modo individual (todos contra todos) para Guess y 100 Argentinos, con ranking individual aparte.
const fs = require('fs'), vm = require('vm'), assert = require('assert'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const mk = (extra = {}) => { const c = Object.assign({ console, Date, Math, JSON, setTimeout, clearTimeout, structuredClone }, extra); c.window = c; c.globalThis = c; return vm.createContext(c); };

// 1) buildGroup: 5 personas, cada una es su propio "equipo" (también con 2 parejas + 1 sola)
{
  const c = mk(); vm.runInContext(read('buzzer-rounds.js'), c); const BR = c.BuzzerRounds;
  const P = ['Ana', 'Beto', 'Cami', 'Dani', 'Eze'];
  const ind = BR.buildGroup(1, { players: P, teams: P.slice(), fullNames: {}, individual: true }, 'tok');
  assert.equal(ind.individual, true); assert.deepEqual(ind.teams, P); assert.equal(ind.players.length, 5);
  assert(ind.players.every(p => p.side === p.name && p.teamLabel === p.name));
  const arg = BR.buildGroup(1, { players: P, teams: P.slice(), fullNames: {}, individual: true }, 'tok', 'argentinos');
  assert.deepEqual(arg.players.map(p => p.side), ['a', 'b', 'c', 'd', 'e']);
  const teams = BR.buildGroup(1, { players: P, teams: ['Ana / Beto', 'Cami / Dani', 'Eze'], fullNames: {} }, 'tok');
  assert(!teams.individual); assert.equal(teams.players.length, 5);
}

// 2) Resultados individuales: ranking aparte, sin tocar el ranking de equipos
{
  const state = { f1: {}, f2: {}, impostor: { rounds: [] }, commonMode: 'individual' };
  const c = mk({ state, TEAMS: ['Ana / Beto', 'Cami / Dani', 'Eze'], PLAYERS: ['Ana', 'Beto', 'Cami', 'Dani', 'Eze'], RULES_CONFIG: {}, F2_FIXTURE: [[1, 0, 1, 0]], GAMES_F2: ['Guess Movie/Song', '100 Argentinos Dicen'], saveState() { }, renderFase2() { }, showToast() { }, document: { getElementById: () => null, body: { append() { } } } });
  vm.runInContext(read('puntos.js'), c); vm.runInContext(read('common-rounds.js'), c);
  assert.equal(c.commonMode(), 'individual'); assert(c.isIndividualRound('guess')); assert(!c.isIndividualRound('qld'));
  const g = { common: 'guess', status: 'auto', matchId: 'common-guess', resultado: { individual: true, ts: 5, byTeam: { Ana: 3, Beto: 1, Cami: 0, Dani: 0, Eze: 0 } } };
  assert.equal(c.applyCommonAutoRow(g), true);
  assert.equal(state.individualRounds.guess.byPlayer.Ana, 3); assert(!state.guessRound || !Object.keys(state.guessRound.byTeam || {}).length, 'no toca el ranking de equipos');
  const a = { common: 'argentinos', status: 'auto', matchId: 'common-argentinos', resultado: { individual: true, byGroup: { Ana: 0, Beto: 3, Cami: 1, Dani: 0, Eze: 0 } } };
  assert.equal(c.applyCommonAutoRow(a), true);
  assert(c.commonRoundDone('guess') && c.commonRoundDone('argentinos'));
  const rows = c.individualRankingRows();
  assert.deepEqual(rows.map(r => [r.name, r.total]), [['Ana', 3], ['Beto', 4], ['Cami', 1], ['Dani', 0], ['Eze', 0]].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])));
  assert.equal(rows[0].name, 'Beto'); assert(c.individualRankingHtml().includes('Ranking individual'));
  // un resultado por equipos NO entra como individual, y uno individual incompleto se rechaza
  assert.equal(c.applyCommonAutoRow({ common: 'guess', status: 'auto', matchId: 'x', resultado: { individual: true, byTeam: { Ana: 3 } } }), false);
  // en modo equipos todo sigue como antes
  state.commonMode = 'teams';
  assert(!c.isIndividualRound('guess'));
  assert.equal(c.applyCommonAutoRow({ common: 'guess', status: 'auto', matchId: 'y', resultado: { byTeam: { 'Ana / Beto': 3, 'Cami / Dani': 1, Eze: 0 } } }), true);
  assert.equal(state.guessRound.byTeam['Ana / Beto'], 3);
}


// 2b) Carga manual en modo individual (modal): lista personas y guarda en el ranking individual
{
  const els = {}, el = () => ({ classList: { add() { }, remove() { } }, setAttribute() { }, innerHTML: '', value: '' });
  const state = { f1: {}, f2: {}, impostor: { rounds: [] }, commonMode: 'individual' };
  const P = ['Ana', 'Beto', 'Cami'];
  const c = mk({ state, TEAMS: ['Ana / Beto', 'Cami'], PLAYERS: P, RULES_CONFIG: {}, F2_FIXTURE: [[1, 0, 1, 0]], GAMES_F2: ['Guess Movie/Song', '100 Argentinos Dicen'], saveState() { }, renderFase2() { }, showToast() { }, document: { getElementById: id => els[id] || (els[id] = el()), body: { append() { } }, createElement: () => el() } });
  vm.runInContext(read('puntos.js'), c); vm.runInContext(read('common-rounds.js'), c);
  c.openCommonResultModal('guess');
  const html = els['common-result-modal'].innerHTML;
  assert(html.includes('Resultado individual')); P.forEach(n => assert(html.includes('>' + n + '<'))); assert(!html.includes('Ana / Beto'));
  [3, 1, 0].forEach((v, i) => { els['common-points-' + i] = { value: String(v) }; });
  c.saveCommonResult();
  assert.deepEqual(JSON.parse(JSON.stringify(state.individualRounds.guess.byPlayer)), { Ana: 3, Beto: 1, Cami: 0 });
}

// 3) 100 Argentinos: individual NO junta personas en grupos de juego; por equipos sigue igual
{
  const html = read('100_Argentinos_Dicen.html');
  const logic = html.slice(html.indexOf('function gmAssign'), html.indexOf('function gmParseOrigs'));
  const run = m => {
    const c = mk({ MODE: 'conductor', gm: null, _bzOpen: false, _bzState: 'locked', _bzCountdownTimer: null, round: null, teamNames: {}, score: {}, showToast() { }, stopRoundTimer() { }, closeRound() { }, saveScore() { }, _saveTeamNames() { }, syncScoreUI() { }, renderBzToggle() { }, roundHostBanner() { }, gmApplyTeams() { }, localStorage: { getItem() { return null; }, setItem() { } } });
    c.attachRoundHost = (ref, apply) => { apply(m, true); return () => m; };
    vm.runInContext(logic, c); vm.runInContext(read('argentinos-rounds.js'), c); c.connectArgentinosRound({}); return c.gm;
  };
  const P = ['Ana', 'Beto', 'Cami', 'Dani', 'Eze'], mkM = ind => ({ id: 'm', active: true, group: true, individual: ind, teams: P, players: P.map(n => ({ name: n, side: n, teamLabel: n })) });
  const gi = run(mkM(true)); assert.equal(gi.teams.length, 5); assert.deepEqual(gi.teams.map(t => t.name), P); assert(gi.teams.every(t => t.size === 1));
  const gt = run(mkM(false)); assert.equal(gt.teams.length, 3, 'por equipos conserva la unión en 3 grupos');
}

// 4) Guess: el marcador de participantes usa las personas (no las parejas) cuando es individual
{
  const c = mk(); vm.runInContext(read('guess-teams.js'), c);
  c.GuessTeams.setRoster({ f2: { teams: ['Ana / Beto', 'Cami / Dani', 'Eze'] } });
  const d = { group: { individual: true, teams: ['Ana', 'Beto', 'Cami', 'Dani', 'Eze'], scores: {}, queue: [], turn: 0 } };
  const h = c.GuessTeams.html(d); assert.equal((h.match(/part-gteam/g) || []).length, 5);
  d.group.individual = false; assert.equal((c.GuessTeams.html(d).match(/part-gteam/g) || []).length, 3);
}
console.log('OK: modo individual — rondas con cada persona como equipo, 100 Argentinos sin unir grupos, resultados al ranking individual aparte, modo por equipos intacto.');
