import test from 'node:test';
import assert from 'node:assert/strict';
import {createRoute,onDrive} from '../kvartira47/yard/route.js';
import {advance,boarding,blocks,byDoor,courtClear,driverView,local,operate,parked,point,fits} from '../kvartira47/yard/auto/drive.js';
import {cars} from '../kvartira47/yard/cars.js';
import {builder} from '../kvartira47/yard/mesh.js';
import {Scene} from '../kvartira47/vendor/three.js';

const route=createRoute(),silent=()=>{};
cars(builder(new Scene(),()=>null,route,silent),true);
const run=(s,n,input,fx=silent)=>{for(let i=0;i<n;i++)advance(s,.02,input,route.obstacles,fx)};

test('parking has a single movable car, the driver side faces the stairwell',()=>{
 const s=parked();
 assert.ok(route.free(s.x,s.z,.2));
 assert.ok(!route.free(6.76,13.21,.2));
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
test('the road includes bends but blocks the lawn, curbs, parked cars and pavement',()=>{
 const s=parked();
 for(const [x,z,yaw,ok] of [
  [6.76,13.21,1.571,false],[6.76,10.92,1.571,true],[6.76,11.83,1.571,false],
  [0,7,1.57,false],[0,12,0,true],[0,12.65,0,false],[0,17,1.57,false],
  [22.86,11.82,Math.PI/4,true],[-24.27,-3.35,0,false],[28,0,0,false]
 ])assert.equal(fits({x,z,yaw},route.obstacles),ok,[x,z,yaw].join(','));
 s.engine=true;s.brake=false;
 run(s,400,{throttle:1});
 assert.ok(s.blocked&&s.speed===0&&s.x< -20&&s.x>=-23.25);
 assert.ok(onDrive(s.x,s.z));
 assert.ok(!blocks(s,-5.94,10.74,.17));
 operate(s,'gear',silent);run(s,30,{throttle:1});assert.ok(s.speed<0);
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
test('a real right turn fits between the parked estate, inner lawn and outer curb',()=>{
 const s={...parked(),engine:true,brake:false};
 for(let i=0;i<550;i++){
  const axle=point(s,0,1.22);
  const steer=axle.x< -19&&s.yaw>.115?1:0;
  advance(s,.02,{steer,throttle:s.speed<2?1:0},route.obstacles,silent);
  assert.ok(!s.blocked,'hit at '+s.x+' '+s.z);
 }
 assert.ok(s.x< -21&&s.z<6&&Math.abs(s.yaw)<.1);
});
