/* Round-specific name selection for the four fixture games. QLD keeps its own flow. */
(function(){
  const oldSelect=selectGame, oldTeam=selectTeam, oldBack=goBack, oldBuzz=doBuzz;
  let ref=null, listener=null, connListener=null, match=null, player=null, connected=false, request=0,pendingBuzz=false;
  const box=document.createElement('div');
  box.id='fixture-caption';box.style.cssText='max-width:360px;text-align:center;margin:0 0 20px;line-height:1.5;font-weight:700;color:var(--accent)';
  document.getElementById('ts-section-label').before(box);
  function managed(){return !!BuzzerRounds.paths[currentGame];}
  function teamMode(){return ['carrera','palabras','timesup','erudito','rockola'].includes(currentGame) && !!match && !!match.active && !match.group;}
  function chooseTeam(side){
    const first=(match.players||[]).find(p=>p.side===side);
    if(!connected || !first || !BuzzerRounds.allowed(match,first.name,side))return;
    const file={palabras:'palabras_a_tiempo.html',timesup:'times_up.html',erudito:'el_erudito.html',carrera:'carrera_de_mentes.html',rockola:'rockola.html'}[currentGame];
    // Un botón por equipo: se manda el equipo y, para validar el cruce, el primer integrante.
    const query=new URLSearchParams({match:match.id,team:side});
    if(currentGame!=='carrera')query.set('player',first.name);
    location.href=file+'?'+query.toString();
  }
  const oldPhotos=window.onQldPhotosUpdate;
  window.onQldPhotosUpdate=function(){if(managed())render();else if(oldPhotos)oldPhotos();};
  function avatarHtml(name){
    const photo=(window.qldPhotos||{})[name];
    if(photo) return '<img src="'+photo+'" alt="" style="width:46px;height:46px;border-radius:50%;object-fit:cover;flex-shrink:0;border:1.5px solid var(--border2,#444)">';
    const initial=(String(name||'?').trim()[0]||'?').toUpperCase();
    return '<div style="width:46px;height:46px;border-radius:50%;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:800;background:rgba(192,96,232,.22);border:1.5px solid var(--purple,#c060e8);color:var(--purple,#c060e8)">'+initial+'</div>';
  }
  function hideTransient(){['bz-record','bz-verdict','bz-early'].forEach(id=>{const e=document.getElementById(id);if(e)e.classList.remove('show');});}
  function clear(){
    hideTransient();
    request++;pendingBuzz=false;
    if(ref && listener) ref.off('value',listener);
    if(connListener && fbDb) fbDb.ref('.info/connected').off('value',connListener);
    if(bzListener && fbRef){fbRef.off('value',bzListener);bzListener=null;}
    ref=null;listener=null;connListener=null;match=null;player=null;connected=false;bzTeam=null;
    stopNamesListener();stopIndivListener();clearTimeout(selectGameWatchdog);
    hideBzCountdown();hideResult();_bzPhase='waiting';
  }
  function render(){
    const wrap=document.getElementById('team-list-individual');wrap.replaceChildren();
    box.textContent=BuzzerRounds.caption(match);
    document.getElementById('ts-section-label').textContent=match&&match.active?(teamMode()?'¿Cuál es tu equipo?':'¿Quién sos?'):'El conductor activa el cruce desde el fixture';
    const msg=document.getElementById('connecting-text');
    msg.style.display=connected?'none':'';msg.textContent='Sin conexión. Esperando reconexión…';
    document.getElementById('connecting-dot').style.display='none';
    if(!match || !match.active || !connected) return;
    if(teamMode()){
      // Un solo botón por equipo (ej. "Thiago / Totti"); soporta 2 a 4 equipos (cruces manuales).
      Object.keys(match.names||{a:1,b:1}).sort().forEach(side=>{
        const members=(match.players||[]).filter(p=>p.side===side);
        if(!members.length)return;
        const button=document.createElement('button');button.className='team-btn team-'+side;
        button.style.cssText='display:flex;flex-direction:column;gap:6px;align-items:center;grid-column:1/-1';
        const faces=document.createElement('div');faces.style.cssText='display:flex;flex-wrap:wrap;justify-content:center;gap:8px';
        members.forEach(m=>faces.insertAdjacentHTML('beforeend',avatarHtml(m.name)));
        button.append(faces);
        const n=document.createElement('span');n.textContent=match.names[side]||members.map(m=>m.name).join(' / ');button.append(n);
        button.onclick=()=>chooseTeam(side);wrap.append(button);
      });
      return;
    }
    let lastTeam=null;
    (match.players||[]).forEach(p=>{
      if(match.group && !match.individual && p.side!==lastTeam){
        // Ronda grupal: los nombres se agrupan bajo el título de cada equipo.
        lastTeam=p.side;
        const head=document.createElement('div');
        head.style.cssText='grid-column:1/-1;margin-top:8px;font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);text-align:left';
        head.textContent=p.teamLabel;wrap.append(head);
      }
      const button=document.createElement('button');button.className=match.group?'team-btn team-indiv':'team-btn team-'+p.side;
      button.style.cssText='display:flex;flex-direction:column;gap:5px;align-items:center';
      button.insertAdjacentHTML('beforeend',avatarHtml(p.name));
      const n=document.createElement('span');n.textContent=p.name;button.append(n);
      if(match.phase!=='f1' && !match.group && p.teamLabel!==p.name){
        const team=document.createElement('small');team.style.cssText='font-size:11px;opacity:.65';team.textContent=p.teamLabel;button.append(team);
      }
      button.onclick=()=>choose(p);wrap.append(button);
    });
  }
  function choose(p){
    if(!connected || !BuzzerRounds.allowed(match,p.name,p.side))return;
    player=p.name;
    if(currentGame==='palabras' || currentGame==='timesup' || currentGame==='erudito' || currentGame==='carrera' || currentGame==='rockola' || currentGame==='bingo' || currentGame==='ahorcado' || currentGame==='deal' || currentGame==='reflejos'){
      const file={palabras:'palabras_a_tiempo.html',timesup:'times_up.html',erudito:'el_erudito.html',carrera:'carrera_de_mentes.html',rockola:'rockola.html',bingo:'bingo.html',ahorcado:'ahorcado.html',deal:'deal_or_no_deal.html',reflejos:'reflejos_tv.html'}[currentGame];
      const query=new URLSearchParams({match:match.id,player:p.name});
      location.href=file+'?'+query.toString();return;
    }
    if(match.group){
      // Ronda grupal: bzTeam es el nombre del equipo; el buzzer arma una cola.
      bzTeam=p.side;
      document.getElementById('bz-game-tag').textContent=GAME_META[currentGame].name+' · Ronda '+match.round;
      document.getElementById('bz-team-name').textContent=p.name+' · '+p.teamLabel;
      const gbtn=document.getElementById('bz-buzz-btn');
      gbtn.className='bz-buzz-btn locked team-indiv';
      document.getElementById('bz-status').textContent='Esperando al conductor…';
      document.getElementById('bz-status').className='bz-status';
      hideResult();_resultShownFor=null;hideBzCountdown();
      stopNamesListener();stopIndivListener();
      show('buzz-screen');startBuzzListener();
      return;
    }
    nameA=match.names.a;nameB=match.names.b;
    oldTeam(p.side);
    document.getElementById('bz-game-tag').textContent=GAME_META[currentGame].name+' · Ronda '+match.round;
    document.getElementById('bz-team-name').textContent=p.name+(match.phase!=='f1' && p.teamLabel!==p.name?' · '+p.teamLabel:'');
  }
  selectGame=function(game){
    clear();box.style.display='';
    if(!BuzzerRounds.paths[game]){box.style.display='none';return oldSelect(game);}
    hideError();currentGame=game;const ticket=request;
    document.getElementById('ts-icon').textContent=GAME_META[game].icon;
    document.getElementById('ts-name').textContent=GAME_META[game].name;
    document.getElementById('team-list-standard').style.display='none';
    document.getElementById('team-list-individual').style.display='grid';
    document.getElementById('edit-names-btn').style.display='none';
    show('team-select-screen');render();
    initFirebase(()=>{
      if(ticket!==request || currentGame!==game)return;
      fbRef=ref=fbDb.ref(BuzzerRounds.paths[game]);
      connListener=fbDb.ref('.info/connected').on('value',snap=>{
        connected=!!snap.val();
        if(!connected && player){
          if(bzListener){ref.off('value',bzListener);bzListener=null;}
          player=null;bzTeam=null;_bzPhase='waiting';hideBzCountdown();hideResult();show('team-select-screen');
        }
        render();
      });
      listener=ref.on('value',snap=>{
        const next=(snap.val()||{}).fixture||null;
        const changed=(match&&match.id)!==(next&&next.id) || !!(match&&match.active)!==!!(next&&next.active) || JSON.stringify(match&&match.players)!==JSON.stringify(next&&next.players);
        match=next;
        if(changed){
          request++;pendingBuzz=false;hideTransient();
          if(bzListener){ref.off('value',bzListener);bzListener=null;}
          player=null;bzTeam=null;_bzPhase='waiting';_lastVerdictTs=null;
          hideBzCountdown();hideResult();show('team-select-screen');
        }
        render();
      },()=>{connected=false;match=null;player=null;bzTeam=null;show('team-select-screen');render();box.textContent='No se pudo leer la ronda. Revisá la conexión o los permisos de Firebase.';});
    });
  };
  selectTeam=function(side){if(managed())return;return oldTeam(side);};
  goBack=function(to){
    if(!managed())return oldBack(to);
    if(to==='game'){clear();currentGame=null;box.style.display='none';show('game-select-screen');}
    else{
      if(bzListener && ref){ref.off('value',bzListener);bzListener=null;}
      player=null;bzTeam=null;hideBzCountdown();hideResult();_bzPhase='waiting';show('team-select-screen');render();
    }
  };
  doBuzz=function(){
    if(!managed())return oldBuzz();
    if(!connected || !ref || !player || !BuzzerRounds.allowed(match,player,bzTeam))return;
    // Si ya pasó la hora del YA según el servidor, el toque vale aunque todavía no llegó "abierto" a este celu
    if(_bzPhase==='countdown' && _bzGoAt!=null && nowServer()>=_bzGoAt){_bzPhase='open';_openedAt=_bzGoAt;}
    if(_bzPhase==='waiting' || _bzPhase==='countdown'){showEarlyWarning();return;}
    if(_bzPhase!=='open'||pendingBuzz)return;
    const id=match.id, who=player, side=bzTeam, ms=_openedAt?Math.max(0,nowServer()-_openedAt):null;
    bzMyName=who;const ticket=request,buzzId=window._confirmedBuzzId;pendingBuzz=true;
    document.getElementById('bz-status').textContent='Enviando toque…';
    const legacy=()=>{pendingBuzz=true;
    ref.transaction(current=>{if(!connected||ticket!==request)return;return BuzzerRounds.buzz(current,id,who,side,ms,buzzId);},(err,committed,snap)=>{
      if(ticket!==request)return;pendingBuzz=false;
      if(err){document.getElementById('bz-status').textContent='No se pudo enviar. Revisá tu conexión.';return;}
      if(!committed && snap && bzListener)bzListener(snap);
      if(committed){sfxTin();checkSpeedRecord(ms);if(navigator.vibrate)navigator.vibrate(60);}
    },false);
    };
    // Camino justo: escritura propia y orden por reacción medida contra el YA del servidor (buzz-fair.js).
    if(_bzGoAt!=null){
      _bzSentKey=BuzzFair.key(who);
      BuzzFair.send(ref,{name:who,team:side,ms,goAt:_bzGoAt}).then(()=>{
        if(ticket!==request)return;pendingBuzz=false;sfxTin();checkSpeedRecord(ms);if(navigator.vibrate)navigator.vibrate(60);
      },err=>{
        if(ticket!==request)return;pendingBuzz=false;_bzSentKey=null;
        if(String(err&&err.code||err).toUpperCase().includes('PERMISSION'))legacy();
        else document.getElementById('bz-status').textContent='No se pudo enviar. Revisá tu conexión.';
      });
      return;
    }
    legacy();
  };
})();
