const fs=require('fs'),vm=require('vm'),assert=require('assert');
const h=fs.readFileSync(__dirname+'/../participante.html','utf8');
function grab(name){const i=h.indexOf('function '+name+'(');assert(i>=0,name);let d=0,j=h.indexOf('{',i);for(let k=j;k<h.length;k++){if(h[k]==='{')d++;else if(h[k]==='}'){d--;if(!d)return h.slice(i,k+1);}}}
const code=['betIsOpen','betTxOpen','betCountdownHtml','guestRoundNumber','guestCommonRoundNumber','guestBetRoundLabel','myBetTallyF2','renderBetCardF2'].map(grab).join('\n');
const sb={console,JSON,Math,Array,Object,Number,String,Set,Date};sb.window=sb;sb.globalThis=sb;
vm.createContext(sb);
vm.runInContext(fs.readFileSync(__dirname+'/../puntos.js','utf8'),sb);
sb.Puntos=sb.window.Puntos;sb.RoundPlan=sb.window.RoundPlan;
sb.TEAMS=['Ana/Beto','Cami/Dani','Eli/Fer'];
sb.F2_FIXTURE=[[1,0,1,0]];sb.latestRules={f2:[{name:'Curling'}]};
sb.escapeHtml=s=>String(s);sb.accOpen=()=>false;sb.gameNameF2=()=>'Curling';sb.betFeedback={};
sb.teamIndexForPlayer=n=>n==='Ana'?0:1;
sb.BET_GROUP_NAMES={guess:'Guess Movies/Songs',argentinos:'100 Argentinos Dicen',qld:'¿Quién lo dijo?'};
sb.BET_GRACE_MS=8000;
vm.runInContext(code,sb);
const now=Date.now();
sb.latestState={f2:{},betsF2:{},betWindowF2:{open:true,round:0,common:'guess',ts:now,closesAt:now+60000}};
let html=sb.renderBetCardF2('Ana',0);
assert(html.includes('data-key="g:guess"')&&html.includes('data-bet="2"'),'botones por equipo');
assert(html.includes('Ana/Beto'.split('/')[0]+' ⭐'),'marca tu equipo');
assert(html.includes('data-bet-countdown'),'cuenta regresiva');
sb.latestState.betWindowF2.closesAt=now-1;                       // venció
html=sb.renderBetCardF2('Ana',0);
assert(!html.includes('data-key="g:guess"'),'vencida: sin botones');
assert(html.includes('Cerradas'),'badge cerradas');
// con resultado: marca de acierto y puntaje
sb.latestState={f2:{},guessRound:{byTeam:{'Ana/Beto':3,'Cami/Dani':1,'Eli/Fer':0}},betsF2:{'g:guess':{Ana:0}},betWindowF2:{open:false,round:0}};
const t=sb.myBetTallyF2('Ana');assert.strictEqual(t.net,2);assert.strictEqual(t.hits,1);
html=sb.renderBetCardF2('Ana',0);assert(html.includes('✓ +2')&&html.includes('ganó Ana'));
// duelo normal sigue andando
sb.latestState={f2:{},betsF2:{},betWindowF2:{open:true,round:1,ts:now,closesAt:now+60000}};
html=sb.renderBetCardF2('Ana',0);assert(html.includes('data-key="1-0-1"'));
console.log('OK participante: render de apuestas grupales, vencimiento, puntaje y duelos.');
