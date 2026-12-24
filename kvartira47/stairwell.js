import * as T from './vendor/three.js';
import {H,MID,W} from './stair-route.js?v=10';

const vertexShader=`
 attribute vec2 lm;
 attribute vec3 incident;
 attribute float electric;
 attribute vec4 surface;
 varying vec2 tex,lightCoord;
 varying vec3 vNorm,point,lit;
 varying float electricLevel;
 varying vec4 pigment;
 void main(){
  tex=uv;lightCoord=lm;vNorm=normal;point=position;
  lit=incident;electricLevel=electric;pigment=surface;
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
 }`;
const fragmentShader=`
 uniform sampler2D diffuseMap,dayMap,lampMap,yard;
 uniform int mode;
 uniform float daylight,twilight,power,winter,time;
 varying vec2 tex,lightCoord;
 varying vec3 vNorm,point,lit;
 varying float electricLevel;
 varying vec4 pigment;
 float hash(vec2 p){return fract(sin(dot(mod(p,1000.),vec2(12.9898,78.233)))*43758.5453);}
 float snow(vec2 uv,float size,float speed){
  vec2 grid=uv*size+vec2(.36*sin(time*1.41),time*speed);
  float n=hash(floor(grid));
  return smoothstep(.83,1.,n)*(1.-smoothstep(.013,.052,length(fract(grid)-vec2(.34+n*.23,.73*n))));
 }
 vec3 courtyard(vec3 V){
  // The view is shared across all four landings. Parallax and the horizon
  // shift with the eye instead of repeating a photograph on every window.
  vec2 slope=vec2(-V.x,-V.y)/max(V.z,.13);
  vec2 st=vec2(.49,.486)+vec2(point.x-1.55,point.y-6.835)*vec2(.029,.049)
    +atan(slope)*vec2(.338,.532);
  vec3 outdoor=texture2D(yard,clamp(st,vec2(.003),vec2(.997))).rgb;
  outdoor=mix(outdoor,vec3(.69,.759,.81),smoothstep(.942,1.08,st.y));
  outdoor=mix(outdoor,vec3(.55,.53,.44)+winter*.32,1.-smoothstep(-.11,.07,st.y));
  vec3 day=outdoor*1.05+vec3(.178,.174,.159);
  vec3 night=outdoor*vec3(.137,.192,.30)+vec3(.025,.034,.057);
  vec3 scene=mix(night,day,daylight)+twilight*vec3(.123,.067,.024);
  if(winter>.5)scene+=.41*(snow(st,46.,1.16)+snow(st+vec2(1.37),27.,1.47));
  vec2 a=abs(tex-.5);
  float grime=smoothstep(.35,.52,max(a.x,a.y));
  vec3 streaks=texture2D(diffuseMap,tex*vec2(2.1,1.85)).rgb;
  return scene*(.953-.13*grime)+(.046+.21*grime)*streaks*(.33+.67*daylight)
    +vec3(.11,.083,.05)*pow(1.-V.z,3.)*power;
 }
 void main(){
  vec3 N=normalize(vNorm),V=normalize(cameraPosition-point);
  vec4 pixel=texture2D(diffuseMap,tex);
  if(mode==2&&pixel.a<.32)discard;
  vec3 base=pigment.rgb*(mode==0?vec3(1.):pixel.rgb);
  bool chart=lightCoord.x>.00001;
  vec3 D=2.2566*(chart?texture2D(dayMap,lightCoord).rgb:lit);
  float L=2.2566*(chart?texture2D(lampMap,lightCoord).r:electricLevel);
  vec3 cool=mix(vec3(.12,.164,.253),vec3(1.01,1.,.959),daylight);
  vec3 warm=vec3(1.0,.834,.617);
  vec3 light=sqrt(D*D*cool*cool+L*L*warm*warm*power);
  vec3 col=base*light;
  if(mode==3)col=courtyard(V);
  else if(mode==4)col=vec3(1.37,1.16,.83)*(.79+.21*power);
  else if(mode==5)col=mix(vec3(.18,.235,.293),pixel.rgb*.9+.28,daylight);
  else{
   float edge=pow(1.-clamp(abs(dot(N,V)),0.,1.),3.);
   vec3 refl=reflect(-V,N);
   float wx=point.x-point.z*refl.x/min(-.002,refl.z);
   float glint=(1.-smoothstep(.6,.95,abs(wx-1.55)))*step(.05,-refl.z);
   float ceiling=pow(max(0.,refl.y),9.);
   col+=pigment.w*(edge*.106+glint*daylight*.215+ceiling*warm*.13*power+.014)*min(light,1.);
   if(mode==2)col=mix(col,base*.94,.27);
  }
  vec3 over=max(col-.79,vec3(0.));
  col=min(vec3(.79),col)+.23*(1.-exp(-over*4.85));
  col=clamp((col-.394)*1.087+.382,0.,1.);
  gl_FragColor=vec4(col*vec3(1.017,1.,.977)+vec3(.017,.01,.009),1.);
 }`;

