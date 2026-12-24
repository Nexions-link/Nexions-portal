import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene} from '../kvartira47/vendor/three.js';
import {R,stairAim,floorSpawn,stairGround} from '../kvartira47/stair-route.js';
import {createRoute,yardName,yardSpawn,yardAim,X,Z,STREET,buildings,BAY} from '../kvartira47/yard/route.js';
import {builder} from '../kvartira47/yard/mesh.js';
import {houses} from '../kvartira47/yard/houses.js';
import {street,playground} from '../kvartira47/yard/street.js';
import {avenue} from '../kvartira47/yard/avenue.js';
import {cars} from '../kvartira47/yard/cars.js';
import {plants} from '../kvartira47/yard/plants.js';

// Build the real scene without WebGL. Picking and movement use the same
// dimensions as the buffer geometry, including rotations and offsets.
const world=new Scene(),route=createRoute(),lights=[];
const b=builder(world,()=>null,route,()=>{});
houses(b,lights);street(b,lights);avenue(b,lights);playground(b);cars(b);plants(b);b.flush();
const free=(x,z)=>route.free(x,z,R);

test('entrance at ground level and return to stairwell 3',()=>{
 const start=floorSpawn(0);
 for(let s=0;s<1.72;s+=.04){
  const p={...start,x:start.x-s*Math.sin(start.yaw),z:start.z-s*Math.cos(start.yaw)};
  assert.equal(stairGround(p.x,p.z,p.ground),start.ground);
  if(s>1.21)assert.equal(stairAim(p,0,0)?.id,'street');
 }
 const p=yardSpawn();
 assert.ok(free(p.x,p.z));
 assert.equal(yardAim(p,0,0),null);
 p.yaw=Math.PI;
 assert.equal(yardAim(p,0,0)?.id,'enterStair');
 assert.equal(yardAim({...p,x:7*BAY},0,0),null);
 assert.equal(yardAim({...p,z:10},0,0),null);
 assert.equal(yardAim(p,.701,0),null);
 assert.ok(route.height(0,19)>route.height(0,16));
});

test('continuous walk from home to the playground, through the arch and across the street',()=>{
 for(let z=18;z>=0;z-=.043)assert.ok(free(0,z),'entrance path '+z);
 // Pass between the foot of the slide and the sandpit.
 for(let x=0;x<=7;x+=.043)assert.ok(free(x,2.2),'slide '+x);
 for(let z=2.2;z>0;z-=.043)assert.ok(free(7,z),'past slide '+z);
 for(let x=7;x<=52.8;x+=.043)assert.ok(free(x,0),'eastbound path '+x);
 for(let z=-19;z<19;z+=.046)assert.ok(free(48.5,z),'street '+z);
 assert.equal(yardName({x:0,z:0}),'Детская площадка');
 assert.equal(yardName({x:STREET+1,z:0}),'Садовая улица');
});
test('boundaries, cars, play equipment, shop and arch walls are solid',()=>{
 for(const [x,z] of [[0,Z],[0,-Z],[-X,0],[X,2],[X+4,1.37],[57.1,0],[0,19.6],
  [-5.94,10.74],[6.76,13.21],[3.16,-.4],[-4.73,.63],[3.58,4.29],[-1.28,-3.89],[54.7,-2.41]]){
  assert.equal(free(x,z),false,`unexpected gap at ${x}, ${z}`);
 }
});
test('the first-floor neighbours can be viewed at eye level along all facades',()=>{
 let bays=0;
 for(const {x,z,yaw,n,entries,arch} of buildings){
  for(let i=1;i<n-1;i++){
   const bay=i-(n-1)/2;
   if(entries.includes(bay)||arch&&bay===0)continue;
   const step=d=>free(x+Math.cos(yaw)*BAY*bay+Math.sin(yaw)*d,z-Math.sin(yaw)*BAY*bay+Math.cos(yaw)*d);
   assert.ok([.69,.96,1.23,1.64].some(step),`blocked window at ${x}, ${z}, bay ${bay}`);
   bays++;
  }
 }
 assert.ok(bays>50);
 const panes=world.children.filter(m=>m.name==='pane');
 assert.ok(panes.reduce((count,m)=>count+m.geometry.index.count/6,0)>=bays*5);
 for(const m of world.children){
  const {min,max}=m.geometry.boundingBox;
  assert.ok([...min.toArray(),...max.toArray()].every(Number.isFinite),m.name);
 }
});
