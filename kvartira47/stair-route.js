// The same dimensions drive the baked meshes, walking surfaces and picking.
export const H=2.7,W=3.10,END=5.82,FRONT=3.70,WINDOW=1.3,N=9,EYE=1.55,R=.173;
export const STEP=(FRONT-WINDOW)/(N-1),RISE=H/(2*N),MID=W/2,ENTRY=-1.52;
export const floorNumber=y=>Math.max(1,Math.min(5,Math.round(y/H)+1));
export const stairSpawn=()=>({x:.8,z:5.12,ground:H,y:H+EYE,yaw:-.31,pitch:-.177,stair:true});
export function floorSpawn(floor){
 const ground=floor?(floor-1)*H:-H/2;
 return {x:floor?MID:2.08,z:floor?FRONT+.29:.99,yaw:floor?Math.PI:.27,pitch:-.178,
  ground,y:ground+EYE,stair:true};
}
export function location(p){
 if(p.ground<0)return p.z<=WINDOW?'Парадная · Вход':'Парадная · К выходу';
 if(p.z>=FRONT)return 'Парадная · '+floorNumber(p.ground)+' этаж';
 const from=Math.floor(p.ground/H)+1;
 return 'Парадная · '+from+'–'+(from+1)+' этажи';
}
// 4 pairs of flights and a lower half-flight to the street. The ninth riser
// ends at the landing itself. Leave room around both returns of the handrail.
export function stairSurfaces(x,z){
 if(x<R+.103||x>W-R-.103||z<ENTRY+R+.13||z>END-R-.1)return [];
 const central=Math.abs(x-MID)<R+.108;
 if(z>=FRONT){
  if(central&&z<FRONT+R+.078)return [];
  const corner=z>END-.76;
  const levels=[0,H,3*H];
  if(!corner||x<W-.417)levels.push(2*H);
  if((z>FRONT+R+.026||x>MID+.1)&&(!corner||x>.394))levels.push(4*H);
  return levels;
 }
 if(z<=WINDOW){
  const levels=[];
  if(z<WINDOW-R-.05||x>MID+R+.06){
   if(x>.355||z>.70)levels.push(-H/2);
  }
  if(z<.42||central&&z>WINDOW-R-.08)return levels;
  if(z<.61&&(x<.325||x>W-.325))return levels;
  return levels.concat([.5*H,1.5*H,2.5*H,3.5*H]);
 }
 if(central)return [];
 const j=Math.min(N-2,Math.floor((FRONT-z)/STEP))+1;
 const step=RISE*j;
 return x<MID?[0,H,2*H,3*H].map(y=>y+step):[0,H,2*H,3*H,4*H].map(y=>y-step);
}
export function stairGround(x,z,from){
 for(const h of stairSurfaces(x,z))if(Math.abs(h-from)<=RISE+.00001)return h;
 return null;
}
// Standing at the top step looking at the flats, the viewer's left is +X.
// A continuous sweep along the three walls always encounters ascending numbers.
const styles=['timber','pad','steel','cream','sage','timber','pad','steel','ox','cream','timber','sage',
 'steel','pad','cream','timber','sage','ox','walnut','pad'];
export function doorPlan(level){
 return [[W,FRONT+.72,-Math.PI/2],[W-.795,END,Math.PI],[.795,END,Math.PI],[0,FRONT+.72,Math.PI/2]]
  .map(([x,z,rot],i)=>{
   const n=level*4+i;
   return {x,z,rot,number:n+41,style:styles[n],side:i===1?-1:i===2?1:i===0?1:-1};
  });
}
export const hallTargets=[];
function hit(id,number,x,y,z,rot,w,h,range){
 hallTargets.push({id,number,x,y,z,rot,w,h,range,s:Math.sin(rot),c:Math.cos(rot)});
}
for(let i=0;i<5;i++)for(const d of doorPlan(i)){
 const {x,z,rot,number,side}=d,c=Math.cos(rot),s=Math.sin(rot);
 hit('bell',number,x+.565*side*c+.043*s,i*H+1.40,z-.565*side*s+.043*c,rot,.173,.216,1.45);
 hit(number===47?'returnFlat':'knock',number,x+.064*s,i*H+1.067,z+.064*c,rot,.965,2.055,2.1);
}
export const boardZ=-.127,mailZ=-.19;
hit('post',47,.163,1.28-H/2,mailZ,Math.PI/2,1.29,1.19,1.62);
hit('notices',0,W-.06,1.49-H/2,boardZ,-Math.PI/2,1.22,.96,1.75);
hit('street',0,MID,1.08-H/2,ENTRY+.085,0,1.60,2.15,1.47);
hit('cellar',0,.76,1-H/2,WINDOW-.07,Math.PI,.97,2.01,1.39);
export function stairAim(p,u,v){
 const ca=Math.cos(p.yaw),sa=Math.sin(p.yaw),cp=Math.cos(p.pitch),sp=Math.sin(p.pitch);
 const f=cp-v*sp,dx=ca*u-sa*f,dz=-sa*u-ca*f,dy=sp+v*cp;
 let best=null,depth=Infinity;
 for(const t of hallTargets){
  if(Math.abs(p.y-t.y)>1.45)continue; // Ignore targets beyond the slab above or below.
  const denom=dx*t.s+dz*t.c;
  if(denom>=-.035)continue;
  const X=p.x-t.x,Z=p.z-t.z;
  const d=-(X*t.s+Z*t.c)/denom;
  if(d<.02||d>=depth||d*Math.hypot(u,v,1)>t.range)continue;
  const x=(X+dx*d)*t.c-(Z+dz*d)*t.s;
  if(Math.abs(x)>t.w/2||Math.abs(p.y+dy*d-t.y)>t.h/2)continue;
  best=t;depth=d;
 }
 return best;
}
