/* Fixture — armado de cruces y rondas (fase 1 y fase 2), extraído de velada.html
   el 13-dic. Script clásico cargado en el mismo punto en que estaba el código,
   para conservar el orden de ejecución y los globales compartidos. */
function roundRobinPairs(n) {
  const sentinel = n % 2 === 0 ? null : n;
  const total = n % 2 === 0 ? n : n + 1;
  let arr = Array.from({length: total}, (_, i) => i);
  const totalRounds = total - 1;
  const half = total / 2;
  const rounds = [];
  for (let r = 0; r < totalRounds; r++) {
    const pairs = [];
    for (let i = 0; i < half; i++) pairs.push([arr[i], arr[total - 1 - i]]);
    rounds.push(pairs);
    const last = arr.pop();
    arr.splice(1, 0, last);
  }
  return { rounds, sentinel };
}

function kPermutations(arr, k) {
  const results = [];
  const used = new Array(arr.length).fill(false);
  const current = [];
  function go() {
    if (current.length === k) { results.push(current.slice()); return; }
    for (let i = 0; i < arr.length; i++) {
      if (used[i]) continue;
      used[i] = true;
      current.push(arr[i]);
      go();
      current.pop();
      used[i] = false;
    }
  }
  go();
  return results;
}

function shuffleArr(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function generateFairCoverageFixture(n, G, forb, timeBudgetMs) {
  forb = forb || [];
  const t0 = Date.now(), budget = timeBudgetMs || 700;
  const slackTotal = (n * G) % 2;
  const totalMatches = Math.ceil(n * G / 2);
  const mMax = Math.min(G, Math.floor(n / 2));
  if (n < 2 || G < 1 || mMax < 1) return null;
  const forbBad = (st, used) => forb.some(p => (p[0] === st && used.has(p[1])) || (p[1] === st && used.has(p[0])));
  let seedState = 12345;
  const rnd = () => { seedState = (seedState * 1664525 + 1013904223) >>> 0; return seedState / 4294967296; };
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };

  function attempt(R, relaxRivals, extra) {
    const totalM = Math.ceil((n * G + extra) / 2);
    const need = Array.from({ length: n }, () => new Set(Array.from({ length: G }, (_, i) => i)));
    const pc = {}, byeCount = new Array(n).fill(0), restedLast = new Set();
    const fixture = []; let done = 0, slack = slackTotal + extra;
    for (let r = 1; r <= R && done < totalM; r++) {
      let m = Math.min(mMax, totalM - done);
      let ok = false, matches = null, restSet = null;
      const m0 = m;
      for (let tries = 0; tries < 30 && !ok; tries++) {
        m = (tries >= 8 && m0 > 1 && rnd() < 0.5) ? m0 - 1 : m0;
        const restN = n - 2 * m;
        const idsDone = [], rest = [];
        for (let p = 0; p < n; p++) (need[p].size === 0 ? idsDone : rest).push(p);
        const ordered = shuffle(rest.slice()).sort((a, b) => (restedLast.has(a) - restedLast.has(b)) || (byeCount[a] - byeCount[b]));
        if (tries > 4) shuffle(ordered);
        let rs = idsDone.slice();
        for (let i = 0; rs.length < restN && i < ordered.length; i++) rs.push(ordered[i]);
        
        const play = [];
        for (let p = 0; p < n; p++) if (rs.indexOf(p) < 0) play.push(p);
        if (play.length % 2) { continue; }
        const used = new Set(), usedSt = new Set(), cur = []; let slackLeft = slack;
        let nodes = 0;
        const dfs = (left) => {
          if (!left.length) return true;
          if (++nodes > 4000) return false;
          let a = left[0], bestOpt = 1e9;
          for (const x of left) { const opt = left.filter(y => y !== x && [...need[x]].some(s => need[y].has(s) && !usedSt.has(s))).length; if (opt < bestOpt) { bestOpt = opt; a = x; } }
          const rest2 = left.filter(x => x !== a);
          const partners = shuffle(rest2.slice()).sort((x, y) => (pc[Math.min(a, x) + '_' + Math.max(a, x)] || 0) - (pc[Math.min(a, y) + '_' + Math.max(a, y)] || 0));
          for (const b of partners) {
            const key = Math.min(a, b) + '_' + Math.max(a, b);
            if (!relaxRivals && pc[key]) continue;
            const sts = shuffle([...need[a]].filter(s => need[b].has(s) && !usedSt.has(s) && !forbBad(s, usedSt)));
            for (const s of sts) {
              usedSt.add(s); cur.push([a, b, s]);
              if (dfs(rest2.filter(x => x !== b))) return true;
              cur.pop(); usedSt.delete(s);
            }
            if (slackLeft > 0) {
              const one = shuffle([...need[a]].filter(s => !need[b].has(s) && !usedSt.has(s) && !forbBad(s, usedSt)))
                .concat(shuffle([...need[b]].filter(s => !need[a].has(s) && !usedSt.has(s) && !forbBad(s, usedSt))));
              for (const s of one) {
                slackLeft--; usedSt.add(s); cur.push([a, b, s]);
                if (dfs(rest2.filter(x => x !== b))) return true;
                cur.pop(); usedSt.delete(s); slackLeft++;
              }
            }
          }
          return false;
        };
        if (dfs(play)) { ok = true; matches = cur.slice(); restSet = rs; slack = slackLeft; }
      }
      if (!ok) return null;
      matches.forEach(([a, b, s]) => {
        need[a].delete(s); need[b].delete(s);
        const k = Math.min(a, b) + '_' + Math.max(a, b); pc[k] = (pc[k] || 0) + 1;
        fixture.push([r, a, b, s]); done++;
      });
      restedLast.clear(); restSet.forEach(p => { byeCount[p]++; restedLast.add(p); });
    }
    if (need.some(s => s.size)) return null;
    return fixture;
  }

  const Rmin = Math.ceil(totalMatches / mMax);
  let best = null, bestScore = Infinity;
  const slices = [];
  for (let extra = 0; extra <= 6; extra += 2) for (let R = Rmin; R <= Rmin + 4; R++) slices.push([extra, R]);
  const perFirst = budget * 0.5, perRest = Math.max(15, (budget * 0.5) / (slices.length - 1));
  for (let si = 0; si < slices.length; si++) {
    const [extra, R] = slices[si];
    if (best && extra > 0) break;
    const tEnd = Date.now() + (si === 0 ? perFirst : perRest);
    for (let k = 0; k < 3000 && Date.now() < tEnd; k++) {
      const fx = attempt(R, k > 120, extra);
      if (!fx) continue;
      const sc = scoreFixture(fx, n) + extra * 4;
      if (sc < bestScore) { bestScore = sc; best = fx; }
      if (sc === 0) return { fixture: best, byes: computeGenericByes(best, n) };
    }
    if (best && si === 0 && bestScore <= 20) break;
    if (Date.now() - t0 > budget) break;
  }
  return best ? { fixture: best, byes: computeGenericByes(best, n) } : null;
}
function scoreFixture(fx, n) {
  const R = fx.reduce((m, x) => Math.max(m, x[0]), 0);
  const by = new Array(n).fill(0), consec = {}; let pen = 0;
  const prev = new Set();
  for (let r = 1; r <= R; r++) {
    const pl = new Set(); fx.filter(m => m[0] === r).forEach(m => { pl.add(m[1]); pl.add(m[2]); });
    const cur = new Set();
    for (let p = 0; p < n; p++) if (!pl.has(p)) { by[p]++; cur.add(p); if (prev.has(p)) pen += 3; }
    prev.clear(); cur.forEach(p => prev.add(p));
  }
  pen += (Math.max(...by) - Math.min(...by)) * 5;
  const seen = {}; fx.forEach(m => { const k = Math.min(m[1], m[2]) + '_' + Math.max(m[1], m[2]); if (seen[k]) pen += 1; seen[k] = 1; });
  return pen;
}


