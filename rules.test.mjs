import test from 'node:test';
import assert from 'node:assert/strict';
import {beginGame,move,view,CATALOG,GOALS,takeFixed} from './rules.mjs';
function rng(seed=437){return n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n;};}
const seats=n=>Array.from({length:n},(_,i)=>({id:'s'+i,name:'Игрок '+i}));
const hasError=(f,code)=>assert.throws(f,{code});
const give=(g,i,ref)=>{g.seats[i].hand.push({uid:'test:'+i+':'+ref,ref});return 'test:'+i+':'+ref;};
const tunnel=(g,ref,x,y,rotation=0)=>{const i=g.turn;return move(g,g.seats[i].id,{type:'tunnel',card:give(g,i,ref),x,y,rotation});};
test('physical base deck counts, roles, secret surplus and deal sizes for 3–10 seats',()=>{
 const cards=Object.values(CATALOG);
 assert.equal(cards.filter(x=>x.kind==='tunnel').reduce((n,t)=>n+t.count,0),40);
 assert.equal(cards.filter(x=>x.kind!=='tunnel').reduce((n,t)=>n+t.count,0),27);
 assert.equal(CATALOG.scanner.count,6);assert.equal(CATALOG.collapse.count,3);
 for(let n=3;n<=10;n++){
  const g=beginGame(seats(n),{first:n-1,rng:rng()});
  assert.equal(g.turn,n-1);assert.equal(g.seats.length,n);
  const c=n<=5?6:n<=7?5:4;
  assert.equal(g.deck.length,67-c*n);assert.equal(g.gold.length,28);
  assert.deepEqual(GOALS,[[8,-2],[8,0],[8,2]]);
  for(const s of g.seats){
   const v=view(g,s.id);assert.equal(v.you.hand.length,c);
   assert.ok(v.seats.every(p=>!('role'in p)&&!('hand'in p)&&!('loot'in p)));
   assert.ok(!('goals'in v)&&!('deck'in v)&&!('discard'in v));
   assert.ok(v.board.filter(t=>t.type==='goal').every(t=>!('content'in t)&&!('ports'in t)));
  }
 }
});
test('orientation, connected tunnel, matching neighbors and action permissions',()=>{
 let g=beginGame(seats(3),{rng:rng()});
 const a=g.seats[0],b=g.seats[1];
 const cid=give(g,0,'rail');
 hasError(()=>move(g,b.id,{type:'pass',card:cid}),'not_your_turn');
 hasError(()=>move(g,a.id,{type:'tunnel',card:cid,x:3,y:0,rotation:0}),'invalid_tunnel');
 hasError(()=>move(g,a.id,{type:'tunnel',card:cid,x:1,y:0,rotation:1}),'invalid_tunnel');
 hasError(()=>move(g,a.id,{type:'tunnel',card:cid,x:0,y:1,rotation:0}),'invalid_tunnel');
 g=tunnel(g,'sealed-rail',1,0);
 hasError(()=>tunnel(g,'rail',2,0),'invalid_tunnel');
 g=move(g,b.id,{type:'break',card:give(g,1,'fault-power'),target:'s2'});assert.deepEqual(g.seats[2].blocked,['power']);
 hasError(()=>tunnel(g,'rail',-1,0),'tools_broken');
 g.seats[2].blocked.push('carrier');
 g=move(g,'s2',{type:'repair',card:give(g,2,'dual-cutting'),target:'s2',tool:'power'});
 assert.deepEqual(g.seats[2].blocked,['carrier']);
 const collapse=give(g,0,'collapse');
 hasError(()=>move(g,'s0',{type:'collapse',card:collapse,x:0,y:0}),'invalid_collapse');
 g=move(g,'s0',{type:'collapse',card:collapse,x:1,y:0});assert.ok(!g.board['1,0']);
 g=move(g,'s1',{type:'scan',card:give(g,1,'scanner'),goal:1});
 assert.equal(view(g,'s1').you.scans[1],g.goals[1]);
 assert.deepEqual(view(g,'s0').you.scans,{});
 assert.ok(!('content'in view(g,'s0').events.at(-1)));
});
test('treasure draft still awards drillers if saboteur reaches it, counterclockwise and private',()=>{
 let g=beginGame(seats(5),{rng:rng()});
 g.goals=['rock-a','prize','rock-b'];
 const roles=['driller','driller','saboteur','driller','saboteur'];g.seats.forEach((s,i)=>s.role=roles[i]);
 for(let x=1;x<8;x++)g=tunnel(g,'rail',x,0);
 assert.equal(g.phase,'reward');assert.equal(g.last,1);assert.deepEqual(g.reward.order,[1,0,3]);
 assert.ok(Array.isArray(view(g,'s1').reward));assert.equal(view(g,'s0').reward,null);
 let n=move(g,'s1',{type:'reward',index:0});
 assert.equal(n.turn,0); assert.equal(view(n,'s3').seats[1].score,undefined);
 n=move(n,'s0',{type:'reward',index:0});
 n=move(n,'s3',{type:'reward',index:0});
 assert.equal(n.phase,'intermission');assert.equal(n.seats[2].loot.length,0);
 n=move(n,'s0',{type:'next'},{rng:rng(7)});
 assert.equal(n.turn,2);assert.equal(n.round,2);assert.ok(n.seats.every(s=>Object.keys(s.scans).length===0));
 // Same board geometry, but the last card is laid by a saboteur.
 let b=beginGame(seats(5),{first:1,rng:rng()});b.goals=['rock-a','prize','rock-b'];
 b.seats.forEach((s,i)=>s.role=roles[i]);
 for(let x=1;x<8;x++)b=tunnel(b,'rail',x,0);
 assert.equal(b.last,2);assert.deepEqual(b.reward.order,[1,0,3]);
});
test('black goal may expose a compatible side and play continues',()=>{
 let g=beginGame(seats(3),{rng:rng()});g.goals=['prize','rock-a','rock-b'];
 for(let x=1;x<8;x++)g=tunnel(g,'rail',x,0);
 assert.equal(g.phase,'turn');assert.equal(g.board['8,0'].content,'rock-a');
 assert.ok(g.board['8,0'].ports.includes(3));
});
test('three exhaustion rounds from 3 to 10 players never redraw discards; scores and ties',()=>{
 for(let n=3;n<=10;n++)for(let seed=1;seed<15;seed++){
  const rand=rng(seed);let g=beginGame(seats(n),{rng:rand});
  for(let turn=0;turn<205&&g.phase!=='finished';turn++){
   if(g.phase==='intermission')g=move(g,'s0',{type:'next'},{rng:rand});
   else {const s=g.seats[g.turn];g=move(g,s.id,{type:'pass',card:s.hand[0].uid},{rng:rand});}
  }
  assert.equal(g.round,3);assert.equal(g.phase,'finished');
  assert.equal(g.deck.length,0);assert.equal(g.discard.length,67);
  assert.ok(g.seats.every(s=>s.hand.length===0));
  const result=view(g,'s0');assert.ok(result.winners.length>0);
  assert.ok(result.winners.every(id=>result.seats.find(x=>x.id===id).score===Math.max(...result.seats.map(s=>s.score))));
 }
});
test('pay gold from the real 28-card bank without virtual replacement in every three-round payout path',()=>{
 let active=new Set(['16,8,4']);
 const bag=counts=>counts.flatMap((v,i)=>Array(v).fill(i+1));
 const tag=coins=>[1,2,3].map(v=>coins.filter(c=>c===v).length).join(',');
 for(let round=0;round<3;round++){
  const next=new Set();
  for(const entry of active){
   const [ones,twos,threes]=entry.split(',').map(Number);
   next.add(entry);
   for(const payouts of [[4],[3,3],[3,3,3],[2,2,2,2]]){
    const pool=bag([ones,twos,threes]);
    for(const target of payouts)assert.equal(takeFixed(pool,target).reduce((a,b)=>a+b,0),target);
    next.add(tag(pool));
   }
   for(let n=1;n<=7;n++){
    assert.ok(ones+twos+threes>=n);
    for(let i=0;i<=Math.min(ones,n);i++)for(let j=0;j<=Math.min(twos,n-i);j++){
     const k=n-i-j;
     if(k<=threes)next.add([ones-i,twos-j,threes-k].join(','));
    }
   }
  }
  active=next;
 }
 assert.ok(active.size>100);
});
