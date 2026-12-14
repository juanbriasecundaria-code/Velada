(function(){
  window.ensureCommonRoundOrder=function(shuffle){
    const ids=RoundPlan.ids(F2_FIXTURE,GAMES_F2,RoundPlan.impostorOn?RoundPlan.impostorOn(state,'f2'):true);
    let order=Array.isArray(state.roundOrder)?state.roundOrder.filter(id=>ids.includes(id)):[];
    const missing=ids.filter(id=>!order.includes(id));
    if(!order.length || shuffle){
      order=ids.filter(id=>id.startsWith('duel:')&&!RoundPlan.isMarioRound(id,F2_FIXTURE,GAMES_F2));
      const common=ids.filter(id=>!id.startsWith('duel:')||RoundPlan.isMarioRound(id,F2_FIXTURE,GAMES_F2));
      for(let i=common.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[common[i],common[j]]=[common[j],common[i]];}
      common.forEach(id=>order.splice(Math.floor(Math.random()*(order.length+1)),0,id));
    }else missing.forEach(id=>order.splice(Math.floor(Math.random()*(order.length+1)),0,id));
    if(JSON.stringify(order)!==JSON.stringify(state.roundOrder)){state.roundOrder=order;saveState();}
    return order;
  };
  window.commonRoundNumber=id=>ensureCommonRoundOrder().indexOf(id)+1;
  window.moveCommonRound=function(id,dir){
    const order=ensureCommonRoundOrder().slice(), i=order.indexOf(id), j=i+dir;
    if(i<0||j<0||j>=order.length)return;
    [order[i],order[j]]=[order[j],order[i]];
    state.roundOrder=order;
    saveState();
    try{renderFase2();}catch(e){console.error(e);}
    try{if(typeof updateNavProgress==='function')updateNavProgress();}catch(e){}
    if(typeof showToast==='function')showToast('↕️','Ronda movida a la posición '+(j+1),false);
  };
  window.moveCommonRoundTo=async function(id){
    const order=ensureCommonRoundOrder().slice(), i=order.indexOf(id);
    if(i<0)return;
    const v=await pedirTexto('¿A qué posición querés mover esta ronda? (1 a '+order.length+')',String(i+1));
    if(v===null)return;
    const n=Math.round(Number(v));
    if(!(n>=1&&n<=order.length)){if(typeof showToast==='function')showToast('⚠️','Poné un número entre 1 y '+order.length,false);return;}
    order.splice(i,1);order.splice(n-1,0,id);
    state.roundOrder=order;
    saveState();
    try{renderFase2();}catch(e){console.error(e);}
    try{if(typeof updateNavProgress==='function')updateNavProgress();}catch(e){}
  };
  window.movePhaseRound=function(phase,round,newPos){
    const warn=m=>{if(typeof showToast==='function')showToast('⚠️',m,false);};
    const ctx=phaseCtx(phase), fixture=ctx.fixture;
    const nums=Array.from(new Set(fixture.map(m=>m[0]))).sort((a,b)=>a-b);
    const i=nums.indexOf(round), j=Math.max(0,Math.min(nums.length-1,newPos));
    if(i<0||i===j)return;
    if(Object.keys(ctx.store||{}).length){warn('Ya hay resultados cargados en esta fase: el orden quedó fijo.');return;}
    const lo=Math.min(i,j), hi=Math.max(i,j), affected=new Set(nums.slice(lo,hi+1));
    const betsStore=phase==='f1'?(state.bets||{}):(((state.betsX||{})[phase])||{});
    const hasBets=fixture.some(m=>affected.has(m[0])&&Object.keys(betsStore[m[0]+'-'+m[1]+'-'+m[2]]||{}).length);
    if(hasBets){warn('Hay apuestas cargadas en esas rondas: no se pueden mover.');return;}
    const order=nums.slice();order.splice(i,1);order.splice(j,0,round);
    const map={};order.forEach((oldR,k)=>{map[oldR]=nums[k];});
    fixture.forEach(m=>{m[0]=map[m[0]];});
    if(phase==='f1'){
      F1_BYES=computeF1Byes(F1_FIXTURE,PLAYERS.length);
      state.f1FixtureSnapshot={fixture:F1_FIXTURE,byes:F1_BYES};
    }else{
      const p=typeof phaseById==='function'&&phaseById(phase);
      if(p&&p.byes&&Object.keys(p.byes).length){const nb={};Object.keys(p.byes).forEach(k=>{nb[map[k]!==undefined?map[k]:k]=p.byes[k];});p.byes=nb;}
    }
    if(Array.isArray(state.activeMatches))state.activeMatches=state.activeMatches.filter(a=>a.phase!==phase);
    saveState();
    if(typeof rerenderPhase==='function')rerenderPhase(phase);
    if(typeof showToast==='function')showToast('↕️','Ronda movida a la posición '+(j+1),false);
  };
  window.movePhaseRoundTo=async function(phase,round){
    const nums=Array.from(new Set(phaseCtx(phase).fixture.map(m=>m[0]))).sort((a,b)=>a-b);
    const v=await pedirTexto('¿A qué posición querés mover esta ronda? (1 a '+nums.length+')',String(nums.indexOf(round)+1));
    if(v===null)return;
    const n=Math.round(Number(v));
    if(!(n>=1&&n<=nums.length)){if(typeof showToast==='function')showToast('⚠️','Poné un número entre 1 y '+nums.length,false);return;}
    movePhaseRound(phase,round,n-1);
  };
  window.phaseRoundMoveButtons=function(phase,round,pos,total){
    const ctx=phaseCtx(phase);
    if(Object.keys(ctx.store||{}).length)return '';
    const st='margin-left:6px;padding:2px 9px;min-width:30px', ph="'"+phase+"'";
    return '<span class="round-move" style="white-space:nowrap">'
      +'<button class="fixture-edit-toggle" style="'+st+(pos<=0?';opacity:.35':'')+'" '+(pos<=0?'disabled ':'')+'title="Subir esta ronda" onclick="event.stopPropagation();movePhaseRound('+ph+','+round+','+(pos-1)+')">▲</button>'
      +'<button class="fixture-edit-toggle" style="'+st+(pos>=total-1?';opacity:.35':'')+'" '+(pos>=total-1?'disabled ':'')+'title="Bajar esta ronda" onclick="event.stopPropagation();movePhaseRound('+ph+','+round+','+(pos+1)+')">▼</button>'
      +'<button class="fixture-edit-toggle" style="'+st+'" title="Mover a una posición" onclick="event.stopPropagation();movePhaseRoundTo('+ph+','+round+')">⇅</button>'
      +'</span>';
  };
  try{Object.defineProperty(window,'BET_WINDOW_MS',{configurable:true,get:function(){var n=0;try{n=parseInt(localStorage.getItem('ndj_bet_secs'),10);}catch(e){}return (n>=15&&n<=300?n:60)*1000;}});}catch(e){window.BET_WINDOW_MS=60000;}

  // ===== Apuestas especiales (doble o nada + largas) =====
  function pullBetsL(){
    if(typeof window._fbRead!=='function')return Promise.resolve(false);
    var leer=typeof window._fbReadMeta==='function'?window._fbReadMeta('betsL'):Promise.resolve(window._fbRead('betsL')).then(function(d){return d?{data:d,ts:0}:null;});
    return Promise.resolve(leer).then(function(m){
      var d=m&&m.data; if(!d)return false;
      // Si se reiniciaron las apuestas y Firebase no dejó borrar la copia remota, se ignora esa copia vieja
      if(state.betsLReinicio&&(m.ts||0)<=state.betsLReinicio)return false;
      var r=JSON.parse(d); if(!r||typeof r!=='object')return false;
      var ch=JSON.stringify(r)!==JSON.stringify(state.betsL||{}); state.betsL=r; return ch;
    }).catch(function(){return false;});
  }
  if(typeof setInterval==="function")setInterval(function(){pullBetsL().then(function(ch){if(ch)try{saveState();}catch(e){}});},25000);
  window.openEspeciales=function(){
    var E=state.largas=state.largas||{abiertas:false,res:{}}; E.res=E.res||{};
    var old=document.getElementById('esp-ov'); if(old)old.remove();
    var ov=document.createElement('div'); ov.id='esp-ov';
    ov.style.cssText='position:fixed;inset:0;z-index:9800;background:rgba(0,0,0,.7);display:flex;align-items:center;justify-content:center;padding:1rem';
    var tOpts=function(sel){return '<option value="">— sin definir —</option>'+TEAMS.map(function(t,i){return '<option value="'+i+'"'+(String(sel)===String(i)?' selected':'')+'>'+t+'</option>';}).join('');};
    var pOpts=function(sel){return '<option value="">— sin definir —</option>'+PLAYERS.map(function(n){return '<option value="'+n.replace(/"/g,'&quot;')+'"'+(sel===n?' selected':'')+'>'+n+'</option>';}).join('');};
    var sty='width:100%;margin:.2rem 0 .8rem;padding:.5rem;border-radius:10px;background:#1e1e2a;color:#fff;border:1px solid #444';
    ov.innerHTML='<div style="background:#14141c;color:#f0efe8;border-radius:20px;padding:1.4rem;max-width:460px;width:100%;max-height:90vh;overflow:auto;border:1px solid #333;font-family:system-ui,sans-serif">'+
      '<h3 style="margin:0 0 .4rem">🔮 Apuestas especiales</h3>'+
      '<p style="opacity:.75;font-size:.85rem;margin:0 0 1rem">Los celus apuestan <b>campeón</b> (+3), <b>MVP</b> (+3) y <b>equipo con más puntos</b> (+2), <b>impostor más veces</b> (+3) y <b>ranking individual</b> (+3) mientras estén abiertas. Además cada uno tiene un <b>doble o nada</b> por noche sobre un duelo. Cargá los resultados reales al final y los puntos se suman solos.</p>'+
      '<label style="display:flex;gap:.6rem;align-items:center;margin-bottom:1rem;font-weight:800"><input type="checkbox" id="esp-ab" '+(E.abiertas?'checked':'')+'> Apuestas largas abiertas</label>'+
      '<label>🏆 Campeón (equipo)</label><select id="esp-c" style="'+sty+'">'+tOpts(E.res.campeon)+'</select>'+
      '<label>⭐ MVP (persona)</label><select id="esp-m" style="'+sty+'">'+pOpts(E.res.mvp)+'</select>'+
      '<label>📈 Equipo que más puntos suma</label><select id="esp-t" style="'+sty+'">'+tOpts(E.res.topPts)+'</select>'+
      '<label>🕵️ Impostor más veces (persona)</label><select id="esp-i" style="'+sty+'">'+pOpts(Array.isArray(E.res.impostor)?E.res.impostor[0]:E.res.impostor)+'</select>'+
      '<label>🥇 Ganador del ranking individual</label><select id="esp-g" style="'+sty+'">'+pOpts(E.res.indiv)+'</select>'+
      '<div style="display:flex;gap:.6rem;align-items:center;margin:-.2rem 0 .8rem"><button type="button" id="esp-auto" style="padding:.45rem .9rem;border-radius:99px;background:#1e1e2a;color:#c8f060;border:1px solid #c8f060;font-weight:800">🪄 Calcular impostor y ranking individual</button><span id="esp-auto-n" style="font-size:.78rem;opacity:.75"></span></div>'+
      '<div id="esp-n" style="font-size:.8rem;opacity:.7;margin-bottom:.8rem"></div>'+
      '<div style="display:flex;gap:.6rem"><button id="esp-ok" style="flex:1;padding:.7rem;border:0;border-radius:99px;background:#c8f060;color:#0a0a0e;font-weight:900">Guardar</button><button id="esp-x" style="padding:.7rem 1.2rem;border-radius:99px;background:transparent;color:#fff;border:1px solid #555">Cerrar</button></div></div>';
    document.body.appendChild(ov);
    pullBetsL().then(function(){var L=state.betsL||{};var n=['campeon','mvp','topPts','impostor','indiv'].map(function(k){return Object.keys((L.largas||{})[k]||{}).length;});var d=Object.keys(L.doble||{}).length;var el=document.getElementById('esp-n');if(el)el.textContent='Apostaron: campeón '+n[0]+' · MVP '+n[1]+' · más puntos '+n[2]+' · impostor '+n[3]+' · individual '+n[4]+' · doble o nada '+d;});
    var empate=null;
    ov.querySelector('#esp-auto').onclick=function(){
      var cnt={},nota=[];
      (((state.impostor||{}).rounds)||[]).forEach(function(rd){(rd.impostorNames||[]).forEach(function(n){cnt[n]=(cnt[n]||0)+1;});});
      var mx=0;Object.keys(cnt).forEach(function(n){if(cnt[n]>mx)mx=cnt[n];});
      if(mx>0){var top=Object.keys(cnt).filter(function(n){return cnt[n]===mx;});ov.querySelector('#esp-i').value=top[0];empate=top.length>1?top:null;nota.push('Impostor: '+top.join(' y ')+' ('+mx+(mx===1?' vez':' veces')+(top.length>1?', empate: valen los dos':'')+')');}
      else nota.push('todavía no hubo rondas de Impostor');
      try{var pj=(typeof getImpostorPoints==='function'?getImpostorPoints():[]).map(function(x,i){return {n:PLAYERS[i],t:x.total||0};}).sort(function(a,b){return b.t-a.t;});
        if(pj.length&&pj[0].t>0){ov.querySelector('#esp-g').value=pj[0].n;nota.push('Individual: '+pj[0].n+' ('+pj[0].t+' pts)');}else nota.push('sin puntos individuales todavía');}catch(e){}
      ov.querySelector('#esp-auto-n').textContent=nota.join(' · ');
    };
    ov.querySelector('#esp-x').onclick=function(){ov.remove();};
    ov.querySelector('#esp-ok').onclick=function(){
      var v=function(id){return ov.querySelector(id).value;};
      E.abiertas=ov.querySelector('#esp-ab').checked;
      E.res={}; if(v('#esp-c')!=='')E.res.campeon=+v('#esp-c'); if(v('#esp-t')!=='')E.res.topPts=+v('#esp-t'); if(v('#esp-m')!=='')E.res.mvp=v('#esp-m');
      if(v('#esp-i')!==''){E.res.impostor=(empate&&empate.indexOf(v('#esp-i'))>=0)?empate:v('#esp-i');}
      if(v('#esp-g')!=='')E.res.indiv=v('#esp-g');
      pullBetsL().then(function(){state.largas=E;saveState();ov.remove();if(typeof showToast==='function')showToast('🔮','Apuestas especiales guardadas',true);});
    };
  };
  window.setBetSecs=function(v){try{localStorage.setItem('ndj_bet_secs',String(parseInt(v,10)||60));}catch(e){}if(typeof showToast==='function')showToast('⏱','Las apuestas durarán '+(parseInt(v,10)||60)+' s',true);};
  window.betSecsSelect=function(){var cur=BET_WINDOW_MS/1000;return '<span style="display:inline-block;margin:.3rem 0">⏱ Duran <select onchange="setBetSecs(this.value)" style="background:var(--surface2,#222);color:inherit;border:1px solid var(--border,#444);border-radius:8px;padding:2px 6px">'+[30,45,60,90,120,180].map(function(n){return '<option value="'+n+'"'+(n===cur?' selected':'')+'>'+n+' s</option>';}).join('')+'</select> <button type="button" onclick="openEspeciales()" style="margin-left:.4rem;padding:2px 10px;border-radius:99px;border:1px solid var(--border,#444);background:transparent;color:inherit;cursor:pointer">🔮 Especiales</button> <label style="margin-left:.6rem;cursor:pointer"><input type="checkbox" '+(localStorage.getItem('ndj_bet_auto')==='1'?'checked ':'')+'onchange="localStorage.setItem(\'ndj_bet_auto\',this.checked?\'1\':\'0\');showToast(\'🤖\',this.checked?\'Apuestas automáticas: se abren al mostrar la ronda y se cierran al empezar\':\'Apuestas manuales\',true)"> abrir/cerrar solas</label> <label style="margin-left:.6rem;cursor:pointer"><input type="checkbox" '+(localStorage.getItem('ndj_ronda_auto')==='0'?'':'checked ')+'onchange="localStorage.setItem(\'ndj_ronda_auto\',this.checked?\'1\':\'0\');showToast(\'⏭\',this.checked?\'Al cargar el último resultado se activa sola la ronda siguiente\':\'Las rondas se activan a mano\',true)"> la siguiente se activa sola</label></span><br>';};
  window.BET_GROUP_NAMES={guess:'Guess Movies/Songs',argentinos:'100 Argentinos Dicen',qld:'¿Quién lo dijo?'};
  window.betCountdownSpan=function(bw){
    return bw&&bw.open&&bw.closesAt?' <b data-bet-countdown="'+bw.closesAt+'" style="color:var(--gold)">⏱ '+Math.max(0,Math.ceil((bw.closesAt-Date.now())/1000))+' s</b>':'';
  };
  function betWindows(){
    const out=[['f1',state.betWindow],['f2',state.betWindowF2]];
    Object.keys(state.betWindowX||{}).forEach(id=>out.push([id,state.betWindowX[id]]));
    return out;
  }
  window.closeAllBetWindows=function(quiet){
    const changed=[], snaps=[];
    betWindows().forEach(([ph,w])=>{if(w&&w.open){w.open=false;w.ts=Date.now();changed.push(ph);snaps.push([ph,Object.assign({},w)]);}});
    if(changed.length){
      saveState();
      snaps.forEach(([ph,w])=>{try{publishBetReveal(ph,w);}catch(e){}});
      changed.forEach(ph=>{try{if(typeof rerenderPhase==='function')rerenderPhase(ph);}catch(e){}});
      if(!quiet&&typeof showToast==='function')showToast('🔒','Apuestas cerradas',true);
    }
    return changed;
  };
  window.betRevealFor=function(phase,w){
    try{
      if(!w||phase==='f1')return null;
      const store=phase==='f2'?(state.betsF2||{}):((state.betsX||{})[phase]||{});
      const ctx=phaseCtx(phase), roster=ctx.roster||[], who={};
      let rows=[], title='';
      if(w.common){
        const bets=store['g:'+w.common]||{}, counts=roster.map(()=>0);
        Object.keys(bets).forEach(n=>{const i=bets[n];if(typeof i==='number'&&counts[i]!==undefined){counts[i]++;who[n]=1;}});
        title=BET_GROUP_NAMES[w.common]||w.common;
        if(Object.keys(who).length)rows=[{group:true,teams:roster.map((n,i)=>({n:String(n),c:counts[i]}))}];
      }else{
        (ctx.fixture||[]).filter(m=>m[0]===w.round).forEach(m=>{
          const bets=store[m[0]+'-'+m[1]+'-'+m[2]]||{};let ca=0,cb=0;
          Object.keys(bets).forEach(n=>{if(bets[n]===m[1]){ca++;who[n]=1;}else if(bets[n]===m[2]){cb++;who[n]=1;}});
          if(ca+cb)rows.push({a:String(roster[m[1]]),b:String(roster[m[2]]),ca:ca,cb:cb,game:String((ctx.games||[])[m[3]]||'')});
        });
        title='Ronda '+w.round+(ctx.label?' · '+ctx.label:'');
      }
      if(!rows.length)return null;
      return {ts:Date.now(),phase:phase,title:title,kind:w.common?'group':'duel',rows:rows,bettors:Object.keys(who).length};
    }catch(e){console.error(e);return null;}
  };
  function refreshRemoteBets(){
    if(typeof window._fbRead!=='function')return Promise.resolve();
    const one=(name,fn)=>Promise.resolve().then(()=>window._fbRead(name)).then(d=>{if(!d)return;const r=JSON.parse(d);if(r&&typeof r==='object')fn(r);}).catch(()=>{});
    const all=Promise.all([
      one('betsF2',r=>{state.betsF2=state.betsF2||{};Object.keys(r).forEach(k=>{state.betsF2[k]=Object.assign(state.betsF2[k]||{},r[k]);});}),
      Promise.resolve(typeof window._fbReadMeta==='function'?window._fbReadMeta('betsL'):null).then(m=>{if(!m||!m.data)return;if(state.betsLReinicio&&(m.ts||0)<=state.betsLReinicio)return;const r=JSON.parse(m.data);if(r&&typeof r==='object')state.betsL=r;}).catch(()=>{}),
      one('betsX',r=>{state.betsX=state.betsX||{};Object.keys(r).forEach(pid=>{state.betsX[pid]=state.betsX[pid]||{};Object.keys(r[pid]||{}).forEach(k=>{state.betsX[pid][k]=Object.assign(state.betsX[pid][k]||{},r[pid][k]);});});})
    ]);
    return Promise.race([all,new Promise(res=>setTimeout(res,2500))]);
  }
  window.publishBetReveal=function(phase,w){
    const w0=Object.assign({},w);
    refreshRemoteBets().then(()=>{const rv=betRevealFor(phase,w0);if(rv){state.betReveal=rv;saveState();}}).catch(()=>{});
  };
  function newWindow(extra){const ts=Date.now();return Object.assign({open:true,ts:ts,closesAt:ts+BET_WINDOW_MS},extra);}
  window.openBetsForRound=function(phase,round){
    try{
      closeAllBetWindows(true);
      const ctx=phaseCtx(phase), fixture=ctx.fixture||[], store=ctx.store||{};
      const pending=fixture.some(m=>m[0]===round&&!store[m[0]+'-'+m[1]+'-'+m[2]]);
      if(!pending)return false;
      const w=newWindow({round:round});
      if(phase==='f1')state.betWindow=w;
      else if(phase==='f2')state.betWindowF2=w;
      else{state.betWindowX=state.betWindowX||{};state.betWindowX[phase]=w;}
      saveState();
      if(typeof rerenderPhase==='function')rerenderPhase(phase);
      if(typeof showToast==='function')showToast('🔓','Apuestas ABIERTAS 1 minuto · Ronda '+round,true);
      return true;
    }catch(e){console.error(e);return false;}
  };
  window.openBetsForCommon=function(id){
    try{
      closeAllBetWindows(true);
      if(!BET_GROUP_NAMES[id]||(typeof isIndividualRound==='function'&&isIndividualRound(id))||commonRoundDone(id)||TEAMS.length<2)return false;
      state.betWindowF2=newWindow({round:0,common:id});
      saveState();
      if(typeof rerenderPhase==='function')rerenderPhase('f2');
      if(typeof showToast==='function')showToast('🔓','Apuestas ABIERTAS 1 minuto · '+BET_GROUP_NAMES[id],true);
      return true;
    }catch(e){console.error(e);return false;}
  };
  if(typeof setInterval==='function'&&typeof document!=='undefined'&&!window._betTicker){
    window._betTicker=setInterval(function(){
      try{
        const now=Date.now(), closed=[], snaps=[];
        betWindows().forEach(([ph,w])=>{if(w&&w.open&&w.closesAt&&now>=w.closesAt){w.open=false;w.ts=now;closed.push(ph);snaps.push([ph,Object.assign({},w)]);}});
        if(closed.length){
          saveState();
          snaps.forEach(([ph,w])=>{try{publishBetReveal(ph,w);}catch(e){}});
          closed.forEach(ph=>{try{rerenderPhase(ph);}catch(e){}});
          if(typeof showToast==='function')showToast('🔒','Se cerraron las apuestas (pasó el minuto)',true);
        }
        document.querySelectorAll('[data-bet-countdown]').forEach(el=>{
          el.textContent='⏱ '+Math.max(0,Math.ceil((Number(el.getAttribute('data-bet-countdown'))-now)/1000))+' s';
        });
      }catch(e){}
    },1000);
  }
  window.roundMoveButtons=function(id){
    const order=ensureCommonRoundOrder(), i=order.indexOf(id), last=order.length-1;
    const st='margin-left:6px;padding:2px 9px;min-width:30px';
    const q=id.replace(/'/g,"\\'");
    return '<span class="round-move" style="white-space:nowrap">'
      +'<button class="fixture-edit-toggle" style="'+st+(i<=0?';opacity:.35':'')+'" '+(i<=0?'disabled ':'')+'title="Subir esta ronda" onclick="event.stopPropagation();moveCommonRound(\''+q+'\',-1)">▲</button>'
      +'<button class="fixture-edit-toggle" style="'+st+(i>=last?';opacity:.35':'')+'" '+(i>=last?'disabled ':'')+'title="Bajar esta ronda" onclick="event.stopPropagation();moveCommonRound(\''+q+'\',1)">▼</button>'
      +'<button class="fixture-edit-toggle" style="'+st+'" title="Mover a una posición" onclick="event.stopPropagation();moveCommonRoundTo(\''+q+'\')">⇅</button>'
      +'</span>';
  };
  window.commonRoundDone=function(id){
    if(id.startsWith('duel:'))return F2_FIXTURE.filter(m=>m[0]===Number(id.slice(5))).every(m=>state.f2[m[0]+'-'+m[1]+'-'+m[2]]);
    if(id==='impostor')return !!((RoundPlan.impostorClosed&&RoundPlan.impostorClosed(state,'f2')) || (state.impostorManualResult && Object.keys(state.specialOverride||{}).length>0));
    if(id==='qld')return !!Object.keys(state.qldTeamPoints||{}).length;
    return !!Object.keys((state[id+'Round']||{}).byTeam||{}).length || !!Object.keys(((state.individualRounds||{})[id]||{}).byPlayer||{}).length;
  };
  window.commonRoundHtml=function(id,n){
    const names={guess:'Guess Movies/Songs',argentinos:'100 Argentinos Dicen',impostor:'Impostor',qld:'¿Quién lo dijo?'};
    const action=id==='guess'?'activateGuessRound':id==='argentinos'?'activateArgentinosRound':'activateCommonRound';
    const activate=id==='guess'||id==='argentinos'?action+'('+n+',this)':action+'(\''+id+'\','+n+',this)';
    const colors={guess:'#bf8cff',argentinos:'#f0bc54',impostor:'#ef7979',qld:'#6bc5ec'};
    const roster=id==='impostor'?'Ranking individual':TEAMS.map(commonEscape).join(' · ');
    return '<div class="fixture-round"><div class="round-label">Ronda '+n+' <span class="bye-tag">'+names[id]+' · '+(id==='impostor'?'individual · no suma al ranking grupal':isIndividualRound(id)?'todos juntos · individual · ranking aparte':'todos los equipos juntos')+'</span><button class="fixture-edit-toggle" onclick="'+activate+'">▶ Activar ronda '+n+'</button>'+roundMoveButtons(id)+'</div><div class="match-row '+(commonRoundDone(id)?'done':'')+'" onclick="openCommonResultModal(\''+id+'\')"><span class="match-game-badge" style="color:'+colors[id]+';background:'+colors[id]+'22">'+names[id]+'</span><span class="match-players">'+roster+'</span><span class="match-result">'+(commonRoundDone(id)?'✓ Cargado':(window._commonResults||{})[id]?'Resultado disponible':'Abrir / cargar')+'</span></div></div>';
  };
  window.activateCommonRound=async function(id,round,button){
    /* button puede venir vacío cuando la ronda se activa sola */
    if(!window._rtdb){showToast('⚠️','Esperá la conexión con Firebase',false);return;}
    if(button)button.disabled=true;
    try{
      const updates={},token=Date.now().toString(36);
      Object.entries(BuzzerRounds.paths).forEach(([game,path])=>{
        updates[path+'/fixture']={active:false,id:token,round,phase:'f2'};
        if(game==='movies'||game==='argentinos'){updates[path+'/state']='locked';updates[path+'/winner']=null;}
      });
      updates['velada/activeRound']={id,round,token};
      await window._rtdb.ref().update(updates);state.activeMatches=[];state.activeCommonRound={id,round};state.rondaActivaTs=Date.now();state.rondaActivaLabel=({guess:'Guess Movies/Songs',argentinos:'100 Argentinos Dicen',impostor:'Impostor',qld:'¿Quién lo dijo?'})[id]||('Ronda '+round);saveState();
      showToast('▶','Ronda '+round+' activada',true);
      if(id.startsWith('duel:'))openBetsForRound('f2',Number(id.slice(5)));
      else if(BET_GROUP_NAMES[id])openBetsForCommon(id);
      else closeAllBetWindows(true);
    }catch(e){showToast('⚠️',e.message,false);}finally{if(button)button.disabled=false;}
  };
  window.commonAutoRows=function(){
    const order=ensureCommonRoundOrder(),limit=order.findIndex(id=>!commonRoundDone(id));
    const rows=[];
    order.forEach((id,index)=>{
      if(id.startsWith('duel:'))return;
      if(limit>=0&&index>limit && !(window._commonResults||{})[id])return;
      const result=(window._commonResults||{})[id],firma=JSON.stringify(result||null);
      if(commonRoundDone(id)&&(!result||(state.autoResultadosAplicados||{})['common-'+id]===firma))return;
      rows.push({common:id,phase:'f2',round:index+1,matchId:'common-'+id,gameName:{guess:'Guess Movies/Songs',argentinos:'100 Argentinos Dicen',impostor:'Impostor',qld:'¿Quién lo dijo?'}[id],status:result?'auto':'pending',resultado:result,firma});
    });return rows;
  };
  window.commonAutoRowHtml=function(row){
    const res=row.resultado||{},data=res.byTeam||res.byGroup||{};
    return '<div class="match-row" style="display:block"><b>R'+row.round+' · '+row.gameName+'</b><div style="margin-top:8px">'+(row.status==='auto'?Object.entries(data).map(([n,p])=>n+': +'+p+' pts').join(' · '):'Finalizá el juego para recibir el resultado. En Impostor, tocá «Terminar y cargar resultado» en su pantalla; solo suma al ranking individual.')+'</div></div>';
  };
  window.applyCommonAutoRow=function(row){
    if(row.status!=='auto')return false;
    const res=row.resultado,byTeam=res.byTeam||res.byGroup;
    if((row.common==='guess'||row.common==='argentinos')&&res.individual){
      if(!byTeam||!PLAYERS.every(p=>Number.isFinite(byTeam[p])))return false;
      state.individualRounds=state.individualRounds||{};
      state.individualRounds[row.common]={byPlayer:Object.fromEntries(PLAYERS.map(p=>[p,byTeam[p]])),ts:res.ts||Date.now()};
    }else if(row.common==='guess'||row.common==='argentinos'){
      if(!byTeam||!TEAMS.every(t=>Number.isFinite(byTeam[t])))return false;
      state[row.common+'Round']={byTeam:Object.assign({},byTeam),ts:res.ts||Date.now()};
      if(row.common==='argentinos'&&state.adjust)state.adjust.f2=(state.adjust.f2||[]).filter(x=>x.label!=='100 Argentinos');
    }else if(row.common==='qld'){
      if(!Array.isArray(res.standings)||!res.standings.length)return false;
      state.qldTeamPoints={};res.standings.forEach(s=>{state.qldTeamPoints[s.teamIndex]=s.fase2Points||0;});window._qldTeamPoints=state.qldTeamPoints;
    }else return false;
    state.autoResultadosAplicados=state.autoResultadosAplicados||{};state.autoResultadosAplicados[row.matchId]=row.firma;return true;
  };
})();
window.editCommonCellPts=async function(name,id){
  if(id==='impostor')return;
  state.commonCellPts=state.commonCellPts||{};
  const key=name+'||'+id,old=state.commonCellPts[key];
  const v=await pedirTexto('Puntos de '+name+' en R'+commonRoundNumber(id)+' ('+id+'). Vacío restaura el resultado del juego.',old===undefined?'':String(old));
  if(v===null)return;
  if(!v.trim())delete state.commonCellPts[key];
  else if(Number.isFinite(Number(v)))state.commonCellPts[key]=Number(v);
  else return;
  saveState();renderFase2();
};

window.nextCommonRound=function(){return ensureCommonRoundOrder().find(id=>!commonRoundDone(id));};
window.commonGroupRoundsDone=function(){return ensureCommonRoundOrder().filter(id=>!id.startsWith('duel:')&&id!=='impostor').every(commonRoundDone);};

window.hasCommonRoundResults=function(){return ['guess','argentinos','impostor','qld'].some(commonRoundDone);};

function commonEscape(value){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
window.openCommonResultModal=function(id){
  const names={guess:'Guess Movies/Songs',argentinos:'100 Argentinos Dicen',impostor:'Impostor',qld:'¿Quién lo dijo?'};
  let bg=document.getElementById('common-result-modal');
  if(!bg){bg=document.createElement('div');bg.id='common-result-modal';bg.className='modal-bg';bg.setAttribute('role','dialog');bg.setAttribute('aria-modal','true');document.body.append(bg);bg.onclick=e=>{if(e.target===bg)bg.classList.remove('open');};}
  window._commonEditing=id;
  const indRound=isIndividualRound(id),individual=id==='impostor',roster=(individual||indRound)?PLAYERS:TEAMS;
  const individualPts=individual?Puntos.jugadores({state,players:PLAYERS,rules:RULES_CONFIG}):[];
  const points=individual?individualPts.map(p=>p.total):indRound?PLAYERS.map(p=>(((state.individualRounds||{})[id]||{}).byPlayer||{})[p]||0):id==='qld'?TEAMS.map((t,i)=>(state.qldTeamPoints||{})[i]||0):TEAMS.map(t=>((state[id+'Round']||{}).byTeam||{})[t]||0);
  bg.innerHTML='<div class="modal common-result-dialog"><div class="modal-title">'+names[id]+'</div><div class="modal-sub">Ronda '+commonRoundNumber(id)+' · '+((individual||indRound)?'Resultado individual':'Todos los equipos')+'</div><div class="modal-players">'+roster.map((name,i)=>'<label class="modal-player-btn common-result-card"><span class="common-result-name">'+commonEscape(name)+'</span><span class="common-result-caption">Puntos finales</span><input class="common-result-points" type="number" step="1" id="common-points-'+i+'" value="'+points[i]+'" aria-label="Puntos de '+commonEscape(name)+'"></label>').join('')+'</div>'+(individual?'<div class="modal-bonus-row"><span class="modal-bonus-label">Suma únicamente al ranking individual.</span></div>':(window._commonResults||{})[id]?'<button class="empate-btn" onclick="importCommonResult()">Usar resultado publicado</button>':'')+'<div class="modal-actions"><button class="btn btn-ghost" onclick="document.getElementById(\'common-result-modal\').classList.remove(\'open\')">Cancelar</button><button class="btn btn-primary" onclick="saveCommonResult()">Guardar</button></div></div>';
  bg.classList.add('open');
};
window.importCommonResult=function(){
  const id=window._commonEditing,result=(window._commonResults||{})[id];
  if(!result){showToast('⚠️','Todavía no hay un resultado publicado para este juego',false);return;}
  const row={common:id,status:'auto',resultado:result,matchId:'common-'+id,firma:JSON.stringify(result)};
  if(!applyCommonAutoRow(row)){showToast('⚠️','El resultado no corresponde a todos los equipos actuales',false);return;}
  saveState();renderFase2();openCommonResultModal(id);showToast('✓','Resultado cargado',true);
};
window.saveCommonResult=function(){
  const id=window._commonEditing,roster=(id==='impostor'||isIndividualRound(id))?PLAYERS:TEAMS,values=roster.map((t,i)=>{const v=document.getElementById('common-points-'+i).value;return v.trim()?Number(v):NaN;});
  if(values.some(v=>!Number.isFinite(v))){showToast('⚠️','Completá los puntos de todos los equipos',false);return;}
  if(id==='impostor'){state.specialOverride=Object.fromEntries(values.map((v,i)=>[i,v]));state.impostorManualResult={ts:Date.now()};}
  else if(id==='qld'){state.qldTeamPoints=Object.fromEntries(values.map((v,i)=>[i,v]));window._qldTeamPoints=state.qldTeamPoints;}
  else if(isIndividualRound(id)){state.individualRounds=state.individualRounds||{};state.individualRounds[id]={byPlayer:Object.fromEntries(PLAYERS.map((p,i)=>[p,values[i]])),ts:Date.now()};}
  else state[id+'Round']={byTeam:Object.fromEntries(TEAMS.map((t,i)=>[t,values[i]])),ts:Date.now()};
  TEAMS.forEach(t=>{if(state.commonCellPts)delete state.commonCellPts[t+'||'+id];});
  saveState();renderFase2();if(id==='impostor'&&typeof renderImpostor==='function')renderImpostor();document.getElementById('common-result-modal').classList.remove('open');
};

window.commonMode=function(){return state.commonMode==='individual'?'individual':'teams';};
window.isIndividualRound=function(id){return (id==='guess'||id==='argentinos')&&commonMode()==='individual';};
window.setCommonMode=function(mode){state.commonMode=mode==='individual'?'individual':'teams';saveState();renderFase2();};
window.commonModeSwitchHtml=function(){
  const m=commonMode(),btn=(v,t)=>'<button class="fixture-edit-toggle'+(m===v?' active':'')+'" onclick="setCommonMode(\''+v+'\')">'+t+'</button>';
  return '<div style="display:flex;align-items:center;gap:0.5rem;flex-wrap:wrap;margin:0 0 0.75rem"><span style="font-size:11px;font-weight:600;letter-spacing:0.07em;text-transform:uppercase;color:var(--muted)">Rondas comunes (Guess, 100 Argentinos)</span>'+btn('teams','👥 Por equipos')+btn('individual','🧍 Individual · todos contra todos')+'</div>';
};
window.individualRankingRows=function(){
  const ir=state.individualRounds||{},pts=(g,p)=>((ir[g]||{}).byPlayer||{})[p];
  return PLAYERS.map(p=>({name:p,guess:pts('guess',p),argentinos:pts('argentinos',p),total:(pts('guess',p)||0)+(pts('argentinos',p)||0)}))
    .sort((a,b)=>b.total-a.total||String(a.name).localeCompare(String(b.name)));
};
window.individualRankingHtml=function(){
  const ir=state.individualRounds||{};
  if(!ir.guess&&!ir.argentinos&&commonMode()!=='individual')return '';
  const cell=v=>v==null?'<td class="round-pts pending">—</td>':'<td class="round-pts">'+v+'</td>';
  const rows=individualRankingRows().map((r,i)=>'<tr><td><div class="pos-badge'+(i===0&&r.total>0?' gold':'')+'">'+(i+1)+'</div></td><td class="player-name" style="font-size:12px">'+commonEscape(r.name)+'</td>'+cell(r.guess)+cell(r.argentinos)+'<td style="text-align:right"><span class="total-pts">'+r.total+'</span></td></tr>').join('');
  return '<div class="fixture-round" id="ranking-individual"><div class="round-label">🏅 Ranking individual <span class="bye-tag">rondas individuales · aparte del ranking de equipos</span></div><div class="table-wrap"><table><thead><tr><th style="width:36px">#</th><th>Jugador</th><th>🎬 Guess</th><th>🎤 100 Arg.</th><th style="text-align:right">Total</th></tr></thead><tbody>'+rows+'</tbody></table></div></div>';
};
