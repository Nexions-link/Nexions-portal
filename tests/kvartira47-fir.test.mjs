import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,PerspectiveCamera,Vector3} from '../kvartira47/vendor/three.js';
import {builder} from '../kvartira47/yard/mesh.js';
import {grow} from '../kvartira47/yard/fir.js';
import {fir,smallFirs,blockedByFir,clearStand,winterPath,winterLap} from '../kvartira47/yard/holiday.js';
import {yardSpawn,createRoute,onDrive} from '../kvartira47/yard/route.js';
import {street,playground} from '../kvartira47/yard/street.js';
import {plants} from '../kvartira47/yard/plants.js';

test('five-point ruby star, low boughs, painted figures and lights from skirt to crown',()=>{
 const scene=new Scene(),b=builder(scene,()=>null);
 let bulbs;
 b.at(fir.x,fir.z,0,()=>{bulbs=grow(b)});
 b.flush();
 assert.ok(bulbs.length>1000&&bulbs.every(a=>a.every(Number.isFinite)));
 const mesh=name=>scene.children.find(o=>o.name===name);
 const star=mesh('ruby').geometry;
 assert.equal(star.index.count,10*4*3);
 assert.ok(Math.abs(star.boundingBox.max.y-fir.top)<.001);
 const branches=mesh('fir').geometry.attributes.position;
 const lowest=Array(8).fill(Infinity);
 for(let i=0;i<branches.count;i++){
  const dx=branches.getX(i)-fir.x,dz=branches.getZ(i)-fir.z;
  const d=Math.hypot(dx,dz);
  if(d<1.6||d>fir.radius)continue;
  const sector=Math.floor((Math.atan2(dx,dz)/Math.PI+1)*4)%8;
  lowest[sector]=Math.min(lowest[sector],branches.getY(i));
 }
 assert.ok(lowest.every(h=>h<1.27));
 for(let y=1;y<12;y++)assert.ok(bulbs.filter(p=>p[1]>=y&&p[1]<y+1).length>=30);
 assert.ok(mesh('bauble').geometry.index.count>10000);
 assert.ok(mesh('fair').geometry.boundingBox.max.y>2.9);
 for(const o of scene.children){
  assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));
  o.geometry.dispose();
 }
});

test('winter entrance frames the star and the entire plinth on mobile and desktop',()=>{
 const p=yardSpawn('winter');
 assert.deepEqual(yardSpawn('summer'),yardSpawn());
 for(const aspect of [19.5/9,16/9,9/19.5]){
  const cam=new PerspectiveCamera(aspect>1?61:92,aspect,.032,122);
  cam.position.set(p.x,p.y,p.z);cam.rotation.set(p.pitch,p.yaw,0,'YXZ');
  cam.updateMatrixWorld();
  for(const [dx,y,z] of [[0,fir.top,0],[-fir.radius,.04,0],[fir.radius,.04,0],[0,.04,fir.radius]]){
   const v=new Vector3(fir.x+dx,y,fir.z+z).project(cam);
   assert.ok(Math.abs(v.x)<.9&&Math.abs(v.y)<.9&&v.z<1);
  }
 }
});

const route=createRoute(),b=builder(new Scene(),()=>null,route,()=>{});
street(b,[]);playground(b,true);plants(b);

test('the children can run a continuous lap between the stand, the small firs and the play equipment',()=>{
 let last=winterPath(0);
 assert.deepEqual(winterPath(winterLap),last);
 for(let d=.01;d<winterLap;d+=.01){
  const p=winterPath(d);
  assert.ok(!blockedByFir(p.x,p.z,.35));
  assert.ok(route.free(p.x,p.z,.35)&&!onDrive(p.x,p.z));
  assert.ok(Math.abs(Math.hypot(p.x-last.x,p.z-last.z)-.01)<.0001);
  last=p;
 }
});

test('switching to winter around each tree leaves the player outside all obstacles',()=>{
 const r=.173;
 for(const tree of [fir,...smallFirs])for(let a=0;a<Math.PI*2;a+=.1){
  const p={x:tree.x+.25*Math.sin(a),z:tree.z+.25*Math.cos(a)};
  assert.ok(blockedByFir(p.x,p.z,r));
  clearStand(p,r);
  assert.ok(!blockedByFir(p.x,p.z,r)&&route.free(p.x,p.z,r)&&!onDrive(p.x,p.z));
  const settled={...p};clearStand(p,r);assert.deepEqual(p,settled);
 }
});

test('walk from the entrance to the display and around its east side to the slide and arch',()=>{
 const r=.173;
 const via=[[0,17.92],[0,7.36],[1.68,6.11],[1.68,2.2],[7,2.2],[7,0],[20,0]];
 for(let i=1;i<via.length;i++){
  const [x,z]=via[i-1],[u,v]=via[i];
  for(let t=0;t<=1;t+=.005){
   const a=x+t*(u-x),b=z+t*(v-z);
   assert.ok(!blockedByFir(a,b,r)&&route.free(a,b,r),[a,b].join(', '));
  }
 }
});
