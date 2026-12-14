/* Jugadores y equipos — altas, bajas, renombrar, armado de equipos y estaciones.
   Extraído de velada.html el 13-dic. Script clásico cargado en el mismo punto en
   que estaba el código, para conservar el orden de ejecución y los globales. */
function restoreRosterAndFixtures() {
  try { f2PublishModes(); } catch (e) {}
  if (Array.isArray(state.playersSnapshot) && state.playersSnapshot.length) {
    PLAYERS.length = 0;
    state.playersSnapshot.forEach(n => PLAYERS.push(n));
  }
  if (Array.isArray(state.teamsSnapshot) && state.teamsSnapshot.length) {
    TEAMS.length = 0;
    state.teamsSnapshot.forEach(n => TEAMS.push(n));
  }
  if(state.f1FixtureSnapshot?.fixture?.length && !state.retiredIndividualFixture)
    state.retiredIndividualFixture=state.f1FixtureSnapshot;
  F1_FIXTURE=[];F1_BYES={};
  const _f2HasResults = Object.keys(state.f2 || {}).length > 0;
  const _f2SnapOk = state.f2FixtureSnapshot && (_f2HasResults || TEAMS.length < 2 ||
    f2FixtureIsValid(state.f2FixtureSnapshot.fixture, TEAMS.length, GAMES_F2.length));
  if (_f2SnapOk) {
    F2_FIXTURE = state.f2FixtureSnapshot.fixture;
    F2_BYES = state.f2FixtureSnapshot.byes;
  } else {
    regenerateF2Fixture();
    state.f2FixtureSnapshot = null;
  }
  let created = false;
  if (!state.f1FixtureSnapshot) {
    state.f1FixtureSnapshot = { fixture: F1_FIXTURE.map(m => m.slice()), byes: Object.assign({}, F1_BYES) };
    created = true;
  }
  if (!state.f2FixtureSnapshot) {
    state.f2FixtureSnapshot = { fixture: F2_FIXTURE.map(m => m.slice()), byes: Object.assign({}, F2_BYES) };
    created = true;
  }
  if (created) {
    try { localStorage.setItem('ndj_state', JSON.stringify(state)); } catch(e) {
      console.warn('No se pudo fijar el fixture localmente',e);
    }
  }
}

function resetRosterAndFixtures() {
  PLAYERS.length = 0; ORIGINAL_PLAYERS.forEach(n => PLAYERS.push(n));
  TEAMS.length = 0; ORIGINAL_TEAMS.forEach(n => TEAMS.push(n));
  F1_FIXTURE = ORIGINAL_F1_FIXTURE.map(m => m.slice());
  F1_BYES = computeF1Byes(F1_FIXTURE, PLAYERS.length);
  regenerateF2Fixture();
  state.playersSnapshot = null;
  state.teamsSnapshot = null;
  state.f1FixtureSnapshot = null;
  state.f2FixtureSnapshot = null;

  RULES_CONFIG = JSON.parse(JSON.stringify(RULES_DEFAULT));
  GAME_COLORS_F1.length = 0; ORIGINAL_GAME_COLORS_F1.forEach(c => GAME_COLORS_F1.push(c.slice()));
  GAME_COLORS_F2.length = 0; ORIGINAL_GAME_COLORS_F2.forEach(c => GAME_COLORS_F2.push(c.slice()));
  syncRulestoRuntime();
  saveRulesConfig();
}

function canAddF1Player() {
  return Object.keys(state.f1).length === 0;
}

function addF1Player() {
  if (!canAddF1Player()) return;
  const inp = document.getElementById('f1-player-input');
  if (!inp) return;
  const val = inp.value.trim();
  if (!val) return;
  if (PLAYERS.includes(val)) { alert('Ese jugador ya está en la lista.'); return; }
  PLAYERS.push(val);
  regenerateF1Fixture();
  inp.value = '';
  renderFase1();
}

let _f1DeletingIdx = -1;

