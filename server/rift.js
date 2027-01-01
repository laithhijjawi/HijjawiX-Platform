// Keep 4.0 duels separate from the group protocol during upgrades.
import * as duel from './duel.js'
const live=ctx=>ctx.getWebSockets().filter(s=>s.readyState===1)
const send=(s,event)=>{if(s.readyState===1)s.send(JSON.stringify(event))}
const meta=s=>s.deserializeAttachment()
function nickname(raw,id,players){
 const value=String(raw||'').normalize('NFC').replace(/[^\p{L}\p{N} _.-]/gu,'').trim().replace(/ +/g,' ')
 const base=Array.from(value).slice(0,14).join('')||'لاعب '+id
 const taken=new Set(players.map(p=>meta(p).name?.toLowerCase()))
 let name=base,n=2
 while(taken.has(name.toLowerCase()))name=base+' · '+n++
 return name
}
function roster(players){
 return players.map(meta).sort((a,b)=>a.id-b.id).map(({id,skin,name,wins})=>({id,skin,name,wins:wins||0}))
}
function announce(players,bots){
 const seats=roster(players),{level,rounds=0,cpuWins=0}=meta(players.find(s=>meta(s).id===1))
 for(const s of players)send(s,{t:'roster',seats,bots,level,rounds,cpuWins,you:meta(s).id})
}
export function openSeat(ctx,req){
 const params=new URL(req.url).searchParams,host=params.get('role')==='host'
 const players=live(ctx),owner=players.find(s=>ctx.getTags(s).includes('host'))
 const unavailable=()=>new Response('Room unavailable',{status:409})
 if(params.get('v')!=='5')return players.some(s=>meta(s)?.group)?unavailable():duel.openSeat(ctx,req)
 const room=owner&&meta(owner)
 if(host?players.length:!room?.group||room.playing||players.length>=6-room.bots)return unavailable()
 const bots=host?Number(params.get('bots')):room.bots
 if(!Number.isInteger(bots)||bots<0||bots>4)return unavailable()
 const id=[1,2,3,4,5,6].find(n=>!players.some(s=>meta(s).id===n))
 const [client,s]=Object.values(new WebSocketPair())
 ctx.acceptWebSocket(s,[host?'host':'guest'])
 const skin=Number(params.get('skin'))
 const level=params.get('level')
 s.serializeAttachment({id,name:nickname('',id,players),wins:0,level:host&&/^[0-3]$/.test(level)?Number(level):null,group:true,bots,playing:false,skin:Number.isInteger(skin)&&skin>=0&&skin<100?skin:0,time:Date.now(),count:0})
 announce([...players,s],bots)
 return new Response(null,{status:101,webSocket:client})
}
export function relay(ctx,s,data){
 const info=meta(s)
 if(!info?.group)return duel.relay(ctx,s,data)
 const now=Date.now()
 if(now-info.time>=1000){info.time=now;info.count=0}
 if(++info.count>125)return
 s.serializeAttachment(info)
 const players=live(ctx),owner=players.find(p=>meta(p).id===1)
 if(!owner||!players.includes(s))return
 if(typeof data!=='string'){
  if(data.byteLength!==1920)return
  // Tag each stream at the relay, never trust client-supplied speaker IDs.
  const frame=new Uint8Array(1922)
  frame[0]=info.id;frame.set(new Uint8Array(data),2)
  for(const p of players)if(p!==s)p.send(frame.buffer)
  return
 }
 if(data.length>(s===owner?245760:512))return
 let e
 try{e=JSON.parse(data)}catch{return}
 if(e?.t==='ping')return send(s,{t:'pong'})
 if(e?.t==='name'&&!info.named&&!meta(owner).playing&&typeof e.value==='string'){
  info.name=nickname(e.value,info.id,players.filter(p=>p!==s))
  info.named=true;s.serializeAttachment(info)
  announce(players,meta(owner).bots)
  return
 }
 if(s!==owner){
  if(e?.t==='turn'&&Number.isFinite(e.angle)&&meta(owner).playing)send(owner,{t:'turn',id:info.id,angle:e.angle})
  return
 }
 if(e?.t==='begin'&&!info.playing){
  if(players.length<2)return announce(players,info.bots)
  info.playing=true;info.lineup=roster(players).map(p=>p.id);s.serializeAttachment(info)
  const start={t:'begin',seats:roster(players),bots:info.bots,paint:e.paint}
  for(const p of players)send(p,start)
 }else if(e?.t==='state'&&info.playing){
  for(const p of players)if(p!==owner)p.send(data)
  if(e.end){
   // Actor order is frozen on launch, even when a seat becomes vacant.
   const id=e.end.id,lineup=info.lineup||[]
   info.playing=false
   if(Number.isInteger(id)&&id>=0&&id<=lineup.length+info.bots&&(id||info.bots)){
    info.rounds=(info.rounds||0)+1
    if(id===0||id>lineup.length)info.cpuWins=(info.cpuWins||0)+1
    else{
     const winner=players.find(p=>meta(p).id===lineup[id-1])
     if(winner===owner)info.wins=(info.wins||0)+1
     else if(winner){
      const w=meta(winner);w.wins=(w.wins||0)+1;winner.serializeAttachment(w)
     }
    }
   }
   s.serializeAttachment(info);announce(players,info.bots)
  }
 }
}
export function release(ctx,s){
 const info=meta(s)
 if(!info?.group)return duel.release(ctx,s)
 const others=live(ctx).filter(p=>p!==s)
 if(info.id===1){
  for(const p of others)p.close(1000,'Host left')
 }else{
  const host=others.find(p=>meta(p).id===1)
  if(host)announce(others,meta(host).bots)
 }
 if(s.readyState!==3)s.close(1000,'Left room')
}
