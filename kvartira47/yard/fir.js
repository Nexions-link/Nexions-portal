import * as T from '../vendor/three.js';
import {builder,random,scale} from './mesh.js?v=34';
import {trim,star,stand} from './ornaments.js?v=34';

// The footpath along x=0 and the children's loop both clear the tree stand.
export const fir={x:-.745,z:-.28,radius:.552,top:10.67};
const tau=2*Math.PI;
export const blockedByFir=(x,z,r)=>Math.hypot(x-fir.x,z-fir.z)<fir.radius+r;

// Switching previews while standing on the summer path must not trap
// the player in the winter stand. The entire surrounding ring is walkable.
export function clearStand(p,r){
 if(!blockedByFir(p.x,p.z,r))return;
 const a=Math.atan2(p.z-fir.z,p.x-fir.x);
 p.x=fir.x+(fir.radius+r+.01)*Math.cos(a);
 p.z=fir.z+(fir.radius+r+.01)*Math.sin(a);
}

// A cutout for one spray of spruce. Each twig carries needles on two sides
// and broken patches of frost; rotated sprays make up each individual bough.
function needles(){
 const canvas=document.createElement('canvas');
 canvas.width=384;canvas.height=512;
 const g=canvas.getContext('2d'),rand=random(1998);
 g.lineCap='round';
 function stroke(x,y,u,v,color,width){
  g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=color;g.lineWidth=width;g.stroke();
 }
 function fan(x,y,angle,length,snow){
  const u=Math.sin(angle),v=-Math.cos(angle);
  const frost=rand()>.42;
  stroke(x,y,x+length*u,y+length*v,'#335843',5);
  for(let i=0;i<length;i+=1.38){
   const f=i/length,a=x+u*i,b=y+v*i;
   for(const side of [-1,1]){
    const tilt=angle+side*(.4+rand()*.84);
    const l=(18+19*rand())*(1-.63*f);
    const color=snow&&frost&&rand()<.61?'#c2dbda':
     ['#19382c','#215345','#23604a','#347458','#468667','#558d76'][Math.floor(rand()*6)];
    stroke(a,b,a+l*Math.sin(tilt),b-l*Math.cos(tilt),color,1.7+rand()*2.68);
   }
  }
  if(snow&&frost)stroke(x,y,x+.83*length*u,y+.83*length*v,'#deeceb',3+rand()*4);
 }
 stroke(192,512,192,21,'#453f2c',7);
 for(let i=0;i<22;i++){
  const t=i/22,y=527-t*473;
  for(const a of [-1,1]){
   const len=(129+rand()*61)*(1-.81*t);
   const angle=(.56+.52*rand())*a;
   const snow=rand()<.36;
   for(let j=1;j<=4;j++){
    const d=j*len*.17;
    fan(192+Math.sin(angle)*d,y-Math.cos(angle)*d,angle-.48*a,len*(.53-.056*j),snow);
   }
   fan(192,y,angle,len,snow);
  }
 }
 fan(192,97,0,81,true);
 const tex=new T.CanvasTexture(canvas);tex.anisotropy=2;
 return tex;
}

