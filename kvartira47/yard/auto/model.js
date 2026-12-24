import * as T from '../../vendor/three.js';
import {coachwork} from './paint.js';
import {saloon} from './saloon.js';
import {body} from './body.js';

export function buildCar(scene){
 const root=new T.Group(),controls=[];
 const reflection=new T.WebGLRenderTarget(384,90),rear=new T.PerspectiveCamera(24,384/90,.14,112);
 const {part,uniforms,dispose}=coachwork(root,reflection.texture);
 const cabin=saloon(part,root,(id,x,y,z,r)=>controls.push({id,p:new T.Vector3(x,y,z),r}));
 const animate=body(part,root);
 scene.add(root);
 const spot=new T.Vector3();
 let last=-2,lastX,lastZ,lastDay,lastWinter;
 function pick(camera,x,y){
  let hit=null,min=1;
  for(const {id,p,r} of controls){
   spot.copy(p).applyMatrix4(root.matrixWorld);
   const d=spot.distanceTo(camera.position);
   spot.project(camera);
   if(spot.z>1||spot.z<0)continue;
   const size=r*camera.projectionMatrix.elements[5]/d;
   const score=Math.hypot((spot.x-x)*camera.aspect,spot.y-y)/Math.max(size,.096);
   if(score<min){min=score;hit=id}
  }
  return hit;
 }
 function update(s,a,t){
  root.rotation.y=s.yaw;root.position.set(s.x,0,s.z);
  const clock=Date.now()/1000+10800;
  animate(s);cabin(s,clock,t);
  for(const [k,v] of Object.entries({day:a.daylight,lamp:+!!s.lights,interior:+!!s.light,
   blinkL:+!!(s.flash&&(s.turn<0||s.hazard)),blinkR:+!!(s.flash&&(s.turn>0||s.hazard)),
   motor:+!!s.engine,hot:s.warm,seated:+!!s.seated,winter:+(a.season==='winter'),
   wiped:s.wiped,clean:s.clean}))uniforms[k].value=v;
 }
 function mirror(s,renderer,camera,t,quality){
  if(!s.seated){lastX=undefined;return}
  const day=uniforms.day.value,winter=uniforms.winter.value;
  if(lastX!==undefined&&Math.abs(day-lastDay)<.012&&winter===lastWinter){
   const stationary=lastX===s.x&&lastZ===s.z;
   if(t-last<(stationary?12:quality==='low'?.26:.134))return;
  }
  last=t;lastX=s.x;lastZ=s.z;lastDay=day;lastWinter=winter;
  const save=renderer.getRenderTarget();
  root.visible=false;
  rear.position.set(s.x+Math.sin(s.yaw)*1.72,1.151,s.z+Math.cos(s.yaw)*1.72);
  rear.rotation.set(-.085,s.yaw+Math.PI,0,'YXZ');
  try{renderer.setRenderTarget(reflection);renderer.render(scene,rear)}
  finally{renderer.setRenderTarget(save);root.visible=true}
 }
 return {root,controls,pick,update,mirror,dispose(){dispose();reflection.dispose()}};
}
