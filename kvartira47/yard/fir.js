import * as T from '../vendor/three.js';
import {builder,random,scale} from './mesh.js?v=34';
import {trim,star,smallLights} from './ornaments.js?v=35';
import {fir,smallFirs,blockedByFir} from './holiday.js?v=35';
import {fairStand,paintFair} from './painted.js?v=35';

const tau=2*Math.PI;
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

function radius(y){return .091+2.005*Math.pow(Math.max(0,(12.21-y)/11.14),.81)}
function bough(b,angle,h,r,k,rand){
 const start=h+Math.min(r*.87,.55+rand()*.48),bend=.17*(rand()-.5);
 const width=Math.min(.53,r*.518)*k,drift=.27*(rand()-.5);
 b.at(0,0,angle,()=>{
  const section=(t,a,bank)=>{
   const w=width*(.32+.74*Math.sin(t*2.39));
   return [drift*r*t+a*w,start+(h-start)*t+Math.min(.112,r*.136)*Math.sin(6.283*t)+
    Math.abs(a)*w*(-.49+bank)+bend*a,r*t];
  };
  // Ridged boughs catch the snow along the top of each spray.
  for(const bank of r>.68?[0,.82]:[0]){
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
 fairStand(b,fir);
 b.tube([0,.31,0],[0,12.19,0],.218,0x714734,.042,12,'bark');
 for(let layer=0;layer<=34;layer++){
  const y=1.09+layer*.324,r=radius(y),count=Math.round(5+6.46*r);
  for(let i=0;i<count;i++){
   const h=y+rand()*.3-.155;
   const a=tau*(i+rand()*.48)/count+layer*2.4;
   const skirt=y<2?.04:.12;
   const length=r*(.894+rand()*(.171+skirt)+.05*Math.cos(4*a+y));
   bough(b,a,h,length,.87+.38*rand(),rand);
   if(layer%2===0&&i%2===0)bough(b,a+.21,h+.03,length*.68,1.05,rand);
  }
 }
 const lights=trim(b,radius,rand);
 star(b,fir.top,lights);
 for(const tree of smallFirs){
  b.at(tree.x-fir.x,tree.z-fir.z,0,()=>{
   const h=tree.top;
   b.tube([0,.02,0],[0,h,0],.088,0x633f31,.016,7,'bark');
   b.tube([0,.004,0],[0,.15,0],tree.radius*.98,0xd7e3ed,.12,12,'cord');
   for(let j=0;j<12;j++){
    const t=j/12,count=11-Math.floor(7*t);
    for(let i=0;i<count;i++){
     const a=tau*(i+.33*rand())/count+2.4*j;
     const r=tree.radius*(1-.89*t)*(.93+.174*rand());
     bough(b,a,h*(.12+.834*t+rand()*.048),r,1.13,rand);
    }
   }
   smallLights(b,lights,tree,fir,rand);
  });
 }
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
   varying float haze;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    haze=step(1.,size);
    float a=phase==0.?1.:.84+.16*sin(phase+t*1.83);
    // Fewer visible filaments at a grazing angle. This keeps the silhouette
    // dark between strings instead of adding the two sides of the fir.
    vec2 radial=position.xz-vec2(${fir.x},${fir.z});
    float angle=dot(normalize(radial),normalize(cameraPosition.xz-position.xz));
    float face=length(radial)>2.6?.86:.22+.78*smoothstep(-.28,.68,angle);
    float gain=phase==0.?1.:face*(1.-.33*smoothstep(8.7,12.,position.y));
    glow=hue*a*(1.-day*.91)*mix(.87,size>4.?.68:.108,haze)*gain;
    if(-p.z<.18)glow*=smoothstep(.0,.18,-p.z);
    p.xyz*=1.-min(.3,.095/max(.1,-p.z));
    gl_Position=projectionMatrix*p;
    float width=phase==0.||haze>.5?size:size*.71;
    gl_PointSize=clamp(width*pixels*projectionMatrix[1][1]*.5/max(.1,-p.z),3.,238.);
   }`,
  fragmentShader:`
   varying vec3 glow;
   varying float haze;
   void main(){
    float d=length(gl_PointCoord-.5)*2.;
    if(d>1.) discard;
    float a=1.-d;
    float bulb=1.-smoothstep(.048,.179,d);
    vec3 core=glow*1.07+vec3(.56,.26,.14)*glow.r;
    vec3 lamp=glow*(.464*a*a*a+.033*a)+core*bulb;
    gl_FragColor=vec4(mix(lamp,glow*a*a,haze),1.);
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
   light.setFir(needles(),paintFair());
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
