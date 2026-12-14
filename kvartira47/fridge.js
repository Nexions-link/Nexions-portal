// Metres, in the same coordinates as the kitchen mesh. Both doors hinge by the sink.
export const fridgeX=.425, fridgeZ=2.617;
export const pinX=fridgeX+.271, pinZ=fridgeZ-.288, swing=105*Math.PI/180;
export const doors=['fridge','freezer'];

export function angleOf(states,id){
 const t=states[id+'Progress']||0;
 return swing*t*t*(3-2*t);
}
export function advanceDoors(states,dt){
 let changed=false;
 for(const id of doors){
  const key=id+'Progress',p=states[key]||0,goal=states[id]?1:0;
  if(p===goal)continue;
  const step=dt/(goal?.54:.44);
  states[key]=goal?Math.min(1,p+step):Math.max(0,p-step);
  changed=true;
 }
 return changed;
}

// Transform the player's footprint into hinge space. Include the handle and inner racks.
function touches(dx,dz,a,r){
 const c=Math.cos(a),s=Math.sin(a);
 const out=dx*c-dz*s,along=dx*s+dz*c;
 const u=Math.max(-.1-out,0,out-.15),v=Math.max(-.003-along,0,along-.58);
 return u*u+v*v<r*r;
}
export function inSwing(x,z,r){
 const dx=x-pinX,dz=z-pinZ;
 if(dx*dx+dz*dz>(r+.61)**2)return false;
 for(let i=0;i<=36;i++)if(touches(dx,dz,swing*i/36,r+.001))return true;
 return false;
}
export function blockedByDoor(x,z,r,states){
 if(x>pinX+.61+r||z<pinZ-.32-r)return false;
 for(const id of doors){
  const a=angleOf(states,id);
  if(a!==(states[id]?swing:0))return inSwing(x,z,r);
  if(touches(x-pinX,z-pinZ,a,r))return true;
 }
 return false;
}
