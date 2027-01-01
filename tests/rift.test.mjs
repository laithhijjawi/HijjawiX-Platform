import test from 'node:test'
import assert from 'node:assert/strict'
import {relay} from '../server/rift.js'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'

test('RIFT supports two to six total starting positions',()=>{
 const scope=vm.createContext({Audio:class{setAttribute(){} }})
 vm.runInContext(readFileSync('public/rift/squad.js','utf8')+';this.accept=validCount',scope)
 for(const n of [0,1,2,3,4]){
  const points=scope.slotsFor(n)
  assert.equal(scope.accept(n),true)
  assert.equal(points.length,n+2)
  for(const [x,y] of points)assert.equal(points.filter(([u,v])=>Math.hypot(u-x,v-y)<14).length,1)
 }
 for(const n of [null,'4',5,1.1,-1])assert.equal(scope.accept(n),false)
})
test('Legacy duel relay restricts game updates to host and relays only valid-sized mic frames',()=>{
 const received=[]
 const ctx={getTags:s=>[s.role],getWebSockets:r=>[{readyState:1,send:data=>received.push([r,data])}]}
 const s={role:'guest',deserializeAttachment:()=>({time:Date.now(),count:0}),serializeAttachment(){}}
 relay(ctx,s,'{"t":"state"}')
 relay(ctx,s,'{"t":"paired"}')
 relay(ctx,s,new ArrayBuffer(100))
 assert.equal(received.length,0)
 relay(ctx,s,'{"t":"turn","angle":1}')
 assert.equal(received[0][0],'host')
 s.role='host'
 relay(ctx,s,new ArrayBuffer(1920))
 relay(ctx,s,'{"t":"state"}')
 assert.equal(received.length,3)
 assert.equal(received[1][0],'guest')
})
test('Six seats share tagged voice, isolated steering, and rematches',()=>{
 const players=Array.from({length:6},(_,i)=>{
  let a={id:i+1,group:true,bots:0,count:0,time:Date.now(),playing:false}
  return {readyState:1,inbox:[],send(d){this.inbox.push(d)},deserializeAttachment:()=>({...a}),serializeAttachment:v=>{a=v}}
 })
 const ctx={getWebSockets:()=>players}
 const [host,guest]=players
 relay(ctx,guest,'{"t":"begin"}')
 assert.equal(host.inbox.length,0)
 relay(ctx,host,'{"t":"begin"}')
 for(const p of players)assert.equal(JSON.parse(p.inbox.pop()).seats.length,6)
 relay(ctx,guest,'{"t":"turn","id":1,"angle":0.5}')
 assert.equal(JSON.parse(host.inbox.pop()).id,2)
 for(const p of players)relay(ctx,p,new ArrayBuffer(1920))
 for(const [i,p] of players.entries()){
  assert.deepEqual(p.inbox.map(data=>new Uint8Array(data)[0]),[1,2,3,4,5,6].filter(n=>n!==i+1))
 }
 relay(ctx,host,'{"t":"state","end":{"id":4}}')
 assert.equal(host.deserializeAttachment().playing,false)
 relay(ctx,host,'{"t":"begin"}')
 assert.equal(host.deserializeAttachment().playing,true)
})

test('Elite cuts exposed tracks, retreats under pressure and plans within bounds',()=>{
 const js=readFileSync('public/rift/g1.js','utf8')
 const N=144,land=new Uint8Array(N*N)
 const a={id:1,x:30.5,y:30.5,plan:[],path:[]}
 const b={id:2,x:40.5,y:30.5,angle:0,path:[30*N+34]}
 const box={N,land,rows:[[30,30,1,1],[12,30,1,2]],actors:[a,b],elapsed:0,
  cell:(x,y)=>Math.floor(y)*N+Math.floor(x),direct:(p,ang)=>{p.goal=ang}}
 vm.runInNewContext(js.slice(js.indexOf('function refuge('),js.indexOf('function bot(')),box)
 box.elite(a)
 assert.equal(a.tactic,'cut')
 assert.equal(a.plan[0][0],34.5)
 a.x=45.5;a.path=[30*N+39];b.path=[];box.elapsed=1
 box.elite(a)
 assert.equal(a.tactic,'guard')
 assert.equal(a.plan[0][0],30.5)
 a.x=30.5;a.path=[];b.dead=true;box.elapsed=2
 box.elite(a)
 assert.equal(a.tactic,'expand')
 assert.ok(a.plan.every(([x,y])=>x>=1&&y>=1&&x<N&&y<N))
})

test('Room wins use the starting lineup, reject duplicate ends and never pass to replacements',()=>{
 const socket=id=>{
  let info={id,group:true,bots:1,skin:0,time:Date.now(),count:0}
  return {readyState:1,deserializeAttachment:()=>({...info}),serializeAttachment:v=>{info=v},send(s){this.last=JSON.parse(s)}}
 }
 const players=[socket(1),socket(3),socket(5)],ctx={getWebSockets:()=>players}
 const [owner,guest,winner]=players
 const write=(p,data)=>relay(ctx,p,JSON.stringify(data))
 write(owner,{t:'name',value:' ليث '})
 write(guest,{t:'name',value:'ليث'})
 write(winner,{t:'name',value:'نور<script>'})
 assert.deepEqual(owner.last.seats.map(s=>s.name),['ليث','ليث · 2','نورscript'])
 write(owner,{t:'begin'})
 players.splice(1,1)
 const end={t:'state',end:{id:3}}
 write(owner,end);write(owner,end)
 assert.equal(owner.last.rounds,1)
 assert.equal(owner.last.seats[1].wins,1)
 players.push(socket(3))
 write(owner,{t:'begin'})
 write(owner,{t:'state',end:{id:1}})
 assert.deepEqual(owner.last.seats.map(s=>s.wins),[1,0,1])
 write(owner,{t:'begin'})
 write(owner,{t:'state',end:{id:0}})
 assert.equal(owner.last.cpuWins,1)
 assert.equal(owner.last.rounds,3)
})
test('Timed pickups cancel opposites and only a direct contact triggers a live bomb',()=>{
 const js=readFileSync('public/rift/g1.js','utf8')
 const a={id:1,x:50,y:50,fx:Array(6).fill(0)},b={id:2,x:51,y:50,fx:Array(6).fill(0)}
 const hits=[]
 const scope=vm.createContext({elapsed:1,actors:[a,b],me:a,tone(){},result:null,crash:(actor,killer)=>hits.push([actor.id,killer])})
 vm.runInContext(js.slice(js.indexOf('const items=['),js.indexOf('function paintItems('))+';nextWave=100;this.queue=pickups',scope)
 for(const i of [0,1,2])scope.take(a,{i})
 assert.deepEqual(a.fx,[13,11,6,0,0,0])
 for(const i of [4,5])scope.take(a,{i})
 assert.deepEqual(a.fx,[13,0,0,0,6,8])
 scope.queue.push({i:3,x:50,y:50,until:1},{i:3,x:60,y:50,until:21})
 scope.itemStep()
 assert.equal(scope.queue.length,1)
 assert.equal(hits.length,0)
 a.x=60;b.x=61
 scope.itemStep()
 assert.deepEqual(hits,[[1,null]])
 assert.equal(scope.queue.length,0)
})