function saveF1PlayerName(idx) {
  if (_f1DeletingIdx === idx) return;
  if (!canAddF1Player()) return;
  const inp = document.getElementById('f1-name-' + idx);
  if (!inp) return;
  const val = inp.value.trim();
  if (!val) { inp.value = PLAYERS[idx]; return; }
  if (val !== PLAYERS[idx] && PLAYERS.includes(val)) { showToast('⚠️', 'Ese nombre ya está en la lista', false); inp.value = PLAYERS[idx]; return; }
  if (val === PLAYERS[idx]) return;
  const oldName = PLAYERS[idx];
  PLAYERS[idx] = val;
  if (_playerPhotos[oldName] && !_playerPhotos[val]) {
    _playerPhotos[val] = _playerPhotos[oldName];
    delete _playerPhotos[oldName];
    savePlayerPhotos();
  }
  if (typeof _entityColors === 'object' && _entityColors[oldName] && !_entityColors[val]) {
    _entityColors[val] = _entityColors[oldName];
    delete _entityColors[oldName];
    saveEntityColors();
  }
  propagarRenombreJugador(oldName, val);
  renderFase1();
}

function propagarRenombreJugador(oldName, newName) {
  if (!oldName || !newName || oldName === newName) return;
  const enEtiqueta = (label) => {
    const parts = String(label).split('/');
    if (!parts.some(x => x.trim() === oldName)) return label;
    return parts.map(x => x.trim() === oldName ? newName : x.trim()).join(' / ');
  };
  const migrarEquipo = (a, b) => {
    if (a === b) return;
    if (typeof _playerPhotos === 'object' && _playerPhotos[a] && !_playerPhotos[b]) { _playerPhotos[b] = _playerPhotos[a]; delete _playerPhotos[a]; try { savePlayerPhotos(); } catch (e) {} }
    if (typeof _entityColors === 'object' && _entityColors[a] && !_entityColors[b]) { _entityColors[b] = _entityColors[a]; delete _entityColors[a]; try { saveEntityColors(); } catch (e) {} }
  };
  let tocoEstado = false;
  for (let i = 0; i < TEAMS.length; i++) {
    const n = enEtiqueta(TEAMS[i]);
    if (n !== TEAMS[i]) { migrarEquipo(TEAMS[i], n); TEAMS[i] = n; tocoEstado = true; }
  }
  if (typeof FULL_NAMES === 'object' && FULL_NAMES[oldName] !== undefined && FULL_NAMES[newName] === undefined) {
    FULL_NAMES[newName] = FULL_NAMES[oldName]; delete FULL_NAMES[oldName]; tocoEstado = true;
  }
  try {
    getPhases().forEach(ph => {
      if (Array.isArray(ph.groups)) ph.groups = ph.groups.map(g => { const n = enEtiqueta(g); if (n !== g) { migrarEquipo(g, n); tocoEstado = true; } return n; });
      if (Array.isArray(ph.out)) ph.out = ph.out.map(x => { if (x === oldName) { tocoEstado = true; return newName; } return x; });
    });
    Object.keys(state.adjust || {}).forEach(id => (state.adjust[id] || []).forEach(a => {
      if (a && typeof a.name === 'string') { const n = enEtiqueta(a.name); if (n !== a.name) { a.name = n; tocoEstado = true; } }
    }));
  } catch (e) { console.warn('propagarRenombreJugador', e); }
  if (tocoEstado) {
    try { state.teamsSnapshot = TEAMS.slice(); } catch (e) {}
    try { saveState(); } catch (e) {}
    try { renderFase2(); } catch (e) {}
    try { if (typeof FasesExtra !== 'undefined') FasesExtra.render(); } catch (e) {}
    showToast('🔁', `"${oldName}" ahora es "${newName}" en equipos y fases`, false);
  }
}

