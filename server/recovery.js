// Version 6 uses one Hub per room. Only identities and standings survive
// an empty room. Audio and live match snapshots never go into storage.
const grace=600000
const send=(s,event)=>{if(s?.readyState===1)s.send(typeof event==='string'?event:JSON.stringify(event))}
const valid=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max
function unique(raw,id,list){
 const base=Array.from(String(raw||'').normalize('NFC').replace(/[^\p{L}\p{N} _.-]/gu,'').trim().replace(/ +/g,' ')).slice(0,14).join('')||'لاعب '+id
 let name=base,i=2
 while(list.some(p=>p.name.toLowerCase()===name.toLowerCase()))name=base+' · '+i++
 return name
}
export class RecoveryRoom{
 constructor(storage,saved){
  this.db=storage
  this.room=saved
  this.links=new Map()
  this.host=0
  this.match=null
  this.frame=null
  if(saved)for(const p of saved.players)if(!p.until)p.until=Date.now()+grace
 }
 persist(){
  const room=this.room
  if(!room)return
  const ends=room.players.map(p=>p.until).filter(Boolean)
  this.db.put('players',room)
  if(ends.length)this.db.setAlarm(Math.min(...ends))
  else this.db.deleteAlarm()
 }
 expire(){
  if(!this.room)return
  const now=Date.now()
  this.room.players=this.room.players.filter(p=>!p.until||p.until>now)
  if(!this.room.players.length){
   this.room=null;this.db.delete('players');this.db.deleteAlarm()
  }else{this.persist();this.announce()}
 }
 accept(){
  const [client,s]=Object.values(new WebSocketPair())
  s.accept()
  let id=0,time=Date.now(),count=0,last=time
  const timer=setInterval(()=>{
   if(Date.now()-last>(id?16000:8000)){drop();s.close(4000,'Timeout')}
  },4000)
  const drop=()=>{
   clearInterval(timer)
   if(id&&this.links.get(id)===s)this.leave(id)
  }
  s.addEventListener('close',()=>{drop();if(s.readyState!==3)s.close(1000,'Closed')})
  s.addEventListener('error',drop)
  s.addEventListener('message',({data})=>{
   const now=Date.now()
   if(now-time>1000){count=0;time=now}
   if(++count>125||s.readyState!==1)return
   last=now
   if(!id){
    let e
    if(typeof data==='string'&&data.length<512)try{e=JSON.parse(data)}catch{}
    if(e?.t==='hello')id=this.enter(s,e)
    if(!id){clearInterval(timer);s.close(4003,'Unavailable')}
   }else if(this.links.get(id)===s)this.relay(id,data)
  })
  return new Response(null,{status:101,webSocket:client})
 }
 enter(s,e){
  if(this.room?.players.some(p=>p.until&&p.until<=Date.now()))this.expire()
  if(e.role==='host'){
   if(this.room||!valid(e.bots,4)||!valid(e.level,3))return 0
   this.room={bots:e.bots,level:e.level,players:[],rounds:0,cpuWins:0}
  }
  const room=this.room
  if(!room)return 0
  let p
  if(e.role==='resume'){
   p=room.players.find(x=>x.key===e.key)
   if(!p)return 0
  }else{
   if(e.role!=='host'&&(e.role!=='guest'||!this.host||this.match))return 0
   const id=[1,2,3,4,5,6].find(i=>room.players.length<6-room.bots&&!room.players.some(p=>p.id===i))
   if(!id)return 0
   p={id,member:crypto.randomUUID(),key:crypto.randomUUID(),name:unique(e.name,id,room.players),skin:valid(e.skin,99)?e.skin:0,wins:0}
   room.players.push(p)
  }
  const old=this.links.get(p.id)
  if(old){
   this.links.delete(p.id)
   if(this.host===p.id)this.elect()
   old.close(4001,'Reconnected elsewhere')
  }
  p.until=0
  this.links.set(p.id,s)
  if(!this.host)this.host=p.id
  send(s,{t:'ticket',key:p.key})
  this.persist()
  this.announce()
  if(this.match&&this.match.seats.some(a=>a.id===p.id)){
   send(s,this.match)
   if(this.frame)send(s,this.frame)
   if(p.id!==this.host)send(this.links.get(this.host),{t:'refresh'})
  }
  return p.id
 }
 elect(){
  const active=[...this.links.keys()]
  this.host=active.find(id=>this.match?.seats.some(a=>a.id===id))||active[0]||0
  if(!this.host||!this.match?.seats.some(a=>a.id===this.host)){
   this.match=null;this.frame=null
  }
 }
 leave(id){
  this.links.delete(id)
  const p=this.room.players.find(p=>p.id===id)
  if(p)p.until=Date.now()+grace
  if(this.host===id)this.elect()
  this.persist();this.announce()
 }
 seats(){
  return this.room.players.map(({id,name,skin,wins,member})=>({id,name,skin,wins,member,away:!this.links.has(id)})).sort((a,b)=>a.id-b.id)
 }
 announce(){
  const {bots,level,rounds,cpuWins}=this.room,seats=this.seats()
  for(const [you,s] of this.links)send(s,{t:'roster',seats,bots,level,rounds,cpuWins,you,host:this.host,playing:!!this.match})
 }
 relay(id,data){
  const owner=this.links.get(this.host),sender=this.links.get(id)
  if(typeof data!=='string'){
   if(data.byteLength!==1920)return
   const frame=new Uint8Array(1922);frame[0]=id;frame.set(new Uint8Array(data),2)
   for(const [other,s] of this.links)if(other!==id&&s.readyState===1)s.send(frame.buffer)
   return
  }
  if(data.length>(id===this.host?245760:512))return
  let e
  try{e=JSON.parse(data)}catch{return}
  if(e?.t==='ping')return send(sender,{t:'pong'})
  if(e?.t==='leave'){this.leave(id);sender.close(1000,'Left');return}
  if(id!==this.host){
   if(e?.t==='turn'&&Number.isFinite(e.angle)&&this.match)send(owner,{t:'turn',id,angle:e.angle})
   return
  }
  const room=this.room
  if(e?.t==='configure'){
   if(this.match||!valid(e.bots,4)||!valid(e.level,3)||e.bots+room.players.length>6){
    send(owner,{t:'settings',ok:false});return
   }
   room.bots=e.bots;room.level=e.level
   this.persist();this.announce();send(owner,{t:'settings',ok:true});return
  }
  if(e?.t==='kick'||e?.t==='transfer'){
   const target=room.players.find(p=>p.id===e.target&&p.member===e.member)
   if(!target||target.id===id)return
   const peer=this.links.get(target.id)
   if(e.t==='transfer'){
    if(!peer||this.match&&!this.match.seats.some(p=>p.id===target.id))return
    this.host=target.id
   }else{
    this.links.delete(target.id)
    room.players=room.players.filter(p=>p!==target)
    if(peer){send(peer,{t:'kicked'});peer.close(4004,'Removed')}
    this.persist()
   }
   this.announce();return
  }
  if(e?.t==='begin'&&!this.match&&this.links.size>=2){
   this.frame=null
   this.match={t:'begin',seats:this.seats().filter(p=>!p.away),bots:room.bots,paint:valid(e.paint,5)?e.paint:0}
   for(const s of this.links.values())send(s,this.match)
   return
  }
  if(e?.t!=='state'||!this.match)return
  const seats=this.match.seats
  if(!Array.isArray(e.a)||e.a.length!==seats.length+room.bots)return
  if(!e.end)this.frame={...e,rows:e.rows||this.frame?.rows}
  for(const [other,s] of this.links)if(other!==id)send(s,data)
  if(e.end){
   const winner=e.end.id
   if(valid(winner,e.a.length)&&(winner||room.bots)){
    room.rounds++
    if(winner===0||winner>seats.length)room.cpuWins++
    else{
     const player=room.players.find(p=>p.id===seats[winner-1].id)
     if(player)player.wins++
    }
   }
   this.match=null;this.frame=null;this.persist();this.announce()
  }
 }
}
