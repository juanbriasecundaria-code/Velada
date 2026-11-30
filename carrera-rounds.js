/* Carrera de Mentes: lógica pura de la hoja (sin DOM ni red).
   Soporta 2 a 4 equipos: cada celular ve sus propias coronas y las de
   TODOS sus rivales (antes era un único "rival"; ahora es un mapa por lado). */
(function(root){
  'use strict';
  const CATS=[
    {k:'C',n:'Celeste / Azul',s:'Historia y Geografía',e:'🌍',c:'#5ec8ff'},
    {k:'A',n:'Amarillo',s:'Naturaleza y Ciencia',e:'🔬',c:'#ffd23f'},
    {k:'M',n:'Marrón',s:'Artes',e:'🎨',c:'#c08a5e'},
    {k:'R',n:'Rosa',s:'Entretenimiento y Espectáculos',e:'🎬',c:'#ff7eb6'},
    {k:'V',n:'Verde',s:'Deportes y Juegos',e:'⚽',c:'#4cdb7a'}
  ];
  const fresh=(target,mins)=>({cells:CATS.map(()=>[0,0,0]),rivals:{},target:target||3,mins:mins||0,endAt:null,hist:[],over:null});
  const crowns=cells=>cells.filter(r=>r.every(Boolean)).length;
  // Convierte una hoja vieja (un solo "rival" número) al formato nuevo (mapa de rivales).
  function migrate(s){
    if(s && s.rivals===undefined){
      s.rivals=(typeof s.rival==='number')?{b:s.rival}:{};
      delete s.rival;
    }
    return s;
  }
  // Resultado desde el punto de vista del equipo de este celular, comparado contra
  // el mejor de los rivales conocidos (con 2 equipos esto es idéntico a antes).
  function evaluate(s,now){
    const own=crowns(s.cells), rivalVals=Object.values(s.rivals||{});
    const maxRival=rivalVals.length?Math.max.apply(null,rivalVals):0;
    const anyReached=own>=s.target||rivalVals.some(v=>v>=s.target);
    if(anyReached){
      const kind=own===maxRival?'draw':own>maxRival?'win':'lose';
      return {kind,reason:'coronas'};
    }
    if(s.endAt&&now>=s.endAt)return {kind:own===maxRival?'draw':own>maxRival?'win':'lose',reason:'tiempo'};
    return null;
  }
  function settle(s,now){ if(!s.over){const r=evaluate(s,now);if(r)s.over=r;} return s; }
  function toggle(s,r,i,now){
    if(s.over||!s.cells[r]||i<0||i>2)return s;
    s.cells[r][i]=s.cells[r][i]?0:1;s.hist.push({t:'c',r,i});
    return settle(s,now||Date.now());
  }
  function setRival(s,side,d,now){
    if(s.over)return s;
    const cur=s.rivals[side]||0, next=Math.max(0,Math.min(9,cur+d)); if(next===cur)return s;
    s.hist.push({t:'r',side,d:next-cur});s.rivals[side]=next;
    return settle(s,now||Date.now());
  }
  function undo(s){
    const h=s.hist.pop(); if(!h)return s;
    if(h.t==='c')s.cells[h.r][h.i]=s.cells[h.r][h.i]?0:1; else s.rivals[h.side]=Math.max(0,(s.rivals[h.side]||0)-h.d);
    s.over=null; return s; // deshacer reabre la partida
  }
  // Coronas de UN rival recibidas en vivo: reemplazan al contador manual de ese lado.
  function applyRival(s,side,n,now){
    n=Math.max(0,Math.min(9,n|0)); if(n===(s.rivals[side]||0))return s;
    s.rivals[side]=n; s.hist=s.hist.filter(h=>!(h.t==='r'&&h.side===side)); s.over=null;
    return settle(s,now||Date.now());
  }
  function restart(s){ return fresh(s.target,s.mins); }
  root.CarreraLogic={CATS,fresh,crowns,migrate,evaluate,settle,toggle,setRival,applyRival,undo,restart};
  if(typeof module!=='undefined')module.exports=root.CarreraLogic;
})(typeof window==='undefined'?globalThis:window);