function deleteF1Player(idx) {
  if (!canAddF1Player()) return;
  if (PLAYERS.length <= 2) { showToast('⚠️', 'Necesitás al menos 2 jugadores', false); return; }
  _f1DeletingIdx = idx;
  if (document.activeElement) document.activeElement.blur();
  setTimeout(() => {
    showConfirmModal(
      `¿Eliminar a "${PLAYERS[idx]}"?`,
      'Esta acción rehace el fixture.',
      () => {
        PLAYERS.splice(idx, 1);
        setTimeout(() => {
          regenerateF1Fixture();
          _f1DeletingIdx = -1;
          renderFase1();
        }, 0);
      },
      () => { _f1DeletingIdx = -1; }
    );
  }, 50);
}

function renderF1RosterAdmin() {
  const el = document.getElementById('ctrl-roster-admin');
  if (!el) return;
  if (canAddF1Player()) {
    const rows = PLAYERS.map((p, i) => {
      const photo = getPlayerPhoto(p);
      const photoBtn = photo
        ? `<button onclick="removePlayerPhoto('${p.replace(/'/g,"\\'")}');renderF1RosterAdmin();renderFase1();" title="Quitar foto" style="padding:0.45rem 0.5rem;border-radius:var(--radius);border:1px solid var(--border2);background:var(--surface2);cursor:pointer;font-size:11px;line-height:1;display:flex;align-items:center;gap:3px;color:var(--muted)"><img src="${photo}" style="width:20px;height:20px;border-radius:50%;object-fit:cover"> ✕</button>`
        : `<button onclick="triggerPhotoUpload('${p.replace(/'/g,"\\'")}','f1');" title="Agregar foto" style="padding:0.45rem 0.5rem;border-radius:var(--radius);border:1px dashed var(--border2);background:transparent;cursor:pointer;font-size:13px;line-height:1;color:var(--muted)" title="Subir foto">📷</button>`;
      const f1Color = getEntityColor(p);
      const f1ColorBtn = `<button onclick="openColorPicker('${p.replace(/'/g,"\\'")}','f1',this)" title="Cambiar color" style="padding:0.45rem 0.5rem;border-radius:var(--radius);border:1px solid var(--border2);background:${f1Color||'var(--surface2)'};cursor:pointer;font-size:13px;line-height:1;min-width:30px;box-shadow:${f1Color?'0 0 8px '+f1Color+'66':'none'}">🎨</button>`;
      return `
      <div style="display:flex;align-items:center;gap:0.4rem;margin-bottom:0.4rem">
        <span style="font-size:11px;font-weight:600;color:var(--accent);min-width:18px;text-align:right">${i+1}</span>
        ${photoBtn}
        ${f1ColorBtn}
        <input
          id="f1-name-${i}"
          type="text"
          value="${p.replace(/"/g,'&quot;')}"
          style="flex:1;padding:0.45rem 0.65rem;border-radius:var(--radius);border:1px solid var(--border2);background:var(--surface2);color:var(--text);font-size:13px"
          onblur="saveF1PlayerName(${i})"
          onkeydown="if(event.key==='Enter'){this.blur();}"
        >
        <button onclick="deleteF1Player(${i})" title="Eliminar jugador" style="padding:0.45rem 0.6rem;border-radius:var(--radius);border:1px solid rgba(255,95,95,0.3);background:rgba(255,95,95,0.08);color:var(--danger);cursor:pointer;font-size:13px;line-height:1">✕</button>
      </div>
    `;}).join('');

    el.innerHTML = `
      <div class="card" style="margin-bottom:1.25rem">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;margin-bottom:0.75rem;flex-wrap:wrap">
          <div style="font-size:11px;font-weight:600;letter-spacing:0.07em;text-transform:uppercase;color:var(--muted)">Jugadores (${PLAYERS.length}) — tocá 📷 para agregar foto al podio</div>
          <div style="display:flex;gap:0.4rem;flex-wrap:wrap">
            <button onclick="saveRosterNow()" title="Guardar jugadores y equipos" style="padding:0.4rem 0.7rem;border-radius:var(--radius);border:1px solid var(--accent);background:var(--accent-dim);color:var(--accent);cursor:pointer;font-size:11px;font-weight:800;white-space:nowrap">💾 Guardar</button>
            <button onclick="resyncPlayerPhotos()" title="Reenviar todas las fotos a Firebase (celulares)" style="padding:0.35rem 0.6rem;border-radius:var(--radius);border:1px solid var(--border2);background:transparent;color:var(--muted);cursor:pointer;font-size:11px;white-space:nowrap">🔄 Reenviar fotos</button>
          </div>
        </div>
        <div style="font-size:11px;color:var(--muted);margin-bottom:0.6rem">Los cambios en jugadores y equipos quedan sin guardar hasta tocar 💾 Guardar. Las fotos se guardan solas.</div>
        <div id="photos-sync-status" style="font-size:11px;color:var(--muted);margin-bottom:0.6rem"></div>
        ${rows}
        <div style="display:flex;gap:0.5rem;margin-top:0.75rem;padding-top:0.75rem;border-top:0.5px solid var(--border)">
          <input id="f1-player-input" type="text" placeholder="Nombre del nuevo jugador..." style="flex:1;padding:0.55rem 0.75rem;border-radius:var(--radius);border:1px solid var(--border2);background:var(--surface2);color:var(--text);font-size:13px" onkeydown="if(event.key==='Enter')addF1Player()">
          <button class="btn" style="padding:0.55rem 1rem;white-space:nowrap;background:var(--accent-dim);border-color:var(--accent);color:var(--accent);font-weight:800" onclick="addF1Player()">+ Jugador</button>
        </div>
        <div style="font-size:11px;color:var(--muted);margin-top:0.5rem">Esta es la lista que ven los celulares en "¿Quién sos?". Tocá 💾 Guardar para publicarla.</div>
      </div>
    `;
  } else {
    el.innerHTML = `
      <div class="card" style="margin-bottom:1.25rem;opacity:0.85">
        <div style="font-size:12px;color:var(--muted)">🔒 El roster de Impostor (${PLAYERS.length} jugadores) quedó fijo: ya hay resultados cargados en esta fase. Para modificarlo, primero usá "Reiniciar toda la noche" en Reglas.</div>
      </div>
    `;
  }
}

