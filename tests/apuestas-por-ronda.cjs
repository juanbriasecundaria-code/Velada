// Regla: si apostás a tu propio duelo y lo perdés, se anulan SOLO los puntos de apuestas de esa ronda.
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const P=vm.createContext({console,JSON,Math,Array,Object,Number,String,Set});P.globalThis=P;
vm.runInContext(fs.readFileSync(__dirname+'/../puntos.js','utf8'),P);
const Puntos=vm.runInContext('(typeof window!==\"undefined\"?window:globalThis).Puntos||globalThis.Puntos',P);
const teams=['A','B','C','D'];
const fixture=[[1,0,1,0],[1,2,3,0],[2,0,2,0],[2,1,3,0]];
const mk=()=>({state:{f1:{},f2:{'1-0-1':{winner:0},'1-2-3':{winner:2},'2-0-2':{winner:2},'2-1-3':{winner:1}},betsF2:{}},
  players:teams.slice(),teams:teams.slice(),f2Fixture:fixture,f2Byes:{},rules:null,qldTeamPoints:{},fullNames:{},teamIndexForPlayer:n=>teams.indexOf(n)});
const bets=c=>Puntos.equipos(c).map(p=>p.betsF2||0);

// Ronda 1: A acierta 2 (uno es su propio duelo y lo gana). Ronda 2: acierta 1 ajeno y pierde su propio duelo.
let c=mk();
c.state.betsF2={'1-0-1':{A:0},'1-2-3':{A:2},'2-0-2':{A:0},'2-1-3':{A:1}};
assert.strictEqual(bets(c)[0],2,'conserva los 2 pts de la ronda 1; pierde solo los de la ronda 2');

// Ronda con 3 pts acertados y se pierde el propio duelo en esa misma ronda: solo se pierden esos 3.
c=mk();
c.state.f2={'1-0-1':{winner:0},'1-2-3':{winner:2},'2-0-2':{winner:2},'2-1-3':{winner:1},'2-0-3':{winner:0}};
c.f2Fixture=fixture.concat([[2,0,3,0]]);
c.state.betsF2={'1-0-1':{A:0},'1-2-3':{A:2},'2-1-3':{A:1},'2-0-3':{A:0},'2-0-2':{A:0}};
assert.strictEqual(bets(c)[0],2,'ronda 2 (3 aciertos con su duelo perdido) se anula; ronda 1 (2) queda');

// Sin perder lo propio, suma todo.
c=mk();c.state.betsF2={'1-0-1':{A:0},'1-2-3':{A:2},'2-1-3':{A:1}};
assert.strictEqual(bets(c)[0],3);

// Perder lo propio en una ronda sin otros aciertos no resta nada de otras rondas.
c=mk();c.state.betsF2={'1-2-3':{A:2},'2-0-2':{A:0}};
assert.strictEqual(bets(c)[0],1);
console.log('OK apuestas por ronda: perder lo propio solo anula esa ronda.');
