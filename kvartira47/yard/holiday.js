// Coordinates in metres. The band between the plinth and the play equipment
// has to fit a running child all the way around the fir.
export const fir={x:-1.07,z:4.07,radius:2.39,top:13.46};
export const smallFirs=[
 [-4.02,6.65,2.52],[2.52,6.88,2.8],[-.64,.04,2.35],[-4.45,2.28,1.98],
 [-8.37,5.98,2.06],[6.62,6.11,2.24]
].map(([x,z,top])=>({x,z,top,radius:top*.215}));
const trees=[fir,...smallFirs];
export const blockedByFir=(x,z,r)=>trees.some(p=>(x-p.x)**2+(z-p.z)**2<(p.radius+r)**2);

// The tree stands are disjoint, including clearance for the player's body.
// A summer-to-winter transition can put the player inside any one of them.
export function clearStand(p,r){
 for(const tree of trees){
  const u=p.x-tree.x,v=p.z-tree.z,d=tree.radius+r;
  if(u*u+v*v>=d*d)continue;
  const a=Math.atan2(v,u);
  p.x=tree.x+(d+.01)*Math.cos(a);
  p.z=tree.z+(d+.01)*Math.sin(a);
  break;
 }
}
const orbit=2.8;
export const winterLap=2*Math.PI*orbit;
export function winterPath(distance){
 const a=distance%winterLap/orbit-.9;
 return {x:fir.x+orbit*Math.sin(a),z:fir.z+orbit*Math.cos(a),yaw:a+Math.PI/2};
}