function saveRosterNow() {
  state.playersSnapshot = PLAYERS.slice();
  state.f1FixtureSnapshot = { fixture: F1_FIXTURE, byes: F1_BYES };
  state.teamsSnapshot = TEAMS.slice();
  state.f2FixtureSnapshot = { fixture: F2_FIXTURE, byes: F2_BYES };
  saveState();
  showToast('💾', 'Jugadores y equipos guardados', false);
}

function canEditF2() {
  return Object.keys(state.f2).length === 0;
}

function saveF2Snapshot() {
  state.teamsSnapshot = TEAMS.slice();
  state.f2FixtureSnapshot = { fixture: F2_FIXTURE, byes: F2_BYES };
  saveState();
}

function addF2Team() {
  if (!canEditF2()) return;
  const inp = document.getElementById('f2-new-team-input');
  if (!inp) return;
  const val = inp.value.trim();
  if (!val) { inp.focus(); return; }
  TEAMS.push(val);
  regenerateF2Fixture();
  inp.value = '';
  renderFase2();
}

function addF2TeamFromPlayers() {
  if (!canEditF2()) return;
  const sel = Array.from(document.querySelectorAll('.f2-pool')).filter(c => c.checked).map(c => c.value);
  if (!sel.length) { showToast('⚠️', 'Marcá al menos un jugador'); return; }
  TEAMS.push(sel.join(' / '));
  regenerateF2Fixture();
  renderFase2();
}

function saveF2TeamName(idx) {
  const inp = document.getElementById('f2-name-' + idx);
  if (!inp) return;
  const val = inp.value.trim();
  if (!val) { inp.value = TEAMS[idx]; return; }
  const oldName = TEAMS[idx];
  TEAMS[idx] = val;
  if (oldName !== val) {
    if (_playerPhotos[oldName] && !_playerPhotos[val]) {
      _playerPhotos[val] = _playerPhotos[oldName];
      delete _playerPhotos[oldName];
      savePlayerPhotos();
    }
    if (typeof _entityColors === 'object' && _entityColors[oldName] && !_entityColors[val]) {
      _entityColors[val] = _entityColors[oldName];
      delete _entityColors[oldName];
      saveEntityColors();
    }
  }
  renderFase2();
}