function generateCoverageFixture(n, numStations, forbiddenStationPairs, descansos) {
  const forced = descansos && Object.keys(descansos).length;
  if (!forced && n >= 2 && n <= 16 && numStations >= 1 && numStations <= 14 && n % 2 === 0) {
    try {
      const r = generateFairCoverageFixture(n, numStations, forbiddenStationPairs || [], 900);
      if (r && r.fixture && r.fixture.length) return r;
    } catch (e) { console.warn('Reparto justo falló, uso el generador anterior', e); }
  }
  return generateCoverageFixtureLegacy(n, numStations, forbiddenStationPairs, descansos);
}

function generateCoverageFixtureLegacy(n, numStations, forbiddenStationPairs, descansos) {
  if (n < 2) return { fixture: [], byes: {} };

  const G = numStations;
  const remaining = Array.from({ length: n }, () => new Set(Array.from({ length: G }, (_, i) => i)));
  const pairCount = {};
  const byeCount = new Array(n).fill(0);
  const stationGlobalUse = new Array(G).fill(0);
  const fixture = [];
  const MAX_ROUNDS = 400;

  const isDone = t => remaining[t].size === 0;
  const allDone = () => remaining.every(s => s.size === 0);

  function stationAllowed(st, usedStations, avoidConflicts) {
    if (usedStations.has(st)) return false;
    if (!avoidConflicts) return true;
    for (const u of usedStations) {
      if (forbiddenStationPairs.some(([p, q]) => (st === p && u === q) || (st === q && u === p))) return false;
    }
    return true;
  }

  function pickStation(a, b, usedStations, avoidConflicts) {
    let best = null, bestMutual = -1, bestUse = Infinity;
    for (const st of remaining[a]) {
      if (!stationAllowed(st, usedStations, avoidConflicts)) continue;
      const mutual = remaining[b].has(st) ? 1 : 0;
      const use = stationGlobalUse[st];
      if (mutual > bestMutual || (mutual === bestMutual && use < bestUse)) {
        bestMutual = mutual; best = st; bestUse = use;
      }
    }
    return best;
  }

  function pickStationForFiller(a, b, usedStations) {
    let best = null, bestUse = Infinity;
    for (const st of remaining[a]) if (stationAllowed(st, usedStations, true) && stationGlobalUse[st] < bestUse) { best = st; bestUse = stationGlobalUse[st]; }
    if (best !== null) return best;
    for (const st of remaining[b]) if (stationAllowed(st, usedStations, true) && stationGlobalUse[st] < bestUse) { best = st; bestUse = stationGlobalUse[st]; }
    if (best !== null) return best;
    for (let g = 0; g < G; g++) if (stationAllowed(g, usedStations, true) && stationGlobalUse[g] < bestUse) { best = g; bestUse = stationGlobalUse[g]; }
    return best;
  }

  let round = 0;
  while (!allDone() && round < MAX_ROUNDS) {
    round++;
    const usedStations = new Set();
    const played = new Set();
    if (descansos) for (const t of Object.keys(descansos)) if (round <= descansos[t]) played.add(Number(t));
    const roundMatches = [];

    const needy = [];
    for (let t = 0; t < n; t++) if (!isDone(t)) needy.push(t);
    needy.sort((a, b) => (remaining[b].size - remaining[a].size) || (byeCount[b] - byeCount[a]) || (a - b));

    for (const a of needy) {
      if (played.has(a)) continue;
      let bestB = -1, bestSt = -1, bestScore = -Infinity;
      for (const b of needy) {
        if (b === a || played.has(b)) continue;
        const st = pickStation(a, b, usedStations, true);
        if (st === null || !remaining[b].has(st)) continue;
        const key = a < b ? a + '_' + b : b + '_' + a;
        const score = -(pairCount[key] || 0);
        if (score > bestScore) { bestScore = score; bestB = b; bestSt = st; }
      }
      if (bestB !== -1) {
        played.add(a); played.add(bestB); usedStations.add(bestSt);
        remaining[a].delete(bestSt); remaining[bestB].delete(bestSt);
        stationGlobalUse[bestSt]++;
        const key = a < bestB ? a + '_' + bestB : bestB + '_' + a;
        pairCount[key] = (pairCount[key] || 0) + 1;
        roundMatches.push([a, bestB, bestSt]);
      }
    }

    for (const a of needy) {
      if (played.has(a)) continue;
      let bestB = -1, bestSt = -1, bestScore = -Infinity;
      for (let b = 0; b < n; b++) {
        if (b === a || played.has(b) || !isDone(b)) continue;
        const st = pickStation(a, b, usedStations, true);
        if (st === null) continue;
        const key = a < b ? a + '_' + b : b + '_' + a;
        const score = -(pairCount[key] || 0);
        if (score > bestScore) { bestScore = score; bestB = b; bestSt = st; }
      }
      if (bestB !== -1) {
        played.add(a); played.add(bestB); usedStations.add(bestSt);
        remaining[a].delete(bestSt);
        stationGlobalUse[bestSt]++;
        const key = a < bestB ? a + '_' + bestB : bestB + '_' + a;
        pairCount[key] = (pairCount[key] || 0) + 1;
        roundMatches.push([a, bestB, bestSt]);
      }
    }

    for (const a of needy) {
      if (played.has(a)) continue;
      let bestB = -1, bestSt = -1, bestScore = -Infinity;
      for (const b of needy) {
        if (b === a || played.has(b)) continue;
        const st = pickStation(a, b, usedStations, true);
        if (st === null) continue;
        const key = a < b ? a + '_' + b : b + '_' + a;
        const score = -(pairCount[key] || 0);
        if (score > bestScore) { bestScore = score; bestB = b; bestSt = st; }
      }
      if (bestB !== -1) {
        played.add(a); played.add(bestB); usedStations.add(bestSt);
        remaining[a].delete(bestSt); remaining[bestB].delete(bestSt);
        stationGlobalUse[bestSt]++;
        const key = a < bestB ? a + '_' + bestB : bestB + '_' + a;
        pairCount[key] = (pairCount[key] || 0) + 1;
        roundMatches.push([a, bestB, bestSt]);
      }
    }

    let idle = [];
    for (let t = 0; t < n; t++) if (!played.has(t)) idle.push(t);
    idle.sort((a, b) => byeCount[a] - byeCount[b]);
    while (idle.length >= 2) {
      const a = idle.shift(), b = idle.shift();
      const st = pickStationForFiller(a, b, usedStations);
      if (st === null) { idle.unshift(b); idle.unshift(a); break; }
      played.add(a); played.add(b); usedStations.add(st);
      remaining[a].delete(st); remaining[b].delete(st);
      stationGlobalUse[st]++;
      const key = a < b ? a + '_' + b : b + '_' + a;
      pairCount[key] = (pairCount[key] || 0) + 1;
      roundMatches.push([a, b, st]);
    }

    for (let t = 0; t < n; t++) if (!played.has(t)) byeCount[t]++;

    if (roundMatches.length === 0) break;
    roundMatches.forEach(([a, b, g]) => fixture.push([round, a, b, g]));
  }

  return { fixture, byes: computeGenericByes(fixture, n) };
}

