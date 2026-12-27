import * as T from '../vendor/three.js';
import {makeWeatherFeed,weatherLook} from '../weather46.js?v=23b';
import {model} from './model.js?v=3';
import {furnish,bed,dish,water} from './pet-home.js?v=1';
import {makeCorgi} from './corgi.js?v=1';
import {petLife} from './pet-life.js?v=1';
import * as audio from '../sound.js?v=32';
import {spaces,roomAt} from './plan.js';
import {interior} from './light.js?v=3';
import {V} from './geometry.js';

function floorPlan(){
 const original=document.getElementById('map');
 const plan=original.cloneNode(false);
 plan.setAttribute('viewBox','-.18 -5.16 9.98 12.36');
 function node(tag,attributes,parent=plan){
  const n=document.createElementNS(plan.namespaceURI,tag);
  for(const [k,v] of Object.entries(attributes))n.setAttribute(k,v);
  parent.appendChild(n);return n;
 }
 node('path',{d:'M0 2.03V-4.61H3.42V-4.98H8.38V.06H9.58V6.97H5.91V6.37H4.957V6.95H2.96V4.84H3.62V2.03H3.56M2.59 2.03H0M0 .06H.82M1.77 .06H3.72M4.67 .06H8.38M3.42-4.61V.06M6.84-4.98V-2.44M6.84-.84V.06M5.71 2.4V3.68H6.89M2.96 4.84H3.685M4.57 4.84H5.044M5.793 4.84H5.97V6.97M4.957 4.84V6.37M5.04 2.03V3.68H5.71','fill':'none'});
 node('path',{d:'M.736-4.61H2.4M5.33-4.98H6.22M8.38-4.7V-.44M9.58 .89V2.72M9.58 4V5.98M6.84-2.44V-.84',stroke:'#a1d1df'});
 for(const [name,x,y,width,height] of spaces){
  const zone=node('g',{'data-room':name,tabindex:0,role:'button','aria-label':name});
  node('rect',{x,y,width,height},zone);
  const a=x+width/2,b=y+height/2;
  const label=node('text',{x:a,y:b+.076,transform:width<2.2?'rotate(-90 '+a+' '+b+')':''},zone);
  label.textContent=name;
  if(width<1.45)label.style.fontSize='.25px';
 }
 plan.appendChild(original.querySelector('#here').cloneNode(true));
 return {
  install(visit){
   original.replaceWith(plan);
   for(const g of plan.querySelectorAll('[data-room]')){
    g.onclick=()=>visit(g.dataset.room);
    g.onkeydown=e=>{if(e.key==='Enter'||e.code==='Space'){e.preventDefault();visit(g.dataset.room)}};
   }
  },
  restore(){plan.replaceWith(original)}
 };
}
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
export function movements(g){
 const {actions,obstacles,pivots}=g,doors=pivots.filter(d=>d.door);
 const manual=new Map(),lights=new Float32Array(9);
 const angle=(d,n)=>d.angle*n*n*(3-2*n);
 function adjust(d){
  if(d.door)d.group.quaternion.copy(d.base).multiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),angle(d,d.n)));
  else if(d.gather)d.group.scale.x=d.n;
  else d.group.scale.y=d.n;
 }
 for(const d of pivots)adjust(d);
 function doorBlocks(d,x,z,r,n=d.n){
  const a=d.yaw+angle(d,n),c=Math.cos(a),s=Math.sin(a);
  const dx=x-d.group.position.x,dz=z-d.group.position.z;
  const u=(dx*c-dz*s)*Math.sign(d.width),v=dx*s+dz*c;
  return (u-clamp(u,0,Math.abs(d.width)))**2+v*v<(r+.027)**2;
 }
 for(const d of doors)d.yaw=2*Math.atan2(d.base.y,d.base.w);
 function free(x,z,r=.173){
  if(x<0||x>9.58||z< -4.98||z>6.97)return false;
  for(const [a,b,w,h] of obstacles)
   if(Math.max(0,Math.abs(x-a)-w)**2+Math.max(0,Math.abs(z-b)-h)**2<r*r)return false;
  return !doors.some(d=>doorBlocks(d,x,z,r));
 }
 function jump(name){
  const row=spaces.find(s=>s[0]===name);
  if(!row)return;
  let [,,,,,x,z,yaw,pitch]=row;
  if(!free(x,z)){
   outer:for(let i=1;i<=22;i++)for(let k=0;k<12;k++){
    const a=x+i*.055*Math.cos(k*.524),b=z+i*.055*Math.sin(k*.524);
    if(spaces[roomAt(a,b)]===row&&free(a,b)){x=a;z=b;break outer}
   }
  }
  return {x,z,yaw,pitch,y:1.55,neighbor:true};
 }
 function label(id){
  if(id.startsWith('light'))return lights[+id.slice(5)]?'Выключить свет':'Включить свет';
  const a=actions.get(id);
  if(!a)return '';
  const d=a.data;
  if(!d)return a.on?a.off:a.label;
  if(d.gather)return (d.goal>.5?'Открыть ':'Закрыть ')+a.name;
  if(d.blind)return (d.goal>.1?'Поднять ':'Опустить ')+a.name;
  return (d.goal>.5?'Закрыть ':'Открыть ')+a.name;
 }
 function act(id,p,dog){
  if(id.startsWith('light')){
   const i=+id.slice(5);
   lights[i]=lights[i]?0:1;manual.set(i,lights[i]);return;
  }
  const a=actions.get(id);if(!a)return;
  const d=a.data;
  if(!d){a.on=!a.on;return}
  if(d.blind){
   const min=d.gather?.209:.029;
   d.goal=d.goal>min+.03?min:d.blind<.1?1:d.blind;
   return;
  }
  const goal=d.goal>.5?0:1;
  for(let i=1;i<=18;i++)if(doorBlocks(d,p.x,p.z,.172,d.n+(goal-d.n)*i/18))
   return 'Отойдите немного от двери';
  if(dog&&d.door)for(let i=1;i<=18;i++){
   if(doorBlocks(d,dog.x,dog.z,.3,d.n+(goal-d.n)*i/18))return 'Щенок рядом с дверью';
  }
  d.goal=goal;
 }
 function tick(dt,p,dog){
  let changed=false;
  for(const d of pivots){
   if(d.n===d.goal)continue;
   const a=d.n+clamp(d.goal-d.n,-dt*2,dt*2);
   if(d.door&&(doorBlocks(d,p.x,p.z,.17,a)||dog&&doorBlocks(d,dog.x,dog.z,.3,a))){d.goal=d.n;continue}
   d.n=a;adjust(d);changed=true;
  }
  return changed;
 }
 function power(time){
  for(let i=0;i<lights.length;i++)
   lights[i]=manual.get(i)??(i===3?0:i===8?.585:i===5?.716:i===0||i===6||i===7||time.autoLights?1:0);
  return lights;
 }
 return {jump,free,act,label,tick,power};
}
export async function makeApartment42(){
 const img=new T.TextureLoader().loadAsync(new URL('./bounce.webp',import.meta.url).href).catch(()=>null);
 const g=model(),walk=movements(g),map=floorPlan();
 furnish(g);
 const life=petLife(walk.free,audio.puppySound),a=life.state;
 // Yield while the large apartment batches and lighting texture settle.
 await new Promise(resolve=>requestAnimationFrame(resolve));
 const pup=makeCorgi();
 const ray=new T.Raycaster(),body=new T.Vector3(),body2=new T.Vector3();
 const entrance={...walk.jump('Прихожая'),yaw:-1.27,pitch:-.612};
 let previous=entrance,low=false;
 function free(x,z,r=.173){
  if(!walk.free(x,z,r))return false;
  if(Math.abs(x-bed.x)<.453+r&&Math.abs(z-bed.z)<.313+r)return false;
  if(Math.hypot(x-dish.x,z-dish.z)<.098+r||Math.hypot(x-water.x,z-water.z)<.098+r)return false;
  // Never trap a player who just jumped here using the floor plan.
  return Math.hypot(x-a.x,z-a.z)>=Math.min(.262,Math.hypot(previous.x-a.x,previous.z-a.z));
 }
 function petHit(camera,sx,sy){
  if(!life.reachable(camera.position))return false;
  ray.setFromCamera({x:sx,y:sy},camera);
  const dir=ray.ray;
  body.set(a.x,a.y+.142-.061*a.lie,a.z);
  body2.copy(body).lerp(pup.skull,.56);
  return dir.distanceSqToPoint(pup.skull)<.0196||dir.distanceSqToPoint(body)<.0289||
   dir.distanceSqToPoint(body2)<.0196||dir.distanceSqToPoint(pup.muzzle)<.0081;
 }
 let atlas=await img;
 if(!atlas){
  atlas=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);atlas.needsUpdate=true;
 }
 atlas.flipY=false;atlas.generateMipmaps=false;atlas.minFilter=T.LinearFilter;atlas.magFilter=T.LinearFilter;
 const view=interior(g,atlas,{
  root:pup.dog,
  update(camera,time,lights,look,clip,uniforms){
   pup.update(a);pup.lighting(camera,time,lights,look,clip,low);pup.shadow(a,uniforms);
  }
 });
 let ack,storage,weather={},changed=false,poll=0;
 try{storage=localStorage}catch{}
 const feed=makeWeatherFeed({storage,onChange(){changed=true;ack?.()}});
 return {
  entry:entrance,at:(x,z)=>spaces[roomAt(x,z)][0],jump:walk.jump,free,
  installMap:map.install,weather:feed.state,startWeather(update){ack=update;feed.start()},
  precipitating(p){return roomAt(p.x,p.z)>=1&&roomAt(p.x,p.z)<=5&&weather.snow+weather.rain>.01},
  pick(camera,sx,sy){
   if(petHit(camera,sx,sy))return {id:'pet42',label:'Погладить щенка'};
   const id=view.pick(camera,sx,sy);return id?{id,label:walk.label(id)}:null;
  },
  act(id,p){if(id==='pet42')return life.pet(p);return walk.act(id,p,a)},
  motionInterval(p,reduced){
   const d=Math.hypot(p.x-a.x,p.z-a.z);
   if(d>7)return Infinity;
   const along=(p.x-a.x)*Math.sin(p.yaw)+(p.z-a.z)*Math.cos(p.yaw);
   if(along<-.39&&d>.58)return Infinity;
   if(reduced||a.sleep>.93)return 96;
   if(low||d>3.6)return 55;
   return a.pace>.18||a.attention>.1||a.chew>.01?32:51;
  },
  tick(dt,p,reduced=false,economy=false){
   poll+=dt;if(poll>=2){poll=0;feed.poll()}
   previous=p;low=economy;
   const dirty=changed;changed=false;
   const doors=walk.tick(reduced?1:dt,p,a);
   life.tick(dt,p,reduced);
   return doors||dirty;
  },
  render(renderer,camera,t,time,reduced,resident){
   weather=weatherLook(feed.state().sample,time);
   view.draw(renderer,camera,t,time,walk.power(time),weather,reduced,resident);
  },
  dispose(){ack=null;feed.dispose();map.restore();view.dispose()}
 };
}
