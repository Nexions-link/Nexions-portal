import * as T from './vendor/three.js';
import {circuits,circuitOn,localTime} from './time.js?v=4';
import {doors,angleOf,pinX,pinZ,fridgeZ} from './fridge.js';

const vertexShader=`
 attribute vec2 lm;
 attribute vec3 incident;
 attribute float electric;
 varying float vElectric;
 attribute vec4 surface;
 varying vec2 tex,lightCoord;
 varying vec3 vNorm,vWorld,lighting;
 varying vec4 pigment;
 void main(){
  tex=uv;lightCoord=lm;vElectric=electric;
  lighting=incident*2.2566;
  vNorm=mat3(modelMatrix)*normal;
  vWorld=(modelMatrix*vec4(position,1.)).xyz;pigment=surface;
  gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
 }`;
const fragmentShader=`
 uniform sampler2D diffuseMap,lightmap,electricMap,mirrorMap;
 uniform vec4 roomPower;
 uniform float bedroomPower,sunlight,twilight;
 uniform vec3 hands;
 varying float vElectric;
 uniform float time,television,lamp;
 #ifdef REFRIGERATOR
 uniform vec2 interiorLight;
 #endif
 uniform vec4 clipPlane;
 uniform vec2 resolution;
 uniform int mode;
 varying vec2 tex,lightCoord;
 varying vec3 vNorm,vWorld,lighting;
 varying vec4 pigment;
 float noise(vec2 p){return fract(sin(dot(mod(p,1000.),vec2(12.9898,78.233)))*43758.5453);}
 float rect(vec2 p,vec2 size,float feather){
  vec2 d=smoothstep(size-feather,size+feather,abs(p));return (1.-d.x)*(1.-d.y);
 }
 vec3 card(vec2 uv) {
  vec2 p=uv*vec2(1.33,1.)-vec2(.665,.5);
  float mask=step(.02,fract(uv.x*16.))*step(.02,fract(uv.y*12.));
  vec3 c=vec3(.39)*mask;
  if(length(p)<.469){
   c=vec3(.83);
   if(abs(p.y)<.247){
    float k=floor((p.x+.41)*8.);
    c=k<1.?vec3(.97):k<2.?vec3(.99,.88,.17):k<3.?vec3(.21,.76,.76):k<4.?vec3(.25,.78,.26):k<5.?vec3(.72,.19,.59):k<6.?vec3(.86,.2,.11):vec3(.18,.22,.75);
    if(p.y<-.124)c=vec3(.14+k*.119);
   }
   if(p.y>.27&&p.y<.34)c=vec3(step(.5,fract(uv.x*38.)));
   if(p.y<-.29)c=vec3(.09);
   if(abs(p.x)<.004||abs(p.y)<.004)c=vec3(.94);
  }
  return c*(.91+.062*sin(uv.y*527.))+.058*noise(uv+time);
 }
 float powerAt(vec3 p){
  if(p.x>6.27)return bedroomPower;
  if(p.x<2.72&&p.z<3.)return roomPower.z;
  if(p.x<1.57)return roomPower.w;
  if(p.x>2.72&&p.z<3.95)return roomPower.y;
  return roomPower.x;
 }
 float hand(vec2 p,float a,float reach,float tail,float width){
  vec2 dir=vec2(sin(a),cos(a));
  vec2 closest=dir*clamp(dot(p,dir),-tail,reach);
  return 1.-smoothstep(width-.002,width+.003,length(p-closest));
 }
 void main(){
  if(dot(clipPlane,vec4(vWorld,1.))<0.) discard;
  vec4 pixel=texture2D(diffuseMap,tex);
  if(mode==0||(mode>=6&&mode!=11))pixel=vec4(1.);
  if(mode==2&&pixel.a<.32)discard;
  float power=powerAt(vWorld);
  bool hasChart=lightCoord.x>.00001;
  vec3 day=hasChart?texture2D(lightmap,lightCoord).rgb*2.2566:lighting;
  float electric=hasChart?texture2D(electricMap,lightCoord).r:vElectric;
  vec3 light=day*mix(vec3(.108,.118,.165),vec3(1.),sunlight)
    +electric*power*vec3(1.58,1.26,.94);
  if(mode==2){
   vec2 h=tex-.5;
   pixel.rgb=mix(pixel.rgb,vec3(.18,.116,.085),hand(h,hands.x,.225,.04,.016));
   pixel.rgb=mix(pixel.rgb,vec3(.12,.082,.062),hand(h,hands.y,.326,.047,.009));
   pixel.rgb=mix(pixel.rgb,vec3(.60,.105,.061),hand(h,hands.z,.389,.072,.004));
   pixel.rgb=mix(pixel.rgb,vec3(.28,.155,.112),1.-smoothstep(.013,.019,length(h)));
  }
  vec3 base=pigment.rgb*pixel.rgb;
  vec3 N=normalize(vNorm);
  #ifdef REFRIGERATOR
   bool upper=vWorld.y>1.252;
   vec3 toBulb=vec3(.565,upper?1.55:1.173,2.658)-vWorld;
   vec3 bulb=upper?vec3(.78,.89,1.):vec3(1.,.945,.799);
   float power=upper?interiorLight.y:interiorLight.x;
   float incidence=.46+.42*max(dot(N,normalize(toBulb)),0.);
   float occlusion=.69+.31*smoothstep(.22,.52,light.r);
   light+=power*bulb*incidence*occlusion/(1.+dot(toBulb,toBulb)*1.15);
  #endif
  vec3 V=normalize(cameraPosition-vWorld);
  float edge=pow(1.-clamp(abs(dot(N,V)),0.,1.),3.);
  vec3 refl=reflect(-V,N);
  vec3 pw=vWorld+refl*(vWorld.z/max(.01,-refl.z));
  float cx=pw.x<2.72?1.36:pw.x<6.27?4.62:7.68;
  float wx=(pw.x-cx);
  float win=rect(vec2(wx,pw.y-1.54),vec2(.82,.71),.07)*step(.02,-refl.z);
  win*=.34+.66*smoothstep(.03,.065,abs(wx-.14));
  vec3 windowColor=vec3(1.,.844,.605)*win*(.1+.9*sunlight);
  vec3 bulbDir=vec3(5.82,1.49,.42)-vWorld;
  float falloff=max(dot(N,normalize(bulbDir)),0.)/(1.+dot(bulbDir,bulbDir)*3.);
  light+=lamp*vec3(.83,.475,.15)*falloff;
  float tvDist=length(vWorld-vec3(3.35,.88,.93));
  light+=television*vec3(.065,.13,.23)*max(0.,1.-tvDist);
  vec3 col=base*light;
  float gloss=pigment.w;
  vec3 glint=(windowColor*.24+vec3(.055,.042,.026)*max(0.,refl.y+1.)+edge*.18)*gloss;
  col+=glint*clamp(light,.15,1.);
  if(mode==12){
   // Diffuse bathroom light and a broad ceiling highlight on glazed ceramic.
   vec3 softLight=mix(clamp(light,0.,1.16),vec3(.87,.86,.80)*(.14+.60*power+.26*sunlight),.52);
   vec3 H=normalize(V+normalize(vec3(.79,2.25,4.52)-vWorld));
   float ceiling=pow(clamp(abs(dot(N,H)),0.,1.),15.);
   col=base*softLight+(ceiling*.095+edge*.024)*(.12+.68*power+.20*sunlight);
  }
  if(mode==13)col*=mix(vec3(.86,.85,.82),vec3(1.1,1.04,.94),power);
  if(mode==11)col=base.bgr*light*vec3(.95,1.43,.97);
  if(mode==3){
   vec3 outside=base*1.05+vec3(.285,.26,.23);
   vec3 night=outside*vec3(.095,.135,.235)+vec3(.018,.021,.036);
   col=mix(night,outside,sunlight)+twilight*outside*vec3(.14,.059,.013);
  }
  if(mode==4)col=base*max(vec3(.8,.71,.62)*(.12+.88*sunlight),light)+vec3(.18,.13,.087)*sunlight;
  if(mode==5)col=base*(max(light.r,.67*sunlight)*.64+.055+.36*sunlight)+base*max(N.z,0.)*.28*sunlight;
  if(mode==6)col=base*(.145+.29*sunlight+.81*power);
  if(mode==7){
    col=mix(vec3(.115,.12,.11)+vec3(.095,.075,.05)*tex.y+glint+edge*.105,card(tex)+glint*.25,television);
    col*=1.-.41*pow(length(tex-.5)*1.48,3.);
  }
  if(mode==8)col=vec3(.36+.34*sunlight,.46+.36*sunlight,.58+.26*sunlight)+glint;
  if(mode==9)col=base*(.49+abs(sin(tex.x*150.8))*.28+.85*lamp);
  if(mode==10){
   vec2 st=gl_FragCoord.xy/resolution;st.x=1.-st.x;
   gl_FragColor=vec4(texture2D(mirrorMap,clamp(st,0.,1.)).rgb*vec3(.83,.857,.84)+vec3(.071,.077,.074)*(.30+.45*sunlight+.25*power),1.);
   return;
  }
  // Filmic shoulder and warm black point.
  vec3 over=max(col-.79,vec3(0.));
  col=min(vec3(.79),col)+.23*(1.-exp(-over*4.85));
  col=clamp((col-.394)*1.112+.372,0.,1.);
  col=col*vec3(1.018,1.,.974)+vec3(.019,.011,.009);
  float opacity=mode==4?pixel.a*.81:mode==8?.135+edge*.28+win*.15:1.;
  gl_FragColor=vec4(col,opacity);
 }`;
