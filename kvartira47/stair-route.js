// Walkable geometry for the four-flight pairs of a five-storey walk-up.
export const H=2.7, W=4.8, END=5.45, FRONT=3.22, WINDOW=1.0, N=9, EYE=1.55;
export const STEP=(FRONT-WINDOW)/N, R=.173;
export const floorNumber=y=>Math.max(1,Math.min(5,Math.round(y/H)+1));
export const stairSpawn=()=>({x:3.72,z:4.84,ground:H,y:H+EYE,yaw:.79,pitch:-.105,stair:true});
export function stairSurfaces(x,z){
 if(x<R||x>W-R||z<R||z>END-R)return [];
 if(z>=FRONT)return [0,H,2*H,3*H,4*H];
 if(x>.21&&x<2.77&&z<=WINDOW){
  // Window landings span both flights, but there is no walkable floor at ground or roof height.
  return [.5*H,1.5*H,2.5*H,3.5*H];
 }
 if(z>WINDOW&&x>.21&&x<2.77){
  if(x>1.31&&x<1.6)return [];
  const step=Math.min(N-1,Math.floor((FRONT-z)/STEP));
  const y=(x<=1.31?step+1:N-step)*H/(2*N);
  return [0,H,2*H,3*H].map(level=>level+y+(x>=1.6?H/2:0));
 }
 return [];
}
export function stairGround(x,z,from){
 let best=null,dist=.171;
 for(const y of stairSurfaces(x,z)){
  const d=Math.abs(y-from);
  if(d<dist){best=y;dist=d;}
 }
 return best;
}

export function doorPlan(level){
 return [[1.05,END-.05,Math.PI,0],[4.75,3.83,-Math.PI/2,1],
 [3.72,END-.05,Math.PI,2],[4.75,4.87,-Math.PI/2,3]].map(([x,z,rot,i])=>({x,z,rot,number:41+4*level+i,style:(i+2*level)%5}));
}
export const hallTargets=Array.from({length:5},(_,i)=>doorPlan(i).map(d=>
 ({id:d.number===47?'returnFlat':'knock',number:d.number,p:[d.x,i*H+1.22,d.z],r:.39,range:1.55}))).flat();
