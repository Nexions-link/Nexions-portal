import {Q,chrome,linen} from './geometry.js';
import {signed,TAU,ease} from './coat.js';

export const bed={x:5.245,z:.45,yaw:-1.28};
export const dish={x:7.11,z:3.369},water={x:6.888,z:dish.z};
export const mat={x:4.84,z:1.354,w:1.436,h:.916};

const colors=[0x9b7353,0x523631,0xe6c694,0x624638,0xb98a66,0xf2d8a2,0x583631,0x8c644c,0x462f26,0xd6b990];
const borders=[.029,.067,.016,.025,.041,.018,.021,.074,.032,.027];
const onMat=(x,z)=>Math.abs(x-mat.x)<mat.w/2&&Math.abs(z-mat.z)<mat.h/2;
export function ground(x,z){
 if(onMat(x,z))return .011;
 if(Math.abs(x-3.07)<.58&&Math.abs(z-1.554)<.358)return .016;
 if(Math.abs(x-7.772)<.813&&Math.abs(z-6.04)<.267||Math.abs(x-6.969)<.265&&Math.abs(z-5.439)<.515)return .017;
 if(Math.abs(x-7.111)<1.308&&Math.abs(z-1.859)<1.211)return .033;
 if(Math.abs(x-7.493)<.356&&Math.abs(z+1.328)<.201)return .016;
 return 0;
}

// Add to the existing room batches after packing. These pieces must not
// move the UV islands of the apartment's precomputed light map.
export function furnish(g){
 const {B,C,grid,soft,place,lathe,ring,tube,area,rand}=g;
 area(0);
 place(mat.x,0,mat.z,0,()=>{
  B(0,.004,0,mat.w,.008,mat.h,[0x966e43,'pile'],.003);
  for(let j=0,x=-.5*mat.w+.012;x<mat.w*.5-.012;j++){
   const i=j%borders.length,w=Math.min(borders[i],mat.w*.5-.012-x);
   B(x+w/2,.009,0,w+.00012,.003,mat.h-.024,[colors[i],'pile',0,0,w/.58,mat.h/.58]);
   x+=w;
  }
  for(const s of [-1,1]){
   B(0,.008,s*(mat.h/2-.007),mat.w,.008,.014,linen(0xcc9955,5,1),.003);
   B(s*(mat.w/2-.007),.008,0,.014,.008,mat.h-.018,linen(0xcc9955,1,5),.003);
  }
 });
 place(bed.x,0,bed.z,0,()=>{
  const denim=linen(0x426059,3,2),edge=linen(0xe1b686,4,1),lining=[0xffead4,'fur',0,0,3,2];
  soft(0,.044,0,.923,.089,.679,denim,.434,0,48);
  // Low cutout faces the runner. Uneven bolster and inset piping.
  const rim=(u,v)=>{
   const a=TAU*u,b=v*TAU,r=Math.cos(b),x=signed(Math.sin(a),.624),z=signed(Math.cos(a),.624);
   const opening=ease((z-.53)*2.53)*ease((.86-Math.abs(x))*2.65);
   const top=.155-.1*opening+.006*Math.sin(7*a)+.004*Math.cos(13*a);
   return [(.404+.057*r)*x,.031+top*(.5+.5*Math.sin(b)),(.289+.055*r)*z];
  };
  grid(100,32,rim,denim);
  for(const v of [.193,.939])tube(Array.from({length:100},(_,i)=>{const p=rim(i/100,v);p[1]+=.002;return p}),.0038,edge,200,6,true);
  soft(0,.059,0,.768,.057,.534,lining,.43,0,50);
  grid(78,54,(u,v)=>{
   const x=.784*(u-.5),z=.55*(v-.5);
   const r=Math.pow(Math.abs(x/.388)**4+Math.abs(z/.266)**4,.25);
   const tuck=Math.exp(-Math.pow(Math.sin(x*24.74)*3.1,2)-Math.pow((Math.abs(z)-.121)*46,2));
   const crown=.098+.009*Math.sin(3.19*r)+.004*Math.sin(x*43+2*Math.sin(18*z))*r;
   return [x,crown-.036*ease((r-.85)/.17)-.009*tuck,z];
  },lining);
  for(let i=-2;i<=2;i++)for(const s of [-1,1])soft(i*.127,.097,s*.121,.013,.006,.013,0xaa8c70);
  B(.26,.108,.281,.065,.042,.008,linen(0xc08853),.004,.22);
  // Small embroidered paw on the side tag.
  soft(.263,.106,.287,.022,.015,.005,0x624231);
  for(let i=-1;i<=1;i++)soft(.263+.011*i,.118-.003*Math.abs(i),.287-.002*i,.007,.008,.005,0x624231);
 });
 // A knotted cotton chew, next to the runner.
 place(3.918,.025,.907,-.38,()=>{
  for(let i=0;i<3;i++){
   const a=i*TAU/3;
   tube(Array.from({length:34},(_,j)=>[(j/33-.5)*.162,.009*Math.cos(a+j*.6),.009*Math.sin(a+j*.6)]),.008,i?0xe0bb8c:0xab7044,42,6);
  }
  for(const s of [-1,1])for(const k of [-1,1])soft(.079*s,.002,k*.016,.044,.047,.046,linen(0xe6cda1));
 });
 area(4);
 for(const bowl of [dish,water])place(bowl.x,.011,bowl.z,0,()=>{
  C(0,.004,0,.103,.008,0x282422,.103,0,44);
  lathe(0,0,0,[[.106,.006],[.106,.012],[.094,.047],[.097,.055],[.097,.059],
   [.091,.061],[.087,.056],[.079,.023],[.068,.013],[0,.013]],bowl===dish?[0xf6ede3,'',.49]:chrome,0,48);
  ring(0,.059,0,.094,.0036,chrome,[Q,0,0],48);
  if(bowl===water){
   C(0,.039,0,.084,.002,[0x94a9ae,'',.91],.084,0,48);
   ring(0,.04,0,.081,.0014,[0xe1eeed,'',.86],[Q,0,0],40);
  }else{
   C(0,.028,0,.079,.022,0x613725,.081,0,24);
   for(let i=0;i<154;i++){
    const a=i*2.4,r=.076*Math.sqrt(i/154);
    C(r*Math.sin(a),.039+rand()*.007+.008*(1-r/.08),r*Math.cos(a),.0065+rand()*.0018,.011,
     [0x8c4526,0x643b26,0xb66835,0x7e4d31][i%4],.0068,[rand()-.5,a,rand()-.5],7);
   }
  }
 });
}

