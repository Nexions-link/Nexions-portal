// One layout for the chalk texture, the walk-up prompt and the overhead view.
// Local +Z points towards the start. Canvas coordinates are in chalk texels.
export const court={x:2.67,z:12.24,y:.007,yaw:-.26,width:1.32,depth:3.892};
export const rows=[[1],[2,3],[4],[5,6],[7],[8,9],[10]];
export const cells=rows.flatMap((numbers,row)=>numbers.map((number,i)=>({
 number,row,x:128+(i-(numbers.length-1)*.5)*103,y:697-row*102
})));
const c=Math.cos(court.yaw),s=Math.sin(court.yaw);
function distance(x,z){
 const dx=x-court.x,dz=z-court.z;
 return Math.hypot(Math.max(0,Math.abs(c*dx-s*dz)-court.width/2),
                   Math.max(0,Math.abs(s*dx+c*dz)-court.depth/2));
}
export function atCourt(p,u,v,pointed){
 if(distance(p.x,p.z)>1.75)return false;
 // The action button works by proximity. A tap in the world must hit the chalk.
 if(!pointed)return true;
 const cp=Math.cos(p.pitch),sp=Math.sin(p.pitch),rise=sp+v*cp;
 if(rise>=0)return false;
 const t=(court.y-p.y)/rise,forward=cp-v*sp;
 return distance(p.x+t*(u*Math.cos(p.yaw)-forward*Math.sin(p.yaw)),
                 p.z-t*(u*Math.sin(p.yaw)+forward*Math.cos(p.yaw)))<.12;
}

// Fit the real asphalt to the HUD even when safe areas make it asymmetric.
export function courtView(rect,height,fov){
 const scale=rect.height/court.depth;
 const offset=(height/2-rect.top-rect.height/2)/scale;
 return {yard:true,x:court.x+s*offset,z:court.z+c*offset,yaw:court.yaw,
  pitch:-Math.PI/2,y:court.y+height/(2*scale*Math.tan(fov*Math.PI/360))};
}
