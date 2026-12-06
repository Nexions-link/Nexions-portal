import test from 'node:test';
import assert from 'node:assert/strict';
import {neighborhood,draftsPassed,paymentOptions,simulateTreasury,sciencePoints,pointsFor,ranking,finishConflicts,scaledEffect} from './economy.mjs';
const city=(id,origin=null,opts={})=>({id,origin,coins:3,cards:[],stages:[],stageCount:3,military:[],...opts});
const pay=(c,l,r,cost,args={})=>paymentOptions({city:c,left:l,right:r,target:{cost},...args});
test('draft direction and exact modular neighbours at every valid table size',()=>{
 for(let n=3;n<=7;n++)for(let i=0;i<n;i++){
  const {left,right}=neighborhood(n,i);
  assert.notEqual(left,i);assert.notEqual(left,right);
  assert.equal(draftsPassed(n,i,1),left);assert.equal(draftsPassed(n,i,3),left);assert.equal(draftsPassed(n,i,2),right);
 }
});
test('exact simultaneous trade, flexible units once, both neighbours can buy a resource',()=>{
 const a=city('a','wood',{cards:[{category:'basic',produce:[['ore','stone']]}],coins:3});
 const b=city('b','wood'),c=city('c','ore');
 assert.equal(pay(a,b,c,{resources:['wood','ore','stone']})[0].right,2);
 assert.equal(pay(a,b,c,{resources:['wood','stone','stone']}).length,0);
 assert.equal(pay(a,b,c,{resources:['wood','wood']})[0].left,2);
 assert.deepEqual(simulateTreasury([a,b,c],[{bank:0,left:0,right:0},{bank:0,left:0,right:2},{bank:0,left:2,right:0}]),[7,1,1]);
 assert.throws(()=>simulateTreasury([a,b,c],[{bank:1,left:2,right:1},{bank:0,left:0,right:2},{bank:0,left:2,right:0}]),/beginning/);
});
test('yellow and wonder production stays private; trade discounts apply by direction and type',()=>{
 const a=city('a','ore',{coins:5,cards:[{category:'trade',discounts:[{side:'left',kind:'raw'},{side:'both',kind:'crafted'}]}]});
 const b=city('b','wood',{cards:[{category:'trade',produce:[['cloth','glass']]}],stages:[{produce:['clay']}]});
 const c=city('c','wood',{cards:[{category:'crafted',produce:['cloth']}]});
 assert.deepEqual(pay(a,b,c,{resources:['wood','cloth']}).map(p=>[p.left,p.right]),[[1,1],[0,3]]);
 assert.equal(pay(a,b,c,{resources:['glass']}).length,0);
 assert.equal(pay(a,b,c,{resources:['clay']}).length,0);
 assert.equal(pay(b,a,c,{resources:['glass','clay']})[0].bank,0);
 assert.deepEqual(pay(a,b,c,{coins:9,resources:['glass']},{canFree:true}),[{bank:0,left:0,right:0,supply:[],free:true}]);
});
test('military, science wildcards, all scoring categories, and treasure tie-break',()=>{
 assert.equal(sciencePoints(['gear','tablet','compass']),10);
 assert.equal(sciencePoints(['gear','gear','tablet'],1),13);
 assert.equal(sciencePoints([],2),4);
 const a=city('a','wood',{coins:8,cards:[
  {category:'civic',vp:5},{category:'basic'},{category:'science',science:'gear'},{category:'science',science:'tablet'},
  {category:'trade',vpEffects:[{scope:'self',counter:'cards',categories:['basic'],multiplier:1}]},
  {category:'military',shields:3},{category:'guild',science:'wild',vpEffects:[{scope:'neighbors',counter:'cards',categories:['basic'],multiplier:1}]}
 ],stages:[{vp:2}],stageCount:1});
 const b=city('b','clay',{cards:[{category:'military',shields:2},{category:'basic'}]});
 const c=city('c','ore',{cards:[{category:'basic'}],stages:[{shields:3}]});
 const w=finishConflicts([a,b,c],2);
 assert.deepEqual(w[0].military,[3]);assert.deepEqual(w[1].military,[-1,-1]);assert.deepEqual(w[2].military,[3]);
 assert.deepEqual(pointsFor(w[0],w[1],w[2]),{wonder:2,coins:2,military:3,civic:5,trade:1,science:10,guild:2,total:25});
 assert.equal(scaledEffect({scope:'all',counter:'stages',multiplier:1},a,b,c),2);
 assert.deepEqual(ranking([city('one',null,{coins:5}),city('two',null,{coins:4}),city('three',null,{coins:5})]).winners,['one','three']);
});
