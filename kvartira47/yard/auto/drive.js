import {court} from '../court.js';
import {home,roadEdge,avenue} from '../road.js';
import {X,STREET} from '../route.js?v=33';

// A low-speed bicycle model. Local -Z is forwards, +X is the passenger side.
export const parking=home;
export const wheelbase=2.44;
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
const approach=(value,target,d)=>value+clamp(target-value,-d,d);
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function point(s,u,v){
 return {x:s.x+u*Math.cos(s.yaw)+v*Math.sin(s.yaw),z:s.z-u*Math.sin(s.yaw)+v*Math.cos(s.yaw)};
}
export function local(s,p){
 const x=p.x-s.x,z=p.z-s.z,c=Math.cos(s.yaw),a=Math.sin(s.yaw);
 return {u:c*x-a*z,v:a*x+c*z};
}
export function blocks(s,x,z,r){
 const {u,v}=local(s,{x,z});
 return Math.hypot(Math.max(0,Math.abs(u)-.854),Math.max(0,Math.abs(v)-2.136))<r;
}
export function byDoor(s,p){
 const {u,v}=local(s,p);
 return u<-.74&&u>-2.73&&v>-1.32&&v<1.41;
}

// The sill and bumpers may overhang a kerb. Solid objects still collide
// with the whole body, including when turning between the arch walls.
const walls=[-1,1].map(side=>({x:(X+STREET)/2,z:side*(10+avenue.throat-.04),
 w:(STREET-X)/2+.21,d:10,c:1,s:0,range:12}));
function bodyHit(s,obstacles){
 const c=Math.cos(s.yaw),a=Math.sin(s.yaw),w=.866,d=2.144;
 const dx=w*Math.abs(c)+d*Math.abs(a),dz=w*Math.abs(a)+d*Math.abs(c);
 function overlaps(b){
  const x=b.x-s.x,z=b.z-s.z;
  if(Math.abs(x)>dx+b.range||Math.abs(z)>dz+b.range)return false;
  const dot=Math.abs(c*b.c+a*b.s),cross=Math.abs(a*b.c-c*b.s);
  return Math.abs(x*c-z*a)<w+b.w*dot+b.d*cross&&Math.abs(x*a+z*c)<d+b.w*cross+b.d*dot&&
   Math.abs(x*b.c-z*b.s)<b.w+w*dot+d*cross&&Math.abs(x*b.s+z*b.c)<b.d+w*cross+d*dot;
 }
 return walls.some(overlaps)||obstacles.some(overlaps);
}
function kerb(s){
 const a=Math.sin(s.yaw),c=Math.cos(s.yaw);
 let worst=null;
 for(const u of [-.68,.68])for(const v of [-wheelbase/2,wheelbase/2]){
  const x=s.x+u*c+v*a,z=s.z-u*a+v*c;
  const d=roadEdge(x,z);
  if(d>0&&(!worst||d>worst.d))worst={x,z,d};
 }
 return worst;
}
export function fits(s,obstacles){
 return !kerb(s)&&!bodyHit(s,obstacles);
}
// With a shallow approach the tyre follows the kerb. Resolve only this
// step's penetration, never pull the car across grass or through a solid.
function followKerb(next,contact,travel){
 const {x,z}=contact;
 const nx=roadEdge(x+.01,z)-roadEdge(x-.01,z);
 const nz=roadEdge(x,z+.01)-roadEdge(x,z-.01);
 const normal=Math.atan2(nx,nz);
 const incidence=-Math.cos(next.yaw-normal)*Math.sign(travel);
 if(incidence>.58)return false;
 const turn=angle(normal+Math.PI/2-next.yaw);
 const error=Math.abs(turn)>Math.PI/2?angle(turn+Math.PI):turn;
 const limit=Math.abs(travel)*.34;
 next.yaw+=clamp(error,-limit,limit);
 let budget=Math.abs(travel)*2+.005;
 for(let i=0;i<4;i++){
  const hit=kerb(next);
  if(!hit)return true;
  const amount=hit.d+.002;
  if(amount>budget)return false;
  budget-=amount;
  next.x-=Math.sin(normal)*amount;next.z-=Math.cos(normal)*amount;
 }
 return !kerb(next);
}
// Driving across the chalk is fine. Check for a parked car before jumping.
const chalk={x:court.x,z:court.z,c:Math.cos(court.yaw),s:Math.sin(court.yaw),
 w:court.width/2,d:court.depth/2,range:Math.hypot(court.width,court.depth)/2};
