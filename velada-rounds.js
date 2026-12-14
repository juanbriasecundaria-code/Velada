(function(){
  let busy=false;
  window.buzzerMatchButton=function(phase,index,game){
    return '';
  };
  window.buzzerRoundButton=function(phase,round){
    return '<button class="fixture-edit-toggle" style="margin-left:10px" onclick="activateBuzzerRound(\''+phase+'\','+round+',this)">▶ Activar ronda '+(typeof commonRoundNumber==='function'?commonRoundNumber('duel:'+round):round)+'</button>';
  };
  function phaseData(phase){
    if(phase==='f2') return {fixture:F2_FIXTURE,ctx:{players:PLAYERS,teams:TEAMS,fullNames:FULL_NAMES,games:GAMES_F2},label:r=>commonRoundNumber('duel:'+r)};
    const p=(typeof phaseById==='function')?phaseById(phase):null;
    if(!p) return {fixture:[],ctx:{players:PLAYERS,teams:TEAMS,fullNames:FULL_NAMES,games:[]},label:r=>r};
    return {fixture:p.fixture||[],ctx:{players:PLAYERS,teams:phaseRosterOf(p),fullNames:FULL_NAMES,games:p.games||[]},label:r=>r};
  }
  window.buzzerPhaseData=phaseData;
  async function publish(phase,matches,button,wholeRound,sinPreguntar){
    if(busy) return;
    const db=window._rtdb;
    if(!db || !db.ref().update){showToast('⚠️','Todavía no hay conexión. Probá de nuevo en unos segundos.',false);return;}
    const pd=phaseData(phase), context=pd.ctx, filtered=matches.filter(m=>BuzzerRounds.gameId(context.games[m[3]]));
    if(!filtered.length){const ob=matches.length&&typeof openBetsForRound==='function'&&openBetsForRound(phase,matches[0][0]);if(!ob)showToast('ℹ️','No hay juegos vinculados en esa ronda.',false);else showToast('ℹ️','No hay juegos vinculados: solo se abrieron las apuestas de la ronda.',false);return;}
    const games=filtered.map(m=>BuzzerRounds.gameId(context.games[m[3]]));
    if(new Set(games).size!==games.length){showToast('⚠️','Hay dos cruces del mismo juego. Activá cada cruce por separado.',false);return;}
    if(!sinPreguntar && !await confirmar('¿Activar '+(wholeRound?'la ronda '+pd.label(filtered[0][0]):'este cruce')+' en los celulares?\n\nSe cambia la selección de participantes y se reinicia el marcador de los juegos activados. Los resultados del fixture no se modifican.')) return;
    busy=true;
    if(button) button.disabled=true;
    try{
      const token=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10), updates={};
      filtered.forEach((m,i)=>{
        const match=BuzzerRounds.buildMatch(phase,m,context,token+'-'+i);
        match.round=pd.label(m[0]);
        updates[BuzzerRounds.paths[match.game]]=BuzzerRounds.initial(match);
      });
      if(wholeRound) Object.keys(BuzzerRounds.paths).forEach(game=>{
        if(games.includes(game)) return;
        const p=BuzzerRounds.paths[game];
        updates[p+'/fixture']={active:false,id:token+'-closed',round:filtered[0][0],phase};
        if(game==='movies' || game==='argentinos'){updates[p+'/state']='locked';updates[p+'/winner']=null;}
      });
      await db.ref().update(updates);
      state.activeCommonRound = null;
      state.activeMatches = filtered.map(m => ({ phase, key: m[0]+'-'+m[1]+'-'+m[2] }));
      state.rondaActivaTs = Date.now();
      state.rondaActivaLabel = 'Ronda ' + pd.label(filtered[0][0]);
      saveState();
      showToast('🔔','Ronda '+pd.label(filtered[0][0])+' publicada. Los celulares ya pueden elegir su nombre.',false);
      if(typeof openBetsForRound==='function')openBetsForRound(phase,filtered[0][0]);
    }catch(e){showToast('⚠️','No se pudo activar: '+e.message,false);}
    finally{busy=false;if(button)button.disabled=false;}
  }
  window.activateBuzzerRound=function(phase,round,button,sinPreguntar){
    const fx=phaseData(phase).fixture;
    return publish(phase,fx.filter(m=>m[0]===round),button,true,sinPreguntar);
  };
  window.activateBuzzerMatch=function(phase,index,button){
    const fx=phaseData(phase).fixture;
    if(fx[index]) return publish(phase,[fx[index]],button,false);
  };
})();

