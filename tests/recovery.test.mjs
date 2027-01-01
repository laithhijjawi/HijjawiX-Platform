import {test} from 'node:test'
import assert from 'node:assert/strict'
import {RecoveryRoom} from '../server/recovery.js'
const db=()=>({
 put(k,v){this.value=structuredClone(v)},delete(){this.value=null},
 setAlarm(t){this.expires=t},deleteAlarm(){this.expires=null}
})
function socket(){
 return {readyState:1,events:[],send(s){this.events.push(JSON.parse(s))},close(code){this.code=code;this.readyState=3}}
}
const enter=(room,role,name,key)=>{
 const s=socket()
 s.id=room.enter(s,{role,name,key,skin:0,level:3,bots:0})
 s.token=s.events.find(e=>e.t==='ticket')?.key
 return s
}
const event=(room,id,e)=>room.relay(id,JSON.stringify(e))
test('A returning player keeps wins, a replacement cannot claim them with a name',()=>{
 const storage=db(),room=new RecoveryRoom(storage)
 const a=enter(room,'host','ليث'),b=enter(room,'guest','نور')
 event(room,a.id,{t:'begin'})
 event(room,a.id,{t:'state',a:[[],[]],end:{id:1}})
 room.leave(a.id)
 assert.equal(room.host,b.id)
 assert.equal(enter(room,'resume','ليث','wrong').id,0)
 assert.ok(!JSON.stringify(b.events).includes(a.token))
 const stranger=enter(room,'guest','ليث')
 assert.notEqual(stranger.id,a.id)
 assert.equal(room.seats().find(p=>p.id===stranger.id).wins,0)
 const back=enter(room,'resume','',a.token)
 assert.equal(back.id,a.id)
 assert.equal(room.host,b.id)
 assert.equal(room.seats()[0].wins,1)
 assert.equal(room.seats()[0].name,'ليث')
})
test('Mid-round takeover preserves score mapping, snapshot and host authority',()=>{
 const room=new RecoveryRoom(db()),a=enter(room,'host','A'),b=enter(room,'guest','B'),c=enter(room,'guest','C')
 event(room,1,{t:'begin'})
 event(room,1,{t:'state',a:[[],[],[]],rows:[[2,5,9,2]]})
 event(room,1,{t:'state',a:[[],[],[]],time:13,rows:null})
 room.leave(1)
 assert.equal(room.host,2)
 const back=enter(room,'resume','',a.token)
 assert.equal(back.events.at(-1).time,13)
 assert.deepEqual(back.events.at(-1).rows,[[2,5,9,2]])
 event(room,1,{t:'state',a:[[],[],[]],end:{id:1}})
 assert.equal(room.room.rounds,0)
 event(room,b.id,{t:'state',a:[[],[],[]],end:{id:c.id}})
 assert.equal(room.seats()[2].wins,1)
 assert.equal(room.room.rounds,1)
})
test('Empty room can reopen with stored wins, then expires automatically',()=>{
 const storage=db(),room=new RecoveryRoom(storage)
 const a=enter(room,'host','A'),b=enter(room,'guest','B')
 event(room,1,{t:'begin'})
 event(room,1,{t:'state',a:[[],[]],end:{id:2}})
 room.leave(a.id);room.leave(b.id)
 assert.ok(storage.expires>Date.now()+599000)
 const reopened=new RecoveryRoom(storage,storage.value)
 assert.equal(enter(reopened,'resume','',b.token).id,2)
 assert.equal(reopened.host,2)
 assert.equal(reopened.seats()[1].wins,1)
 reopened.leave(2)
 for(const p of reopened.room.players)p.until=Date.now()-1
 reopened.expire()
 assert.equal(storage.value,null)
 assert.equal(enter(reopened,'resume','',a.token).id,0)
})
test('Room controls require host, room capacity and current seat identity',()=>{
 const room=new RecoveryRoom(db()),a=enter(room,'host','A'),b=enter(room,'guest','B'),c=enter(room,'guest','C')
 const config={t:'configure',bots:2,level:1}
 event(room,b.id,config)
 event(room,a.id,{...config,bots:4})
 assert.equal(room.room.bots,0)
 event(room,a.id,config)
 assert.equal(room.room.bots,2)
 event(room,a.id,{t:'begin'})
 event(room,a.id,{...config,bots:0})
 assert.equal(room.room.bots,2)
 const [first,second]=room.seats()
 event(room,a.id,{t:'transfer',target:b.id,member:second.member})
 assert.equal(room.host,b.id)
 event(room,b.id,{t:'kick',target:a.id,member:second.member})
 assert.equal(room.seats().length,3)
 event(room,b.id,{t:'kick',target:a.id,member:first.member})
 assert.equal(room.seats().length,2)
 assert.equal(enter(room,'resume','',a.token).id,0)
})
