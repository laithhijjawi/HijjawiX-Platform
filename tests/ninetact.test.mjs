import test from 'node:test';
import assert from 'node:assert/strict';
import {start,play,legal,choose} from '../public/ninetact/engine.js';
test('Classic win, occupied cell, terminal state and draw',()=>{
 const s=[0,3,1,4,2].reduce(play,start());
 assert.equal(s.result,1);
 assert.equal(play(s,6),s);
 assert.equal(legal(play(start(),0),0),false);
 assert.equal([0,1,2,4,3,5,7,6,8].reduce(play,start()).result,2);
});
test('Ultimate routing, closed destination and macro victory',()=>{
 const s=play(start(true),5);
 assert.equal(s.forced,5);
 assert.equal(legal(s,0),false);
 s.boards[0]=2;
 assert.equal(play(s,45).forced,-1);
 const t=start(true);
 t.boards[0]=t.boards[1]=t.cells[18]=t.cells[19]=1;
 assert.equal(play(t,20).result,1);
});
test('AI blocks Classic and respects Ultimate routing',()=>{
 for(const level of [0,1,2]){
   assert.equal(choose([0,4,1].reduce(play,start()),level),2);
   const s=play(start(true),4);
   assert.ok(legal(s,choose(s,level)));
 }
});
