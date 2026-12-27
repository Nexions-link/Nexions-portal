import {makeResident} from './reflection.js';
import {windowGlintShader} from './window-glints.js?v=16';
import {makeStairwell} from './stairwell.js?v=30';
import * as T from './vendor/three.js';
import {reach,supportOffsets,stableFootprint,fitsApartment,clashes} from './placement.js?v=6';
import {circuits,circuitOn,localTime,roomIndex} from './time.js?v=34';
import {windows,tulleKey,TULLE_INNER,TULLE_OUTER,TULLE_OPEN_EDGE} from './tulle.js?v=7';
import {doors,angleOf,pinX,pinZ,fridgeZ,inSwing} from './fridge.js';

const vertexShader=`
 attribute vec2 lm;
 attribute vec3 incident;
 attribute float electric;
 varying float vElectric;
 attribute vec4 surface;
 varying vec2 tex,lightCoord;
 varying vec3 vNorm,vWorld,lighting;
 varying vec4 pigment;
 #ifdef SLIDING_TULLE
 uniform vec3 tulleMotion;  // centre X, opening width, travel fraction.
 #endif
 void main(){
  tex=uv;lightCoord=lm;vElectric=electric;
  lighting=incident*2.2566;
  vNorm=mat3(modelMatrix)*normal;
  vWorld=(modelMatrix*vec4(position,1.)).xyz;pigment=surface;
  #ifdef SLIDING_TULLE
   float offset=(vWorld.x-tulleMotion.x)/tulleMotion.y;
   float t=clamp((abs(offset)-${TULLE_INNER})/(${TULLE_OUTER}-${TULLE_INNER}),0.,1.);
   float gathered=mix(${TULLE_OPEN_EDGE},${TULLE_OUTER},t);
   float ease=tulleMotion.z*tulleMotion.z*(3.-2.*tulleMotion.z);
   vWorld.x=tulleMotion.x+sign(offset)*mix(abs(offset),gathered,ease)*tulleMotion.y;
  #endif
  gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
 }`;
