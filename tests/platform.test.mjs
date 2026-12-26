import test from 'node:test';
import assert from 'node:assert/strict';
import {transition,lifetime} from '../server/room.js';
import {defaults,product,sitemap,valid} from '../server/catalog.js';
test('Only two seats, correct turn and revision, no seat keys in view',()=>{
 const key='a'.repeat(48),guest='b'.repeat(48);
 const host=transition(null,{op:'create',key,ultimate:true},0);
 assert.equal(host.view.ready,false);
 assert.equal(transition(host.room,{op:'play',key,index:0,revision:0},1).error,409);
 const joined=transition(host.room,{op:'join',key:guest},2);
 assert.equal(joined.view.seat,-1);
 assert.ok(!JSON.stringify(joined.view).includes(key));
 assert.equal(transition(joined.room,{op:'join',key:'c'.repeat(48)},3).error,403);
 const m={op:'play',key,index:4,revision:1};
 assert.equal(transition(joined.room,{...m,key:guest},4).error,409);
 const played=transition(joined.room,m,5);
 assert.equal(played.view.state.forced,4);
 assert.equal(transition(played.room,{...m,key:guest},6).error,409);
 assert.equal(transition(played.room,{...m,key:guest,revision:2},7).error,409);
 assert.equal(transition(played.room,{op:'state',key},lifetime+6).error,410);
});
test('Every product has a canonical page, valid links and sitemap entry',()=>{
 for(const app of defaults){
  assert.ok(valid(app),app.id);
  const url='https://hijjawix.com/apps/'+app.id+'/';
  assert.ok(sitemap(defaults).includes(url)&&product(app).includes(url));
 }
 assert.equal(valid({...defaults[0],url:'javascript:alert(1)'}),false);
 assert.equal(valid({...defaults[0],url:'//other.com'}),false);
 assert.ok(!product({...defaults[0],ar:'<script>'}).includes('<script>'));
});