function computeGenericByes(fixture, numEntities) {
  const totalRounds = fixture.reduce((m, x) => Math.max(m, x[0]), 0);
  const byes = {};
  for (let r = 1; r <= totalRounds; r++) {
    const playing = new Set();
    fixture.filter(m => m[0] === r).forEach(([, a, b]) => { playing.add(a); playing.add(b); });
    const resting = [];
    for (let t = 0; t < numEntities; t++) if (!playing.has(t)) resting.push(t);
    if (resting.length) byes[r] = resting;
  }
  return byes;
}

const DESCANSO_INICIAL_F1 = [];

function generateF1Fixture(n) {
  return { fixture: [], byes: {} };
}

function computeF2Byes(fixture, numTeams) {
  return computeGenericByes(fixture, numTeams);
}

const F2_TV_TOKENS = ['blockbuster', 'reflejo', 'deal', 'ahorcado', 'bingo', 'rockola', 'guess', 'erudito', 'mario', 'dijo', 'argentinos'];
function f2Cfg() { state.fixtureCfg = state.fixtureCfg || {}; state.fixtureCfg.tv = state.fixtureCfg.tv || {}; state.fixtureCfg.modes = state.fixtureCfg.modes || {}; return state.fixtureCfg; }
function f2TvExclusive() { return f2Cfg().tvExclusive !== false; }
function f2UsesTV(name) {
  const c = f2Cfg();
  if (Object.prototype.hasOwnProperty.call(c.tv, name)) return !!c.tv[name];
  const n = String(name || '').toLowerCase();
  return F2_TV_TOKENS.some(t => n.includes(t));
}
// 'comun' = todos los equipos juntos en una misma ronda; 'cruces' = duelos entre equipos (como los demás juegos)
function f2GameMode(name) {
  const m = f2Cfg().modes[name];
  return m === 'cruces' || m === 'comun' ? m : 'comun';
}
function f2PublishModes() {
  const o = {}; ['Guess Movie/Song', '100 Argentinos Dicen'].forEach(g => { o[g] = f2GameMode(g); });
  window.F2_GAME_MODES = o; try { RoundPlan.modes = o; } catch (e) {}
}
function f2StationIndices() {
  const argIdx = GAMES_F2.indexOf('100 Argentinos Dicen');
  const guessIdx = GAMES_F2.indexOf('Guess Movie/Song');
  return GAMES_F2.map((_, i) => i).filter(i => (i !== argIdx || f2GameMode('100 Argentinos Dicen') === 'cruces') && (i !== guessIdx || f2GameMode('Guess Movie/Song') === 'cruces') && GAMES_F2[i] !== 'Mario Party');
}

