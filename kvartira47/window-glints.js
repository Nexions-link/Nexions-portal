import {windows} from './tulle.js?v=7';

// Convex rooms that actually have an exterior window. A reflected ray
// reaching another room's window would have crossed its partition first.
// Hall and bath intentionally have no window highlight of their own.
export const windowRooms=Object.freeze([
 {left:0,right:2.72,back:3,window:windows[3]},
 {left:2.72,right:6.27,back:3.95,window:windows[1]},
 {left:6.27,right:9.1,back:6.1,window:windows[5]},
].map(room=>Object.freeze(room)));

const f=n=>Number.isInteger(n)?n.toFixed(1):String(n);
export const windowGlintShader=`
 float windowGlint(vec3 p,vec3 ray){
  if(p.z<=0.||p.y<0.||p.y>2.53||ray.z>=-.02)return 0.;
  vec3 hit=p+ray*(p.z/-ray.z);
  // From a point within the room to its window on z=0, the entire
  // segment stays within that same room. No extra render pass needed.
  ${windowRooms.map(({left,right,back,window:{center,width}})=>`
  if(p.x>=${f(left)}&&p.x<=${f(right)}&&p.z<=${f(back)}){
   float wx=hit.x-${f(center)};
   return rect(vec2(wx,hit.y-1.534),vec2(${f(+(width/2-.055).toFixed(3))},.665),.04)
     *(.34+.66*smoothstep(.03,.065,abs(wx-${f(+(width*.11).toFixed(4))})));
  }`).join('')}
  return 0.;
 }
`;