(function(){
  const NAME='100 Argentinos Dicen', LABEL='100 Argentinos';
  const cargado=()=>!!(state.argentinosRound&&state.argentinosRound.byTeam&&Object.keys(state.argentinosRound.byTeam).length)||!!(state.individualRounds&&state.individualRounds.argentinos);
  window.argentinosRoundHtml=function(){
    const gi=GAMES_F2.indexOf(NAME);
    if(gi===-1||!F2_FIXTURE.length) return '';
    if(!state.argentinosRound){state.argentinosRound={byTeam:{}};saveState();}
    const r=commonRoundNumber('argentinos'), done=cargado();
    const c=GAME_COLORS_F2[gi]||['var(--surface2)','var(--muted)'];
    return '<div class="fixture-round"><div class="round-label">Ronda '+r+' <span class="bye-tag">🎤 Todos juegan juntos · sin otros juegos</span>'
      +'<button class="fixture-edit-toggle" style="margin-left:10px" onclick="activateArgentinosRound('+r+',this)">▶ Activar ronda '+r+'</button></div>'
      +'<div class="match-row '+(done?'done':'')+'" onclick="cargarArgentinosGrupal()"><span class="match-game-badge" style="background:'+c[0]+';color:'+c[1]+';font-weight:600">'+NAME+'</span>'
      +'<span class="match-players" style="font-size:12px">Todos los equipos (se arman grupos de juego)</span>'
      +'<span class="match-result '+(done?'set':'')+'">'+(done?'✓ Cargado':'Cargar')+'</span></div></div>';
  };
  window.activateArgentinosRound=async function(round,button,sinPreguntar){
    const db=window._rtdb;
    if(!db||!db.ref().update){showToast('⚠️','Todavía no hay conexión. Probá de nuevo en unos segundos.',false);return;}
    const ind=commonMode()==='individual';
    if(ind&&PLAYERS.length>8){showToast('⚠️','100 Argentinos admite hasta 8 jugadores individuales a la vez (hay '+PLAYERS.length+'). Usá el modo por equipos.',false);return;}
    if(!sinPreguntar && !await confirmar('¿Activar la ronda '+round+' (100 Argentinos Dicen, todos juntos'+(ind?', INDIVIDUAL: cada persona sola':'')+')?\n\nSe cierran los cruces de los demás juegos en los celulares y 100 Argentinos queda libre para armar los grupos de juego.'))return;
    if(button)button.disabled=true;
    try{
      const token=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10), updates={};
      const match=BuzzerRounds.buildGroup(round,{players:PLAYERS,teams:ind?PLAYERS.slice():TEAMS,fullNames:FULL_NAMES,individual:ind},token,'argentinos');
      Object.keys(BuzzerRounds.paths).forEach(game=>{
        const p=BuzzerRounds.paths[game];
        if(game==='argentinos'){updates[p]=BuzzerRounds.initial(match);return;}
        updates[p+'/fixture']={active:false,id:token+'-closed',round:round,phase:'f2'};
        if(game==='movies'||game==='argentinos'){updates[p+'/state']='locked';updates[p+'/winner']=null;}
      });
      await db.ref().update(updates);
      state.activeMatches=[];state.activeCommonRound={id:'argentinos',round};saveState();
      showToast('🎤','Ronda '+round+' lista: abrí 100 Argentinos y armá los grupos de juego.',false);
      if(typeof openBetsForCommon==='function')openBetsForCommon('argentinos');
    }catch(e){showToast('⚠️','No se pudo activar: '+e.message,false);}
    finally{if(button)button.disabled=false;}
  };
  window.cargarArgentinosGrupal=async function(){
    let res=null;
    try{if(window._rtdb){const s=await window._rtdb.ref('argentinos/grupos/resultado').once('value');res=s.val();}}catch(e){}
    if(!res){try{res=JSON.parse(localStorage.getItem('cad_group_result')||'null');}catch(e){}}
    res=FirebaseTeamMaps.fromWire(res);
    if(!res||!res.byGroup){showToast('ℹ️','Todavía no hay resultado: en 100 Argentinos cerrá la ronda y confirmá el podio.',false);return;}
    const rows=(res.individual?PLAYERS:TEAMS).filter(t=>typeof res.byGroup[t]==='number').map(t=>({name:t,pts:res.byGroup[t]}));
    if(!rows.length){showToast('⚠️','Los grupos del resultado no coinciden con los equipos de la velada.',false);return;}
    if(!await confirmar('Cargar 100 Argentinos Dicen:\n\n'+rows.map(x=>x.name+': +'+x.pts).join('\n')+(cargado()?'\n\nReemplaza la carga anterior.':'')))return;
    if(res.individual){state.individualRounds=state.individualRounds||{};state.individualRounds.argentinos={byPlayer:Object.fromEntries(rows.map(x=>[x.name,x.pts])),ts:Date.now()};saveState();renderFase2();updateNavProgress();showToast('✅','100 Argentinos individual cargado al ranking individual',false);return;}
    const byTeam={};rows.forEach(x=>{byTeam[x.name]=x.pts;});
    state.argentinosRound={byTeam:byTeam,ts:Date.now()};
    if(state.adjust&&state.adjust.f2)state.adjust.f2=state.adjust.f2.filter(x=>x.label!==LABEL);
    saveState();renderFase2();updateNavProgress();
    showToast('✅','100 Argentinos cargado al ranking',false);
  };
})();