const F2_FORBIDDEN_GAME_PAIRS = [
  ['Beer Pong', 'Curling'],
];

function f2ForbiddenGamePairs() {
  const pairs = [];
  F2_FORBIDDEN_GAME_PAIRS.forEach(([nameA, nameB]) => {
    const gi = GAMES_F2.indexOf(nameA), gj = GAMES_F2.indexOf(nameB);
    if (gi >= 0 && gj >= 0 && gi !== gj) pairs.push([gi, gj]);
  });
  return pairs;
}

function f2ForbiddenStationPairs(stations) {
  return f2ForbiddenGamePairs()
    .map(([gi, gj]) => [stations.indexOf(gi), stations.indexOf(gj)])
    .filter(([si, sj]) => si >= 0 && sj >= 0);
}

function f2RespectsTV(fix) {
  if (!f2TvExclusive()) return true;
  const byRound = {};
  (fix || []).forEach(m => { if (f2UsesTV(GAMES_F2[m[3]]) && GAMES_F2[m[3]] !== 'Mario Party') { byRound[m[0]] = (byRound[m[0]] || new Set()).add(m[3]); } });
  return Object.keys(byRound).every(r => byRound[r].size <= 1);
}

function f2RespectsForbiddenPairs(fix) {
  const pairs = f2ForbiddenGamePairs();
  if (!pairs.length) return true;
  const byRound = {};
  (fix || []).forEach(m => { (byRound[m[0]] = byRound[m[0]] || new Set()).add(m[3]); });
  return Object.keys(byRound).every(r => pairs.every(([a, b]) => !(byRound[r].has(a) && byRound[r].has(b))));
}

