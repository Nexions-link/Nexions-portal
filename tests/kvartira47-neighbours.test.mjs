import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,PerspectiveCamera,Matrix4,MeshBasicMaterial,Vector3} from '../kvartira47/vendor/three.js';
import {builder} from '../kvartira47/yard/mesh.js';
import {createRoute,onDrive} from '../kvartira47/yard/route.js';
import {houses} from '../kvartira47/yard/houses.js';
import {street,playground} from '../kvartira47/yard/street.js';
import {neighbours,outdoorCast} from '../kvartira47/yard/neighbours.js';
import {awake,playgroundPath,lap,views} from '../kvartira47/yard/routine.js';
import {appearance,figure} from '../kvartira47/yard/figures.js';
import {pose} from '../kvartira47/yard/pose.js';
import {localTime} from '../kvartira47/time.js';

const route=createRoute(),scene=new Scene(),homes=[];
const b=builder(scene,()=>null,route,()=>{});
houses(b,[],homes);street(b,[]);playground(b,true);
const people=outdoorCast();
const present=hour=>people.filter(p=>awake(p,hour)).map(p=>p.activity);

test('Moscow time and preview modes drive the same schedule across midnight',()=>{
 const summer=localTime(new Date('2026-06-21T20:30:00Z'));
 assert.equal(summer.hour,23.5);
 assert.equal(localTime(new Date('2026-12-24T21:00:00Z')).hour,0);
 for(const hour of [8,views.morning.hour,views.day.hour,18.99]){
  const group=present(hour);
  assert.equal(group.filter(a=>a==='run').length,2);
  for(const activity of ['swing','dig'])assert.ok(group.includes(activity));
 }
 for(const hour of [19,views.evening.hour,summer.hour,views.night.hour,0,3,5.99]){
  const group=present(hour);
  assert.equal(group.filter(a=>a==='friends').length,2);
  assert.ok(!group.some(a=>['swing','dig','run'].includes(a)));
 }
 assert.equal(present(views.night.hour).filter(a=>a==='ladies').length,2);
 assert.equal(present(7.98).length,0);
 assert.ok(homes.filter(p=>awake(p,3)).length<homes.filter(p=>awake(p,13)).length/2);
});

test('running loop stays off the road and clears all playground furniture',()=>{
 const start=playgroundPath(0),end=playgroundPath(lap);
 assert.deepEqual(start,end);
 let prev=start;
 for(let d=.01;d<lap;d+=.01){
  const p=playgroundPath(d);
  assert.ok(route.free(p.x,p.z,.35));
  assert.ok(!onDrive(p.x,p.z));
  assert.ok(Math.abs(Math.hypot(p.x-prev.x,p.z-prev.z)-.01)<.0001);
  assert.ok(Math.cos(p.yaw-prev.yaw)>.999);
  prev=p;
 }
});

test('furnished ground-floor rooms on the courtyard and Sadovaya have the four activities',()=>{
 for(const isStreet of [true,false]){
  const first=homes.filter(p=>p.y<2&&(p.x>37)===isStreet);
  for(const activity of ['meal','tv','book','paper'])assert.ok(first.some(p=>p.activity===activity));
 }
 const upper=homes.filter(p=>p.y>2);
 assert.ok(upper.length&&upper.every(p=>p.activity==='tea'));
 for(const p of homes){
  assert.ok([p.x,p.y,p.z,p.yaw,p.watts].every(Number.isFinite));
  assert.ok(p.dz<-.5&&p.dz>-2.7);
 }
});

test('joint index, changing pose, props and ground contact in each animation',()=>{
 const activities=new Map([...people,...homes].map(p=>[p.activity,p]));
 for(const person of activities.values()){
  const p={...person,...appearance(person.activity,person.seed,true),wave:0,pace:1};
  const geo=figure(p),{joint,position}=geo.attributes;
  assert.equal(joint.count,position.count);
  assert.ok(joint.array.every(x=>x>=0&&x<18));
  assert.ok(position.array.every(Number.isFinite));
  const bones=Array.from({length:18},()=>new Matrix4());
  const hand=new Vector3(),first=new Vector3();
  let movement=0;
  for(let i=0;i<240;i++){
   p.stride=i*.14;p.hip=.843+.038*Math.cos(2*p.stride-2.45);
   pose(bones,p,i*.066);
   hand.setFromMatrixPosition(bones[12]);
   const animated=p.activity==='swing'?new Vector3().setFromMatrixPosition(bones[6]):hand;
   if(!i)first.copy(animated);
   movement=Math.max(movement,first.distanceTo(animated));
   assert.ok(bones.every(m=>m.elements.every(Number.isFinite)),p.activity);
   if(p.side)assert.ok(Math.abs(p.y+bones[6].elements[13]-.086)<.01);
   if(p.activity==='swing')assert.ok(Math.abs(hand.x*p.size+.344)<.001);
  }
  assert.ok(movement>.001,p.activity);
  geo.dispose();
 }
});

test('changing seasons, reduced motion, leaving the scene and switching back to day',()=>{
 const world=new Scene(),camera=new PerspectiveCamera(76,1.7,.02,122);
 const light={actor(joints){
  assert.equal(joints.length,18);
  const mat=new MeshBasicMaterial();
  mat.uniforms={screen:{value:0},joints:{value:joints}};
  return mat;
 }};
 const residents=neighbours(world,light,homes);
 camera.position.set(0,1.55,17.92);
 const visible=()=>{const list=[];world.traverseVisible(o=>{if(o.isMesh)list.push(o)});return list};
 residents.update(views.day,0,false,camera,false,'auto');
 const runner=visible().find(m=>m.name==='run'),start=runner.position.clone();
 residents.update(views.day,.13,false,camera,false,'auto');
 assert.ok(start.distanceTo(runner.position)>.1);
 residents.update({...views.day,season:'winter'},3,true,camera,false,'low');
 const still=runner.position.clone(),arm=runner.material.uniforms.joints.value[10].clone();
 residents.update({...views.day,season:'winter'},5,true,camera,false,'low');
 assert.ok(runner.position.equals(still)&&arm.equals(runner.material.uniforms.joints.value[10]));
 residents.update(views.night,6,false,camera,false,'auto');
 assert.equal(visible().some(m=>m.name==='run'||m.name==='swing'||m.name==='dig'),false);
 assert.equal(visible().filter(m=>m.name==='friends').length,2);
 residents.update(views.day,7,false,camera,false,'auto');
 assert.ok(visible().includes(runner));
 residents.dispose();assert.equal(world.children.length,0);
});

test('bench conversations follow proximity, camera direction and the clock',()=>{
 const world=new Scene(),camera=new PerspectiveCamera(66,1.65,.03,122);
 const residents=neighbours(world,{actor(){
  const m=new MeshBasicMaterial();m.uniforms={screen:{value:0}};return m;
 }},[]);
 camera.position.set(-5.3,1.56,2.93);
 camera.rotation.y=Math.PI-.207;
 const line=(time,actual=views.holiday,car=false)=>{
  residents.update(actual,time,false,camera,car,'auto');
  return residents.caption;
 };
 assert.equal(line(0),'');
 const first=line(.62);assert.match(first,/ракету на ёлке/);
 assert.notEqual(first,line(6));
 assert.equal(line(7,views.day),'');
 assert.equal(line(8,views.night,true),'');
 camera.rotation.y=0;
 assert.equal(line(9),'');
 camera.position.z=-8;
 camera.rotation.y=Math.PI;
 assert.equal(line(12),'');
 residents.dispose();
});