export const courtClear=s=>!bodyHit(s,[chalk]);
export function parked(){
 return {...parking,seated:false,door:0,lid:0,glove:false,window:0,open:false,crank:0,
  rpm:0,engine:false,steer:0,brake:true,speed:0,travel:0,travelled:0,reverse:false,blocked:false,
  flash:false,turn:0,hazard:false,blinkTime:0,lights:false,light:false,
  wipers:0,sweep:0,phase:0,wiped:0,clean:0,heater:0,fan:0,warm:0,radio:false,fuel:.67,temp:24};
}
export function operate(s,id,fx){
 switch(id){
  case 'engine':
   if(s.crank)return;
   if(s.engine){s.engine=false;s.brake=true;fx('stop')}
   else{s.crank=.78;fx('starter')}
   return;
  case 'brake':s.brake=!s.brake;fx('brake');return;
  case 'gear':
   if(Math.abs(s.speed)>.04)return 'Сначала остановитесь';
   s.reverse=!s.reverse;fx('gear');return;
  case 'left':case 'right':{
   const dir=id==='left'?-1:1;
   s.turn=s.turn===dir?0:dir;s.hazard=false;s.blinkTime=0;break;
  }
  case 'hazard':s.hazard=!s.hazard;s.turn=0;s.blinkTime=0;break;
  case 'wiper':s.wipers=(s.wipers+1)%3;break;
  case 'fan':s.fan=(s.fan+1)%3;break;
  case 'heat':s.heater=1-s.heater;break;
  case 'glove':s.glove=!s.glove;break;
  case 'window':s.open=!s.open;fx('crank');return;
  case 'horn':fx('horn');return;
  case 'lights':case 'light':case 'radio':s[id]=!s[id];break;
  default:return;
 }
 fx('switch');
}
export function advance(s,dt,input,obstacles,fx){
 const {throttle=0,stop=false,steer=0}=input;
 if(s.crank){
  s.crank=Math.max(0,s.crank-dt);
  if(!s.crank){s.engine=true;s.rpm=1590;fx('catch')}
 }
 s.lid=approach(s.lid,Number(s.glove),dt*3);
 s.window=approach(s.window,Number(s.open),dt*.72);
 s.temp=approach(s.temp,s.engine?89:24,dt*(s.engine?1.16:.36));
 const heat=s.fan&&s.heater?clamp((s.temp-24)/24,0,1):0;
 s.warm=approach(s.warm,heat,dt*(.032+s.fan*.018));
 if(s.wipers||s.phase){
  const prev=s.phase;
  s.phase+=dt*(s.wipers===2?1.34:.721);
  if(prev<.5&&s.phase>=.5||s.phase>=1)fx('wipe');
  if(s.phase>=1)s.phase=s.wipers?s.phase-1:0;
  s.sweep=.5-.5*Math.cos(2*Math.PI*s.phase);
  s.wiped=Math.max(s.wiped,s.sweep);
  s.clean=1;
 }else if(s.clean){
  s.clean=Math.max(0,s.clean-dt/35);
  if(!s.clean)s.wiped=0;
 }
 s.blinkTime=(s.blinkTime+dt)%.746;
 const flash=!!(s.hazard||s.turn)&&s.blinkTime<.373;
 if(flash!==s.flash)fx(flash?'tick':'tock');
 s.flash=flash;
 // Full lock for parking, gentler steering when holding a button at speed.
 const lock=1-.29*Math.min(1,Math.abs(s.speed)/4.72);
 s.steer=approach(s.steer,clamp(steer,-1,1)*lock,dt*(steer?2.25:3.1));
 const gas=throttle&&s.engine&&!stop;
 const rpm=s.engine?868+Math.min(3440,Math.abs(s.speed)*402+(gas?throttle*(s.brake?3210:970):0)):s.crank?325:0;
 s.rpm=mix(s.rpm,rpm,1-Math.exp(-dt*6.8));
 let speed=approach(s.speed,0,dt*(s.brake?7.4:stop?6.5:.92));
 if(gas&&!s.brake)speed=clamp(speed+dt*3.12*throttle*(s.reverse?-1:1),-2.53,4.72);
 const travel=speed*dt;
 if(!travel){s.speed=0;s.blocked=false;return}
 const yaw=s.yaw-travel*Math.tan(s.steer*.652)/wheelbase;
 const axle=point(s,0,wheelbase*.5);
 const next={yaw,x:axle.x-travel*Math.sin(s.yaw)-wheelbase*.5*Math.sin(yaw),
  z:axle.z-travel*Math.cos(s.yaw)-wheelbase*.5*Math.cos(yaw)};
 const contact=kerb(next);
 if((contact&&!followKerb(next,contact,travel))||bodyHit(next,obstacles)){
  if(!s.blocked)fx('bump');
  s.speed=0;s.blocked=true;return;
 }
 if(contact)speed=clamp(speed,-2.1,2.8);
 Object.assign(s,next);s.blocked=false;s.speed=speed;s.travel+=travel;s.travelled+=Math.abs(travel);
}

// Door opens first. Duck under the gutter, slide over the sill and settle,
// without a teleport, a black frame or a scene change. Reverse on exit.
export function boarding(s,from,t){
 const l=local(s,from);
 const stops=[
  [0,l.u,from.y,l.v,angle(from.yaw-s.yaw),from.pitch,0],
  [.22,-1.54,1.482,.298,-1.134,-.49,0],
  [.46,-1.41,1.362,.27,-1.177,-.42,1],
  [.65,-.88,1.168,-.044,-.963,-.272,1],
  [.81,-.357,1.119,.169,-.19,-.34,1],
  [1,-.346,1.156,.266,0,-.283,0]
 ];
 const j=Math.max(1,stops.findIndex(a=>a[0]>=t));
 const a=stops[j-1],b=stops[j],f=clamp((t-a[0])/(b[0]-a[0]),0,1);
 const k=j===1||j===2||j===5?smooth(f):f;
 const get=i=>mix(a[i],b[i],k);
 s.door=get(6);
 return {...point(s,get(1),get(3)),y:get(2),yaw:s.yaw+a[4]+angle(b[4]-a[4])*k,pitch:get(5)};
}
export function driverView(s,look,reduced,t){
 const vibration=!reduced&&s.engine?.00086*Math.sin(t*73):0;
 return {...point(s,-.346,.266),y:1.156+vibration,yaw:s.yaw+look.yaw,pitch:look.pitch};
}
