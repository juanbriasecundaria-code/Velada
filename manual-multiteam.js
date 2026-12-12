/* Partidas manuales de 3 o 4 equipos (por ahora solo Carrera de Mentes: es el único
   juego cuya hoja/puntaje ya está generalizado para más de 2 equipos).
   No toca el fixture automático ni sus resultados: usa Firebase (velada/carrera)
   para activar el cruce en los celulares, y state.adjust.f2 (el mismo mecanismo de
   ajustes manuales que ya existía) para sumar los puntos al ranking, con los MISMOS
   valores de pts_win/pts_draw/pts_lose configurados para Carrera de Mentes. */
(function(){
  'use strict';
  function esc(v){ return typeof commonEscape==='function' ? commonEscape(v) : String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function shortName(t){ return String(t||'').split('/')[0].trim(); }

  function manualMultiteamPanelHtml(phase){
    phase = phase || 'f2';
    const list = (state.manualMatches || []).filter(m=>(m.phase||'f2')===phase);
    const rows = list.slice().reverse().map(m=>{
      const names = m.teams.map(shortName).join(' vs ');
      const statusTxt = m.resolved
        ? '✓ '+m.teams.map(t=>shortName(t)+': '+(m.points&&m.points[t]!=null?m.points[t]:'?')+' pts'+(m.crowns&&m.crowns[t]!=null?' ('+m.crowns[t]+'👑)':'')).join(' · ')
        : 'Activa en los celulares · falta cargar el resultado';
      return '<div class="match-row" style="display:block;cursor:pointer" onclick="openManualCarreraResultModal(\''+m.id+'\')">'
        +'<b>👑 Carrera de Mentes · '+esc(names)+'</b>'
        +'<div style="margin-top:6px;font-size:12px;color:var(--muted)">'+esc(statusTxt)+'</div></div>';
    }).join('');
    return '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:0.75rem;gap:0.5rem;flex-wrap:wrap">'
      +'<span style="font-size:11px;font-weight:600;letter-spacing:0.07em;text-transform:uppercase;color:var(--muted)">👑 Carrera de Mentes con 3 o 4 equipos a la vez</span>'
      +'<button class="fixture-edit-toggle" onclick="openManualCarreraPicker(\''+phase+'\')">➕ Armar partida manual</button>'
      +'</div>'
      + (rows || '<div style="font-size:12px;color:var(--muted);padding:0.5rem 0.25rem">Todavía no armaste ninguna partida manual. Los puntos se suman igual que un ajuste manual, con los mismos puntos de siempre (ganador/empate/resto) configurados para Carrera de Mentes.</div>');
  }
  window.manualMultiteamPanelHtml = manualMultiteamPanelHtml;
  window.renderManualMultiteamPanel = function(){
    const el = document.getElementById('manual-multiteam-panel');
    if (!el) return;
    el.innerHTML = manualMultiteamPanelHtml('f2');
  };
  function rerender(phase){
    if (!phase || phase==='f2') { renderFase2(); }
    else if (window.FasesExtra) { FasesExtra.render(); }
  }

  // ── Elegir equipos (3 o 4) ──────────────────────────────────────────────
  window.openManualCarreraPicker = function(phase){
    phase = phase || 'f2';
    window._manualCarreraPhase = phase;
    const roster = phase==='f2' ? TEAMS : rosterOfPhase(phase);
    let bg = document.getElementById('manual-carrera-modal');
    if (!bg) {
      bg = document.createElement('div'); bg.id='manual-carrera-modal'; bg.className='modal-bg';
      bg.setAttribute('role','dialog'); bg.setAttribute('aria-modal','true');
      document.body.append(bg);
      bg.onclick = e => { if (e.target===bg) bg.classList.remove('open'); };
    }
    const opts = roster.map((t,i)=>'<label class="modal-player-btn" style="display:flex;align-items:center;gap:10px;cursor:pointer;padding:10px 12px"><input type="checkbox" value="'+i+'" class="manual-team-pick" style="width:18px;height:18px"><span>'+esc(t)+'</span></label>').join('');
    bg.innerHTML = '<div class="modal">'
      +'<div class="modal-title">Partida manual · Carrera de Mentes</div>'
      +'<div class="modal-sub">Elegí 3 o 4 equipos que juegan esta partida juntos (no 2 a 2)</div>'
      +'<div class="modal-players" style="display:flex;flex-direction:column;gap:6px;max-height:50vh;overflow:auto">'+opts+'</div>'
      +'<div class="modal-actions"><button class="btn btn-ghost" onclick="document.getElementById(\'manual-carrera-modal\').classList.remove(\'open\')">Cancelar</button>'
      +'<button class="btn btn-primary" onclick="confirmManualCarreraPicker()">▶ Activar en los celulares</button></div></div>';
    bg.classList.add('open');
  };
  window.confirmManualCarreraPicker = function(){
    const idxs = Array.from(document.querySelectorAll('.manual-team-pick:checked')).map(c=>Number(c.value));
    if (idxs.length!==3 && idxs.length!==4) { showToast('⚠️','Elegí exactamente 3 o 4 equipos',false); return; }
    const ph = window._manualCarreraPhase || 'f2';
    const roster = ph==='f2' ? TEAMS : rosterOfPhase(ph);
    activateManualCarrera(idxs.map(i=>roster[i]), ph);
  };
  async function activateManualCarrera(labels, phase){
    const db = window._rtdb;
    if (!db || !db.ref().update) { showToast('⚠️','Todavía no hay conexión. Probá de nuevo en unos segundos.',false); return; }
    if (!confirm('¿Activar una partida manual de Carrera de Mentes entre '+labels.map(shortName).join(', ')+'?\n\nSe reinicia el marcador de Carrera de Mentes en los celulares (hojas y configuración). No afecta el fixture normal ni sus resultados ya cargados.')) return;
    try {
      const token = Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);
      const match = BuzzerRounds.buildManual('carrera', labels, {players:PLAYERS, fullNames:FULL_NAMES}, token);
      await db.ref(BuzzerRounds.paths.carrera).set(BuzzerRounds.initial(match));
      state.manualMatches = state.manualMatches || [];
      state.manualMatches.push({id:match.id, teams:labels.slice(), phase:phase||'f2', ts:Date.now(), resolved:false});
      saveState();
      const bg=document.getElementById('manual-carrera-modal'); if (bg) bg.classList.remove('open');
      rerender(phase);
      showToast('👑','Partida manual activada. Los celulares ya pueden elegir su equipo en Carrera de Mentes.',false);
    } catch(e) { showToast('⚠️','No se pudo activar: '+e.message,false); }
  }

  // ── Cargar resultado (coronas finales de cada equipo) ───────────────────
  window.openManualCarreraResultModal = function(matchId){
    const m = (state.manualMatches||[]).find(x=>x.id===matchId);
    if (!m) return;
    let bg = document.getElementById('manual-carrera-result-modal');
    if (!bg) {
      bg = document.createElement('div'); bg.id='manual-carrera-result-modal'; bg.className='modal-bg';
      bg.setAttribute('role','dialog'); bg.setAttribute('aria-modal','true');
      document.body.append(bg);
      bg.onclick = e => { if (e.target===bg) bg.classList.remove('open'); };
    }
    window._manualCarreraEditing = matchId;
    const crowns = m.crowns || {};
    const rows = m.teams.map((t,i)=>'<label class="modal-player-btn common-result-card"><span class="common-result-name">'+esc(t)+'</span><span class="common-result-caption">Coronas finales</span><input class="common-result-points" type="number" step="1" min="0" id="manual-crowns-'+i+'" value="'+(crowns[t]!=null?crowns[t]:0)+'" aria-label="Coronas de '+esc(t)+'"></label>').join('');
    bg.innerHTML = '<div class="modal common-result-dialog">'
      +'<div class="modal-title">Carrera de Mentes · partida manual</div>'
      +'<div class="modal-sub">Cargá cuántas coronas terminó teniendo cada equipo. Se traduce a puntos con los mismos valores configurados para Carrera de Mentes (1.º, empate, resto).</div>'
      +'<div class="modal-players">'+rows+'</div>'
      +'<div class="modal-actions">'
        +'<button class="btn btn-ghost" onclick="deleteManualCarreraMatch(\''+matchId+'\')" style="color:#ff5f5f">🗑️ Borrar</button>'
        +'<button class="btn btn-ghost" onclick="document.getElementById(\'manual-carrera-result-modal\').classList.remove(\'open\')">Cancelar</button>'
        +'<button class="btn btn-primary" onclick="saveManualCarreraResult()">Guardar</button>'
      +'</div></div>';
    bg.classList.add('open');
  };
  window.saveManualCarreraResult = function(){
    const matchId = window._manualCarreraEditing;
    const m = (state.manualMatches||[]).find(x=>x.id===matchId);
    if (!m) return;
    const crowns = {};
    for (let i=0;i<m.teams.length;i++){
      const v = document.getElementById('manual-crowns-'+i).value;
      if (!v.trim() || !Number.isFinite(Number(v))) { showToast('⚠️','Completá las coronas de todos los equipos',false); return; }
      crowns[m.teams[i]] = Number(v);
    }
    const gcfg = (typeof gameConfigByName==='function' && gameConfigByName('f2','Carrera de Mentes')) || {pts_win:3,pts_draw:1,pts_lose:0};
    const vals = m.teams.map(t=>crowns[t]);
    const max = Math.max.apply(null, vals);
    const winners = m.teams.filter((t,i)=>vals[i]===max);
    const points = {};
    m.teams.forEach((t,i)=>{ points[t] = winners.length>1 ? (gcfg.pts_draw||0) : (vals[i]===max ? (gcfg.pts_win||0) : (gcfg.pts_lose||0)); });
    const ph = m.phase || 'f2';
    state.adjust = state.adjust || {};
    state.adjust[ph] = (state.adjust[ph]||[]).filter(a=>a.label!=='carrera-manual-'+matchId);
    m.teams.forEach(t=>{ state.adjust[ph].push({name:t, pts:points[t], label:'carrera-manual-'+matchId}); });
    m.crowns = crowns; m.points = points; m.resolved = true; m.ts = Date.now();
    saveState(); rerender(ph);
    const bg=document.getElementById('manual-carrera-result-modal'); if (bg) bg.classList.remove('open');
    showToast('✅','Resultado cargado: '+m.teams.map(t=>shortName(t)+' +'+points[t]).join(' · '),false);
  };
  window.deleteManualCarreraMatch = function(matchId){
    if (!confirm('¿Borrar esta partida manual? Si ya tenía un resultado cargado, se le quitan los puntos.')) return;
    const mm = (state.manualMatches||[]).find(x=>x.id===matchId), ph = (mm && mm.phase) || 'f2';
    state.manualMatches = (state.manualMatches||[]).filter(x=>x.id!==matchId);
    if (state.adjust && state.adjust[ph]) state.adjust[ph] = state.adjust[ph].filter(a=>a.label!=='carrera-manual-'+matchId);
    saveState(); rerender(ph);
    const bg=document.getElementById('manual-carrera-result-modal'); if (bg) bg.classList.remove('open');
    showToast('🗑️','Partida manual borrada',false);
  };

  // Engancha el panel al render normal de Fase grupal, sin tocarlo.
  const _origRenderFase2 = window.renderFase2;
  if (typeof _origRenderFase2 === 'function') {
    window.renderFase2 = function(){
      _origRenderFase2.apply(this, arguments);
      try { renderManualMultiteamPanel(); } catch(e) { console.error(e); }
    };
  }
})();