const directory='./assets/entry/';
export async function makeStairwell(loader,shared,binary){
 const scene=new T.Scene(),maps=new Map(shared);
 const files=['gravel','leather','paint','chalk','print','light','electric'];
 const load=files.map(async key=>{
  const t=await loader.loadAsync(directory+key+'.webp?v='+(key==='print'?17:10));
  if(key==='light'||key==='electric'){
   t.flipY=false;t.minFilter=T.LinearFilter;t.generateMipmaps=false;
  }else{
   if(key!=='print')t.wrapS=t.wrapT=T.MirroredRepeatWrapping;
   t.anisotropy=4;
  }
  maps.set(key,t);
 });
 const [{meta},buffer]=await Promise.all([
  fetch(directory+'flat.json?v=22').then(r=>r.json()),binary(directory+'flat.bin?v=22'),...load
 ]);
 let offset=0;
 function take(Type,n){
  const view=new Type(buffer,offset,n);
  offset=(offset+view.byteLength+3)&~3;
  return view;
 }
 const circuits={daylight:{value:1},power:{value:1},twilight:{value:0},winter:{value:0},time:{value:0},
  dayMap:{value:maps.get('light')},lampMap:{value:maps.get('electric')},yard:{value:shared.get('yard')}};
 const materials=new Map(),layers=Array.from({length:7},()=>new T.Group());
 for(const layer of layers)scene.add(layer);
 for(const [name,n,k,area] of meta){
  const g=new T.BufferGeometry();
  const attr=(name,array,count,norm=false)=>g.setAttribute(name,new T.BufferAttribute(array,count,norm));
  attr('position',Float32Array.from(take(Int16Array,3*n),p=>p/2048),3);
  attr('normal',take(Int8Array,3*n),3,true);attr('incident',take(Uint8Array,3*n),3,true);
  attr('electric',take(Uint8Array,n),1,true);attr('surface',take(Uint8Array,4*n),4,true);
  attr('uv',Float32Array.from(take(Int16Array,2*n),u=>u/1024),2);
  attr('lm',take(Uint16Array,2*n),2,true);
  g.setIndex(new T.BufferAttribute(take(n>65535?Uint32Array:Uint16Array,k),1));
  g.computeBoundingSphere();
  if(!materials.has(name)){
   const mode={print:2,outside:3,lit:4,frost:5}[name]??(name?1:0);
   const tex=maps.get(name)||maps.get('chalk');
   const uniforms={...circuits,mode:{value:mode},diffuseMap:{value:tex}};
   materials.set(name,new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,side:T.DoubleSide}));
  }
  const obj=new T.Mesh(g,materials.get(name));
  obj.name=name||'fittings';obj.renderOrder=name==='outside'?2:name==='print'?1:0;
  layers[area].add(obj);
 }
 const pixels=new Uint8Array(64*64*4);
 for(let i=0;i<4096;i++){
  const r=Math.hypot((i%64)-31.5,(i>>6)-31.5)/32;
  pixels.set([255,255,255,Math.round(255*Math.max(0,1-r)**3)],i*4);
 }
 const halo=new T.DataTexture(pixels,64,64);halo.needsUpdate=true;halo.magFilter=T.LinearFilter;
 const glow=(i,x,y,z,w)=>{
  const m=new T.SpriteMaterial({map:halo,color:0xffd69a,opacity:.43,blending:T.AdditiveBlending,depthWrite:false,transparent:true});
  const sprite=new T.Sprite(m);sprite.position.set(x,y,z);sprite.scale.set(w,w,1);layers[i].add(sprite);
 };
 for(let i=0;i<5;i++){
  glow(i+2,MID,H*i+2.308,4.81,1.36);
  if(i<4)glow(i+2,W-.20,H*(i+.5)+2.003,.73,.975);
 }
 glow(1,MID,.88,-.41,1.49);
 return {scene,print:maps.get('print'),update(actual,yard,ground,t){
  circuits.yard.value=yard;circuits.time.value=t;
  circuits.winter.value=+(actual.season==='winter');
  circuits.daylight.value=actual.daylight;circuits.twilight.value=actual.twilight;
  circuits.power.value=actual.autoLights?1:.84-actual.daylight*.51;
  // Solid slabs occlude distant storeys. Retain the flight on either side of the eye.
  for(let i=1;i<layers.length;i++){
   const h=i===1?-H/2:(i-2)*H;
   layers[i].visible=i===0||Math.abs(ground-h)<=H*2.03;
  }
 }};
}
