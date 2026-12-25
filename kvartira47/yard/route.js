import {atCourt} from './court.js';
import {roadEdge} from './road.js';

// Metres. The front of each building points along its local positive Z.
export const X=30.35,Z=20,BAY=3.05,DOOR=Z-.32;
export const STREET=X+10,END=56.7;
export const buildings=[
 {x:0,z:Z,yaw:Math.PI,n:21,entries:[-7,0,7],first:2,no:12},
 {x:0,z:-Z,yaw:0,n:21,entries:[-7,0,7],first:1,no:14},
 {x:-X,z:0,yaw:Math.PI/2,n:13,entries:[-3,3],first:1,no:10},
 {x:X,z:0,yaw:-Math.PI/2,n:13,entries:[-3,3],first:1,no:16,arch:true},
 {x:STREET,z:0,yaw:Math.PI/2,n:13,entries:[],first:1,no:16,arch:true},
 {x:57.12,z:0,yaw:-Math.PI/2,n:13,entries:[-4,4],first:1,no:14}
];
// Frame the full tree from the entrance, even at the narrowest vertical FOV.
export const yardSpawn=season=>({yard:true,x:0,z:Z-2.08,y:1.55,
 ...(season==='winter'?{yaw:.077,pitch:.286}:{yaw:-.08,pitch:-.055})});
export const yardName=({x,z})=>x>STREET?'Садовая улица':x>X?'Арка · Садовая':Math.abs(x)<1.6&&z>Z-4?'У парадной №3':
 Math.hypot(x/10,z/6)<1?'Детская площадка':Math.abs(x)>20||Math.abs(z)>9?'Двор · Проезд':'Двор';
export function yardAim(p,u,v,pointed=false){
 if(atCourt(p,u,v,pointed))return {id:'hopscotch'};
 const c=Math.cos(p.yaw),s=Math.sin(p.yaw),cp=Math.cos(p.pitch),sp=Math.sin(p.pitch);
 const forward=cp-v*sp,dz=-s*u-c*forward;
 if(dz<=.01||p.z>DOOR||p.z<DOOR-2.7)return null;
 const t=(DOOR-p.z)/dz,hitY=p.y+t*(sp+v*cp);
 if(t*Math.hypot(1,u,v)<2.7&&Math.abs(p.x+t*(c*u-s*forward))<.91&&hitY>.08&&hitY<2.35)
  return {id:'enterStair'};
 return null;
}
export function createRoute(){
 const blocks=[],porches=[];
 function block(x,z,w,d,a=0,porch=false){
  const c=Math.cos(a),s=Math.sin(a);
  (porch?porches:blocks).push({x,z,w:w/2,d:d/2,c,s,range:Math.hypot(w,d)/2+.35});
 }
 function overlaps(b,x,z,r){
  const dx=x-b.x,dz=z-b.z;
  if(Math.abs(dx)>b.range||Math.abs(dz)>b.range)return false;
  const u=Math.max(0,Math.abs(b.c*dx-b.s*dz)-b.w);
  const v=Math.max(0,Math.abs(b.s*dx+b.c*dz)-b.d);
  return u*u+v*v<r*r;
 }
 return {
  block,obstacles:blocks,
  free(x,z,r){
   if(x< -X+.22+r||x>END-r||Math.abs(z)>Z-.22-r)return false;
   if(x>X-.22-r&&x<STREET+.22+r&&Math.abs(z)>BAY/2-.074-r)return false;
   return !blocks.some(b=>overlaps(b,x,z,r));
  },
  height(x,z){
   if(porches.some(b=>overlaps(b,x,z,.001)))return .13;
   return onDrive(x,z)?0:.056;
  }
 };
}
export function onDrive(x,z){
 return roadEdge(x,z)<=0;
}