function f2CoversStations(fix) {
  const used = new Set(fix.map(m => m[3]));
  return f2StationIndices().every(i => used.has(i));
}

function f2TeamsOk(fix, n) {
  if (!Array.isArray(fix) || n < 2 || !fix.length) return false;
  const seen = new Set();
  for (const m of fix) {
    if (!(m[1] >= 0 && m[1] < n && m[2] >= 0 && m[2] < n)) return false;
    seen.add(m[1]); seen.add(m[2]);
  }
  return seen.size === n;
}

function generateMarioPartyMatches(n, round) {
  const gi = GAMES_F2.indexOf('Mario Party');
  if (n < 2 || gi < 0) return [];
  const teams = shuffleArr(Array.from({length:n}, (_,i)=>i));
  const matches = [];
  for (let i=0;i+1<n;i+=2) matches.push([round,teams[i],teams[i+1],gi]);
  if (n%2) matches.push([round,teams[n-1],teams[Math.floor(Math.random()*(n-1))],gi]);
  return matches;
}

function marioPartyFixtureIsValid(fix,n) {
  const gi=GAMES_F2.indexOf('Mario Party');
  if(gi<0) return true;
  const matches=fix.filter(m=>m[3]===gi);
  if(matches.length!==Math.ceil(n/2) || new Set(matches.map(m=>m[0])).size!==1) return false;
  if(fix.some(m=>m[0]===matches[0][0] && m[3]!==gi)) return false;
  const counts=Array(n).fill(0);
  matches.forEach(m=>{counts[m[1]]++;counts[m[2]]++;});
  return counts.every(c=>c===1 || (n%2 && c===2)) && counts.filter(c=>c===2).length===n%2;
}


