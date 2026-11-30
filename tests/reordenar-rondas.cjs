// Prueba: reordenar rondas a mano conserva ids/resultados y cambia solo la numeración.
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const sandbox={console,setTimeout,JSON,Math,Array,Object,Number,String};
sandbox.window=sandbox;
sandbox.state={roundOrder:['duel:1','guess','duel:2','impostor','qld','argentinos','duel:3'],f2:{'1-0-1':{winner:0}}};
sandbox.F2_FIXTURE=[[1,0,1,0],[2,0,1,0],[3,0,1,0]];
sandbox.GAMES_F2=['X','Guess Movie/Song','100 Argentinos Dicen'];
sandbox.TEAMS=['A','B'];
sandbox.RoundPlan={ids:()=>['duel:1','duel:2','duel:3','guess','argentinos','impostor','qld'],isMarioRound:()=>false};
let saved=0,rendered=0;
sandbox.saveState=()=>{saved++};sandbox.renderFase2=()=>{rendered++};sandbox.showToast=()=>{};
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(__dirname+'/../common-rounds.js','utf8'),sandbox);
const W=sandbox;
assert.strictEqual(W.commonRoundNumber('guess'),2);
W.moveCommonRound('guess',-1);
assert.deepStrictEqual(sandbox.state.roundOrder,['guess','duel:1','duel:2','impostor','qld','argentinos','duel:3']);
assert.strictEqual(W.commonRoundNumber('guess'),1);
assert.strictEqual(W.commonRoundNumber('duel:1'),2);
W.moveCommonRound('guess',-1);                       // ya es la primera: no hace nada
assert.strictEqual(sandbox.state.roundOrder[0],'guess');
W.moveCommonRound('duel:3',1);                       // ya es la última: no hace nada
assert.strictEqual(sandbox.state.roundOrder.at(-1),'duel:3');
W.moveCommonRound('qld',1);
assert.strictEqual(W.commonRoundNumber('qld'),6);
assert.ok(sandbox.state.f2['1-0-1'],'los resultados no se tocan');
assert.ok(saved>=2&&rendered>=2);
assert.ok(W.roundMoveButtons('guess').includes('moveCommonRound'));
console.log('OK: reordenar rondas (subir, bajar, bordes, resultados intactos, botones).');

// ---- Fase 1 / fases extra: renumerar rondas ----
{
  const fs=require('fs'),vm=require('vm'),assert=require('assert');
  const sb={console,JSON,Math,Array,Object,Number,String,Set};sb.window=sb;
  sb.state={f1:{},bets:{},betsX:{},activeMatches:[{phase:'f1',key:'1-0-1'}]};
  sb.PLAYERS=['a','b','c','d'];
  sb.F1_FIXTURE=[[1,0,1,0],[1,2,3,0],[2,0,2,0],[2,1,3,0],[3,0,3,0],[3,1,2,0]];
  sb.F1_BYES={};
  sb.computeF1Byes=()=>({});
  sb.phaseCtx=ph=>ph==='f1'?{fixture:sb.F1_FIXTURE,store:sb.state.f1}:{fixture:sb.ext.fixture,store:sb.state.fx||{}};
  sb.phaseById=()=>sb.ext;
  sb.ext={id:'fx',fixture:[[1,0,1,0],[2,0,2,0],[3,0,3,0]],byes:{1:[2],2:[1],3:[3]}};
  let rend=0;sb.rerenderPhase=()=>rend++;sb.saveState=()=>{};sb.showToast=()=>{};
  sb.RoundPlan={ids:()=>[],isMarioRound:()=>false};sb.F2_FIXTURE=[];sb.GAMES_F2=[];
  vm.createContext(sb);
  vm.runInContext(fs.readFileSync(__dirname+'/../common-rounds.js','utf8'),sb);
  sb.movePhaseRound('f1',3,0);                       // la ronda 3 pasa a ser la 1
  const r1=sb.F1_FIXTURE.filter(m=>m[0]===1).map(m=>m[1]+'-'+m[2]).join();
  assert.strictEqual(r1,'0-3,1-2');
  assert.strictEqual(sb.F1_FIXTURE.filter(m=>m[0]===2).map(m=>m[1]+'-'+m[2]).join(),'0-1,2-3');
  assert.strictEqual(sb.state.activeMatches.length,0);
  sb.movePhaseRound('fx',1,1);                       // extra: 1 baja a 2
  assert.strictEqual(sb.ext.fixture.map(m=>m[0]+':'+m[2]).join(),'2:1,1:2,3:3');
  assert.strictEqual(JSON.stringify(sb.ext.byes),JSON.stringify({1:[1],2:[2],3:[3]}));
  sb.state.f1['1-0-3']={winner:0};                   // con resultados queda bloqueado
  const antes=JSON.stringify(sb.F1_FIXTURE);sb.movePhaseRound('f1',1,2);
  assert.strictEqual(JSON.stringify(sb.F1_FIXTURE),antes);
  assert.strictEqual(sb.phaseRoundMoveButtons('f1',1,0,3),'');
  delete sb.state.f1['1-0-3'];
  sb.state.bets['2-0-1']={x:1};sb.movePhaseRound('f1',1,1);   // con apuestas queda bloqueado
  assert.strictEqual(JSON.stringify(sb.F1_FIXTURE),antes);
  console.log('OK: Fase 1 y fases extra (renumerar, descansos, bloqueo por resultados y apuestas).');
}