const special={rugBlue:11,yard:3,lace:4,drape:5,glow:6,tv:7,glass:8,shade:9,mirrorH:10,mirrorB:10,sinkGlaze:12,rocker:13,clock:2};
async function binary(){
 const r=await fetch('./assets/flat.bin?v=4');
 if(!r.ok)throw Error('geometry');
 const data=await r.arrayBuffer();
 if(new Uint8Array(data)[0]!==31)return data;
 if('DecompressionStream' in window){
  const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).arrayBuffer();
 }
 const f=await import('./vendor/fflate.module.js');
 return f.gunzipSync(new Uint8Array(data)).slice().buffer;
}

export async function makeWorld(canvas,progress){
 const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'high-performance'});
 renderer.setClearColor(0xe5d5b9);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(65,1,.032,38);
 const skyColor=new T.Color(),size=new T.Vector2(), time={value:0}, lamp={value:0},television={value:0},clipPlane={value:new T.Vector4(0,0,0,1)};
 const roomPower={value:new T.Vector4()},bedroomPower={value:0},sunlight={value:1},twilight={value:0},hands={value:new T.Vector3()};
 const data=await (await fetch('./assets/flat.json?v=4')).json();
 const loader=new T.TextureLoader(), textures=new Map();
 let loaded=0;
 const names=['light','electric',...new Set(data.meta.map(m=>m[0]).filter(k=>k&&(special[k]||0)<6))];
 const files=Promise.all(names.map(async name=>{
   const t=await loader.loadAsync('./assets/'+name+'.webp'+(['light','electric','clock'].includes(name)?'?v=4':''));
   if(name==='light'||name==='electric'){t.flipY=false;t.minFilter=T.LinearFilter;t.generateMipmaps=false}
   else{
    if(!['yard','forest','lilac','rug','letter','news','calendar','album','clock'].includes(name))t.wrapS=t.wrapT=T.MirroredRepeatWrapping;
    if(['tile','lace','check','kitchen','cloth','wood','stucco','runner','drape'].includes(name))t.wrapS=t.wrapT=T.RepeatWrapping;
    t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
   }
   textures.set(name,t);progress(++loaded/(names.length+1));
 }));
 const [buffer]=await Promise.all([binary(),files]);
 let offset=0;
 function take(Type,n){
  const view=new Type(buffer,offset,n);
  offset=(offset+view.byteLength+3)&~3;
  return view;
 }
 const mirrors=[],zones=Array.from({length:6},()=>[]);
 const portals=[null,[3.55,3.8,5.05,4.1],null,[1.55,2.88,2.58,3.14],[1.465,3.694,1.682,4.675],[6.16,4.235,6.38,5.26]].map(p=>p&&new T.Box3(new T.Vector3(p[0],0,p[1]),new T.Vector3(p[2],2.08,p[3])));
 const dummy=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);dummy.needsUpdate=true;
 const interiorLight={value:new T.Vector2()},hinges={},fridgeParts=[];
 for(const id of doors){
  const pivot=new T.Group();
  pivot.position.set(pinX,0,pinZ);scene.add(pivot);hinges[id]=pivot;
 }
 for(const [name,n,k,area=0,part] of data.meta){
   const g=new T.BufferGeometry();
   const attr=(name,array,count,norm=false)=>g.setAttribute(name,new T.BufferAttribute(array,count,norm));
   attr('position',Float32Array.from(take(Int16Array,3*n),p=>p/2048),3);
   attr('normal',take(Int8Array,3*n),3,true);attr('incident',take(Uint8Array,3*n),3,true);attr('electric',take(Uint8Array,n),1,true);attr('surface',take(Uint8Array,4*n),4,true);
   attr('uv',Float32Array.from(take(Int16Array,2*n),u=>u/1024),2);
   attr('lm',take(Uint16Array,2*n),2,true);
   g.setIndex(new T.BufferAttribute(take(n>65535?Uint32Array:Uint16Array,k),1));
   const mode=special[name]??(name?1:0),transparent=mode===4||mode===8;
   const uniforms={time,television,lamp,clipPlane,roomPower,bedroomPower,sunlight,twilight,hands,electricMap:{value:textures.get('electric')},resolution:{value:size},mode:{value:mode},diffuseMap:{value:textures.get(name==='rugBlue'?'rug':name)||dummy},lightmap:{value:textures.get('light')},mirrorMap:{value:dummy}};
   const defines=part?{REFRIGERATOR:1}:{};
   if(part)uniforms.interiorLight=interiorLight;
   const mat=new T.ShaderMaterial({vertexShader,fragmentShader,defines,uniforms,side:T.DoubleSide,transparent,depthWrite:!transparent});
   mat.forceSinglePass=true;
   const obj=new T.Mesh(g,mat);obj.name=name||'misc';
   if(part){
    obj.userData.part=part;fridgeParts.push(obj);
    if(hinges[part])obj.position.set(-pinX,0,-pinZ);
   }
   (hinges[part]||scene).add(obj);
   if(area)zones[area].push(obj);
   obj.renderOrder=mode===3?5:area===0?-1:0;
   if(mode===10){
     const isHall=name==='mirrorH';
     const normal=isHall?new T.Vector3(0,0,-1):new T.Vector3(1,0,0);
     const pos=isHall?new T.Vector3(2.675,1.295,5.587):new T.Vector3(.09,1.57,3.786);
     const target=new T.WebGLRenderTarget(1,1,{minFilter:T.LinearFilter,magFilter:T.LinearFilter});
     uniforms.mirrorMap.value=target.texture;
     mirrors.push({obj,pos,normal,target,prev:-Infinity,eye:new T.Vector3(),rotation:new T.Quaternion(),state:-1});
   }
 }
 // Use the nearest visible mesh so that the paper, either handle and the open
 // compartments stay individually selectable even when the doors overlap on screen.
 const ray=new T.Raycaster(),cursor=new T.Vector2();
 ray.far=1.88;
 const fridgeItems={fridge:{id:'fridge'},freezer:{id:'freezer'},letter:{id:'letter'}};
 function pickFridge(sx,sy){
  if(camera.position.z<.95||camera.position.x<pinX)return null;
  ray.setFromCamera(cursor.set(sx,sy),camera);
  const hit=ray.intersectObjects(fridgeParts,false)[0];
  if(!hit)return null;
  const {object,point}=hit,part=object.userData.part;
  if(part==='liner'){
   if(Math.abs(point.z-fridgeZ)>.296||point.y>1.63)return null;
   return point.y>1.252?fridgeItems.freezer:fridgeItems.fridge;
  }
  if(object.name==='letter'||(part==='fridge'&&hinges.fridge.rotation.y===0
    &&Math.abs(point.z-(fridgeZ-.032))<.122&&Math.abs(point.y-1.096)<.119)){
   return fridgeItems.letter;
  }
  return fridgeItems[part];
 }
 // Bright areas are small additive sprites, independent of resolution.
 const glowC=document.createElement('canvas');glowC.width=glowC.height=128;
 const ctx=glowC.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64);
 grad.addColorStop(0,'rgba(255,235,180,.95)');grad.addColorStop(.21,'rgba(255,208,129,.33)');grad.addColorStop(.59,'rgba(255,184,90,.085)');grad.addColorStop(1,'rgba(255,165,72,0)');
 ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
 const halo=new T.CanvasTexture(glowC);
 function glow(x,y,z,s,a){
  const m=new T.SpriteMaterial({map:halo,color:0xffe6c6,blending:T.AdditiveBlending,opacity:a,depthWrite:false,transparent:true});
  const sprite=new T.Sprite(m);sprite.position.set(x,y,z);sprite.scale.set(s,s,1);scene.add(sprite);return sprite;
 }
 const bulb=glow(5.77,1.47,.66,1.1,0);
 const roomGlows=[
  [[4.27,2.1,5.02,1.49,.44],[2.067,2.245,3.55,.97,.35]],
  [[4.5,2.16,1.91,1.4,.33]],[[1.33,2.13,1.48,1.15,.36]],
  [[.79,2.05,4.52,1.17,.44]],[[7.74,2.16,2.91,1.4,.33]]
 ].map(g=>g.map(([x,y,z,s,a])=>[glow(x,y,z,s,0),a]));
 const windowGlow=[1.36,4.62,7.68].map(x=>glow(x,1.85,.102,2.67,.29));
 const dustPosition=[];
 for(let i=0;i<320;i++)dustPosition.push([1.36,4.62,7.65][i%3]+(Math.random()-.5)*1.98,.25+Math.random()*1.97,.29+Math.random()*1.49);
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(dustPosition,3));
 const dust=new T.Points(geo,new T.PointsMaterial({color:0xffeeaf,size:.006,transparent:true,opacity:.39,depthWrite:false,blending:T.AdditiveBlending}));
 scene.add(dust);
 const tap=new T.Mesh(new T.CylinderGeometry(.006,.011,.293,7),new T.MeshBasicMaterial({color:0xc2ecf6,transparent:true,opacity:.67}));
 tap.position.set(.265,.882,3.801);scene.add(tap);tap.visible=false;
 const bubbles=Array.from({length:6},()=>glow(.56,1.16,1.12,.13,0));
 const frustum=new T.Frustum(),refCam=new T.PerspectiveCamera(),inv=new T.Matrix4(),d=new T.Vector3();
 let ratio=1,quality='auto',speed=1,slow=0,lastDraw=0;
 function setResolution(){
  renderer.setPixelRatio(ratio*speed);renderer.setSize(innerWidth,innerHeight,false);renderer.getDrawingBufferSize(size);
 }
 const touch=matchMedia('(pointer:coarse)').matches;
 function resize(q=quality){
  quality=q;
  const w=innerWidth,h=innerHeight;
  const pixels=quality==='low'?680000:quality==='high'?3800000:touch?1650000:2200000;
  ratio=Math.min(quality==='high'?2.5:quality==='low'?1:1.75,devicePixelRatio,Math.sqrt(pixels/(w*h)));
  speed=1;slow=0;setResolution();
  camera.aspect=w/h;
  camera.fov=T.MathUtils.clamp(2*Math.atan(Math.tan(.853)/camera.aspect)*180/Math.PI,61,92);
  camera.updateProjectionMatrix();
  // Keep the reflection affordable without lowering its update rate during motion.
  const budget=quality==='low'?39000:quality==='high'?272000:touch?74000:128000;
  const rw=Math.round(T.MathUtils.clamp(Math.sqrt(budget*w/h),120,840));
  const rh=Math.round(T.MathUtils.clamp(Math.sqrt(budget*h/w),120,840));
  for(const m of mirrors){m.target.setSize(rw,rh);m.prev=-Infinity}
 }
 function reflection(t,states,roomMask,clockSecond){
  camera.updateMatrixWorld();
  frustum.setFromProjectionMatrix(inv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const state=(+!!states.lamp)|(+!!states.tv<<1)|(+!!states.tap<<2)|(+!!states.kettle<<3)|(roomMask<<4);
  for(const m of mirrors){
   const {obj,normal,pos,target}=m;
   if(!frustum.intersectsObject(obj))continue;
   const side=d.subVectors(camera.position,pos).dot(normal);
   if(side<.01)continue;
   // Screen-space sampling needs the SAME camera pose as this visible frame.
   // Only reuse a recent reflection when the camera and nearby state did not change.
   if(t>=m.prev&&t-m.prev<.11&&m.eye.equals(camera.position)&&m.rotation.equals(camera.quaternion)
      &&m.state===state&&m.clockSecond===clockSecond&&m.fridge===hinges.fridge.rotation.y&&m.freezer===hinges.freezer.rotation.y)continue;
   m.prev=t;m.eye.copy(camera.position);m.rotation.copy(camera.quaternion);m.state=state;m.clockSecond=clockSecond;
   m.fridge=hinges.fridge.rotation.y;m.freezer=hinges.freezer.rotation.y;
   refCam.copy(camera);refCam.position.addScaledVector(normal,-side*2);
   refCam.up.set(0,1,0).applyQuaternion(camera.quaternion).reflect(normal);
   camera.getWorldDirection(d).reflect(normal);
   refCam.lookAt(d.add(refCam.position));
   clipPlane.value.set(normal.x,normal.y,normal.z,-pos.dot(normal)-.002);
   for(let other of mirrors)other.obj.visible=false;
   renderer.setRenderTarget(target);renderer.render(scene,refCam);
   renderer.setRenderTarget(null);clipPlane.value.set(0,0,0,1);
   for(let other of mirrors)other.obj.visible=true;
  }
 }
 function draw(player,t,states,moving=false,actual=localTime(),clockSecond=0){
  if(quality==='auto'&&moving&&t>0){
   const delta=t-lastDraw;
   if(delta>.052)slow=Math.min(8,slow+1);
   else if(delta<.035)slow=Math.max(0,slow-.025);
   const target=slow>=4?.61:slow>=2?.8:1;
   if(target!==speed){speed=target;setResolution()}
  }else if(!moving&&speed!==1){speed=1;setResolution()}
  lastDraw=t;
  camera.position.set(player.x,player.y,player.z);
  camera.rotation.set(player.pitch,player.yaw,0,'YXZ');
  const powers=circuits.map(id=>+circuitOn(states,id,actual));
  roomPower.value.set(...powers.slice(0,4));bedroomPower.value=powers[4];
  sunlight.value=actual.daylight;twilight.value=actual.twilight;hands.value.set(...actual.hands);
  let roomMask=0;
  for(let i=0;i<5;i++){
   roomMask|=powers[i]<<i;
   for(const [sprite,opacity] of roomGlows[i])sprite.material.opacity=opacity*powers[i];
  }
  for(const s of windowGlow)s.material.opacity=.29*actual.daylight;
  skyColor.setHex(0xe5d5b9);
  skyColor.multiplyScalar(.23+.77*actual.daylight);
  renderer.setClearColor(skyColor);
  time.value=t;lamp.value=+!!states.lamp;television.value=+!!states.tv;
  for(const id of doors)hinges[id].rotation.y=angleOf(states,id);
  interiorLight.value.set(Math.min(1,hinges.fridge.rotation.y*2.7),Math.min(1,hinges.freezer.rotation.y*2.7));
  bulb.material.opacity=lamp.value*.64;
  tap.visible=!!states.tap;
  for(let i=0;i<6;i++){
   const k=(i/6+t*.67)%1,s=bubbles[i];
   s.position.set(.46+Math.sin(k*8+t)*k*.057,1.085+k*.37,1.132+Math.sin(t)*.02);
   s.scale.setScalar(.041+k*.18);s.material.opacity=states.kettle?.39*(1-k):0;
  }
  dust.position.set(Math.sin(t*.21)*.106,Math.sin(t*.34)*.094,Math.cos(t*.17)*.082);
  // The camera can only see a room from the outside through its doorway.
  // Show all areas during mirror passes, since their view is different.
  for(const z of zones)for(const obj of z)obj.visible=true;
  reflection(t,states,roomMask,clockSecond);
  const x=player.x,z=player.z;
  const inside=[true,x>2.72&&x<6.27&&z<3.96,true,x<2.72&&z<3.01,x<1.6&&z>3,x>6.25];
  for(let i=1;i<zones.length;i++){
   if(inside[i]||frustum.intersectsBox(portals[i]))continue;
   for(const obj of zones[i])obj.visible=false;
  }
  renderer.render(scene,camera);
 }
 resize();progress(1);
 return {draw,resize,blocks:data.blocks,targets:data.targets,camera,pickFridge,ratio:()=>ratio};
}
