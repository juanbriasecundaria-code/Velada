/* Pantallas de la fase grupal — tabla de posiciones, fixture, barra
   "AHORA / SIGUE" y reglas del fixture. Extraído de velada.html el 13-dic.
   Script clásico cargado en el mismo punto en que estaba el código. */
function renderFase2() {
  ensureF2Fixture(false);
  ensureCommonRoundOrder();
  renderF2RosterAdmin();
  renderBetControlF2();
  renderComodinesPanel('f2');
  renderNextMatch('f2');
  renderMyNext('f2');
  const tpts = getTeamPoints();
  const sorted = TEAMS.map((n,i) => ({n,i,pts:tpts[i]}))
    .sort((a,b) => b.pts.total - a.pts.total);

  const done = F2_FIXTURE.filter(([r,a,b]) => state.f2[`${r}-${a}-${b}`]).length;
  const total = F2_FIXTURE.length;
  document.getElementById('stats-fase2').innerHTML = `
    <div class="stat-card"><div class="stat-num">${done}</div><div class="stat-label">Duelos jugados</div></div>
    <div class="stat-card"><div class="stat-num">${total - done}</div><div class="stat-label">Pendientes</div></div>
    <div class="stat-card"><div class="stat-num">${sorted[0]?.pts.total || 0}</div><div class="stat-label">Puntaje líder</div></div>
  `;

  const theadRowF2 = document.getElementById('thead-row-fase2');
  if (theadRowF2) {
    const totalRoundsF2 = ensureCommonRoundOrder().length;
    const roundThs = Array.from({length: totalRoundsF2}, (_, i) => `<th>R${i+1}</th>`).join('');
    theadRowF2.innerHTML = `<th style="width:36px">#</th><th>Equipo</th>${roundThs}<th title="Apuestas acertadas — tocá para editar">🃏</th><th style="text-align:right">Total</th>`;
  }

  const tbody = document.getElementById('tbody-fase2');
  const tieF2 = getSuddenDeathTieF2();
  const sdWinnerIdxF2 = tieF2 ? getSuddenDeathWinnerIdx(tieF2, state.sd2 || {}, 'sd2-') : null;
  const tiePendingF2 = !!(tieF2 && sdWinnerIdxF2 == null);
  const leaderIdxF2 = tiePendingF2 ? null : (tieF2 ? sdWinnerIdxF2 : sorted[0]?.i);
  tbody.innerHTML = sorted.map(({n,i,pts}, pos) => {
    const isLeader = leaderIdxF2 != null && i === leaderIdxF2;
    const isPendingTie = tiePendingF2 && (i === tieF2.idxA || i === tieF2.idxB);
    const badgeClass = isLeader ? 'gold' : pos === 1 ? 'accent' : '';
    const rowClass = isLeader ? 'classifica' : (isPendingTie ? 'classifica-pending' : '');
    const classificaTag = isLeader
      ? '<span class="classifica-tag">★ Clasifica</span>'
      : (isPendingTie ? '<span class="classifica-tag pending">⚡ Definir en Sudden Death</span>' : '');
    const nSafe = n.replace(/'/g,"\\'");
    const rounds = pts.rounds.map((v, displayIndex) => {
      const id=pts.roundKeys[displayIndex];
      if (!id.startsWith('duel:')) return `<td class="round-pts${v===null?' pending':''}" ${id==='impostor'?'':`onclick="editCommonCellPts('${nSafe}','${id}')" style="cursor:pointer"`}>${id==='impostor'?'🕵️':v===null?'—':v}</td>`;
      const ri = Number(id.slice(5))-1;
      const ov = cellIsOverridden('f2', n, ri) ? ' overridden' : '';
      const click = ` onclick="editCellPts('f2','${nSafe}',${ri})" style="cursor:pointer" title="Tocá para editar los puntos de esta ronda"`;
      if (v === 'bye') {
        const { missingNames } = getF2StationStatus(i, ri + 1);
        const t = missingNames.length ? `Descansa — le falta: ${missingNames.join(', ')}` : 'Descansa esta ronda';
        return `<td class="round-pts bye${ov}" onclick="editCellPts('f2','${nSafe}',${ri})" style="cursor:pointer" title="${t}">😴</td>`;
      }
      if (v === null)  return `<td class="round-pts pending${ov}"${click}>—</td>`;
      if (v >= 4)      return `<td class="round-pts bonus${ov}"${click}>${v}</td>`;
      if (v > 0)       return `<td class="round-pts win${ov}"${click}>${v}</td>`;
      return `<td class="round-pts${ov}"${click}>${v}</td>`;
    }).join('');
    const qldCell = pts.qld > 0
      ? `<td class="round-pts" onclick="editQldPts(${i})" style="cursor:pointer;color:var(--purple);font-weight:800" title="Puntos de ¿Quién lo dijo? — tocá para editar">${pts.qld}</td>`
      : `<td class="round-pts pending" onclick="editQldPts(${i})" style="cursor:pointer" title="Tocá para cargar los puntos de ¿Quién lo dijo?">—</td>`;
    const betsOvF2 = Object.prototype.hasOwnProperty.call(state.betsOverrideF2 || {}, n);
    const betsCell = pts.betsF2
      ? `<td class="round-pts win${betsOvF2 ? ' overridden' : ''}" onclick="editBetsPtsF2('${nSafe}')" style="cursor:pointer" title="Apuestas acertadas — tocá para editar">+${pts.betsF2}</td>`
      : `<td class="round-pts pending${betsOvF2 ? ' overridden' : ''}" onclick="editBetsPtsF2('${nSafe}')" style="cursor:pointer" title="Tocá para editar los puntos de apuestas">—</td>`;
    return `<tr class="${rowClass}">
      <td><div class="pos-badge ${badgeClass}">${pos+1}</div></td>
      <td class="player-name" style="font-size:12px"><div class="player-name-inner">${playerAvatarHtml(n, i)}<span>${n}</span>${classificaTag}</div></td>
      ${rounds}
      ${betsCell}
      <td style="text-align:right"><span class="total-pts">${pts.total}</span></td>
    </tr>`;
  }).join('');

  renderFixtureF2();
  renderSuddenDeathF2();
  renderPodium('podium-fase2', sorted, 'f2');
}

function renderFixtureF2() {
  const container = document.getElementById('fixture-fase2');
  ensureF2Fixture(false);
  const editing = _fixtureEditMode['f2'];
  const canEdit = Object.keys(state.f2).length === 0 && !hasCommonRoundResults();

  const toggleHtml = `<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:0.75rem;gap:0.5rem;flex-wrap:wrap">
    <span style="font-size:11px;font-weight:600;letter-spacing:0.07em;text-transform:uppercase;color:var(--muted)">Fixture</span>
    <div style="display:flex;align-items:center;gap:0.5rem;flex-wrap:wrap">
      <button class="fixture-edit-toggle" onclick="openAutoResultadosModal()">🔄 Cargar resultados automáticamente</button>
      ${canEdit
        ? `<button class="fixture-edit-toggle" onclick="openFixtureCfg()">⚙️ Reglas del fixture</button><button class="fixture-edit-toggle" onclick="generateF2FixtureNow()">🎲 Generar fixture</button><button class="fixture-edit-toggle ${editing ? 'active' : ''}" onclick="toggleFixtureEdit('f2')">${editing ? '✓ Cerrar editor' : '✏️ Editar enfrentamientos'}</button>`
        : `<span style="font-size:11px;color:var(--muted);opacity:0.6">🔒 Fijo (hay resultados)</span>`
      }
    </div>
  </div>`;

  let html = '';
  const totalRoundsF2 = F2_FIXTURE.reduce((m, x) => Math.max(m, x[0]), 0);
  const commonOrder=ensureCommonRoundOrder();
  for (let ordinal=0;ordinal<commonOrder.length;ordinal++) {
    const id=commonOrder[ordinal];
    if(!id.startsWith('duel:')) { html+=commonRoundHtml(id,ordinal+1); continue; }
    const r=Number(id.slice(5));
    const matches = F2_FIXTURE.filter(m => m[0] === r);
    const marioBlock = RoundPlan.isMarioRound(id,F2_FIXTURE,GAMES_F2);
    const byeArrRaw = F2_BYES[r];
    const byeArr = Array.isArray(byeArrRaw) ? byeArrRaw : (typeof byeArrRaw === 'number' ? [byeArrRaw] : []);
    const byeTag = byeArr.length
      ? byeArr.map(idx => {
          const name = (TEAMS[idx]||'?').split('/')[0].trim();
          const { missingNames } = getF2StationStatus(idx, r);
          const missingTxt = missingNames.length ? ` (le falta: ${missingNames.join(', ')})` : ' (ya completó todas las estaciones)';
          return `<span class="bye-tag">😴 Descansa: ${name}${missingTxt}</span>`;
        }).join(' ')
      : '';
    html += `<div class="fixture-round"><div class="round-label">Ronda ${ordinal+1} ${byeTag} ${marioBlock ? `<span class="bye-tag">🎲 ${matches.length} partidas seguidas · 2v2 · máximo 4 jugadores</span><button class="fixture-edit-toggle" onclick="activateCommonRound('duel:${r}',${ordinal+1},this)">▶ Activar ronda ${ordinal+1}</button>` : buzzerRoundButton('f2',r)}${roundMoveButtons(id)}</div>`;
    matches.forEach(([round, a, b, g], partida) => {
      const key = `${round}-${a}-${b}`;
      const res = state.f2[key];
      const game = GAMES_F2[g];
      const [gbg, gcol] = GAME_COLORS_F2[g] || ['var(--surface2)', 'var(--muted)'];
      const tA = TEAMS[a];
      const tB = TEAMS[b];
      const matchIdx = F2_FIXTURE.indexOf(F2_FIXTURE.find(m => m[0]===round && m[1]===a && m[2]===b));

      if (editing && canEdit && !marioBlock) {
        const teamOptsA = TEAMS.map((t,ti) => `<option value="${ti}" ${ti===a?'selected':''}>${t.split('/')[0].trim()}</option>`).join('');
        const teamOptsB = TEAMS.map((t,ti) => `<option value="${ti}" ${ti===b?'selected':''}>${t.split('/')[0].trim()}</option>`).join('');
        const gameOpts = GAMES_F2.map((gn,gi) => `<option value="${gi}" ${gi===g?'selected':''}>${gn}</option>`).join('');
        html += `<div class="fixture-edit-row">
          <select class="fixture-edit-select" id="fe2-a-${matchIdx}">${teamOptsA}</select>
          <span class="fixture-edit-vs">vs</span>
          <select class="fixture-edit-select" id="fe2-b-${matchIdx}">${teamOptsB}</select>
          <select class="fixture-edit-select" style="max-width:140px" id="fe2-g-${matchIdx}">${gameOpts}</select>
          <button class="fixture-edit-save" style="background:var(--info);color:#0f0f13" onclick="saveFixtureMatch('f2',${matchIdx},document.getElementById('fe2-a-${matchIdx}'),document.getElementById('fe2-b-${matchIdx}'),document.getElementById('fe2-g-${matchIdx}'))">✓</button>
        </div>`;
      } else {
        let resultText = '';
        if (res) {
          if (res.winner === 'empate') resultText = 'Empate';
          else {
            const w = TEAMS[res.winner] || '?';
            resultText = `✓ ${w.split('/')[0].trim()}${res.bonus ? ' +bonus' : ''}`;
          }
        }
        const whoF2 = _whoFilter.f2;
        const hasFilter2 = whoF2 !== '' && whoF2 !== null && typeof whoF2 !== 'undefined';
        const isMine2 = hasFilter2 && (a === parseInt(whoF2) || b === parseInt(whoF2));
        const rowCls2 = `${res ? 'done' : ''} ${isMine2 ? 'row-me' : ''} ${hasFilter2 && !isMine2 ? 'row-dim' : ''}`.trim();
        html += `<div class="match-row ${rowCls2}" onclick="openModal('f2','${key.replace(/'/g,"\\'")}','${game.replace(/'/g,"\\'")}','${tA.replace(/'/g,"\\'")}','${tB.replace(/'/g,"\\'")}',${a},${b})">
          <span class="match-game-badge" style="background:${gbg};color:${gcol};font-weight:600">${game}</span>
          <span class="match-players" style="font-size:12px">${marioBlock ? `Partida ${partida+1}/${matches.length} · ` : ''}${tA.split('/')[0].trim()} vs ${tB.split('/')[0].trim()}${marioBlock && matches.some((m,i)=>i<partida && (m[1]===a || m[2]===a || m[1]===b || m[2]===b)) ? ' · un equipo repite para completar el 2v2' : ''}</span>
          <span class="match-result ${res ? 'set' : ''}">${res ? resultText : 'Cargar'}</span>
        </div>${buzzerMatchButton('f2',matchIdx,game)}`;
      }
    });
    html += '</div>';
  }
  if (!html) {
    html = `<div style="font-size:12px;color:var(--muted);padding:0.5rem 0.25rem">${TEAMS.length < 2
      ? 'Todavía no hay fixture: cargá al menos 2 equipos en la lista de equipos de arriba.'
      : 'Todavía no hay fixture: tocá "🎲 Generar fixture".'}</div>`;
  }

  container.innerHTML = toggleHtml + html;
}



// ===== Barra "Ahora / Siguiente" del conductor =====
function nsRoundInfo(id) {
  const lbl = { guess: 'Guess Movies/Songs', argentinos: '100 Argentinos Dicen', qld: '¿Quién lo dijo?', impostor: 'Impostor' };
  if (id.indexOf('duel:') === 0) {
    const r = Number(id.slice(5));
    const ms = F2_FIXTURE.filter(m => m[0] === r);
    const done = ms.filter(m => state.f2 && state.f2[m[0] + '-' + m[1] + '-' + m[2]]).length;
    const playing = new Set(); ms.forEach(m => { playing.add(m[1]); playing.add(m[2]); });
    const rest = TEAMS.map((t, i) => i).filter(i => !playing.has(i)).map(i => String(TEAMS[i]).split('/')[0].trim());
    return { id, n: r, done: done === ms.length && ms.length > 0, pct: ms.length ? done + '/' + ms.length : '',
      lines: ms.map(m => ({ ok: !!(state.f2 && state.f2[m[0] + '-' + m[1] + '-' + m[2]]), tv: f2UsesTV(GAMES_F2[m[3]]), g: GAMES_F2[m[3]], a: TEAMS[m[1]], b: TEAMS[m[2]] })), rest };
  }
  let done = false;
  if (id === 'guess' || id === 'argentinos') { const bt = ((state[id + 'Round'] || {}).byTeam) || {}; done = TEAMS.length > 0 && TEAMS.every(t => typeof bt[t] === 'number'); }
  else if (id === 'qld') done = Object.keys(state.qldTeamPoints || {}).length >= TEAMS.length && TEAMS.length > 0;
  else if (id === 'impostor') { try { done = !!impPhaseClosed('f2'); } catch (e) {} }
  return { id, common: true, done, lines: [{ ok: done, tv: f2UsesTV(lbl[id] || id), g: lbl[id] || id, all: true }], rest: [] };
}
// Rondas (solo duelos) de una fase creada por el conductor, con el mismo formato que nsRoundInfo
function nsInfosExtra(p) {
  const names = (typeof FasesView !== 'undefined' && FasesView.names) ? FasesView.names(p, PLAYERS, TEAMS) : [];
  const res = (state && state[p.id]) || {};
  const short = i => String(names[i] == null ? '?' : names[i]).split('/')[0].trim();
  const rounds = Array.from(new Set((p.fixture || []).map(m => m[0]))).sort((a, b) => a - b);
  return rounds.map(r => {
    const ms = (p.fixture || []).filter(m => m[0] === r);
    const key = m => m[0] + '-' + m[1] + '-' + m[2];
    const done = ms.filter(m => res[key(m)]).length;
    const playing = new Set(); ms.forEach(m => { playing.add(m[1]); playing.add(m[2]); });
    const rest = names.map((_, i) => i).filter(i => !playing.has(i)).map(short);
    return { id: 'x:' + p.id + ':' + r, n: r, done: done === ms.length && ms.length > 0, pct: done + '/' + ms.length,
      lines: ms.map(m => ({ ok: !!res[key(m)], tv: f2UsesTV((p.games || [])[m[3]]), g: (p.games || [])[m[3]] || 'Juego', a: names[m[1]], b: names[m[2]] })), rest };
  });
}
// Una "pista" por fase: Fase grupal + cada fase creada. La barra muestra la de la pestaña abierta; si no, la primera sin terminar.
function nsTracks() {
  const tracks = [];
  if (TEAMS && TEAMS.length >= 2 && F2_FIXTURE.length) tracks.push({ id: 'f2', label: '', infos: ensureCommonRoundOrder().map(nsRoundInfo) });
  try {
    if (typeof FasesView !== 'undefined') FasesView.extras(state).forEach(p => { if ((p.fixture || []).length) tracks.push({ id: 'fx-' + p.id, label: p.nombre, infos: nsInfosExtra(p) }); });
  } catch (e) {}
  return tracks;
}
function nsRender() {
  let bar = document.getElementById('ns-bar');
  try {
    const pend = nsTracks().filter(t => t.infos.some(x => !x.done));
    if (!pend.length) { if (bar) { bar.innerHTML = ''; bar.style.display = 'none'; } return; }   // todo completo: no se muestra nada
    const tab = state.lastTab || '';
    const tr = pend.find(t => t.id === tab) || pend[0];
    const infos = tr.infos, iNow = infos.findIndex(x => !x.done);
    if (!bar) {
      bar = document.createElement('div'); bar.id = 'ns-bar';
      bar.style.cssText = 'position:fixed;left:.6rem;bottom:.6rem;z-index:900;max-width:min(560px,calc(100vw - 1.2rem));font-family:system-ui,sans-serif;font-size:12.5px;color:var(--text,#f0efe8)';
      document.body.appendChild(bar);
    }
    bar.style.display = '';
    const esc2 = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const open = localStorage.getItem('ndj_ns_open') !== '0';
    const fmt = x => {
      const title = x.common ? 'Todos juntos' : 'Ronda ' + x.n + (x.pct ? ' · ' + x.pct : '');
      const ls = x.lines.map(l => `<div style="display:flex;gap:.4rem;align-items:baseline;opacity:${l.ok ? .5 : 1}"><span>${l.ok ? '✅' : (l.tv ? '📺' : '🎲')}</span><b>${esc2(l.g)}</b>${l.all ? '' : `<span style="opacity:.85">${esc2(String(l.a).split('/')[0].trim())} vs ${esc2(String(l.b).split('/')[0].trim())}</span>`}</div>`).join('');
      return `<div style="font-weight:800;margin-bottom:.15rem">${title}</div>${ls}${x.rest && x.rest.length ? `<div style="opacity:.7;margin-top:.15rem">😴 Descansan: ${x.rest.map(esc2).join(', ')}</div>` : ''}`;
    };
    const cur = infos[iNow], nxt = infos.slice(iNow + 1).find(x => !x.done);
    const pre = tr.label ? esc2(tr.label) + ' · ' : '';
    bar.innerHTML = `<div style="border-radius:16px;background:#14141cf2;border:1px solid var(--border,#333);box-shadow:0 10px 30px rgba(0,0,0,.45);overflow:hidden">
      <button onclick="localStorage.setItem('ndj_ns_open','${open ? '0' : '1'}');nsRender()" style="all:unset;display:flex;width:100%;box-sizing:border-box;cursor:pointer;padding:.45rem .9rem;gap:.6rem;align-items:center;background:rgba(200,240,96,.12);font-weight:900;letter-spacing:.04em">
        <span>▶ AHORA</span><span style="font-weight:700;opacity:.85;flex:1">${pre}${cur.common ? esc2(cur.lines[0].g) : 'Ronda ' + cur.n}</span><span>${open ? '▾' : '▴'}</span></button>
      ${open ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:.2rem 1rem;padding:.6rem .9rem">
        <div>${fmt(cur)}</div><div style="border-left:1px solid var(--border,#333);padding-left:.8rem"><div style="font-weight:900;color:var(--gold,#f5c842);margin-bottom:.2rem">⏭ SIGUE</div>${nxt ? fmt(nxt) : '<span style="opacity:.7">No quedan más rondas</span>'}</div></div>` : ''}
    </div>`;
  } catch (e) { if (bar) bar.style.display = 'none'; }
}
if (typeof setInterval === 'function') { setInterval(nsRender, 3000); setTimeout(nsRender, 1500); }

function openFixtureCfg() {
  const locked = Object.keys(state.f2 || {}).length || (typeof hasCommonRoundResults === 'function' && hasCommonRoundResults());
  const old = document.getElementById('fxcfg-ov'); if (old) old.remove();
  const ov = document.createElement('div'); ov.id = 'fxcfg-ov';
  ov.style.cssText = 'position:fixed;inset:0;z-index:9800;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;padding:1rem';
  const games = GAMES_F2.filter(g => g !== 'Mario Party');
  const rows = games.map(g => {
    const own = g === 'Guess Movie/Song' || g === '100 Argentinos Dicen';
    const mode = f2GameMode(g);
    return `<div style="display:flex;align-items:center;gap:.6rem;padding:.45rem .6rem;border-radius:12px;background:rgba(255,255,255,.05);margin-bottom:.35rem">
      <span style="flex:1;font-weight:700">${g}</span>
      ${own ? `<select data-fxmode="${g}" style="background:#1e1e2a;color:#fff;border:1px solid #444;border-radius:8px;padding:.3rem"><option value="comun"${mode === 'comun' ? ' selected' : ''}>Todos juntos (una ronda)</option><option value="cruces"${mode === 'cruces' ? ' selected' : ''}>Cruces (duelos)</option></select>` : ''}
      <label style="white-space:nowrap;cursor:pointer"><input type="checkbox" data-fxtv="${g}" ${f2UsesTV(g) ? 'checked' : ''}> 📺 TV</label></div>`;
  }).join('');
  ov.innerHTML = `<div style="background:#14141c;color:#f0efe8;border-radius:20px;padding:1.3rem;max-width:560px;width:100%;max-height:90vh;overflow:auto;border:1px solid #333;font-family:system-ui,sans-serif">
    <h3 style="margin:0 0 .4rem">⚙️ Reglas del fixture</h3>
    <label style="display:flex;gap:.6rem;align-items:center;margin:0 0 .8rem;padding:.7rem .9rem;border-radius:14px;background:rgba(200,240,96,.1);border:1px solid rgba(200,240,96,.35);font-weight:800;cursor:pointer"><input type="checkbox" id="fxcfg-excl" ${f2TvExclusive() ? 'checked' : ''}> 📺 Una sola pantalla de TV por ronda (los juegos de TV no se cruzan)</label>
    <p style="opacity:.75;font-size:.85rem;margin:0 0 .9rem">Con la casilla activada, los juegos marcados con <b>📺 TV</b> nunca se juegan a la vez en la misma ronda (hay una sola pantalla). Si la desactivás, pueden cruzarse y salen menos rondas. El generador además reparte los descansos parejo y evita que un equipo descanse dos rondas seguidas cuando se puede. Para <b>Guess Movies/Songs</b> y <b>100 Argentinos</b> elegís si juegan todos juntos en una ronda o en cruces.</p>
    ${rows}
    <p style="opacity:.7;font-size:.8rem;margin:.6rem 0">Con muchos juegos de TV hay más rondas y más descansos (cada uno de ellos ocupa una ronda entera de la TV): desactivá la casilla de arriba si preferís menos rondas. ${locked ? '<b style="color:#f5c842">Ya hay resultados cargados: los cambios no regeneran el fixture.</b>' : ''}</p>
    <div style="display:flex;gap:.6rem"><button id="fxcfg-ok" style="flex:1;padding:.7rem;border:0;border-radius:99px;background:#c8f060;color:#0a0a0e;font-weight:900">${locked ? 'Guardar' : 'Guardar y regenerar fixture'}</button><button id="fxcfg-x" style="padding:.7rem 1.2rem;border-radius:99px;background:transparent;color:#fff;border:1px solid #555">Cancelar</button></div></div>`;
  document.body.appendChild(ov);
  ov.querySelector('#fxcfg-x').onclick = () => ov.remove();
  ov.querySelector('#fxcfg-ok').onclick = () => {
    const c = f2Cfg();
    c.tvExclusive = ov.querySelector('#fxcfg-excl').checked;
    ov.querySelectorAll('[data-fxtv]').forEach(i => { c.tv[i.getAttribute('data-fxtv')] = i.checked; });
    ov.querySelectorAll('[data-fxmode]').forEach(i => { c.modes[i.getAttribute('data-fxmode')] = i.value; });
    f2PublishModes(); try { saveState(); } catch (e) {}
    ov.remove();
    if (!locked) generateF2FixtureNow(); else { try { renderFase2(); } catch (e) {} showToast('⚙️', 'Reglas guardadas', false); }
  };
}

function generateF2FixtureNow() {
  if (Object.keys(state.f2 || {}).length || hasCommonRoundResults()) { showToast('🔒', 'Ya hay resultados cargados: el fixture quedó fijo', false); return; }
  if (TEAMS.length < 2) { showToast('⚠️', 'Cargá al menos 2 equipos para generar el fixture', false); return; }
  ensureF2Fixture(true);
  ensureCommonRoundOrder(true);
  renderFase2();
  const r = F2_FIXTURE.reduce((m, x) => Math.max(m, x[0]), 0);
  showToast('🎲', `Fixture generado: ${ensureCommonRoundOrder().length} rondas, ${F2_FIXTURE.length} partidas`, false);
}