// Generador que respeta "una sola pantalla de TV por ronda" y reparte los descansos
function generateTVAwareFixture(n, stations, forbiddenPairs, budgetMs) {
  const S = stations.length;
  if (n < 2 || S < 1) return null;
  const tv = stations.map(g => f2UsesTV(GAMES_F2[g]));
  const forb = forbiddenPairs || [];
  const t0 = Date.now(), budget = budgetMs || 900;
  let best = null, bestSc = Infinity, seed = 987654321;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const pcKey = (a, b) => Math.min(a, b) + '_' + Math.max(a, b);

  function attempt() {
    const need = Array.from({ length: n }, () => new Set(Array.from({ length: S }, (_, i) => i)));
    const pc = {}, byes = new Array(n).fill(0), plays = new Array(n).fill(0);
    let rested = new Set();
    const fixture = [];
    let consec = 0;
    for (let r = 1; r <= 80; r++) {
      if (need.every(x => !x.size)) break;
      const used = new Set(), playing = new Set(), ms = [];
      let tvUsed = false;
      const prio = () => Array.from({ length: n }, (_, i) => i).filter(t => !playing.has(t))
        .sort((a, b) => ((rested.has(b) ? 1 : 0) - (rested.has(a) ? 1 : 0)) || (byes[a] - byes[b] === 0 ? (need[b].size - need[a].size) : byes[b] - byes[a]) || (rnd() - 0.5));
      const forbOk = st => !forb.some(p => (p[0] === st && used.has(p[1])) || (p[1] === st && used.has(p[0])));
      let guard = 0;
      while (guard++ < 12) {
        const order = prio();
        let made = false;
        for (const a of order) {
          if (playing.has(a)) continue;
          let choice = null, cScore = -Infinity;
          for (const b of order) {
            if (b === a || playing.has(b)) continue;
            for (const st of need[a]) {
              if (used.has(st) || !forbOk(st) || (tv[st] && tvUsed)) continue;
              const mutual = need[b].has(st);
              if (!mutual && need[b].size) continue;       // el rival ya la jugó: solo como relleno si no queda otra
              const sc = (mutual ? 10 : 0) - (pc[pcKey(a, b)] || 0) * 4 + (tv[st] ? 2 : 0) + (rested.has(b) ? 5 : 0) - byes[b] * 0.3 + rnd() * 2;
              if (sc > cScore) { cScore = sc; choice = [a, b, st]; }
            }
          }
          if (choice) { const [x, y, st] = choice; used.add(st); playing.add(x); playing.add(y); if (tv[st]) tvUsed = true; ms.push(choice); made = true; break; }
        }
        if (!made) break;
      }
      if (!ms.length) return null;
      ms.forEach(([a, b, st]) => { need[a].delete(st); need[b].delete(st); pc[pcKey(a, b)] = (pc[pcKey(a, b)] || 0) + 1; plays[a]++; plays[b]++; fixture.push([r, a, b, st]); });
      const nowRest = new Set(); for (let t = 0; t < n; t++) if (!playing.has(t)) { byes[t]++; nowRest.add(t); if (rested.has(t)) consec++; }
      rested = nowRest;
    }
    if (need.some(x => x.size)) return null;
    const rounds = fixture.reduce((m, x) => Math.max(m, x[0]), 0);
    let rep = 0; Object.keys(pc).forEach(k => { if (pc[k] > 2) rep += pc[k] - 2; });
    const sc = rounds * 3 + consec * 12 + (Math.max(...byes) - Math.min(...byes)) * 6 + rep;
    return { fixture, sc, consec };
  }
  for (let k = 0; k < 4000 && Date.now() - t0 < budget; k++) {
    const r = attempt();
    if (r && r.sc < bestSc) { best = r; bestSc = r.sc; }
  }
  return best ? { fixture: best.fixture, byes: computeGenericByes(best.fixture, n) } : null;
}

