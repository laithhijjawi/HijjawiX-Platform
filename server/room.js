import {start,play,legal} from '../public/ninetact/engine.js';
export const lifetime=60*60*1000;
export function transition(room,{op,key,ultimate,index,revision},now){
  if(!/^[a-f0-9]{48}$/.test(key)) return {error:400};
  if(!room){
    if(op!=='create') return {error:410};
    room={x:key,o:null,state:start(ultimate===true),revision:0,score:[0,0],expires:now+lifetime};
  }
  if(room.expires<=now) return {error:410};
  if(op==='join'&&!room.o&&key!==room.x) room={...room,o:key,revision:room.revision+1};
  const seat=key===room.x?1:key===room.o?-1:0;
  if(!seat) return {error:403};
  if(op==='play'||op==='again'){
    if(!room.o||revision!==room.revision)return {error:409};
    let state=room.state,score=room.score.slice();
    if(op==='play'){
      if(state.turn!==seat||!Number.isInteger(index)||!legal(state,index))return {error:409};
      state=play(state,index);
      if(Math.abs(state.result)===1)score[seat===1?0:1]++;
    }else{
      if(!state.result||seat!==1)return {error:409};
      state=start(state.boards.length===9);
    }
    room={...room,state,score,revision:revision+1,expires:now+lifetime};
  }
  const {x,o,...view}=room;
  return {room,view:{...view,seat,ready:!!o}};
}