// Project onto the actual receiving surfaces, even where two paws stand
// on the runner and the other two are on laminate or on the cushion.
export const petShadowGLSL=`
uniform vec4 dogAt,resting;
uniform vec3 paws[4];
float contact(vec2 p,vec2 r){
 vec2 q=p/r;
 return exp(-dot(q,q));
}
float petShadow(vec3 w){
 float a=0.;
 if(w.y<.025){
  vec2 d=abs(w.xz-vec2(5.245,.45));
  if(d.x<.63&&d.y<.52){
   vec2 corner=max(d-vec2(.32,.20),0.);
   a+=.39*(1.-smoothstep(.111,.241,length(corner)));
  }
  if(abs(w.y-.01)<.002&&abs(w.z-3.369)<.18){
   vec2 b=vec2(abs(w.x-6.999)-.111,w.z-3.369);
   a+=.48*contact(b,vec2(.115));
  }
  if(w.y<.002)a+=.29*contact(w.xz-vec2(3.918,.907),vec2(.114,.044));
 }
 vec2 delta=w.xz-dogAt.xy;
 if(dot(delta,delta)<.27&&w.y<resting.w+.053){
  vec2 p=mat2(dogAt.w,dogAt.z,-dogAt.z,dogAt.w)*delta;
  a+=.223*contact(p,vec2(.152,.215))+.124*contact(p-vec2(.039,.029),vec2(.17,.265));
  a+=.29*resting.z*contact(p,vec2(.108,.194));
  a+=.173*contact(p-resting.xy,vec2(.084,.114));
  for(int k=0;k<4;k++)a+=.52*contact(p-paws[k].xz,vec2(.038,.048))*(1.-smoothstep(.02,.055,paws[k].y));
 }
 return min(.722,a);
}
`;