(function(){
  const NAME='Guess Movie/Song';
  window.guessRoundNumber=function(){
    return commonRoundNumber('guess');
  };
  window.guessRoundHtml=function(){
    const gi=GAMES_F2.indexOf(NAME);
    if(gi===-1||!F2_FIXTURE.length) return '';
    if(!state.guessRound){state.guessRound={byTeam:{}};saveState();}
    const r=guessRoundNumber();
    return '<div class="fixture-round"><div class="round-label">Ronda '+r+' <span class="bye-tag">🎬 Todos juegan juntos · un solo buzzer</span>'
      +'<button class="fixture-edit-toggle" style="margin-left:10px" onclick="activateGuessRound('+r+',this)">▶ Activar ronda '+r+'</button></div></div>';
  };
  window.activateGuessRound=async function(round,button,sinPreguntar){
    const db=window._rtdb;
    if(!db||!db.ref().update){showToast('⚠️','Todavía no hay conexión. Probá de nuevo en unos segundos.',false);return;}
    const ind=commonMode()==='individual';
    if(!sinPreguntar && !await confirmar('¿Activar la ronda '+round+' (Guess Movies & Songs, '+(ind?'INDIVIDUAL: cada persona sola':'todos los equipos juntos')+')?\n\nSe cierran los cruces de los demás juegos en los celulares y se habilita la selección de nombres de todos los equipos para el buzzer. Se reinicia el buzzer de Guess.'))return;
    if(button) button.disabled=true;
    try{
      const token=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10), updates={};
      const match=BuzzerRounds.buildGroup(round,{players:PLAYERS,teams:ind?PLAYERS.slice():TEAMS,fullNames:FULL_NAMES,individual:ind},token);
      Object.keys(BuzzerRounds.paths).forEach(game=>{
        const p=BuzzerRounds.paths[game];
        if(game==='movies'){updates[p]=BuzzerRounds.initial(match);return;}
        updates[p+'/fixture']={active:false,id:token+'-closed',round:round,phase:'f2'};
        if(game==='argentinos'){updates[p+'/state']='locked';updates[p+'/winner']=null;}
      });
      await db.ref().update(updates);
      state.activeMatches=[];state.activeCommonRound={id:'guess',round};saveState();
      showToast('🎬','Ronda '+round+' publicada. Los celulares ya pueden elegir su nombre y el buzzer queda listo.',false);
      if(typeof openBetsForCommon==='function')openBetsForCommon('guess');
    }catch(e){showToast('⚠️','No se pudo activar: '+e.message,false);}
    finally{if(button)button.disabled=false;}
  };
})();

/* ---- Activar sola la ronda siguiente ----
   Cuando se carga el último resultado de una ronda, deja lista la que sigue
   (duelos o ronda de todos juntos), respetando el orden del fixture.
   Se apaga con la casilla "la siguiente se activa sola". */
(function () {
  function rondaYaActiva(id) {
    try {
      if (id.indexOf('duel:') === 0) {
        const r = Number(id.slice(5)), am = state.activeMatches || [];
        return am.length > 0 && am.every(function (x) {
          return x.phase === 'f2' && Number(String(x.key).split('-')[0]) === r;
        });
      }
      const ac = state.activeCommonRound;
      return !!ac && (ac.id === id || ac === id);
    } catch (e) { return false; }
  }

  window.autoActivarSiguienteRonda = async function (phase, key) {
    try {
      if (localStorage.getItem('ndj_ronda_auto') === '0') return;
      if (phase !== 'f2') return;
      if (typeof ensureCommonRoundOrder !== 'function' || typeof nsRoundInfo !== 'function') return;
      const r = Number(String(key).split('-')[0]);
      if (!isFinite(r)) return;

      const order = ensureCommonRoundOrder();
      const iAct = order.indexOf('duel:' + r);
      if (iAct < 0) return;
      const infos = order.map(nsRoundInfo);
      if (!infos[iAct].done) return;                 // todavía faltan resultados

      const sig = infos.slice(iAct + 1).find(function (x) { return !x.done; });
      if (!sig) { showToast('🏁', 'Ronda ' + r + ' completa · no quedan rondas por jugar', true); return; }
      if (rondaYaActiva(sig.id)) return;             // no la reactivamos (borraría su marcador)

      const n = (typeof commonRoundNumber === 'function') ? commonRoundNumber(sig.id) : r + 1;
      const comoSeLlama = sig.common ? (sig.lines[0] && sig.lines[0].g ? sig.lines[0].g : 'todos juntos')
                                     : 'ronda ' + n;
      if (sig.id.indexOf('duel:') === 0) {
        await activateBuzzerRound('f2', Number(sig.id.slice(5)), null, true);
      } else if (sig.id === 'guess') {
        await activateGuessRound(n, null, true);
      } else if (sig.id === 'argentinos') {
        await activateArgentinosRound(n, null, true);
      } else {
        await activateCommonRound(sig.id, n, null, true);
      }
      showToast('⏭', 'Ronda ' + r + ' completa · se activó ' + comoSeLlama, false);
      if (typeof nsRender === 'function') nsRender();
    } catch (e) { console.warn('activación automática:', e); }
  };
})();
