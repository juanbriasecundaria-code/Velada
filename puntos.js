/* ============================================================
   puntos.js — ÚNICA cuenta de puntos de La Velada del Año.
   La usan velada.html (la tabla), tv.html (el Modo TV) y
   participante.html (los celulares). Si cambia una regla de puntaje,
   se cambia ACÁ y nada más.
   ============================================================ */
(function (root) {
  'use strict';

  root.InterfaceCopy = {
    clean: function(value){
      if(typeof value==='string')return value.replace(/\bfase[ ]+2\b(?:[ ]*[·—-][ ]*(?:Equipos|Grupal))?/gi,'Fase grupal').replace(/\bfase[ ]+1\b(?:[ ]*[·—-][ ]*(?:Individual|Clasificación individual))?/gi,'Impostor').replace(/fase individual/gi,'Impostor');
      if(Array.isArray(value))return value.map(v=>this.clean(v));
      if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,this.clean(v)]));
      return value;
    }
  };
  // Apuestas en rondas donde juegan todos juntos (Guess, 100 Argentinos, ¿Quién lo dijo?).
  // La apuesta se guarda en betsF2 con clave 'g:<id>' = { apostador: idxEquipo }.
  // Gana quien apostó a un equipo que terminó primero (si empatan arriba, ganan los dos).
  var BET_GROUP_IDS = ['guess', 'argentinos', 'qld'];
  // Puntos por acierto: 1 con 2 equipos, 2 con 3 o más (adivinar entre muchos es más difícil).
  function groupBetHitPts(nTeams) { return nTeams >= 3 ? 2 : 1; }
  // Devuelve los índices de equipo ganadores o null si todavía no hay resultado (o todos empatan).
  function ganadoresRondaGrupal(state, id, teams, qldPoints) {
    state = state || {}; teams = teams || [];
    var ov = state.commonCellPts || {}, qld = qldPoints || state.qldTeamPoints || {}, qldOv = state.qldOverride || {};
    var vals = teams.map(function (n, i) {
      var v;
      if (id === 'qld') v = Object.prototype.hasOwnProperty.call(qldOv, i) ? Number(qldOv[i]) : qld[i];
      else v = ((state[id + 'Round'] || {}).byTeam || {})[n];
      var o = ov[n + '||' + id];
      if (o !== undefined && o !== null && o !== '') v = Number(o);
      return typeof v === 'number' && isFinite(v) ? v : null;
    });
    var known = vals.filter(function (v) { return v !== null; });
    if (!known.length || teams.length < 2) return null;
    var max = Math.max.apply(null, known);
    if (id === 'qld' && max <= 0) return null;
    var win = [];
    vals.forEach(function (v, i) { if (v === max) win.push(i); });
    return win.length === teams.length ? null : win;
  }
  root.RoundPlan = {
    isMarioRound: function(id,fixture,games) {
      if(!id.startsWith('duel:'))return false;
      const matches=(fixture||[]).filter(m=>m[0]===Number(id.slice(5)));
      return matches.length>0 && matches.every(m=>(games||[])[m[3]]==='Mario Party') && !(fixture||[]).some(m=>m[0]!==Number(id.slice(5)) && (games||[])[m[3]]==='Mario Party');
    },
    // ¿La fase incluye el Impostor? Se decide por fase (phase.impostor). Sin dato guardado:
    // la Fase grupal (f2) lo incluye, como siempre; las fases nuevas no.
    impostorOn: function(state,phaseId) {
      const p=((state&&state.phases)||[]).find(x=>x&&x.id===phaseId);
      if(p&&typeof p.impostor==='boolean')return p.impostor;
      return phaseId==='f2';
    },
    // Cierre del Impostor en una fase (mapa por fase; el formato viejo {ts,...} valía para f2).
    impostorClosed: function(state,phaseId) {
      const c=state&&state.impostorClosed;
      if(!c||typeof c!=='object')return null;
      if(typeof c.ts==='number')return phaseId==='f2'?c:null;
      return c[phaseId]||null;
    },
    ids: function(fixture,games,withImpostor) {
      const ids=Array.from(new Set((fixture||[]).map(m=>'duel:'+m[0]))).sort((a,b)=>Number(a.slice(5))-Number(b.slice(5)));
      if((games||[]).includes('Guess Movie/Song'))ids.push('guess');
      if((games||[]).includes('100 Argentinos Dicen'))ids.push('argentinos');
      return ids.concat(withImpostor===false?[]:['impostor']).concat(['qld']);
    },
    order: function(state,fixture,games) {
      const ids=this.ids(fixture,games,this.impostorOn(state,'f2')), saved=Array.isArray(state.roundOrder)?state.roundOrder:[];
      return saved.filter((id,i)=>ids.includes(id)&&saved.indexOf(id)===i).concat(ids.filter(id=>!saved.includes(id)));
    }
  };

  function prep(ctx) {
    const st = Object.assign({ f1: {}, f2: {}, impostor: { rounds: [] } }, ctx.state || {});
    if (!st.f1) st.f1 = {};
    if (!st.f2) st.f2 = {};
    let rules = ctx.rules || null;
    if (rules) rules = Object.assign({ f1: [], f2: [] }, rules);
    return { st, rules };
  }

  function indiceEquipoDefault(fullNames, TEAMS) {
    return function (playerName) {
      const full = (fullNames && fullNames[playerName]) || playerName;
      return TEAMS.findIndex(t => String(t).includes(full));
    };
  }

  // Ranking INDIVIDUAL del Impostor (aparte de la fase grupal; solo vale ahí).
  // ctx: { state, players, rules }
  function jugadores(ctx) {
    const { st: state, rules: RULES_CONFIG } = prep(ctx);
    const PLAYERS = ctx.players || [];
    const pts = PLAYERS.map(() => ({ rounds: [], special: 0, total: 0 }));
    const impRounds = (state.impostor && state.impostor.rounds) || [];
    const impNoPts = (RULES_CONFIG && RULES_CONFIG.impostor) ? RULES_CONFIG.impostor.pts_noDescubierto : 4;
    const impDesPts = (RULES_CONFIG && RULES_CONFIG.impostor) ? RULES_CONFIG.impostor.pts_descubierto : 2;
    const add = (name, v) => { const i = PLAYERS.indexOf(name); if (i !== -1) pts[i].special += v; };
    impRounds.forEach(rd => {
      if (rd.mode === 'doble') {
        const impostorNames = rd.impostorNames || [];
        const caughtNames = rd.caughtNames || [];
        const escapedNames = rd.escapedNames || impostorNames.filter(n => !caughtNames.includes(n));
        const crewPts = Math.round(impDesPts * caughtNames.length / (impostorNames.length || 1));
        escapedNames.forEach(n => add(n, impNoPts));
        if (crewPts > 0) (rd.players || []).forEach(n => { if (!impostorNames.includes(n)) add(n, crewPts); });
      } else if (rd.mode === 'noDescubierto') {
        add(rd.impostorName, impNoPts);
      } else {
        (rd.players || []).forEach(n => { if (n !== rd.impostorName) add(n, impDesPts); });
      }
    });
    const ov = state.specialOverride || {};
    PLAYERS.forEach((n, i) => { if (Object.prototype.hasOwnProperty.call(ov, i)) pts[i].special = ov[i]; });
    pts.forEach(p => { p.total = p.special; });
    return pts;
  }

  // Puntos de apuestas de UN jugador en la Fase grupal (duelos + rondas de todos juntos).
  // Se puede apostar al propio equipo, pero si lo perdés se anulan SOLO los puntos de apuestas
  // de esa ronda; los de otras rondas se mantienen. Un duelo empatado no suma ni resta.
  function betStatsF2(state, name, tIdx, TEAMS, QLD_POINTS) {
    const betsF2 = state.betsF2 || {}, f2 = state.f2 || {};
    const rWon = {}, rBlown = {};
    let hits = 0, misses = 0;
    Object.keys(betsF2).forEach(key => {
      const b = betsF2[key] && betsF2[key][name];
      if (typeof b !== 'number') return;
      if (key.indexOf('g:') === 0) {
        const w = ganadoresRondaGrupal(state, key.slice(2), TEAMS, QLD_POINTS);
        if (!w) return;
        if (w.indexOf(b) >= 0) { hits++; rWon[key] = (rWon[key] || 0) + groupBetHitPts(TEAMS.length); }
        else { misses++; if (b === tIdx) rBlown[key] = true; }
        return;
      }
      const res = f2[key];
      if (!res || res.winner === 'empate') return;
      const parts = key.split('-').map(Number);
      const rk = 'r' + parts[0];
      if (b === res.winner) { hits++; rWon[rk] = (rWon[rk] || 0) + 1; }
      else { misses++; if (parts[1] === tIdx || parts[2] === tIdx) rBlown[rk] = true; }
    });
    let net = 0, lost = 0;
    Object.keys(rWon).forEach(rk => { if (rBlown[rk]) lost += rWon[rk]; else net += rWon[rk]; });
    return { net: net, lost: lost, hits: hits, misses: misses };
  }

  // Ranking de apostadores (para el premio "Mejor apostador"): Fase grupal + fases nuevas.
  // ctx: { state, players, teams, qldTeamPoints, fullNames, teamIndexForPlayer }
  // Devuelve [{ name, net, lost, hits, misses }] de mejor a peor (solo quienes tienen apuestas resueltas).
  function apostadores(ctx) {
    const st = prep(ctx).st;
    const PLAYERS = ctx.players || [], TEAMS = ctx.teams || [];
    const QLD = ctx.qldTeamPoints || st.qldTeamPoints || {};
    const tfp = ctx.teamIndexForPlayer || indiceEquipoDefault(ctx.fullNames, TEAMS);
    const by = {};
    PLAYERS.forEach(name => {
      const tIdx = tfp(name);
      if (tIdx < 0) return;
      const r = betStatsF2(st, name, tIdx, TEAMS, QLD);
      if (r.hits + r.misses) by[name] = r;
    });
    if (root.FasesView && root.FasesView.betStats && root.FasesView.extras) {
      root.FasesView.extras(st).forEach(p => {
        const m = root.FasesView.betStats(p, st, PLAYERS, TEAMS);
        Object.keys(m).forEach(who => {
          const r = by[who] = by[who] || { net: 0, lost: 0, hits: 0, misses: 0 };
          r.net += m[who].net; r.lost += m[who].lost; r.hits += m[who].hits; r.misses += m[who].misses;
        });
      });
    }
    return Object.keys(by).map(n => ({ name: n, net: by[n].net, lost: by[n].lost, hits: by[n].hits, misses: by[n].misses }))
      .sort((a, b) => b.net - a.net || b.hits - a.hits || a.misses - b.misses || String(a.name).localeCompare(String(b.name)));
  }

  // ctx: { state, players, teams, f2Fixture, f2Byes, rules, qldTeamPoints, fullNames, teamIndexForPlayer }
  function equipos(ctx) {
    const { st: state, rules: RULES_CONFIG } = prep(ctx);
    const PLAYERS = ctx.players || [];
    const TEAMS = ctx.teams || [];
    const F2_FIXTURE = ctx.f2Fixture || [];
    const F2_BYES = ctx.f2Byes || {};
    const QLD_POINTS = ctx.qldTeamPoints || state.qldTeamPoints || {};
    const teamIndexForPlayer = ctx.teamIndexForPlayer || indiceEquipoDefault(ctx.fullNames, TEAMS);

  // Ronda extra de 100 Argentinos Dicen (todos juntos): una columna más al final.
  const argRound = state.argentinosRound || null;
  const totalRounds = F2_FIXTURE.reduce((m, x) => Math.max(m, x[0]), 0) + (argRound ? 1 : 0);
  const pts = TEAMS.map(() => ({ rounds: Array(totalRounds).fill(null), total: 0, qld: 0 }));

  for (let r = 1; r <= totalRounds; r++) {
    const byeArr = F2_BYES[r];
    if (Array.isArray(byeArr)) {
      byeArr.forEach(idx => { if (pts[idx]) pts[idx].rounds[r-1] = 'bye'; });
    } else if (typeof byeArr === 'number' && pts[byeArr]) {
      pts[byeArr].rounds[r-1] = 'bye';
    }
  }

  F2_FIXTURE.forEach(([r, a, b, g]) => {
    const key = `${r}-${a}-${b}`;
    const res = state.f2[key];
    if (!res) return;
    const ri = r - 1;
    if (res.winner === 'empate') {
      const drawPts = (RULES_CONFIG && g !== undefined && RULES_CONFIG.f2[g]) ? RULES_CONFIG.f2[g].pts_draw : 1;
      pts[a].rounds[ri] = drawPts;
      pts[b].rounds[ri] = drawPts;
    } else {
      const w = res.winner;
      const l = w === a ? b : a;
      const gCfg = (RULES_CONFIG && g !== undefined && RULES_CONFIG.f2[g]) ? RULES_CONFIG.f2[g] : null;
      const winPts = gCfg ? gCfg.pts_win : 3;
      const bonusPts = gCfg ? gCfg.pts_bonus : 1;
      const losePts = gCfg ? gCfg.pts_lose : 0;
      let wp = winPts + (res.bonus ? bonusPts : 0);
      pts[w].rounds[ri] = wp;
      pts[l].rounds[ri] = losePts;
    }
  });

  if (argRound && argRound.byTeam) {
    TEAMS.forEach((name, idx) => {
      if (typeof argRound.byTeam[name] === 'number') pts[idx].rounds[totalRounds - 1] = argRound.byTeam[name];
    });
  }

  // Puntos de "¿Quién lo dijo?" — ya vienen resueltos por equipo (1°=3, 2°=2, 3°=1) desde Firebase,
  // una vez que el conductor finaliza la ronda especial. Se puede pisar a mano por equipo
  // (state.qldOverride) — por ejemplo si el resultado no llegó bien sincronizado.
  const qldTeamPoints = QLD_POINTS;
  const qldOverride = state.qldOverride || {};
  pts.forEach((p, idx) => {
    p.qld = Object.prototype.hasOwnProperty.call(qldOverride, idx)
      ? (Number(qldOverride[idx]) || 0)
      : (qldTeamPoints[idx] || 0);
  });

  // Apuestas de Fase 2: cada jugador (invitado) apuesta a los duelos de equipos.
  // Cada acierto suma 1 punto al EQUIPO del apostador (en Fase 2 se puntúa por equipo).
  // Se puede apostar al propio equipo, pero si lo perdés se anulan SOLO los puntos de apuestas
  // de esa ronda; los puntos ganados en otras rondas se mantienen.
  const betsF2 = state.betsF2 || {};
  PLAYERS.forEach(name => {
    const tIdx = teamIndexForPlayer(name);
    if (tIdx < 0 || !pts[tIdx]) return;
    const net = betStatsF2(state, name, tIdx, TEAMS, QLD_POINTS).net;
    if (net) pts[tIdx].betsF2 = (pts[tIdx].betsF2 || 0) + net;
  });

  // Override manual de apuestas de Fase 2: pisa el valor calculado por equipo
  const betsOverrideF2 = state.betsOverrideF2 || {};
  TEAMS.forEach((name, idx) => {
    if (Object.prototype.hasOwnProperty.call(betsOverrideF2, name)) {
      pts[idx].betsF2 = Number(betsOverrideF2[name]) || 0;
    }
  });

  // Comodines de la ruleta (solo los ya resueltos suman/restan)
  const comosF2 = state.comodinesF2 || [];
  TEAMS.forEach((name, idx) => {
    let d = 0;
    comosF2.forEach(c => { if (c.status === 'done' && c.player === name) d += (c.delta || 0); });
    if (d) pts[idx].comodin = d;
  });

  // Overrides de celda: pisan el valor calculado de esa ronda
  const ovF2 = (state.cellPts && state.cellPts.f2) || {};
  TEAMS.forEach((name, idx) => {
    pts[idx].rounds.forEach((v, ri) => {
      const k = name + '||' + ri;
      if (Object.prototype.hasOwnProperty.call(ovF2, k)) pts[idx].rounds[ri] = Number(ovF2[k]) || 0;
    });
  });

  // Ajustes manuales cargados a mano durante la noche
  const adjF2 = (state.adjust && state.adjust.f2) || [];
  TEAMS.forEach((name, idx) => {
    let d = 0;
    adjF2.forEach(a => { if (a.name === name) d += (Number(a.pts) || 0); });
    if (d) pts[idx].adjust = d;
  });

  pts.forEach(p => {
    p.total = p.rounds.reduce((s,v) => s + (typeof v === 'number' ? v : 0), 0) + (p.qld || 0) + (p.betsF2 || 0) + (p.comodin || 0) + (p.adjust || 0);
  });

  const games = RULES_CONFIG ? RULES_CONFIG.f2.map(g=>g.name) : (ctx.games || ['Guess Movie/Song','100 Argentinos Dicen']);
  const order = root.RoundPlan.order(state,F2_FIXTURE,games);
  pts.forEach((p,idx)=>{
    const raw=p.rounds.slice();
    p.roundKeys=order.slice();
    p.rounds=order.map(id=>{
      if(id.startsWith('duel:'))return raw[Number(id.slice(5))-1] ?? null;
      if(id==='impostor')return null;
      if(id==='qld')return p.qld || (Object.keys(QLD_POINTS).length ? 0 : null);
      const byTeam=(state[id+'Round']||{}).byTeam||{};
      return Number.isFinite(byTeam[TEAMS[idx]])?byTeam[TEAMS[idx]]:null;
    });
    const commonOv=state.commonCellPts||{};
    order.forEach((id,i)=>{const key=TEAMS[idx]+'||'+id;if(Object.prototype.hasOwnProperty.call(commonOv,key))p.rounds[i]=Number(commonOv[key])||0;});
    p.total=p.rounds.reduce((sum,v)=>sum+(typeof v==='number'?v:0),0)+(p.betsF2||0)+(p.comodin||0)+(p.adjust||0);
  });

  // Victorias / derrotas (las usa el TV para los íconos 🔥 / 🤡)
  F2_FIXTURE.forEach(([r, a, b]) => {
    const res = state.f2[r + '-' + a + '-' + b];
    if (!res || res.winner === 'empate') return;
    const w = res.winner, l = (w === a ? b : a);
    if (pts[w]) pts[w].wins = (pts[w].wins || 0) + 1;
    if (pts[l]) pts[l].losses = (pts[l].losses || 0) + 1;
  });
  return pts;
  }

  root.Puntos = { jugadores: jugadores, equipos: equipos, version: 3, ganadoresRondaGrupal: ganadoresRondaGrupal, groupBetHitPts: groupBetHitPts, apostadores: apostadores, BET_GROUP_IDS: BET_GROUP_IDS };
})(typeof window !== 'undefined' ? window : globalThis);