function remapQldPointsForTeamsChange(oldTeams) {
  const remap = (map) => {
    if (!map) return map;
    const next = {};
    oldTeams.forEach((name, oldIdx) => {
      const val = map[oldIdx];
      if (val === undefined || val === null) return;
      const newIdx = TEAMS.indexOf(name);
      if (newIdx >= 0) next[newIdx] = val;
    });
    return next;
  };
  if (state.qldTeamPoints && Object.keys(state.qldTeamPoints).length) {
    state.qldTeamPoints = remap(state.qldTeamPoints);
    window._qldTeamPoints = state.qldTeamPoints;
  }
  if (state.qldOverride && Object.keys(state.qldOverride).length) {
    state.qldOverride = remap(state.qldOverride);
  }
}

function deleteF2Team(idx) {
  if (!canEditF2()) return;
  if (TEAMS.length <= 2) { showToast('⚠️', 'Necesitás al menos 2 equipos', false); return; }
  if (document.activeElement) document.activeElement.blur();
  setTimeout(() => {
    showConfirmModal(
      `¿Eliminar el equipo "${TEAMS[idx]}"?`,
      'Esta acción rehace el fixture.',
      () => {
        const oldTeams = TEAMS.slice();
        TEAMS.splice(idx, 1);
        remapQldPointsForTeamsChange(oldTeams);
        setTimeout(() => {
          regenerateF2Fixture();
          renderFase2();
        }, 0);
      },
      null
    );
  }, 50);
}

