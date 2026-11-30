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
