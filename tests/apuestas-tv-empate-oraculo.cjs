// Revelación en TV (conteos sin nombres), premio Mejor apostador (Oráculo) y datos para el aviso de empate.
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const mk=()=>{const C=vm.createContext({console,JSON,Math,Array,Object,Number,String,Set,Date,Promise,setTimeout,clearTimeout});C.globalThis=C;C.window=C;return C;};
const run=(C,f)=>vm.runInContext(fs.readFileSync(__dirname+'/../'+f,'utf8'),C);

// ---- Mejor apostador ----
let C=mk();run(C,'puntos.js');run(C,'fases-view.js');const Puntos=C.Puntos;
const teams=['Ana/Beto','Cami/Dani','Eli/Fer','Gus/Hugo'], players=['Ana','Beto','Cami','Dani','Eli','Fer','Gus','Hugo'];
const tfp=n=>Math.floor(players.indexOf(n)/2);
const fixture=[[1,0,1,0],[1,2,3,0],[2,0,2,0],[2,1,3,0]];
const state={f1:{},f2:{'1-0-1':{winner:0},'1-2-3':{winner:2},'2-0-2':{winner:2},'2-1-3':{winner:'empate'}},
  betsF2:{'1-0-1':{Ana:0,Cami:1},'1-2-3':{Ana:2,Cami:2},'2-0-2':{Ana:0,Cami:2},'2-1-3':{Ana:1,Cami:1}}};
const ctx={state,players,teams,f2Fixture:fixture,f2Byes:{},qldTeamPoints:{},teamIndexForPlayer:tfp};
const ap=Puntos.apostadores(ctx);
const by=Object.fromEntries(ap.map(x=>[x.name,x]));
assert.strictEqual(ap[0].name,'Ana','Ana es la mejor apostadora');
assert.strictEqual(by.Ana.net,2);assert.strictEqual(by.Ana.lost,0);
// Cami: ronda 1 acierta 1 pero pierde su propio duelo (se anula esa ronda); ronda 2 acierta 1 (se mantiene)
assert.strictEqual(by.Cami.net,1);assert.strictEqual(by.Cami.lost,1);
// el empate no cuenta como acierto ni fallo
assert.strictEqual(by.Ana.hits+by.Ana.misses,3,'empate excluido');
// equipos usa la misma cuenta
const eq=Puntos.equipos(ctx).map(p=>p.betsF2||0);
assert.strictEqual(eq[0],2);assert.strictEqual(eq[1],1);

// ---- Revelación en TV ----
C=mk();
C.state={betsF2:{'1-0-1':{Ana:0,Beto:0,Cami:1},'g:guess':{Ana:0,Beto:1,Cami:1,Dani:1}},betsX:{}};
C.TEAMS=teams;C.PLAYERS=players;C.BET_GROUP_NAMES={guess:'Guess Movies/Songs'};
C.phaseCtx=ph=>({fixture:fixture,games:['Curling'],roster:teams,store:{},label:''});
C.saveState=()=>{};C.rerenderPhase=()=>{};C.showToast=()=>{};
// cargar solo betRevealFor desde common-rounds.js
const src=fs.readFileSync(__dirname+'/../common-rounds.js','utf8');
const a=src.indexOf('window.betRevealFor=function'),b=src.indexOf('// Trae las apuestas más frescas');
vm.runInContext(src.slice(a,b),C);
let rv=C.betRevealFor('f2',{open:false,round:1});
assert.strictEqual(rv.kind,'duel');assert.strictEqual(rv.rows.length,1,'solo duelos con apuestas');
assert.strictEqual(rv.rows[0].ca,2);assert.strictEqual(rv.rows[0].cb,1);assert.strictEqual(rv.bettors,3);
assert(!/Ana|Beto/.test(JSON.stringify(rv).replace(/Ana\/Beto|Cami\/Dani/g,'')),'no viajan nombres de apostadores');
rv=C.betRevealFor('f2',{open:false,round:0,common:'guess'});
assert.strictEqual(rv.kind,'group');assert.deepStrictEqual(Array.from(rv.rows[0].teams.map(t=>t.c)),[1,3,0,0]);
assert.strictEqual(C.betRevealFor('f2',{open:false,round:2}),null,'sin apuestas: no hay revelación');
assert.strictEqual(C.betRevealFor('f1',{open:false,round:1}),null,'Impostor no tiene apuestas');

// ---- Pantallas: la TV, el panel y los celulares tienen los textos/hooks ----
const tv=fs.readFileSync(__dirname+'/../tv.html','utf8');
assert(/function tvBetReveal/.test(tv)&&/tvEmpateAviso\(state\)/.test(tv)&&/no suman ni restan/.test(tv));
const v=fs.readFileSync(__dirname+'/../velada.html','utf8');
assert(/state\.empateAviso = \{/.test(v)&&/El Oráculo/.test(v)&&/publishBetReveal\('f2'/.test(v));
const p=fs.readFileSync(__dirname+'/../participante.html','utf8');
assert((p.match(/no suma ni resta/g)||[]).length>=4);
console.log('OK: revelación TV, Mejor apostador (Oráculo) y aviso de empate.');