function renderF2RosterAdmin() {
  const el = document.getElementById('f2-roster-admin');
  if (!el) return;

  const locked = !canEditF2();

  const rows = TEAMS.map((t, i) => {
    const members = entityMembers(t);
    const esc = s => s.replace(/'/g, "\\'");
    const photoBtns = (members.length ? members : [t]).map(m => {
      const ph = getPlayerPhoto(m) || (members.length <= 1 ? getPlayerPhoto(t) : null);
      const short = m.split(' ')[0];
      return ph
        ? `<button onclick="removePlayerPhoto('${esc(m)}');renderF2RosterAdmin();renderFase2();" title="Quitar foto de ${short}" style="padding:0.35rem 0.4rem;border-radius:var(--radius);border:1px solid var(--border2);background:var(--surface2);cursor:pointer;font-size:10px;line-height:1;display:flex;align-items:center;gap:2px;color:var(--muted)"><img src="${ph}" style="width:20px;height:20px;border-radius:50%;object-fit:cover"> ✕</button>`
        : `<button onclick="triggerPhotoUpload('${esc(m)}','f2');" title="Agregar foto de ${short}" style="padding:0.35rem 0.45rem;border-radius:var(--radius);border:1px dashed var(--border2);background:transparent;cursor:pointer;font-size:11px;line-height:1;color:var(--muted);white-space:nowrap">📷<span style="font-size:9px;opacity:0.8"> ${short}</span></button>`;
    }).join('');
    const photoBtn = `<span style="display:flex;gap:3px;flex-shrink:0">${photoBtns}</span>`;
    const f2Color = getEntityColor(t);
    const f2ColorBtn = `<button onclick="openColorPicker('${t.replace(/'/g,"\\'")}','f2',this)" title="Cambiar color" style="padding:0.45rem 0.5rem;border-radius:var(--radius);border:1px solid var(--border2);background:${f2Color||'var(--surface2)'};cursor:pointer;font-size:13px;line-height:1;min-width:30px;box-shadow:${f2Color?'0 0 8px '+f2Color+'66':'none'}">🎨</button>`;
    const deleteBtn = locked
      ? `<button disabled title="No se puede eliminar: ya hay resultados cargados" style="padding:0.45rem 0.6rem;border-radius:var(--radius);border:1px solid var(--border2);background:transparent;color:var(--muted);cursor:not-allowed;font-size:13px;line-height:1;opacity:0.4">✕</button>`
      : `<button onclick="deleteF2Team(${i})" title="Eliminar equipo" style="padding:0.45rem 0.6rem;border-radius:var(--radius);border:1px solid rgba(255,95,95,0.3);background:rgba(255,95,95,0.08);color:var(--danger);cursor:pointer;font-size:13px;line-height:1">✕</button>`;
    return `
    <div style="display:flex;align-items:center;gap:0.4rem;margin-bottom:0.4rem">
      <span style="font-size:11px;font-weight:600;color:var(--info);min-width:18px;text-align:right">${i+1}</span>
      ${photoBtn}
      ${f2ColorBtn}
      <input
        id="f2-name-${i}"
        type="text"
        value="${t.replace(/"/g,'&quot;')}"
        style="flex:1;padding:0.45rem 0.65rem;border-radius:var(--radius);border:1px solid var(--border2);background:var(--surface2);color:var(--text);font-size:13px"
        onblur="saveF2TeamName(${i})"
        onkeydown="if(event.key==='Enter'){this.blur();}"
      >
      ${deleteBtn}
    </div>
  `;}).join('');

  const usadosF2 = new Set(); TEAMS.forEach(t => entityMembers(t).forEach(m => usadosF2.add(m)));
  const poolF2 = PLAYERS.filter(n => !usadosF2.has(n));
  const poolSection = locked ? '' : `
      <div style="margin-top:0.75rem;padding-top:0.75rem;border-top:0.5px solid var(--border)">
        <div style="font-size:12px;font-weight:600;margin-bottom:0.3rem">Sin equipo (${poolF2.length}) — marcá a los que van juntos y creá el equipo</div>
        <div style="display:flex;flex-wrap:wrap;gap:0.4rem">${poolF2.map(n => `<label style="padding:0.3rem 0.6rem;border:1px solid var(--border2);border-radius:99px;font-size:12px;cursor:pointer"><input type="checkbox" class="f2-pool" value="${n.replace(/"/g,'&quot;')}"> ${n}</label>`).join('') || '<span style="font-size:12px;color:var(--muted)">Todos los jugadores ya tienen equipo.</span>'}</div>
        <button class="btn" style="margin-top:0.6rem;padding:0.5rem 0.9rem" onclick="addF2TeamFromPlayers()">+ Crear equipo con los marcados</button>
        <div style="font-size:11px;color:var(--muted);margin-top:0.4rem">La lista sale del Panel de control. Quien no tenga equipo no juega la Fase grupal.</div>
      </div>`;
  const addSection = locked
    ? `<div style="font-size:12px;color:var(--muted);margin-top:0.75rem;padding-top:0.75rem;border-top:0.5px solid var(--border)">🔒 Ya hay resultados de Fase grupal cargados: no se pueden agregar ni eliminar equipos (rearmaría el fixture). Los nombres sí se pueden seguir editando y se guardan solos.</div>`
    : `<div style="display:flex;gap:0.5rem;margin-top:0.75rem;padding-top:0.75rem;border-top:0.5px solid var(--border)">
        <input id="f2-new-team-input" type="text" placeholder="Nombre del equipo nuevo..." style="flex:1;padding:0.55rem 0.75rem;border-radius:var(--radius);border:1px solid var(--border2);background:var(--surface2);color:var(--text);font-size:13px" onkeydown="if(event.key==='Enter')addF2Team()">
        <button class="btn" style="padding:0.55rem 1rem;white-space:nowrap;background:var(--accent-dim);border-color:var(--accent);color:var(--accent);font-weight:800" onclick="addF2Team()">+ Equipo</button>
      </div>
      <div style="font-size:11px;color:var(--muted);margin-top:0.5rem">Agregar o eliminar un equipo rearma el fixture. Editar el nombre no lo toca.</div>`;

  el.innerHTML = `
    <div class="card" style="margin-bottom:1.25rem">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;margin-bottom:0.75rem;flex-wrap:wrap">
        <div style="font-size:11px;font-weight:600;letter-spacing:0.07em;text-transform:uppercase;color:var(--muted)">Equipos (${TEAMS.length}) — tocá 📷 para agregar foto al podio</div>
        <button onclick="saveRosterNow()" title="Guardar jugadores y equipos" style="padding:0.4rem 0.7rem;border-radius:var(--radius);border:1px solid var(--accent);background:var(--accent-dim);color:var(--accent);cursor:pointer;font-size:11px;font-weight:800;white-space:nowrap">💾 Guardar</button>
      </div>
      <div style="font-size:11px;color:var(--muted);margin-bottom:0.6rem">Los cambios en jugadores y equipos quedan sin guardar hasta tocar 💾 Guardar. Las fotos se guardan solas.</div>
      ${rows}
      ${poolSection}
      ${addSection}
    </div>
  `;
}


const EXTRA_GAME_COLORS = [
  ['rgba(230,120,180,0.15)', '#d4508e'],
  ['rgba(120,200,220,0.15)', '#3aa8b8'],
  ['rgba(180,150,255,0.15)', '#8a6adf'],
  ['rgba(255,180,60,0.15)',  '#d48c10'],
  ['rgba(140,220,140,0.15)', '#3fa85a'],
];

function canEditStations(phase) {
  return phase === 'f1' ? canAddF1Player() : canEditF2();
}

function _newDefaultGame(name) {
  return {
    name, icon: '🎯', desc: '', format: '',
    pts_win: 3, pts_bonus: 1, pts_draw: 1, pts_lose: 0,
    bonus_label: '', allow_draw: true, rules: []
  };
}

function addStation(phase) {
  if (!canEditStations(phase)) return;
  const inp = document.getElementById(phase + '-station-input');
  if (!inp) return;
  const val = inp.value.trim();
  if (!val) { inp.focus(); return; }
  const list = RULES_CONFIG[phase];
  if (list.some(g => g.name === val)) { showToast('⚠️', 'Ya existe una estación con ese nombre', false); return; }
  list.push(_newDefaultGame(val));

  const colorsArr = phase === 'f1' ? GAME_COLORS_F1 : GAME_COLORS_F2;
  colorsArr.push(EXTRA_GAME_COLORS[(list.length - 1) % EXTRA_GAME_COLORS.length]);

  syncRulestoRuntime();
  if (phase === 'f1') {
    regenerateF1Fixture();
    state.playersSnapshot = PLAYERS.slice();
    state.f1FixtureSnapshot = { fixture: F1_FIXTURE, byes: F1_BYES };
  } else {
    regenerateF2Fixture();
    saveF2Snapshot();
  }
  saveRulesConfig();
  saveState();
  inp.value = '';
  showToast('✓', `Estación "${val}" agregada`, false);
  renderReglas();
  if (phase === 'f1') renderFase1(); else renderFase2();
}

function deleteStation(phase, idx) {
  if (!canEditStations(phase)) return;
  const list = RULES_CONFIG[phase];
  if (list.length <= 1) { showToast('⚠️', 'Necesitás al menos 1 estación', false); return; }
  const g = list[idx];
  if (document.activeElement) document.activeElement.blur();
  setTimeout(() => {
    showConfirmModal(
      `¿Eliminar la estación "${g.name}"?`,
      'Esta acción rehace el fixture.',
      () => {
        setTimeout(() => {
          list.splice(idx, 1);
          const colorsArr = phase === 'f1' ? GAME_COLORS_F1 : GAME_COLORS_F2;
          colorsArr.splice(idx, 1);
          syncRulestoRuntime();

          if (phase === 'f1') {
            regenerateF1Fixture();
            state.playersSnapshot = PLAYERS.slice();
            state.f1FixtureSnapshot = { fixture: F1_FIXTURE, byes: F1_BYES };
          } else {
            regenerateF2Fixture();
            saveF2Snapshot();
          }
          saveRulesConfig();
          saveState();
          renderReglas();
          if (phase === 'f1') renderFase1(); else renderFase2();
        }, 0);
      },
      null
    );
  }, 50);
}
