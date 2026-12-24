// Metres. The curved portions of the ring are centred on (+/-cx, +/-cz).
// Meshes, road paint, pedestrian height, tyres and the plan share this layout.
export const ring={cx:17.6,cz:6.4,radius:5.4,half:3.15};
const {cx,cz,radius,half}=ring;
export const outerZ=cz+radius+half;
export const innerZ=cz+radius-half;
export const bay={x:10,length:6.3,depth:2.5,taper:1.15};
export const home={x:-5.94,z:9.73,yaw:Math.PI/2+.164};
export const recess={x:home.x,half:3.14,depth:.6,taper:1.15};
export const avenue={x:48.87,half:3.77,end:19.5,throat:1.46};
export const stalls=[{x:home.x,z:home.z,w:bay.length,d:2.52}];
for(const side of [1,-1])for(const row of [1,-1])for(const col of [-1,1]){
 stalls.push({x:row*(bay.x+col*bay.length/2),z:side*(outerZ+bay.depth/2),w:bay.length,d:bay.depth});
}
for(const side of [-1,1])stalls.push({x:avenue.x+side*2.57,z:side*12.2,w:2.27,d:6.25});

function inset(x,length,taper,depth){
 return depth*Math.min(1,Math.max(0,1-(x-length)/taper));
}
export function ringEdge(x,z){
 const dx=Math.abs(x)-cx,dz=Math.abs(z)-cz;
 const offset=Math.hypot(Math.max(dx,0),Math.max(dz,0))+Math.min(0,Math.max(dx,dz))-radius;
 const wide=offset>0?inset(Math.abs(Math.abs(x)-bay.x),bay.length,bay.taper,bay.depth):
  z>0?inset(Math.abs(x-recess.x),recess.half,recess.taper,recess.depth):0;
 return Math.abs(offset)-half-wide;
}
// Signed distance to pavement, negative on asphalt. The gap in the eastern
// curb continues into the arch and joins the existing stretch of Sadovaya.
export function roadEdge(x,z){
 const ringDist=ringEdge(x,z);
 if(x<cx+radius)return ringDist;
 return Math.min(ringDist,Math.max(Math.abs(z)-avenue.throat,x-avenue.x),
  Math.max(Math.abs(x-avenue.x)-avenue.half,Math.abs(z)-avenue.end));
}

// Derive the ground shader from the same dimensions as the geometry.
export const roadShader=`
  vec2 q0=q-vec2(${cx},${cz});
  float offset=length(max(q0,0.))+min(0.,max(q0.x,q0.y))-${radius};
  float outerBay=${bay.depth}*clamp(1.-(abs(q.x-${bay.x.toFixed(1)})-${bay.length})/${bay.taper},0.,1.);
  float innerBay=${recess.depth}*clamp(1.-(abs(p.x-(${recess.x}))-${recess.half})/${recess.taper},0.,1.);
  float drive=abs(offset)-(offset>0.?outerBay:(p.y>0.?innerBay:0.));
  float curbDist=drive-${half};
`;
