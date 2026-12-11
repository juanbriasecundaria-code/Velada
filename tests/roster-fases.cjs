const assert=require('assert');const fs=require('fs'),vm=require('vm');
const ctx={window:{}};ctx.window=ctx;vm.createContext(ctx);vm.runInContext(fs.readFileSync(__dirname+'/../fases-view.js','utf8'),ctx);
const R=ctx.FasesView.roster,PL=['Ana','Beto','Cami','Dani'],TM=['Ana / Beto','Cami / Dani'];
assert.deepEqual(R({tipo:'individual'},PL,TM),PL,'individual: todos los jugadores del Panel de control');
assert.deepEqual(R({tipo:'individual',out:['Beto']},PL,TM),['Ana','Cami','Dani'],'individual: se saca a quien se excluyó en la fase');
assert.deepEqual(R({tipo:'grupal'},PL,TM),TM,'grupal sin grupos propios: usa los equipos de la Fase grupal');
assert.deepEqual(R({tipo:'grupal',groups:['Ana / Dani','Beto']},PL,TM),['Ana / Dani','Beto'],'grupal con grupos propios');
assert.deepEqual(R({tipo:'grupal',groups:[]},PL,TM),[],'grupos propios vacíos: nadie juega hasta armarlos');
console.log('OK: participantes por fase — individual con exclusiones, grupal con grupos propios o equipos de la Fase grupal.');