// ---- Apuestas: se abren al activar una ronda ----
{
  const fs=require('fs'),vm=require('vm'),assert=require('assert');
  const sb={console,JSON,Math,Array,Object,Number,String,Set,Date};sb.window=sb;
  sb.state={f1:{},f2:{'2-0-1':{winner:0}},betsX:{}};
  const fx2=[[1,0,1,0],[2,0,1,0]];
  sb.phaseCtx=ph=>ph==='f2'?{fixture:fx2,store:sb.state.f2}:ph==='f1'?{fixture:[[1,0,1,0]],store:sb.state.f1}:{fixture:[[1,0,1,0]],store:{}};
  sb.saveState=()=>{};sb.showToast=()=>{};sb.rerenderPhase=()=>{};
  sb.RoundPlan={ids:()=>[],isMarioRound:()=>false};sb.F2_FIXTURE=[];sb.GAMES_F2=[];
  vm.createContext(sb);
  vm.runInContext(fs.readFileSync(__dirname+'/../common-rounds.js','utf8'),sb);
  assert.strictEqual(sb.openBetsForRound('f2',1),true);
  assert.strictEqual(sb.state.betWindowF2.open,true);assert.strictEqual(sb.state.betWindowF2.round,1);
  assert.strictEqual(sb.openBetsForRound('f2',2),false);           // ronda ya jugada: no abre
  assert.strictEqual(sb.state.betWindowF2.round,1);
  assert.strictEqual(sb.openBetsForRound('f1',1),true);assert.strictEqual(sb.state.betWindow.round,1);
  assert.strictEqual(sb.openBetsForRound('fx',1),true);assert.strictEqual(sb.state.betWindowX.fx.open,true);
  console.log('OK: apuestas se abren al activar la ronda (f1, f2 y fases extra; no en rondas ya jugadas).');
}