function radius(y){return .13+3.17*Math.pow(Math.max(0,(9.16-y)/6.36),.866)}
function bough(b,angle,h,r,k,rand){
 const start=h+Math.min(r*.84,.65+rand()*.55),bend=.09*(rand()-.5);
 const width=Math.min(.59,r*.42)*k,drift=.17*(rand()-.5);
 b.at(0,0,angle,()=>{
  const section=(t,a,bank)=>{
   const w=width*(.32+.74*Math.sin(t*2.39));
   return [drift*r*t+a*w,start+(h-start)*t+.074*Math.sin(6.283*t)+
    Math.abs(a)*w*(-.49+bank)+bend*a,r*t];
  };
  // Two overlapping ridges with differently pitched side sprays keep
  // the undersides of branches full even from right underneath the tree.
  for(const bank of [0,.82]){
   const tint=bank?0xb5cbbf:0xf4fff6;
   for(const a of [-1,1]){
    for(let i=0;i<2;i++){
     const lo=i*.455,hi=lo+.55;
     const c=scale(tint,(.58+lo*.86)*(.89+.18*rand()));
     b.face(section(lo,0,bank),section(lo,a,bank),section(hi,a,bank),section(hi,0,bank),
      [c,c,tint,tint],'fir',[.5,lo,.5+a*.5,hi]);
    }
   }
  }
 });
}
export function grow(b){
 const rand=random(824);
 stand(b);
 b.tube([0,.31,0],[0,9.43,0],.219,0x714734,.048,12,'bark');
 // Stagger the inner sprays so the player sees boughs and trunk when
 // walking under the lower tier, including when looking straight up.
 const shade=random(1438);
 for(let layer=0;layer<9;layer++){
  const h=2.67+layer*.638,r=radius(h)*.68;
  for(let i=0;i<13-layer;i++){
   const angle=i*tau/(13-layer)+layer*2.67;
   bough(b,angle,h+shade()*.24,r*(.91+shade()*.12),1.2,shade);
   if(layer<3)b.at(0,0,angle,()=>{
    b.line([[0,h+.76,0],[0,h+.48,r*.36],[0,h+.28,r*.83]],.029,0x433425,5,'bark');
   });
  }
 }
 for(let layer=0;layer<=19;layer++){
  const y=2.78+layer*.327,r=radius(y),count=Math.round(7+5.68*r);
  for(let i=0;i<count;i++){
   const h=y+rand()*.26-.13;
   bough(b,tau*(i+rand()*.35)/count+layer*2.4,h,r*(.968+rand()*.097),.86+.34*rand(),rand);
  }
 }
 // Short branches around the trunk are above head height.
 for(let i=0;i<14;i++)bough(b,i*tau/14,2.23+rand()*.26,1.15+.62*rand(),.946,rand);
 const lights=trim(b,radius,rand);
 star(b,fir.top);
 return lights;
}

// One additive pass for the little halos. A depth test hides the lights on
// the far side of the tree and the ones behind buildings or playground objects.
function fairyLights(points){
 const p=[],color=[],size=[],phase=[];
 for(const [x,y,z,paint,d,offset] of points){
  p.push(fir.x+x,y,fir.z+z);
  color.push(paint>>16,(paint>>8)&255,paint&255);size.push(d);phase.push(offset);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('hue',new T.Uint8BufferAttribute(color,3,true));
 g.setAttribute('size',new T.Float32BufferAttribute(size,1));
 g.setAttribute('phase',new T.Float32BufferAttribute(phase,1));
 const u={day:{value:0},t:{value:0},pixels:{value:0}};
 const mat=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
   attribute vec3 hue;
   attribute float size,phase;
   uniform float pixels,t,day;
   varying vec3 glow;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    float a=size>1.?1.:.77+.23*sin(phase+t*2.28);
    glow=hue*a*(1.-day*.55);
    p.xyz*=1.-min(.3,.095/max(.1,-p.z));
    gl_Position=projectionMatrix*p;
    gl_PointSize=clamp(size*pixels*projectionMatrix[1][1]*.5/max(.1,-p.z),3.,148.);
   }`,
  fragmentShader:`
   varying vec3 glow;
   void main(){
    float d=length(gl_PointCoord-.5)*2.;
    float a=pow(max(0.,1.-d),3.);
    gl_FragColor=vec4(glow,.89*a+.63*(1.-smoothstep(.0,.19,d)));
   }`});
 const glow=new T.Points(g,mat);glow.renderOrder=5;
 return glow;
}

export function newYear(scene,light){
 let parts,glow;
 function update(actual,t,renderer){
  const winter=actual.season==='winter';
  if(!parts){
   if(!winter)return;
   const before=scene.children.length,b=builder(scene,light.material);
   light.setFir(needles());
   b.at(fir.x,fir.z,0,()=>{glow=fairyLights(grow(b))});
   b.flush();scene.add(glow);
   parts=scene.children.slice(before);
  }
  for(const m of parts)m.visible=winter;
  const u=glow.material.uniforms;
  u.day.value=actual.daylight;u.t.value=t;u.pixels.value=renderer.domElement.height;
 }
 return {update,blocked:(x,z,r)=>!!glow?.visible&&blockedByFir(x,z,r),
  dispose(){glow?.material.dispose()}};
}
