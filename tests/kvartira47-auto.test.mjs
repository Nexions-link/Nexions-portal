import test from 'node:test';
import assert from 'node:assert/strict';
import {createRoute,onDrive} from '../kvartira47/yard/route.js';
import {advance,boarding,blocks,byDoor,courtClear,driverView,local,operate,parked,point,fits} from '../kvartira47/yard/auto/drive.js';
import {cars} from '../kvartira47/yard/cars.js';
import {ring,stalls} from '../kvartira47/yard/road.js';
import {street,playground} from '../kvartira47/yard/street.js';
import {avenue} from '../kvartira47/yard/avenue.js';
import {houses} from '../kvartira47/yard/houses.js';
import {plants} from '../kvartira47/yard/plants.js';
import {builder} from '../kvartira47/yard/mesh.js';
import {Scene} from '../kvartira47/vendor/three.js';

const route=createRoute(),silent=()=>{},lights=[];
const b=builder(new Scene(),()=>null,route,silent);
houses(b,lights);street(b,lights);avenue(b,lights);playground(b);cars(b,true);plants(b);b.flush();
const run=(s,n,input,fx=silent)=>{for(let i=0;i<n;i++)advance(s,.02,input,route.obstacles,fx)};

test('parking has a single movable car, the driver side faces the stairwell',()=>{
 const s=parked();
 assert.ok(route.free(s.x,s.z,.2));
 const door=point(s,-1.54,.298);
 assert.ok(route.free(door.x,door.z,.2));
 assert.ok(fits(s,route.obstacles));
 assert.ok(blocks(s,s.x,s.z,.17));
 assert.ok(byDoor(s,point(s,-1.7,.2)));assert.ok(!byDoor(s,point(s,1.7,.2)));
 assert.ok(!byDoor(s,point(s,-1.7,2.6)));
});
test('eye travels through the open door, under the roof and over the sill, in both directions',()=>{
 const s=parked(),start={...point(s,-1.96,.179),y:1.55,pitch:-.11,yaw:.621};
 for(const dir of [1,-1]){
  let old;
  for(let i=0;i<=500;i++){
   const p=boarding(s,start,dir===1?i/500:1-i/500);
   if(old)assert.ok(Math.hypot(old.x-p.x,old.z-p.z,old.y-p.y)<.016);
   const {u,v}=local(s,p);
   if(u>=-.91&&u<=-.552){
    assert.ok(s.door>.95);
    assert.ok(p.y<1.31&&p.y>1&&v<.19&&v>-.43);
   }
   old=p;
  }
  assert.ok(s.door===0);
 }
 const end=boarding(s,start,1),drive=driverView(s,{yaw:0,pitch:-.283},true,0);
 for(const k of Object.keys(end))assert.ok(Math.abs(end[k]-drive[k])<.001);
});
test('starter has a delay, handbrake holds, speed limited, shift interlock works',()=>{
 const s=parked(),x=s.x;
 operate(s,'engine',silent);run(s,20,{});assert.ok(s.crank&&!s.engine);
 run(s,35,{throttle:1});assert.ok(s.engine&&s.rpm>1700);assert.equal(s.x,x);
 operate(s,'brake',silent);run(s,150,{throttle:1});
 assert.ok(s.x<x-5&&s.speed<=4.72&&s.speed>4);
 assert.ok(operate(s,'gear',silent));assert.ok(!s.reverse);
 run(s,50,{stop:true});assert.equal(s.speed,0);
 operate(s,'gear',silent);run(s,40,{throttle:1});
 assert.ok(s.reverse&&s.speed<0);
 operate(s,'engine',silent);run(s,60,{});assert.ok(!s.engine&&s.brake&&s.speed===0);
});
test('old obstructions are gone, six yard cars and two street cars are in marked bays',()=>{
 assert.equal(stalls.length,11);
 for(const [i,{x,z,w,d}] of stalls.entries()){
  const available=i===0||i===3||i===7; // movable car is separate from static obstacles
  assert.equal(route.free(x,z,.2),available,'space '+i);
  assert.equal(fits({x,z,yaw:w>d?Math.PI/2:0},route.obstacles),available,'space '+i);
 }
 for(const [x,z] of [[-16.99,13.14],[18.15,-10.77],[4.77,-13.26],[-24.27,-3.35],[24.21,5.18],[6.76,13.21]]){
  assert.ok(fits({x,z,yaw:Math.abs(x)>20?0:Math.PI/2},route.obstacles));
 }
});
test('tyres can follow a kerb, but the body cannot clip parked cars or arch walls',()=>{
 for(const [x,z,yaw,ok] of [
  [6.85,16.2,1.571,false],[6.76,10.92,1.571,true],[6.76,11.83,1.571,true],
  [0,7,1.57,false],[0,12,0,true],[0,12.65,0,true],[0,17,1.57,false],
  [22,10,Math.PI/4,true],[28,0,Math.PI/2,true],[35,.72,Math.PI/2,false]
 ])assert.equal(fits({x,z,yaw},route.obstacles),ok,[x,z,yaw].join(','));
 const s={...parked(),x:0,z:9.5,yaw:Math.PI/2-.115,engine:true,brake:false};
 run(s,161,{throttle:1});
 assert.ok(!s.blocked&&s.x< -8&&s.speed>2&&fits(s,route.obstacles));
});
test('drive through the arch onto Sadovaya, stop at the opposite kerb and reverse',()=>{
 const s={...parked(),x:23,z:0,yaw:-Math.PI/2,engine:true,brake:false};
 run(s,400,{throttle:1});
 assert.ok(s.blocked&&s.speed===0&&s.x>51&&s.x<51.5);
 assert.ok(onDrive(s.x,s.z));
 assert.ok(!blocks(s,parked().x,parked().z,.17));
 operate(s,'gear',silent);run(s,30,{throttle:1});assert.ok(s.speed<0);
});
test('turn into the arch from either direction along Sadovaya',()=>{
 for(const dir of [1,-1]){
  const s={...parked(),x:48.87,z:dir*11,yaw:dir===1?0:Math.PI,engine:true,brake:false};
  for(let i=0;i<980&&s.x>23.2;i++){
   const axle=point(s,0,1.22);
   const steer=axle.z*dir<4.6&&(Math.PI/2-s.yaw)*dir>.078?-dir:0;
   advance(s,.02,{steer,throttle:+(s.speed<2.5)},route.obstacles,silent);
   assert.ok(!s.blocked&&fits(s,route.obstacles));
  }
  assert.ok(s.x<=23.2&&Math.abs(s.z)<.6);
 }
});
test('turning wheel changes heading, both corner directions can be steered',()=>{
 const headings=[];
 for(const steer of [-1,1]){
  const s={...parked(),x:0,z:12,engine:true,brake:false};
  run(s,40,{throttle:1,steer});headings.push(s.yaw);
  assert.ok(fits(s,route.obstacles));
 }
 assert.ok(headings[0]>headings[1]+.1);
});
test('the car can cross the chalk, but must move away for hopscotch',()=>{
 const s=parked();assert.ok(courtClear(s));
 s.x=2.67;assert.ok(fits(s,route.obstacles));assert.ok(!courtClear(s));
 s.x=7;assert.ok(courtClear(s));
});
test('controls operate physical parts, wipers park, blinkers switch sides and cancel',()=>{
 const s=parked(),heard=[],fx=id=>heard.push(id);
 for(const k of ['wiper','window','glove','left','heat','fan','radio','lights','light','horn'])operate(s,k,fx);
 run(s,12,{},fx);assert.ok(s.flash&&s.turn<0&&s.sweep>.1&&s.window>0&&s.lid>0);
 assert.ok(!s.warm&&s.radio&&s.lights&&s.light&&heard.includes('horn'));
 assert.ok(s.wiped>0&&s.clean===1);
 operate(s,'right',fx);assert.equal(s.turn,1);
 operate(s,'hazard',fx);assert.ok(s.hazard&&!s.turn);
 operate(s,'wiper',fx);operate(s,'wiper',fx);
 run(s,100,{},fx);
 assert.ok(!s.phase&&!s.sweep&&s.window===1&&s.lid===1);
 assert.ok(s.wiped>.99&&s.clean<1);
 assert.ok(heard.includes('wipe')&&heard.includes('tick')&&heard.includes('tock'));
});
test('heat depends on the coolant and blower, glass frosts over after wipers stop',()=>{
 const s=parked();
 s.heater=1;s.fan=2;run(s,100,{});assert.equal(s.warm,0);
 s.engine=true;s.wipers=1;run(s,1510,{});assert.equal(s.warm,1);assert.equal(s.clean,1);
 s.wipers=0;s.fan=0;run(s,1900,{});assert.equal(s.warm,0);assert.equal(s.clean,0);
});
test('leave the parking space and complete a lap at low and full speed using only buttons',()=>{
 for(const speed of [2.5,4.72]){
  const s={...parked(),engine:true,brake:false};
  let turn=0,right=false;
  for(let i=0;i<3600;i++){
   const axle=point(s,0,1.22);
   const distance=[-axle.x,-axle.z,axle.x,axle.z][turn];
   if(turn<4&&distance>(turn%2?ring.cz:ring.cx))right=true;
   if(right&&s.yaw<.036-turn*Math.PI/2){right=false;turn++}
   advance(s,.02,{steer:+right,throttle:+(s.speed<speed)},route.obstacles,silent);
   assert.ok(!s.blocked&&fits(s,route.obstacles),'hit at '+s.x+' '+s.z);
   if(turn===4&&s.x< -6)break;
  }
  assert.equal(turn,4);
  assert.ok(Math.hypot(s.x-parked().x,s.z-parked().z)<.7);
 }
});
test('reverse into the vacant space next to the estate car and straighten',()=>{
 const s={...parked(),x:-2.6,z:14.1,yaw:-Math.PI/2+.46,engine:true,brake:false};
 operate(s,'gear',silent);
 for(let i=0;i<320;i++){
  const steer=s.x< -4.8&&s.yaw> -Math.PI/2+.06?-1:0;
  advance(s,.02,{throttle:+(s.speed> -1.51),steer,stop:s.x< -6.66},route.obstacles,silent);
  assert.ok(!s.blocked&&fits(s,route.obstacles));
 }
 assert.equal(s.speed,0);
 assert.ok(Math.hypot(s.x-stalls[3].x,s.z-stalls[3].z)<.15);
 assert.ok(Math.abs(s.yaw+Math.PI/2)<.04);
});
