import test from 'node:test'
import assert from 'node:assert/strict'
import {relay} from '../server/rift.js'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'

test('RIFT rooms have two human seats and 0–4 extra launch sites',()=>{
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
test('Relay restricts game updates to host and relays only valid-sized mic frames',()=>{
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
