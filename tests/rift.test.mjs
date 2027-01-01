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
