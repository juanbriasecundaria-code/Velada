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