const fragmentShader=`
 uniform sampler2D diffuseMap,lightmap,electricMap,mirrorMap;
 #ifdef CRT_SCREEN
 uniform sampler2D tvMap;
 uniform float tvReady;
 #endif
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
 ${windowGlintShader}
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
    +electric*power*vec3(1.43,1.21,.99);
  if(mode==2){
   vec2 h=tex-.5;
   pixel.rgb=mix(pixel.rgb,vec3(.18,.116,.085),hand(h,hands.x,.225,.04,.016));
   pixel.rgb=mix(pixel.rgb,vec3(.12,.082,.062),hand(h,hands.y,.326,.047,.009));
   pixel.rgb=mix(pixel.rgb,vec3(.60,.105,.061),hand(h,hands.z,.389,.072,.004));
   pixel.rgb=mix(pixel.rgb,vec3(.28,.155,.112),1.-smoothstep(.013,.019,length(h)));
  }
  vec3 base=pigment.rgb*pixel.rgb;
  vec3 N=normalize(vNorm);
  #ifdef PORTABLE
   // Carryable objects use the light in their present room rather than the
   // lighting baked around their original position.
   vec3 clothLight=normalize(vec3(.30,1.,-.51));
   float sunFace=.48+.51*max(0.,dot(N,clothLight));
   float lampFace=.58+.61*max(0.,dot(N,normalize(vec3(-.44,1.,.51))));
   light=vec3(.08,.09,.13)+vec3(.79,.77,.71)*sunFace*sunlight+power*vec3(.76,.64,.53)*lampFace;
  #endif
  #ifdef REFRIGERATOR
   bool upper=vWorld.y>1.252;
   vec3 toBulb=vec3(.565,upper?1.55:1.173,2.658)-vWorld;
   vec3 bulb=upper?vec3(.78,.89,1.):vec3(1.,.945,.799);
   float fridgePower=upper?interiorLight.y:interiorLight.x;
   float incidence=.46+.42*max(dot(N,normalize(toBulb)),0.);
   float occlusion=.69+.31*smoothstep(.22,.52,light.r);
   light+=fridgePower*bulb*incidence*occlusion/(1.+dot(toBulb,toBulb)*1.15);
  #endif
  vec3 V=normalize(cameraPosition-vWorld);
  float edge=pow(1.-clamp(abs(dot(N,V)),0.,1.),3.);
  vec3 refl=reflect(-V,N);
  float win=pigment.w>.001?windowGlint(vWorld,refl):0.;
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
  if(mode==13)col*=vec3(1.02,1.,.96);
  if(mode==3){
   vec3 outside=base*1.05+vec3(.285,.26,.23);
   vec3 night=outside*vec3(.129,.177,.276)+vec3(.018,.021,.036);
   col=mix(night,outside,sunlight)+twilight*outside*vec3(.14,.059,.013);
  }
  if(mode==4)col=base*max(vec3(.8,.71,.62)*(.12+.88*sunlight),light)+vec3(.18,.13,.087)*sunlight;
  if(mode==5){
   float folds=.79+.26*abs(N.z);
   col=base*max(light*folds,vec3(.11,.104,.10)*(.48+.52*sunlight));
  }
  if(mode==6)col=base*(.145+.29*sunlight+.81*power);
  #ifdef CRT_SCREEN
  if(mode==7){
   vec3 signal=card(tex)*.58;
   if(tvReady>.5){
    signal=texture2D(tvMap,tex).rgb;
    // Keep scanlines subtle for readability at normal play distance.
    float lit=1.-.075*(.5+.5*cos(tex.y*500.));
    signal=signal*lit+vec3(.018,.014,.010);
   }
   col=mix(vec3(.115,.12,.11)+vec3(.095,.075,.05)*tex.y+glint+edge*.105,signal+glint*.17,television);
   col*=1.-.41*pow(length(tex-.5)*1.48,3.);
  }
  #endif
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
const special={yard:3,lace:4,tulle:4,drape:5,glow:6,tv:7,glass:8,shade:9,mirrorH:10,mirrorB:10,sinkGlaze:12,rocker:13,clock:2};
async function binary(url='./assets/flat.bin?v=16'){
 const r=await fetch(url);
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
 const data=await (await fetch('./assets/flat.json?v=16')).json();
 const loader=new T.TextureLoader(), textures=new Map();
 let yardSeason=localTime().season;
 let activeYardRequest;
 const yardUniform={value:null};
 const outsideTexture=season=>loader.loadAsync('./assets/yard'+(season==='summer'?'':'-'+season)+'.webp');
 function setYardSeason(season){
  if(season===yardSeason||activeYardRequest===season)return;
  activeYardRequest=season;
  outsideTexture(season).then(t=>{
   if(activeYardRequest!==season){t.dispose();return}
   t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
   yardUniform.value?.dispose();yardUniform.value=t;yardSeason=season;
  }).catch(()=>{yardSeason=season}).finally(()=>{if(activeYardRequest===season)activeYardRequest=undefined});
 }
 let loaded=0;
 const names=['light','electric',...new Set(data.meta.map(m=>m[0]).filter(k=>k&&(special[k]||0)<6).map(k=>k==='tulle'?'lace':k))];
 const files=Promise.all(names.map(async name=>{
   const t=name==='yard'?await outsideTexture(yardSeason).catch(()=>outsideTexture('summer')):
     await loader.loadAsync('./assets/'+name+'.webp'+(['light','electric'].includes(name)?'?v=16':name==='clock'?'?v=4':''));
   if(name==='yard')yardUniform.value=t;
   if(name==='light'||name==='electric'){t.flipY=false;t.minFilter=T.LinearFilter;t.generateMipmaps=false}
   else{
    if(!['yard','forest','lilac','rug','letter','news','calendar','album','clock'].includes(name))t.wrapS=t.wrapT=T.MirroredRepeatWrapping;
    if(['tile','lace','check','kitchen','cloth','wood','stucco','runner','drape'].includes(name))t.wrapS=t.wrapT=T.RepeatWrapping;
    t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
   }
   textures.set(name,t);progress(++loaded/(names.length+1));
 }));
 const resident=makeResident(loader);
 const [buffer]=await Promise.all([binary(),files]);
 let offset=0;
 function take(Type,n){
  const view=new Type(buffer,offset,n);
  offset=(offset+view.byteLength+3)&~3;
  return view;
 }
 const sliding=[],mirrors=[],zones=Array.from({length:6},()=>[]);
 const portals=[null,[3.55,3.8,5.05,4.1],null,[1.55,2.88,2.58,3.14],[1.465,3.694,1.682,4.675],[6.16,4.235,6.38,5.26]].map(p=>p&&new T.Box3(new T.Vector3(p[0],0,p[1]),new T.Vector3(p[2],2.08,p[3])));
 const dummy=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);dummy.needsUpdate=true;
 const tvMap={value:dummy},tvReady={value:0};
 const interiorLight={value:new T.Vector2()},hinges={},fridgeParts=[],solid=[];
 const props=new Map((data.props||[]).map(spec=>{
   const home=new T.Vector3(...spec.p),node=new T.Group();
   node.position.copy(home);scene.add(node);
   return [spec.id,{...spec,home,p:home.clone(),node}];
 }));
 let held=null,propRevision=0;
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
   const uniforms={time,television,lamp,clipPlane,roomPower,bedroomPower,sunlight,twilight,hands,electricMap:{value:textures.get('electric')},resolution:{value:size},mode:{value:mode},diffuseMap:name==='yard'?yardUniform:{value:textures.get(name==='tulle'?'lace':name)||dummy},lightmap:{value:textures.get('light')},mirrorMap:{value:dummy}};
   const prop=part?.startsWith('prop:')?props.get(part.slice(5)):null;
   const refrigerated=part&&!prop;
   const defines=refrigerated?{REFRIGERATOR:1}:prop?{PORTABLE:1}:{};
   if(refrigerated)uniforms.interiorLight=interiorLight;
   if(name==='tv'){defines.CRT_SCREEN=1;uniforms.tvMap=tvMap;uniforms.tvReady=tvReady;}
   if(name==='tulle'){
    const {id,center,width}=windows[area];
    const travel=new T.Vector3(center,width,0);
    defines.SLIDING_TULLE=1;uniforms.tulleMotion={value:travel};
    sliding.push({key:tulleKey(id),travel});
   }
   const mat=new T.ShaderMaterial({vertexShader,fragmentShader,defines,uniforms,side:T.DoubleSide,transparent,depthWrite:!transparent});
   mat.forceSinglePass=true;
   const obj=new T.Mesh(g,mat);obj.name=name||'misc';
   if(prop){obj.userData.prop=prop.id;obj.position.copy(prop.home).negate()}
   if(refrigerated){
    obj.userData.part=part;fridgeParts.push(obj);
    if(hinges[part])obj.position.set(-pinX,0,-pinZ);
   }
   (prop?.node||hinges[part]||scene).add(obj);
   if(area&&!prop)zones[area].push(obj);
   if(![3,4,5,6].includes(mode)&&!prop)solid.push(obj);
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
 // Numeric geometry checks run only when the player acts, not on every frame.
 const placementRay=new T.Raycaster(),probe=new T.Vector3(),down=new T.Vector3(0,-1,0),testNormal=new T.Vector3();
 const moveItems=Array.from(props.values());
 function setHeld(next){
  held=next;
  for(const item of moveItems){item.node.visible=item!==held;if(item.shadow)item.shadow.visible=item!==held}
  propRevision++;
 }
 function resetProps(){
  setHeld(null);
  for(const item of moveItems){item.p.copy(item.home);item.node.position.copy(item.home);item.shadow?.position.set(item.p.x,item.p.y+.002,item.p.z)}
 }
 function pickPortable(sx=0,sy=0){
  if(held)return null;
  placementRay.setFromCamera(cursor.set(sx,sy),camera);
  let nearest=reach,found=null;
  const closest=new T.Vector3(),toItem=new T.Vector3();
  for(const item of moveItems){
   probe.copy(item.p);probe.y+=item.h*.52;
   const r=Math.max(item.r*1.04,item.h*.47);
   const length=placementRay.ray.closestPointToPoint(probe,closest).distanceTo(probe);
   const along=toItem.copy(probe).sub(placementRay.ray.origin).dot(placementRay.ray.direction);
   if(length<r+.023&&along>.12&&along<nearest){nearest=along;found=item}
  }
  return found;
 }
 function solidHit(origin,direction,far){
  placementRay.near=.009;placementRay.far=far;placementRay.set(origin,direction);
  return placementRay.intersectObjects(solid,false)[0];
 }
 function takeProp(item){
  if(held||!item?.node?.visible)return false;
  scene.updateMatrixWorld(true);
  const target=item.p.clone();target.y+=item.h*.52;
  const dir=target.sub(camera.position),distance=dir.length();
  if(distance>reach||solidHit(camera.position,dir.normalize(),Math.max(.012,distance-.075)))return false;
  setHeld(item);return true;
 }
 function tryPlace(sx=0,sy=0){
  if(!held)return null;
  scene.updateMatrixWorld(true);
  placementRay.setFromCamera(cursor.set(sx,sy),camera);
  const origin=placementRay.ray.origin.clone(),direction=placementRay.ray.direction.clone();
  if(direction.y>=-.025)return null;
  const hit=solidHit(origin,direction,reach);
  if(!hit?.face||Math.abs(testNormal.copy(hit.face.normal).transformDirection(hit.object.matrixWorld).y)<.94)return null;
  const p=hit.point.clone(),r=held.r;
  if(!fitsApartment(p,r)||Math.hypot(p.x-origin.x,p.z-origin.z)<.22+r)return null;
  if(p.y<1.67&&p.y+held.h>.075&&inSwing(p.x,p.z,r))return null;
  for(const other of moveItems)if(other!==held&&clashes(p,held,other))return null;
  const heights=[];
  for(const [x,z] of supportOffsets){
   probe.set(p.x+x*r,p.y+held.h+.019,p.z+z*r);
   const h=solidHit(probe,down,held.h+.053);
   if(!h?.face||Math.abs(testNormal.copy(h.face.normal).transformDirection(h.object.matrixWorld).y)<.94)return null;
   heights.push(h.point.y);
  }
  if(!stableFootprint(p.y,heights))return null;
  // Also reject upright obstructions through the footprint: table legs, a
  // nearby cabinet lip, or a wall that cuts through the side of the object.
  for(const height of [.035,held.h*.74])for(const axis of ['x','z']){
   probe.set(p.x,p.y+height,p.z);probe[axis]-=r;
   testNormal.set(axis==='x'?1:0,0,axis==='z'?1:0);
   if(solidHit(probe,testNormal,2*r))return null;
  }
  const done=held;
  done.p.copy(p);done.p.y=Math.max(...heights)+.0009;
  done.node.position.copy(done.p);
  done.shadow?.position.set(done.p.x,done.p.y+.001,done.p.z);
  setHeld(null);return done;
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
 const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=64;
 const shadowCtx=shadowCanvas.getContext('2d'),shadowGrad=shadowCtx.createRadialGradient(32,32,1,32,32,31);
 shadowGrad.addColorStop(0,'rgba(24,16,12,.68)');shadowGrad.addColorStop(1,'rgba(24,16,12,0)');
 shadowCtx.fillStyle=shadowGrad;shadowCtx.fillRect(0,0,64,64);
 const shadowTex=new T.CanvasTexture(shadowCanvas);
 for(const item of moveItems){
  item.shadow=new T.Mesh(new T.PlaneGeometry(item.r*2.35,item.r*1.9),new T.MeshBasicMaterial({map:shadowTex,transparent:true,opacity:.46,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
  item.shadow.rotation.x=-Math.PI/2;item.shadow.position.set(item.p.x,item.p.y+.001,item.p.z);scene.add(item.shadow);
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
 // A sparse outdoor flurry reads through a window even on a winter night.
 // The courtyard and effects live outside the wall: no flakes appear indoors.
 const flakeGeo=new T.BufferGeometry(),flakeStart=[];
 for(let i=0;i<164;i++){
  const rand=j=>{const x=Math.sin((i+1)*127.1+j*311.7)*43758.5453;return x-Math.floor(x)};
  flakeStart.push(rand(1)*9.4-.15,rand(2)*3.3,-.48-rand(3)*2.1);
 }
 flakeGeo.setAttribute('position',new T.Float32BufferAttribute(flakeStart,3));
 const flakeMat=new T.ShaderMaterial({
  uniforms:{time,clipPlane,sunlight,resolution:{value:size}},
  transparent:true,depthWrite:false,
  vertexShader:`
   uniform float time;
   uniform vec2 resolution;
   varying vec3 spot;
   varying float opacity;
   void main(){
    float n=fract(sin(dot(position.xz,vec2(7.31,17.41)))*21934.3);
    spot=position+vec3(.13*sin(time*.78+n*43.),0.,0.);
    spot.y=mod(position.y-time*(.21+n*.22),3.3)-.1;
    vec4 p=modelViewMatrix*vec4(spot,1.);
    gl_Position=projectionMatrix*p;
    gl_PointSize=clamp(resolution.y*(.004+n*.006)/max(.4,-p.z),1.,4.);
    opacity=.30+n*.38;
   }`,
  fragmentShader:`
   uniform vec4 clipPlane;
   uniform float sunlight;
   varying vec3 spot;
   varying float opacity;
   void main(){
    if(dot(clipPlane,vec4(spot,1.))<0.)discard;
    float a=1.-smoothstep(.06,.48,length(gl_PointCoord-.5));
    gl_FragColor=vec4(mix(vec3(.57,.67,.85),vec3(.89,.93,1.),sunlight),opacity*a);
   }`
 });
 const snow=new T.Points(flakeGeo,flakeMat);scene.add(snow);
 const tap=new T.Mesh(new T.CylinderGeometry(.006,.011,.293,7),new T.MeshBasicMaterial({color:0xc2ecf6,transparent:true,opacity:.67}));
 tap.position.set(.265,.882,3.801);scene.add(tap);tap.visible=false;
 const bubbles=Array.from({length:6},()=>glow(.56,1.16,1.12,.13,0));
 const frustum=new T.Frustum(),refCam=new T.PerspectiveCamera(),inv=new T.Matrix4(),d=new T.Vector3();
 let stairwell,preparing;
 function prepareStair(){
  return preparing??=makeStairwell(loader,textures,binary).then(s=>stairwell=s).catch(e=>{preparing=null;throw e});
 }
 let ratio=1,quality='auto',speed=1,slow=0,lastDraw=0;
 function setResolution(){
  renderer.setPixelRatio(ratio*speed);renderer.setSize(innerWidth,innerHeight,false);renderer.getDrawingBufferSize(size);
 }
 const touch=matchMedia('(pointer:coarse)').matches,reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function resize(q=quality){
  quality=q;
  const w=innerWidth,h=innerHeight;
  const pixels=quality==='low'?680000:quality==='high'?3800000:touch?1650000:2200000;
  ratio=Math.min(quality==='high'?2.5:quality==='low'?1:1.75,devicePixelRatio,Math.sqrt(pixels/(w*h)));
  speed=1;slow=0;setResolution();
  camera.aspect=w/h;
  camera.fov=T.MathUtils.clamp(2*Math.atan(Math.tan(.853)/camera.aspect)*180/Math.PI,61,92);
  camera.updateProjectionMatrix();
  for(const m of mirrors)m.prev=-Infinity;
 }
 function reflection(t,states,roomMask,clockSecond,tulleMotion){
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
   if(!resident.near(obj,normal,side)&&t>=m.prev&&t-m.prev<.11&&m.eye.equals(camera.position)&&m.rotation.equals(camera.quaternion)
      &&m.state===state&&m.tulleMotion===tulleMotion&&m.propRevision===propRevision&&m.clockSecond===clockSecond&&m.fridge===hinges.fridge.rotation.y&&m.freezer===hinges.freezer.rotation.y)continue;
   m.prev=t;m.eye.copy(camera.position);m.rotation.copy(camera.quaternion);m.state=state;m.tulleMotion=tulleMotion;m.propRevision=propRevision;m.clockSecond=clockSecond;
   m.fridge=hinges.fridge.rotation.y;m.freezer=hinges.freezer.rotation.y;
   refCam.copy(camera);refCam.position.addScaledVector(normal,-side*2);
   refCam.up.set(0,1,0).applyQuaternion(camera.quaternion).reflect(normal);
   camera.getWorldDirection(d).reflect(normal);
   refCam.lookAt(d.add(refCam.position));
   clipPlane.value.set(normal.x,normal.y,normal.z,-pos.dot(normal)-.002);
   for(let other of mirrors)other.obj.visible=false;
   try{
    const ri=roomIndex(camera.position.x,camera.position.z);
    const power=ri===4?bedroomPower.value:roomPower.value.getComponent(ri);
    resident.render(renderer,scene,refCam,obj,target,normal,side,power);
   }finally{
    clipPlane.value.set(0,0,0,1);
    for(const other of mirrors)other.obj.visible=true;
   }
  }
 }
 let neighbor,yard,buildingYard;
 function prepareYard(){
  if(yard)return Promise.resolve(yard);
  return buildingYard??=import('./yard/scene.js?v=35')
   .then(m=>m.makeYard(loader,new Map(textures).set('print',stairwell.print),renderer)).then(scene=>yard=scene)
   .finally(()=>{buildingYard=null});
 }
 function releaseYard(){yard?.dispose();yard=null}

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
  resident.begin(camera,t,actual,reduced.matches,quality,player.yard||player.stair?null:player.neighbor?neighbor:scene);
  const far=player.yard?122:38;
  if(camera.far!==far){camera.far=far;camera.updateProjectionMatrix()}
  if(player.yard){yard.render(renderer,camera,actual,quality,t,reduced.matches);return}
  if(player.neighbor){neighbor.render(renderer,camera,t,actual,reduced.matches,resident);return}
  if(player.stair){
   setYardSeason(actual.season);
   stairwell.update(actual,yardUniform.value,player.ground,t);
   renderer.setClearColor(0x282820);
   renderer.render(stairwell.scene,camera);
   return;
  }
  setYardSeason(actual.season);snow.visible=actual.season==='winter';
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
  for(const item of sliding)item.travel.z=states[item.key]||0;
  reflection(t,states,roomMask,clockSecond,sliding.map(item=>item.travel.z).join('/'));
  const x=player.x,z=player.z;
  const inside=[true,x>2.72&&x<6.27&&z<3.96,true,x<2.72&&z<3.01,x<1.6&&z>3,x>6.25];
  for(let i=1;i<zones.length;i++){
   if(inside[i]||frustum.intersectsBox(portals[i]))continue;
   for(const obj of zones[i])obj.visible=false;
  }
  renderer.render(scene,camera);
 }
 resize();progress(1);
 function setZoom(value){
  camera.zoom=value;camera.updateProjectionMatrix();
  for(const m of mirrors)m.prev=-Infinity;
 }
 return {draw,resize,setZoom,prepareResident:resident.prepare,get inMirror(){return resident.visible},
  prepareStair,prepareYard,releaseYard,get yard(){return yard},setNeighbor(value){neighbor=value},setTvSignal(texture,ready){tvMap.value=texture||dummy;tvReady.value=+ready},blocks:data.blocks,targets:data.targets,camera,pickFridge,pickPortable,takeProp,tryPlace,resetProps,
  propBlocks:(x,z,r)=>moveItems.some(item=>item!==held&&item.p.y<.08&&Math.hypot(x-item.p.x,z-item.p.z)<item.r+r),
  get held(){return held},ratio:()=>ratio};
}
