import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,PerspectiveCamera,Vector3} from '../kvartira47/vendor/three.js';
import {builder} from '../kvartira47/yard/mesh.js';
import {fir,blockedByFir,clearStand,grow} from '../kvartira47/yard/fir.js';
import {playgroundPath,lap} from '../kvartira47/yard/routine.js';
import {yardSpawn,createRoute} from '../kvartira47/yard/route.js';
import {street,playground} from '../kvartira47/yard/street.js';

test('five-point ruby star, hanging decorations, fairy lights and tree clearance',()=>{
 const scene=new Scene(),b=builder(scene,()=>null);
 let bulbs;
 b.at(fir.x,fir.z,0,()=>{bulbs=grow(b)});
 b.flush();
 assert.ok(bulbs.length>100&&bulbs.every(a=>a.every(Number.isFinite)));
 const mesh=name=>scene.children.find(o=>o.name===name);
 const star=mesh('ruby').geometry;
 assert.equal(star.index.count,10*4*3);
 assert.ok(Math.abs(star.boundingBox.max.y-fir.top)<.001);
 assert.ok(mesh('fir').geometry.boundingBox.min.y>1.92);
 assert.ok(mesh('bauble').geometry.index.count>10000);
 for(const o of scene.children){
  assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));
  o.geometry.dispose();
 }
});

test('star fits the view from the entrance in landscape and portrait',()=>{
 const p=yardSpawn();
 for(const aspect of [19.5/9,16/9,9/19.5]){
  const cam=new PerspectiveCamera(aspect>1?61:92,aspect,.032,122);
  cam.position.set(p.x,p.y,p.z);cam.rotation.set(p.pitch,p.yaw,0,'YXZ');
  cam.updateMatrixWorld();
  const tip=new Vector3(fir.x,fir.top,fir.z).project(cam);
  assert.ok(Math.abs(tip.x)<1&&Math.abs(tip.y)<1);
 }
});

test('tree stand clears the path and runners, even on a season change',()=>{
 const route=createRoute(),b=builder(new Scene(),()=>null,route,()=>{});
 street(b,[]);playground(b,true);
 for(let d=0;d<lap;d+=.05){
  const p=playgroundPath(d);
  assert.ok(!blockedByFir(p.x,p.z,.35));
 }
 for(let z=18;z>=-1;z-=.05)assert.ok(!blockedByFir(0,z,.173));
 for(let a=0;a<Math.PI*2;a+=.1){
  const p={x:fir.x+.25*Math.sin(a),z:fir.z+.25*Math.cos(a)};
  assert.ok(blockedByFir(p.x,p.z,.173));
  clearStand(p,.173);
  assert.ok(!blockedByFir(p.x,p.z,.173)&&route.free(p.x,p.z,.173));
 }
});