// ---- Apuestas en rondas de todos juntos + ventana de 1 minuto ----
{
  const fs=require('fs'),vm=require('vm'),assert=require('assert');
  // 1) puntaje (puntos.js)
  const P=vm.createContext({console,JSON,Math,Array,Object,Number,String,Set});P.globalThis=P;
  vm.runInContext(fs.readFileSync(__dirname+'/../puntos.js','utf8'),P);
  const Puntos=vm.runInContext('(typeof window!=="undefined"?window:globalThis).Puntos||globalThis.Puntos',P);
  const teams=['A','B','C','D'];
  const base=()=>({state:{f1:{},f2:{},guessRound:{byTeam:{A:3,B:1,C:0,D:0}},betsF2:{}},players:teams.slice(),teams:teams.slice(),f2Fixture:[],f2Byes:{},rules:null,qldTeamPoints:{},fullNames:{},teamIndexForPlayer:n=>teams.indexOf(n),games:['Guess Movie/Song']});
  const run=c=>Puntos.equipos(c).map(p=>p.betsF2||0);
  assert.strictEqual(JSON.stringify(Puntos.ganadoresRondaGrupal(base().state,'guess',teams)),'[0]');
  let c=base();c.state.betsF2={'g:guess':{B:0,C:1,D:0}};          // B apuesta a A (gana), C a B (pierde), D a A (gana)
  assert.strictEqual(JSON.stringify(run(c)),JSON.stringify([0,2,0,2]),'+2 por acierto');
  c=base();c.state.betsF2={'g:guess':{C:2}};                      // C apuesta a su propio equipo y pierde → anula
  c.state.betsF2['g:qld']={C:2};
  assert.strictEqual(run(c)[2],0);
  c=base();c.state.guessRound.byTeam={A:3,B:3,C:0,D:0};c.state.betsF2={'g:guess':{C:0,D:1,A:3}};   // empate arriba: ganan ambos
  assert.strictEqual(JSON.stringify(run(c)),JSON.stringify([0,0,2,2]));
  assert.strictEqual(Puntos.ganadoresRondaGrupal({guessRound:{byTeam:{A:1,B:1,C:1,D:1}}},'guess',teams),null,'todos empatados: no cuenta');
  assert.strictEqual(Puntos.ganadoresRondaGrupal({},'guess',teams),null,'sin resultado: no cuenta');
  c=base();c.teams=['A','B'];c.players=['A','B'];c.state.guessRound.byTeam={A:3,B:0};c.state.betsF2={'g:guess':{B:0}};
  assert.strictEqual(run(c)[1],1,'con 2 equipos vale 1');

  // 2) conductor: ventanas, cierre al activar otra ronda y cierre automático al minuto
  const sb={console,JSON,Math,Array,Object,Number,String,Set,Date};sb.window=sb;
  let tick=null;sb.setInterval=f=>{tick=f;return 1;};sb.document={querySelectorAll:()=>[]};
  sb.state={f1:{},f2:{},betsX:{}};sb.TEAMS=['A','B','C'];sb.PLAYERS=['a','b','c'];
  sb.phaseCtx=ph=>({fixture:ph==='f2'?[[1,0,1,0],[2,0,2,0]]:[[1,0,1,0]],store:ph==='f2'?sb.state.f2:sb.state.f1});
  sb.saveState=()=>{};sb.showToast=()=>{};sb.rerenderPhase=()=>{};
  sb.RoundPlan={ids:()=>[],isMarioRound:()=>false};sb.F2_FIXTURE=[];sb.GAMES_F2=[];
  vm.createContext(sb);vm.runInContext(fs.readFileSync(__dirname+'/../common-rounds.js','utf8'),sb);
  assert.strictEqual(sb.openBetsForRound('f2',1),true);
  const w=sb.state.betWindowF2;assert.ok(w.open&&w.closesAt-w.ts===60000,'dura 1 minuto');
  assert.strictEqual(sb.openBetsForCommon('guess'),true);          // activar otra ronda cierra la anterior
  assert.strictEqual(sb.state.betWindowF2.common,'guess');assert.strictEqual(sb.state.betWindowF2.round,0);
  assert.strictEqual(sb.openBetsForCommon('impostor'),false);      // Impostor no tiene apuestas: y cierra las abiertas
  assert.strictEqual(sb.state.betWindowF2.open,false);
  sb.state.individualMode=true;sb.state.commonMode='individual';
  assert.strictEqual(sb.openBetsForCommon('guess'),false,'ronda individual: sin apuestas');
  sb.state.commonMode='teams';
  assert.strictEqual(sb.openBetsForCommon('argentinos'),true);
  sb.state.betWindowF2.closesAt=Date.now()-1;                      // pasó el minuto
  tick();assert.strictEqual(sb.state.betWindowF2.open,false,'el temporizador la cierra');
  sb.state.argentinosRound={byTeam:{A:3}};                          // ronda ya con resultado: no abre
  assert.strictEqual(sb.openBetsForCommon('argentinos'),false);
  console.log('OK: apuestas grupales (puntos 2/1, empates, riesgo propio equipo) y ventana de 1 minuto (abre, cierra al activar otra ronda y por tiempo).');
}
