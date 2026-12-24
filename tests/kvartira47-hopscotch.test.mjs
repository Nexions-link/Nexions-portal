import {test} from 'node:test';
import assert from 'node:assert/strict';
import {yardAim,yardSpawn} from '../kvartira47/yard/route.js';
import {court,courtView,cells} from '../kvartira47/yard/court.js';
import {newRound,jump,rhythmMs} from '../kvartira47/yard/hops.js';

test('walking from the front door reveals the action without aiming at the ground',()=>{
 const p=yardSpawn();
 assert.equal(yardAim(p,0,0),null);
 p.x-=4*Math.sin(p.yaw);p.z-=4*Math.cos(p.yaw);
 assert.equal(yardAim(p,0,0).id,'hopscotch');
 assert.equal(yardAim(p,0,0,true),null);
 const target={...p,x:court.x,z:court.z+3,yaw:0,pitch:-Math.atan2(p.y-court.y,3)};
 assert.equal(yardAim(target,0,0,true).id,'hopscotch');
 assert.equal(yardAim(target,1,0,true),null);
 assert.equal(yardAim({...target,z:court.z+4.8},0,0),null);
 for(const side of [-1,1]){
  const z=side*(court.depth/2+1);
  assert.equal(yardAim({...p,x:court.x+Math.sin(court.yaw)*z,z:court.z+Math.cos(court.yaw)*z},0,0).id,'hopscotch');
 }
});

test('overhead view keeps all ten cells aligned with the asphalt after rotation',()=>{
 for(const [height,top,h,fov] of [[393,20,326,61],[844,125,510,92],[768,35,643,64]]){
  const cam=courtView({height:h,top},height,fov);
  const px=height/2/Math.tan(fov*Math.PI/360)/(cam.y-court.y);
  for(const p of cells){
   const z=court.depth*(p.y/768-.5);
   const screen=height/2+px*((court.x-cam.x)*Math.sin(cam.yaw)+(court.z-cam.z)*Math.cos(cam.yaw)+z);
   assert.ok(Math.abs(screen-(top+p.y/768*h))<.001);
  }
 }
});

test('jump across isolated cap or land alongside it on one foot, both ways',()=>{
 const single=newRound(4).steps;
 assert.deepEqual(single.map(s=>s.free),[[1],[2,3],[5,6],[7],[8,9],[10],[8,9],[7],[5,6],[2,3],[1]]);
 const pair=newRound(5).steps;
 assert.deepEqual(pair.map(s=>s.free),[[1],[2,3],[4],[6],[7],[8,9],[10],[8,9],[7],[6],[4],[2,3],[1]]);
});

test('each throw allows the same score, one pickup on the way back and one finish',()=>{
 for(let n=2;n<=9;n++){
  const r=newRound(n);
  let picked=0;
  for(const [i,s] of r.steps.entries()){
   assert.ok(!s.free.includes(n));
   const result=jump(r,s.free.length,i*520);
   if(result.pickup){assert.ok(s.back);picked++}
   assert.equal(result.over,i===r.steps.length-1);
  }
  assert.equal(r.cap,null);assert.equal(picked,1);
  assert.equal(r.lives,3);assert.equal(r.score,190);
  assert.equal(jump(r,1,10000),null);
 }
});

test('taking time is safe, a mistake breaks a streak without advancing the route',()=>{
 const r=newRound(6);
 assert.equal(jump(r,1,20).gain,10);
 assert.equal(jump(r,2,520).gain,15);
 assert.equal(jump(r,1,520+rhythmMs+100).gain,10);
 assert.equal(r.lives,3);
 assert.deepEqual(jump(r,2,2600),{miss:true,over:false});
 assert.equal(r.index,3);assert.equal(r.combo,0);
 assert.equal(jump(r,1,3100).gain,10);
 jump(r,2,3600);
 assert.deepEqual(jump(r,2,4800),{miss:true,over:true});
 assert.equal(jump(r,1,5000),null);
});
