import * as T from '../vendor/three.js';
import {makeWeatherFeed,weatherLook} from '../weather46.js?v=23b';
import {model} from './model.js';
import {spaces,roomAt} from './plan.js';
import {interior} from './light.js';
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
 function act(id,p){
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
  d.goal=goal;
 }
 function tick(dt,p){
  let changed=false;
  for(const d of pivots){
   if(d.n===d.goal)continue;
   const a=d.n+clamp(d.goal-d.n,-dt*2,dt*2);
   if(d.door&&doorBlocks(d,p.x,p.z,.17,a)){d.goal=d.n;continue}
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
 let atlas=await img;
 if(!atlas){
  atlas=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);atlas.needsUpdate=true;
 }
 atlas.flipY=false;atlas.generateMipmaps=false;atlas.minFilter=T.LinearFilter;atlas.magFilter=T.LinearFilter;
 const view=interior(g,atlas);
 let ack,storage,weather={},changed=false,poll=0;
 try{storage=localStorage}catch{}
 const feed=makeWeatherFeed({storage,onChange(){changed=true;ack?.()}});
 return {
  entry:walk.jump('Прихожая'),at:(x,z)=>spaces[roomAt(x,z)][0],jump:walk.jump,free:walk.free,
  installMap:map.install,weather:feed.state,startWeather(update){ack=update;feed.start()},
  precipitating(p){return roomAt(p.x,p.z)>=1&&roomAt(p.x,p.z)<=5&&weather.snow+weather.rain>.01},
  pick(camera,sx,sy){const id=view.pick(camera,sx,sy);return id?{id,label:walk.label(id)}:null},
  act:walk.act,
  tick(dt,p){
   poll+=dt;if(poll>=2){poll=0;feed.poll()}
   const dirty=changed;changed=false;return walk.tick(dt,p)||dirty;
  },
  render(renderer,camera,t,time,reduced){
   weather=weatherLook(feed.state().sample,time);
   view.draw(renderer,camera,t,time,walk.power(time),weather,reduced);
  },
  dispose(){ack=null;feed.dispose();map.restore();view.dispose()}
 };
}
