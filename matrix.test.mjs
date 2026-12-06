import test from 'node:test';
import assert from 'node:assert/strict';
import {sets,chains,copies,deal} from './matrix.mjs';
test('exact printed player thresholds, guild counts and seven-card deal per age',()=>{
 assert.equal(copies(1,7).length,49);assert.equal(copies(2,7).length,49);assert.equal(copies(3,7).length+sets.guild.length,50);
 const random=n=>n>>>1;
 for(let n=3;n<=7;n++)for(const age of [1,2,3]){
  const dealt=deal(age,n,random),all=dealt.flat();
  assert.equal(dealt.length,n);assert.ok(dealt.every(cards=>cards.length===7));
  assert.equal(new Set(all.map(x=>x.uid)).size,n*7);
  assert.equal(all.filter(x=>x.category==='guild').length,age===3?n+2:0);
  assert.ok(all.every(x=>!x.count||x.count<=n));
 }
});
test('all chain endpoints exist in a strictly later age and no source lists more than two endpoints',()=>{
 const ids=new Map(Object.entries(sets).flatMap(([age,rows])=>rows.map(([id])=>[id,age])));
 assert.equal(ids.size,80);
 for(const [id,to] of Object.entries(chains)){
  assert.ok(ids.has(id));assert.ok(to.length<=2);
  assert.ok(to.every(t=>ids.has(t)&&+ids.get(t)>+ids.get(id)));
 }
});
import {cardEffects} from './effects.mjs';
test('every one of the 80 catalogue identities has a checked mechanical effect',()=>{
 const ids=Object.values(sets).flatMap(rows=>rows.map(([id])=>id));
 assert.deepEqual(Object.keys(cardEffects).sort(),ids.sort());
 assert.equal(cardEffects['celestial-hall'].vp,7);
 assert.deepEqual(cardEffects['tree-terrace'].produce,[['wood','clay']]);
 assert.equal(cardEffects['cavalry-fair'].coinEffects[0].multiplier,3);
 assert.equal(cardEffects['silk-guild'].allStagesBonus,7);
 assert.equal(cardEffects['lenses-guild'].science,'wild');
});
