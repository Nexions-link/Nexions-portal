import test from 'node:test';
import assert from 'node:assert/strict';
import {model} from '../kvartira47/flat42/model.js';
import {movements} from '../kvartira47/flat42/apartment.js';
import {petLife,navigator42} from '../kvartira47/flat42/pet-life.js';
import {makeCorgi} from '../kvartira47/flat42/corgi.js';
import {bed,dish,water,furnish} from '../kvartira47/flat42/pet-home.js';

const g=model(),walk=movements(g),entry=walk.jump('Прихожая');
const puppy=makeCorgi(),distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function actor(onSound){
 return petLife(walk.free,onSound,()=>.42);
}
function advance(life,p,t){
 for(let i=0;i<Math.round(t*30);i++)life.tick(1/30,p);
}

test('adding the dog bed keeps every existing atlas coordinate and a finite rig',()=>{
 const old=[...g.batches.values()].map(b=>[b,b.lm.slice()]);
 furnish(g);
 for(const [b,lm] of old)assert.deepEqual(b.lm.slice(0,lm.length),lm);
 for(const b of g.batches.values()){
  assert.ok(b.pos.every(Number.isFinite)&&b.norm.every(Number.isFinite));
 }
 const m=puppy.mesh.geometry;
 for(const buffer of Object.values(m.attributes))assert.ok(buffer.array.every(Number.isFinite));
 assert.ok(m.index.array.every(i=>i<m.attributes.position.count));
});

test('greeting, approach, sitting by the player, petting and yielding space',()=>{
 const sound=[],life=actor(kind=>sound.push(kind)),a=life.state;
 advance(life,entry,1);
 assert.ok(a.sit>.97&&a.look>.45&&a.tilt>.1);
 advance(life,entry,5.4);
 assert.ok(a.sit>.85&&distance(a,entry)<1.01&&distance(a,entry)>.52);
 assert.ok(life.reachable(entry)&&sound.includes('paw'));
 const side={...entry,x:a.x-.82,z:a.z-.54};
 advance(life,side,.47);
 assert.ok(Math.abs(a.headYaw)>.18||Math.abs(a.yaw+1.34)>.2);
 life.pet(side);advance(life,side,.44);
 assert.ok(sound.includes('pat')&&a.earL>.55&&a.blink>.4);
 const close={...side,x:a.x-.317,z:a.z};
 advance(life,close,2);
 assert.ok(distance(a,close)>.51);
});

test('the muzzle reaches each bowl, then hips and chest settle in the bed',()=>{
 const life=actor(),a=life.state,seen=new Set();
 let woke=false;
 for(let i=0;i<30*95;i++){
  const last={x:a.x,z:a.z};
  life.tick(1/30,entry);
  assert.ok(walk.free(a.x,a.z,.294)&&distance(a,last)<.05);
  if((a.mode==='eat'||a.mode==='drink')&&a.chew>.25){
   puppy.update(a);
   const bowl=a.mode==='eat'?dish:water;
   assert.ok(distance(puppy.muzzle,bowl)<.066);
   assert.ok(puppy.muzzle.y>.018&&puppy.muzzle.y<.116);
   seen.add(a.mode);
  }
  if(a.mode==='sleep'&&a.sleep>.98){
   assert.ok(a.lie>.98&&distance(a,bed)<.084&&a.blink>.93);
   const p={...entry,x:4.59,z:1.33};
   advance(life,p,.67);
   assert.equal(a.mode,'wake');
   assert.ok(a.sleep<.19&&a.look>.34);
   woke=true;break;
  }
 }
 assert.deepEqual([...seen],['eat','drink']);
 assert.ok(woke);
});

test('a closed bedroom door breaks sight and routing; a puppy in its sweep protects the door',()=>{
 const nav=navigator42(walk.free),hall={x:4.267,z:.829},inside={x:4.268,z:-.704};
 assert.ok(nav.route(hall,inside));
 assert.match(walk.act('sleep',entry,{x:4.131,z:-.44}),/Щенок/);
 assert.equal(walk.act('sleep',entry),undefined);
 walk.tick(1,entry);
 assert.equal(nav.clear(hall,inside),false);
 assert.equal(nav.route(hall,inside),null);
 walk.act('sleep',entry);walk.tick(1,entry);
 assert.ok(nav.route(hall,inside));
});

test('a blocked feeding place can be revisited and reduced motion respects real elapsed time',()=>{
 const life=actor(),a=life.state;
 const p={x:7.135,z:3.044,y:1.55};
 for(let i=0;i<30*30;i++){
  life.tick(1/30,p,true);
  assert.ok(distance(a,p)>.348);
 }
 assert.ok(Math.abs(a.time-30)<.001);
 assert.notEqual(a.mode,'eat');
 let ate=false;
 for(let i=0;i<1200&&!ate;i++){
  life.tick(1/30,entry,true);
  ate=a.mode==='eat';
 }
 assert.ok(ate);
});