function generateF2Fixture(n) {
  if(n<2) return {fixture:[],byes:{}};
  const stations = f2StationIndices();
  const forbidden = f2ForbiddenStationPairs(stations);
  const tvCount = f2TvExclusive() ? stations.filter(g => f2UsesTV(GAMES_F2[g])).length : 0;
  let r = null;
  if (tvCount >= 2) { try { r = generateTVAwareFixture(n, stations, forbidden, 1200); } catch (e) { console.warn('Fixture con TV falló', e); } }
  if (!r) r = generateCoverageFixture(n, stations.length, forbidden);
  const fixture = r.fixture.map(m => [m[0], m[1], m[2], stations[m[3]], ...m.slice(4)]);
  const marioRound=fixture.reduce((mx,m)=>Math.max(mx,m[0]),0)+1;
  fixture.push(...generateMarioPartyMatches(n,marioRound));
  return {fixture,byes:computeF2Byes(fixture,n)};
}


function f2FixtureIsValid(fix, nTeams, nGames) {
  if (!Array.isArray(fix) || !fix.length || nTeams < 2) return false;
  const seen = new Set();
  for (const m of fix) {
    if (!Array.isArray(m) || m.length < 4) return false;
    const [, a, b, g] = m;
    if (!(a >= 0 && a < nTeams && b >= 0 && b < nTeams && a !== b && g >= 0 && g < nGames)) return false;
    seen.add(a); seen.add(b);
  }
  return seen.size === nTeams && f2CoversStations(fix) && marioPartyFixtureIsValid(fix,nTeams) && f2RespectsForbiddenPairs(fix) && f2RespectsTV(fix);
}

function ensureF2Fixture(force) {
  if (TEAMS.length < 2) return false;
  if (!force && f2FixtureIsValid(F2_FIXTURE, TEAMS.length, GAMES_F2.length)) return false;
  if (Object.keys(state.f2 || {}).length) {
    if (force) return false;
    return appendMissingF2Stations();
  }
  regenerateF2Fixture();
  state.f2FixtureSnapshot = { fixture: F2_FIXTURE.map(m => m.slice()), byes: Object.assign({}, F2_BYES) };
  state.teamsSnapshot = TEAMS.slice();
  try { saveState(); } catch (e) { console.warn('No se pudo guardar el fixture', e); }
  return true;
}

function appendMissingF2Stations() {
  const n = TEAMS.length;
  if (!f2TeamsOk(F2_FIXTURE, n)) return false;
  const used = new Set(F2_FIXTURE.map(m => m[3]));
  const missing = f2StationIndices().filter(i => !used.has(i));
  if (!missing.length) return false;
  const base = F2_FIXTURE.reduce((mx, m) => Math.max(mx, m[0]), 0);
  const r = generateCoverageFixture(n, missing.length, []);
  F2_FIXTURE = F2_FIXTURE.concat(r.fixture.map(m => [base + m[0], m[1], m[2], missing[m[3]]]));
  const shifted = {};
  Object.keys(r.byes || {}).forEach(k => { shifted[base + Number(k)] = r.byes[k]; });
  F2_BYES = Object.assign({}, F2_BYES, shifted);
  state.f2FixtureSnapshot = { fixture: F2_FIXTURE.map(m => m.slice()), byes: Object.assign({}, F2_BYES) };
  state.teamsSnapshot = TEAMS.slice();
  try { saveState(); } catch (e) { console.warn('No se pudo guardar el fixture', e); }
  return true;
}

function regenerateF1Fixture() {
  const { fixture, byes } = generateF1Fixture(PLAYERS.length);
  F1_FIXTURE = fixture;
  F1_BYES = computeF1Byes(F1_FIXTURE, PLAYERS.length);
}

function regenerateF2Fixture() {
  const { fixture, byes } = generateF2Fixture(TEAMS.length);
  F2_FIXTURE = fixture;
  F2_BYES = byes;
}
