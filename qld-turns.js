(function(root){
  const duration=25000;
  function buzz(current,id,name,ms,stamp){
    if(!current?.fixture?.active||current.fixture.id!==id||current.state!=='open')return;
    const player=(current.fixture.players||[]).find(p=>p.name===name);if(!player)return;
    const queue=Array.isArray(current.queue)?current.queue.slice():[];
    if(queue.some(q=>q.team===player.side))return;
    queue.push({name,team:player.side,ms:ms??null});
    const turn=Number.isInteger(current.turn)?current.turn:0;
    const next=Object.assign({},current,{queue});
    if(!current.winner && queue[turn]){next.winner=queue[turn];next.turnStartedAt=stamp;next.turnMs=duration;if('pausedAt' in next)delete next.pausedAt;}
    return next;
  }
  function remaining(d,now){return d?.winner && Number.isFinite(d.turnStartedAt)?Math.max(0,Math.ceil(((d.turnStartedAt+(d.turnMs||duration))-(Number.isFinite(d.pausedAt)?d.pausedAt:now))/1000)):null;}
  function _closeTurn(current,stamp){
    const turn=current.turn;
    const queue=current.queue||[],nextTurn=turn+1,winner=queue[nextTurn]||null;
    const exhausted=!winner&&queue.length>=(current.fixture.teams||[]).length;
    return Object.assign({},current,{turn:nextTurn,winner,turnStartedAt:winner?stamp:null,pausedAt:null,state:exhausted?'locked':'open',exhausted,verdict:{name:current.winner.name,team:current.winner.team,ok:false,pts:0,ts:stamp}});
  }
  function advance(current,id,turn,now,stamp){
    if(!current?.fixture?.active||current.fixture.id!==id||current.state!=='open'||current.turn!==turn||remaining(current,now)!==0)return;
    return _closeTurn(current,stamp);
  }
  function fail(current,id,turn,stamp){
    if(!current?.fixture?.active||current.fixture.id!==id||current.state!=='open'||current.turn!==turn||!current.winner)return;
    return _closeTurn(current,stamp);
  }
  root.QldTurns={buzz,remaining,advance,fail,duration};
})(typeof window==='undefined'?globalThis:window);
