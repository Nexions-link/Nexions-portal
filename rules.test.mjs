import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog} from './catalog.mjs';
import {wonders} from './wonders.mjs';
import {beginGame,move,view} from './rules.mjs';
import {draftsPassed} from './economy.mjs';
const players=n=>Array.from({length:n},(_,i)=>({id:'p'+i,name:'Дружина '+i}));
function random(seed){
 return n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n;};
}
const card=(id,uid='u:'+id)=>({id,uid});
const env=n=>{const rng=random(12);let s=beginGame(players(n),{rng});for(const {id} of s.boards)s=move(s,id,{kind:'side',side:'day'},{rng});return s};
const by=(s,id)=>s.boards.find(b=>b.id===id);
const prep=(s,i,wonder,side='night')=>{
 const b=s.boards[i];b.wonder=wonder;b.side=side;b.origin=wonders[wonder].origin;b.stageCount=wonders[wonder][side].length;b.stages=[];
};
test('all printed prices and fourteen sides are explicit, with representative new-edition checks',()=>{
 assert.equal(Object.keys(catalog).length,80);
 assert.equal(Object.keys(wonders).length,7);
 assert.deepEqual(catalog['frontier-post'].cost.resources,['clay','clay','wood','papyrus']);
 assert.deepEqual(catalog['cavalry-fair'].cost.resources,['stone','ore']);
 assert.equal(catalog.spring.vp,3);assert.equal(catalog.spring.cost.resources.length,0);
 assert.equal(catalog['wood-hollow'].cost.coins,1);
 assert.deepEqual(catalog['physic-college'].cost.resources,['clay','clay','papyrus','cloth']);
 assert.deepEqual(catalog['atlas-house'].cost.resources,['stone','stone','stone','glass']);
 assert.deepEqual(wonders.dunes.night.at(-1).cost.resources,['stone','stone','stone','stone','papyrus']);
 assert.deepEqual(wonders.terraces.night[1].cost.resources,['clay','clay','clay','glass']);
 assert.deepEqual(wonders.archive.night.map(s=>s.power),Array(3).fill('reclaim'));
});
test('hidden commitments, drafts pass left/right, all reveals start from same snapshot',()=>{
 const rng=random(88);let s=beginGame(players(4),{rng});
 assert.equal(new Set(s.boards.map(b=>b.wonder)).size,4);
 assert.equal(view(s,'p0').boards[1].wonder,null);
 for(const p of s.boards)s=move(s,p.id,{kind:'side',side:'day'},{rng});
 const how=s.window;const initial=structuredClone(s.hands);
 for(const [i,p] of s.boards.entries()){
  s=move(s,p.id,{kind:'sell',uid:initial[i][0].uid},{rng});
  if(i<3){const v=view(s,'p3');assert.equal(v.window,how);assert.equal(v.boards[i].coins,3);assert.equal(v.boards[i].committed,true);assert.ok(!JSON.stringify(v).includes(initial[i][0].uid));}
 }
 assert.equal(s.turn,2);
 assert.deepEqual(s.boards.map(x=>x.coins),[6,6,6,6]);
 for(const [i,h] of initial.entries())assert.deepEqual(s.hands[draftsPassed(4,i,1)],h.slice(1));
 for(let k=0;k<5;k++)for(const p of s.boards){const idx=s.boards.findIndex(b=>b.id===p.id);s=move(s,p.id,{kind:'sell',uid:s.hands[idx][0].uid},{rng});}
 assert.equal(s.age,2);const age2=structuredClone(s.hands);
 for(const [i,p] of s.boards.entries())s=move(s,p.id,{kind:'sell',uid:s.hands[i][0].uid},{rng});
 for(const [i,h] of age2.entries())assert.deepEqual(s.hands[draftsPassed(4,i,2)],h.slice(1));
});
test('new neighboring production cannot fund same turn, but Vineyard counts it at reveal',()=>{
 let s=env(3);s.age=2;
 s.hands=[[card('grape-valley')],[card('woodlot')],[card('palisade')]];
 prep(s,0,'coast','day');prep(s,1,'colonnade','day');prep(s,2,'strait','day');
 s.boards[2].coins=0;
 assert.throws(()=>move(s,'p2',{kind:'build',uid:'u:palisade'}),/build_unavailable/);
 s=move(s,'p0',{kind:'build',uid:'u:grape-valley'});
 s=move(s,'p1',{kind:'build',uid:'u:woodlot'});
 s=move(s,'p2',{kind:'sell',uid:'u:palisade'});
 assert.equal(s.boards[0].coins,4);
 assert.equal(s.boards[2].coins,3);
});
test('last-round reclaim happens before seventh turn and excludes preserved seventh card',()=>{
 let s=env(3);s.turn=6;
 prep(s,0,'archive');prep(s,1,'terraces');prep(s,2,'colonnade');
 for(const b of s.boards)b.coins=20;
 s.boards[0].cards.push(catalog['clay-bed'],catalog['brick-kiln']);
 s.boards[1].cards.push(catalog['slate-cut'],catalog['stone-mill']);
 s.boards[2].cards.push(catalog['woodlot']);
 s.hands=[[card('inn'),card('spring')],[card('palisade'),card('amphitheater')],[card('red-ore'),card('obelisk')]];
 s=move(s,'p0',{kind:'wonder',uid:'u:inn'});
 s=move(s,'p1',{kind:'wonder',uid:'u:palisade'});
 s=move(s,'p2',{kind:'sell',uid:'u:red-ore'});
 assert.equal(s.phase,'reclaim');
 assert.deepEqual(view(s,'p0').reclaim.map(x=>x.id).sort(),['obelisk','red-ore','spring']);
 assert.deepEqual(view(s,'p1').reclaim,[]);
 s=move(s,'p0',{kind:'reclaim',uid:'u:obelisk'});
 assert.equal(s.phase,'seventh');assert.equal(s.turn,7);
 assert.equal(view(s,'p1').choices[0].id,'amphitheater');assert.equal(view(s,'p2').choices.length,0);
 const move7=move(s,'p1',{kind:'build',uid:'u:amphitheater'}, {rng:random(92)});
 assert.equal(move7.age,2);assert.equal(move7.conflicts.length,1);assert.ok(by(move7,'p1').cards.some(x=>x.id==='amphitheater'));
});
test('Olympia powers and chains apply to buildings, not wonder stages or duplicate buildings',()=>{
 let s=env(3);
 prep(s,0,'colonnade');s.boards[0].stages=[...wonders.colonnade.night.slice(0,2)];s.boards[0].coins=0;
 s.hands[0]=[card('residence')];
 assert.equal(view(s,'p0').choices[0].build[0].free,true);
 assert.equal(view(s,'p0').choices[0].wonder.length,0);
 s.turn=2;assert.deepEqual(view(s,'p0').choices[0].build,[]);
 s.turn=6;assert.equal(view(s,'p0').choices[0].build[0].free,true);
 s.turn=7;assert.deepEqual(view(s,'p0').choices[0].build,[]);
 s.boards[0].cards=[catalog.spring];s.hands[0]=[card('memorial')];
 assert.equal(view(s,'p0').choices[0].build[0].free,true);
 s.boards[0].cards.push(catalog.memorial);assert.deepEqual(view(s,'p0').choices[0].build,[]);
 prep(s,0,'colonnade','day');s.boards[0].stages=wonders.colonnade.day.slice(0,2);
 s.hands[0]=[card('frontier-post'),card('residence')];
 assert.equal(view(s,'p0').choices[0].build[0].free,true);
 assert.equal(view(s,'p0').choices[1].build.length,0);
});
test('the three repeated grey buildings cannot be built again in a later age',()=>{
 let s=env(3);s.age=2;
 s.boards[0].cards.push(catalog['clear-lens'],catalog['reed-mill'],catalog['dye-loft']);
 s.hands[0]=[card('glass-hall'),card('paper-yard'),card('weave-house')];
 const options=view(s,'p0').choices;assert.equal(options.length,3);assert.ok(options.every(c=>!c.build.length));
});
test('100 full matches from 3 to 7, no stuck phases, duplicate build, or lost cards',()=>{
 let specials=0,stages=0;
 for(let n=3;n<=7;n++)for(let seed=1;seed<=20;seed++){
  const rng=random(seed*109+n);let s=beginGame(players(n),{rng});
  for(const p of s.boards)s=move(s,p.id,{kind:'side',side:rng(2)?'night':'day'},{rng});
  let chosen=0,buried=0;
  while(s.phase!=='finished'){
   assert.ok(chosen++<180);
   const id=s.phase==='draft'?s.boards.find((x,i)=>!s.orders[i]).id:view(s,'p0').pending;
   const vw=view(s,id);
   if(s.phase==='reclaim'){specials++;s=move(s,id,{kind:'reclaim',uid:vw.reclaim[0].uid},{rng});continue;}
   const b=vw.choices.filter(x=>x.build.length),w=vw.choices.filter(x=>x.wonder.length);
   const t=w.length&&(b.length===0||rng(3)===0)?'wonder':b.length?'build':'sell';
   const picked=t==='wonder'?w[rng(w.length)]:t==='build'?b[rng(b.length)]:vw.choices[rng(vw.choices.length)];
   if(t==='wonder'){buried++;stages++;}
   s=move(s,id,{kind:t,uid:picked.uid,plan:0},{rng});
  }
  assert.equal(s.conflicts.length,3);assert.ok(s.result.winners.length>0);
  assert.equal(s.result.rows.length,n);
  assert.equal(s.discard.length+buried+s.boards.map(b=>b.cards.length).reduce((a,b)=>a+b),21*n);
  assert.ok(s.boards.every(b=>b.coins>=0&&b.cards.length===new Set(b.cards.map(c=>c.identity)).size));
 }
 assert.ok(specials>0);assert.ok(stages>40);
});
