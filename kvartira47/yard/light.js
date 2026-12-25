import {fir,smallFirs} from './holiday.js?v=35';
import {actorMaterial} from './people-light.js?v=34';
import {court} from './court.js';
import {roadShader} from './road.js';
import * as T from '../vendor/three.js';

// This scene, like the flat and stairs, works in display-referred colours.
const vertexShader=`
 attribute vec3 tint;
 attribute float energy;
 varying vec3 pos,N,paint;
 varying float watts;
 varying vec2 st;
 void main(){
  pos=position;N=normal;paint=tint;st=uv;watts=energy;
  gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
 }`;
const common=`
 uniform float day,dusk,winter,fall,night,time;
 uniform sampler2D clouds;
 uniform vec3 sun;
 vec3 sky(vec3 d){
  vec2 st=vec2(fract(atan(d.z,d.x)*.159155+.43),asin(clamp(d.y,0.,1.))*.63662);
  vec3 skyTex=texture2D(clouds,st).rgb;
  float h=smoothstep(0.,.85,d.y);
  vec3 color=mix(vec3(.97,.944,.86),skyTex*vec3(.93,1.09,1.05)+vec3(.028,.1,.075),.74+.26*h);
  float l=pow(max(0.,dot(d,sun)),8.);
  color=mix(color,vec3(.76,.83,.89),winter*.53);
  return mix(vec3(.105,.158,.24)-h*.079+skyTex*.066,color,day)
    +dusk*(vec3(.25,.115,.044)*(1.-h)+l*vec3(.2,.07,.02))+day*l*l*vec3(.31,.22,.139);
 }
 vec3 air(vec3 col,vec3 p){
  float dist=distance(p,cameraPosition);
  vec3 haze=mix(vec3(.103,.151,.222),vec3(.92,.909,.87),day)+vec3(.16,.06,.02)*dusk;
  return mix(col,haze,min(.65,pow(.0132*dist,1.4)*(.48+winter*.18)));
 }`;
const lighting=`
 varying vec3 pos,N,paint;
 varying float watts;
 varying vec2 st;
 uniform mat4 shadowMatrix;
 uniform sampler2D sunDepth,occlusion,grain,snow;
 uniform float texel;
 uniform vec4 carPose;
 uniform float headlights;
 float sunlit(vec3 n){
  vec3 q=(shadowMatrix*vec4(pos+n*.019,1.)).xyz*.5+.5;
  if(min(q.x,q.y)<.002||max(q.x,q.y)>.998)return 1.;
  float z=q.z-.00029;
  vec2 u=vec2(texel*.86,0.);
  // PCF with bilinear weights so the sun shadow stays put as the camera moves.
  vec2 f=fract(q.xy/texel-.5);
  vec2 p=q.xy-f*texel;
  vec2 t=vec2(texel,0.);
  float a=step(z,texture2D(sunDepth,p).r);
  float b=step(z,texture2D(sunDepth,p+t).r);
  float c=step(z,texture2D(sunDepth,p+t.yx).r);
  float d=step(z,texture2D(sunDepth,p+t+t.yx).r);
  float soft=step(z,texture2D(sunDepth,q.xy+u).r)+step(z,texture2D(sunDepth,q.xy-u).r)
            +step(z,texture2D(sunDepth,q.xy+u.yx).r)+step(z,texture2D(sunDepth,q.xy-u.yx).r);
  return mix(mix(mix(a,b,f.x),mix(c,d,f.x),f.y),soft*.25,.48);
 }
 float lamps(vec3 p){
  vec2 road=abs(p.xz)-vec2(14.,7.82);
  float lamps=1.-smoothstep(.2,8.66,length(road));
  vec2 entry=vec2(abs(mod(p.x+10.675,21.35)-10.675),abs(p.z)-18.75);
  vec2 side=abs(p.xz)-vec2(29.1,9.15);
  float porch=1.-smoothstep(.2,3.8,min(length(entry),length(side)));
  if(p.x>30.35){
   float street=1.-smoothstep(0.,8.4,length(vec2(p.x-45.,abs(p.z)-8.)));
   float kiosk=1.-smoothstep(0.,5.6,length(vec2(p.x-54.,p.z+2.4)));
   float tunnel=(1.-smoothstep(.15,2.,abs(p.z)))*(1.-smoothstep(3.2,5.2,abs(p.x-35.35)));
   return night*max(.83*tunnel,max(street*(1.-smoothstep(5.,7.,p.y)),kiosk*(1.-smoothstep(2.,4.,p.y))));
  }
  return night*(.92*lamps*(1.-smoothstep(4.,6.,p.y))+.96*porch*(1.-smoothstep(2.,3.9,p.y)));
 }
 vec3 light(vec3 base,vec3 n,float ao,float leaves){
  float nd=dot(n,sun);
  float diffuse=mix(max(0.,nd),.42+.27*abs(nd),leaves);
  float visibility=diffuse>.001&&day>.01?sunlit(n):0.;
  vec3 ambient=mix(vec3(.231,.296,.403),vec3(.662,.706,.777),day)*(.85+.15*n.y);
  vec3 direct=mix(vec3(1.04,.956,.777),vec3(.71,.68,.63),winter);
  vec3 col=base*(ambient+day*visibility*diffuse*direct+lamps(pos)*vec3(1.14,.748,.36));
  col+=dusk*base*vec3(.16,.078,.04);
  if(winter>.5&&night>.0){
   vec3 tree=vec3(${fir.x},clamp(pos.y,2.,9.),${fir.z})-pos;
   float scatter=1.-smoothstep(2.,9.2,length(tree));
   float warm=.23+.77*max(0.,dot(n,normalize(tree)));
   col+=base*night*vec3(1.,.51,.18)*scatter*warm;
  }
  if(headlights>0.){
   vec2 delta=pos.xz-carPose.xy;
   float along=dot(delta,-carPose.zw);
   float across=abs(dot(delta,vec2(carPose.w,-carPose.z)));
   float cone=1.-smoothstep(.12,.54,abs(across-.57)/(1.+max(along-2.,0.)));
   float range=smoothstep(2.,3.,along)*(1.-smoothstep(5.,16.,along));
   col+=base*vec3(1.12,.917,.56)*cone*range*headlights*(1.-smoothstep(.6,1.96,pos.y));
  }
  return col*ao;
 }`;
const solid=`
 uniform sampler2D surface;
 uniform int kind;
 void main(){
  vec3 n=normalize(N),v=normalize(cameraPosition-pos);
  if(dot(v,n)<0.)n=-n;
  vec4 tex=texture2D(surface,st);
  if((kind==22||kind==27)&&tex.a<.34)discard;
  if(kind==17&&tex.a<.41)discard;
  if(kind==20&&tex.a<.38)discard;
  vec3 base=paint*tex.rgb;
  float ao=1.,alpha=1.,leaf=0.;
  vec3 r=reflect(-v,n);
  float edge=pow(1.-clamp(dot(v,n),0.,1.),3.);
  if(kind==1||kind==2){ // masonry and cast concrete, with rain marks
   float a=pos.x+pos.z;
   float oxide=texture2D(grain,vec2(a*.47,pos.y*.074)).r;
   float stain=texture2D(grain,vec2(a*1.83,pos.y*.28)).r;
   base*=1.53+.51*(oxide+stain-.86);
   base*=.73+.27*smoothstep(.3,2.4,pos.y+oxide*.8);
   base*=1.-.26*smoothstep(13.,14.3,pos.y);
  }
  if(kind==3){ // enamel, painted steel, worn wood
   float patina=texture2D(grain,vec2(pos.x+pos.z,pos.y+pos.z)*1.53).r;
   base*=.81+patina*.46;
  }
  if(kind==4||kind==5){
   if(tex.a<(kind==5?.21:.33))discard;
   leaf=1.;
   base=mix(base,base*vec3(1.53,.956,.57),fall);
   if(winter>.5)base=mix(base*.55,vec3(.84,.89,.95),.88*smoothstep(.65,.89,tex.r));
  }
  if(kind==22)leaf=1.;
  if(kind==6){ // silver birch
   float streak=texture2D(grain,st*vec2(1.3,4.8)).r;
   float k=smoothstep(.28,.41,streak+.26*(tex.g-.57));
   base=paint*mix(vec3(.23,.20,.166),vec3(.75,.74,.688)+tex.rgb*.31,k);
  }
  if(kind==7)base*=1.45;
  if(kind==8)base*=1.35;
  if(kind==9){
   float crease=.5+.5*cos(st.x*56.6);
   base*=.78+.22*crease;alpha=tex.a*.76;
  }
  if(kind==10)base*=.64+.36*abs(sin(20.*st.x));
  if(kind==11||kind==15){
   vec2 p=vec2(pos.x+pos.z,pos.y+.32*pos.z);
   float grain1=texture2D(grain,p*vec2(2.6,2.2)).r;
   float grain2=texture2D(grain,p*vec2(4.,1.1)).r;
   float wear=smoothstep(.12,.27,.481-.62*grain1-.38*grain2);
   if(kind==11)base=mix(base*(.64+.87*grain1),vec3(.46,.31,.185),wear*.83);
   else base*=.89+.24*grain2;
  }
  if(kind==12){
   float g=texture2D(grain,st).r;
   vec3 reflection=mix(vec3(.232,.245,.192)*(.24+.76*day),sky(r),smoothstep(-.22,.4,r.y+g*.092));
   gl_FragColor=vec4(air(reflection+g*.052,pos),.066+.4*edge+.09*day);
   return;
  }
  if(kind==13){ // glazing on parked cars
   float g=texture2D(grain,st).r;
   vec3 refl=mix(vec3(.13,.14,.12),sky(r),smoothstep(.05,.52,r.y+g*.26));
   float reflectedWindows=step(.5,fract((r.x+r.z)*8.))*step(.48,fract(r.y*7.));
   float building=1.-smoothstep(.19,.32,r.y);
   base=mix(paint,refl,.33+.41*edge)+building*day*(1.-reflectedWindows)*.091;
  }
  if(winter>.5&&watts==0.&&n.y>.66&&kind<9&&leaf<.5){
   base=mix(base,texture2D(snow,pos.xz*.44).rgb*1.15,smoothstep(.79,1.,n.y)*.78);
  }
  vec3 col;
  if(watts>0.){ // room-specific illumination, kept separate from the outside shadow map
   bool side=abs(pos.x)>30.34 && abs(pos.z)<19.98;
   float x=abs(mod((side?pos.z:pos.x)+1.525,3.05)-1.525);
   float z=side?(pos.x>55.?pos.x-57.12:min(abs(pos.x)-30.35,40.35-pos.x)):abs(pos.z)-20.;
   float y=mod(pos.y-.52,2.7);
   vec3 toLamp=vec3(-x,2.14-y,1.7-z);
   float hotspot=1./(1.+dot(toLamp,toLamp)*.88);
   float bulb=smoothstep(.58,.79,watts+night*.48);
   float edgeX=1.-smoothstep(1.06,1.52,x);
   float edgeY=1.-smoothstep(2.29,2.65,y);
   float corners=(.65+.35*edgeX)*(.79+.21*edgeY);
   float center=.59+.34*smoothstep(.0,1.,(1.-abs(y-1.52)*.53));
   float windowLight=1.-.43*smoothstep(.15,3.25,z);
   float illumination=(.91+.09*n.y)*corners*center;
   vec3 fill=mix(vec3(.16,.191,.271),vec3(.81,.856,.88),day);
   vec3 tungsten=vec3(1.18,.872,.537)*(.65+.35*watts);
   col=base*(fill*windowLight*(.88+.2*watts)+bulb*tungsten*(.61+2.4*hotspot)*(1.-.78*day))*illumination;
   col+=vec3(.98,.63,.313)*bulb*hotspot*hotspot*.18;
   if(kind==10||kind==9)col*=1.31;
   if(kind==18)col=tex.rgb*paint*(.56+.39*day+.48*night);
   if(kind==19)col=base*(.75+.25*day+.31*night);
   if(kind==14)col=paint*(.29+.49*day+1.17*bulb);
   if(kind==21){
    // A low-resolution football broadcast behind the glass of the CRT.
    vec2 uv=floor(st*vec2(112.,84.))/vec2(112.,84.);
    uv.x+=.16*sin(time*.43);
    vec3 pitch=vec3(.16,.52,.31)+.05*step(.5,fract(uv.x*8.));
    if(abs(uv.x-.5)<.008||abs(length(uv-vec2(.5))-.21)<.008)pitch=vec3(.86,.91,.78);
    vec2 p=uv-vec2(.13*sin(time),.085*cos(2.*time));
    if(length(fract(p*vec2(3.,4.))-.5)<.129)pitch=p.y<.5?vec3(1.,.31,.2):vec3(.86);
    col=(pitch+vec3(.13,.18,.26))*(.92+.08*sin(st.y*263.))+.04*sin(time*2.);
   }
  }else{
   ao=.78+.22*smoothstep(0.,.47,pos.y);
   col=light(base,n,ao,leaf);
   if(kind==14)col=paint*(.64+night*1.12);
   if(kind==22){
    float fleck=.5+.5*sin(pos.x*8.+pos.z*6.+1.97*time);
    col+=base*night*vec3(.61,.345,.148)*(.53+.47*fleck);
    col+=vec3(.085,.028,.008)*night*fleck;
   }
   if(kind==23){
    float spec=pow(max(0.,dot(r,normalize(vec3(-.32,.82,.57)))),20.);
    col=base*vec3(1.,.945,.84)*(.684+.26*day+.24*n.y)+sky(r)*.225+vec3(.94,.83,.65)*spec;
    col+=base*edge*.42;
   }
   if(kind==24)col+=base*night*.31;
   if(kind==27){
    float wash=.82+.17*day+.24*night+.06*abs(n.y);
    col=base*wash*mix(vec3(1.),vec3(1.09,.948,.81),night);
    col+=vec3(.035,.013,.008)*night;
   }
   if(kind==25)col=base*1.19+.07;
   if(kind==26)col=base*1.08+vec3(.09,.023,.009)*(1.+n.y);

   if(kind==20)col=mix(col,base,.46);
   if(kind==15||kind==16||kind==13){
    float spec=pow(max(0.,dot(r,sun)),58.);
    float a=kind==16?.39:.097;
    col+=sky(r)*(a+.19*edge)*(.44+.56*smoothstep(-.2,.25,r.y))+day*spec*.58;
   }
  }
  gl_FragColor=vec4(air(col,pos),alpha);
 }`;
const ground=`
 uniform sampler2D asphalt,grass,dirt,sand;
 void main(){
  vec2 p=pos.xz,q=abs(p);
  ${roadShader}
  float h=texture2D(grain,p*.107).r;
  float h2=texture2D(grain,p*.68).g;
  float rough=h*.88+h2*.67-.65;
  float dist=length(vec2(p.x+.65,p.y-.8)/vec2(10.,6.));
  float play=1.-smoothstep(.83,1.07,dist+rough*.27);
  // Gaps in the lawn near the doors, shortcut to the swings, worn footpaths.
  float paths=min(abs(mod(p.x+10.675,21.35)-10.675)+max(0.,q.x-23.),abs(q.y-9.15)+max(0.,25.-q.x));
  float trail=min(abs(p.x+.55*sin(.45*p.y)),abs(p.y-.19*p.x-1.25+.8*cos(.31*p.x)));
  float cut=1.-smoothstep(.31,1.18,trail+rough*.97);
  float walk=max(smoothstep(18.55,18.71,q.y+rough*.13),smoothstep(28.9,29.04,q.x+rough*.13));
  walk=max(walk,(1.-smoothstep(1.06,1.24,paths+rough*.13))*smoothstep(13.8,14.45,max(q.y,q.x-11.)));
  float road=1.-smoothstep(-.03,.03,curbDist);
  vec3 turf=texture2D(grass,p*.284).rgb*vec3(.94,1.077,.879);
  turf*=mix(vec3(1.),vec3(1.22,.85,.62),fall);
  vec3 dust=texture2D(dirt,p*.478).rgb*vec3(.92,.875,.817);
  vec3 earth=mix(turf,dust,max(cut,.54*smoothstep(.11,.31,rough)));
  earth=mix(earth,texture2D(sand,p*.29).rgb*1.28,play);
  vec2 broken=p*.232+vec2(h-.44,h2-.43)*.044;
  vec3 tar=texture2D(asphalt,broken).rgb;
  tar=mix(tar,texture2D(asphalt,p.yx*.159).rgb,smoothstep(.27,.62,h)*.67);
  vec3 paving=tar;
  tar=mix(tar,dust,.64*smoothstep(-.88,.11,curbDist+rough));
  earth=mix(earth,tar*1.1+.094,walk);
  vec3 col=mix(earth,tar,road)*(.854+.36*h+.19*rough);
  if(winter>.5){
   vec3 ice=texture2D(snow,p*.271).rgb*vec3(1.146,1.17,1.19);
   float track=1.-smoothstep(.08,.41,abs(abs(offset)-.68)+rough*.53);
   float layer=1.-max(.43*cut+.32*walk,road*(.35+.47*track))+.67*rough;
   // A patch of asphalt swept clear for the chalk game.
   vec2 local=p-vec2(${court.x},${court.z});
   vec2 axis=vec2(${Math.cos(court.yaw)},${Math.sin(court.yaw)});
   vec2 chalk=abs(vec2(dot(local,axis*vec2(1.,-1.)),dot(local,axis.yx)));
   float drift=max(chalk.x-${court.width/2},chalk.y-${court.depth/2})+.32*rough;
   col=mix(col,ice,clamp(layer,0.,1.)*smoothstep(.06,.68,drift))*(.95+.12*h);
  }
  float ao=texture2D(occlusion,(p-vec2(16.,0.))/vec2(96.,-44.)+.5).r;
  ao*=.68+.32*smoothstep(.0,1.65,min(abs(30.35-q.x),20.-q.y));
  ao*=.82+.18*smoothstep(0.,.22,abs(curbDist));
  if(p.x>25.3){
   float ramp=1.-smoothstep(1.43,1.67,abs(p.y));
   float sidewalk=smoothstep(40.18,40.44,p.x);
   float asphaltStreet=1.-smoothstep(3.7,3.82,abs(p.x-48.87));
   float lane=max(asphaltStreet,ramp*(1.-sidewalk));
   vec3 stone=texture2D(asphalt,p*.314).rgb*.813+vec3(.166,.167,.157);
   vec3 roadTone=mix(stone,paving*(.92+rough*.23),lane);
   float arch=smoothstep(29.7,32.,p.x)*(1.-smoothstep(38.6,41.2,p.x));
   if(winter>.5)roadTone=mix(roadTone,texture2D(snow,p*.338).rgb,(.85+rough-.5*lane)*(1.-arch));
   col=mix(col,roadTone,max(ramp,sidewalk));
   ao*=1.-.38*arch;
   if(p.x>40.2)ao=texture2D(occlusion,(p-vec2(16.,0.))/vec2(96.,-44.)+.5).r;
  }
  vec3 lit=light(col,vec3(0.,1.,0.),ao,0.);
  if(winter>.5){
   float d=distance(p,vec2(${fir.x},${fir.z}));
   float small=100.;
   ${smallFirs.map(t=>'small=min(small,distance(p,vec2('+t.x+','+t.z+')));').join('\n   ')}
   float bounce=1.-smoothstep(2.4,6.9,d+rough*.36);
   float pool=1.-smoothstep(.22,2.38,small+rough*.23);
   lit+=col*night*vec3(.69,.326,.083)*(bounce+.71*pool);
   lit*=.57+.43*smoothstep(.10,.85,min(d-2.26,small));
  }
  gl_FragColor=vec4(air(lit,pos),1.);
 }`;

const modes={brick:1,concrete:2,plain:3,branch:4,grass:5,birch:6,bark:7,wood:8,lace:9,
 curtain:10,paint:11,pane:12,windshield:13,lit:14,car:15,chrome:16,print:17,frost:18,videoShop:19,chalk:20,broadcast:21,
 fir:22,bauble:23,cord:24,bulb:25,ruby:26,fair:27};
export function makeLight(scene,maps){
 const sun=new T.Vector3(-.78,.94,.41).normalize(),center=new T.Vector3(0,5,0);
 const ortho=new T.OrthographicCamera(-35,35,32,-32,.5,120);
 ortho.position.copy(sun).multiplyScalar(60).add(center);ortho.lookAt(center);ortho.updateMatrixWorld();
 const u={};
 const set=(key,value)=>{u[key]={value}};
 for(const id of ['day','dusk','night','time','winter','fall','texel','sunDepth'])set(id,0);
 set('carPose',new T.Vector4());set('headlights',0);
 set('sun',sun);set('shadowMatrix',new T.Matrix4().multiplyMatrices(ortho.projectionMatrix,ortho.matrixWorldInverse));
 for(const name of ['clouds','occlusion','grain','snow','asphalt','grass','dirt','sand'])set(name,maps[name]);
 const skyMesh=new T.Mesh(new T.SphereGeometry(95,36,20),new T.ShaderMaterial({
  uniforms:u,depthWrite:false,side:T.BackSide,
  vertexShader:`varying vec3 direction;
   void main(){direction=position;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);}`,
  fragmentShader:common+`varying vec3 direction;
   void main(){gl_FragColor=vec4(sky(normalize(direction)),1.);}`
 }));
 skyMesh.renderOrder=4;skyMesh.frustumCulled=false;scene.add(skyMesh);
 const materials=new Map(),depth=new T.MeshDepthMaterial({side:T.DoubleSide});
 const leafDepth=new T.MeshDepthMaterial({side:T.DoubleSide,map:maps.branch,alphaTest:.43});
 function material(name){
  if(!materials.has(name)){
   const transparent=name==='pane'||name==='lace';
   const surface=maps[name==='grass'?'tuft':name]||maps.white;
   const m=new T.ShaderMaterial({uniforms:{...u,surface:{value:surface},kind:{value:modes[name]||0}},
    vertexShader,fragmentShader:common+lighting+(name==='ground'?ground:solid),
    transparent,depthWrite:!transparent,side:T.DoubleSide,forceSinglePass:true});
   materials.set(name,m);
  }
  return materials.get(name);
 }
 let firDepth,fairDepth;
 function setFir(tex,fair){
  maps.fir=tex;maps.fair=fair;
  fairDepth=new T.MeshDepthMaterial({side:T.DoubleSide,map:fair,alphaTest:.34});
  firDepth=new T.MeshDepthMaterial({side:T.DoubleSide,map:tex,alphaTest:.34});
 }
 const mobile=matchMedia('(pointer:coarse)').matches;
 let target,lastWinter,streetShadow=false;
 function bake(renderer,res,winter){
  if(target&&lastWinter===winter&&target.width===res)return;
  if(!target){
   target=new T.WebGLRenderTarget(res,res,{depthTexture:new T.DepthTexture(res,res),minFilter:T.NearestFilter,magFilter:T.NearestFilter});
  }else if(target.width!==res)target.setSize(res,res);
  const previous=renderer.getRenderTarget(),saved=[];
  try{
   for(const m of scene.children){
    saved.push([m,m.material,m.visible]);
    if(!m.isMesh||m===skyMesh||m.material.transparent||m.name==='grass'||m.name==='ground'||m.name==='print'||m.name==='chalk')m.visible=false;
    else m.material=m.name==='branch'?leafDepth:m.name==='fir'?firDepth:m.name==='fair'?fairDepth:depth;
   }
   renderer.setRenderTarget(target);renderer.render(scene,ortho);
   u.sunDepth.value=target.depthTexture;u.texel.value=1/res;lastWinter=winter;
  }finally{
   renderer.setRenderTarget(previous);
   for(const [m,mat,v] of saved){m.material=mat;m.visible=v}
  }
 }
 function update(renderer,actual,quality,t,x,car){
  u.carPose.value.set(car.x,car.z,Math.sin(car.yaw),Math.cos(car.yaw));
  u.headlights.value=car.lights?1.-actual.daylight*.68:0;
  const winter=actual.season==='winter';
  u.day.value=actual.daylight;u.dusk.value=actual.twilight;
  u.night.value=Math.max(1-actual.daylight,actual.autoLights?.53:0);
  u.time.value=t;u.winter.value=+winter;u.fall.value=+(actual.season==='autumn');
  for(const m of scene.children)if(m.name==='grass')m.visible=!winter;
  const branches=materials.get("branch");
  if(branches)branches.uniforms.surface.value=leafDepth.map=winter?maps.bare:maps.branch;
  if(streetShadow?x<33:x>37){
   streetShadow=!streetShadow;lastWinter=undefined;
   center.x=streetShadow?40:0;
   ortho.position.copy(sun).multiplyScalar(60).add(center);
   ortho.lookAt(center);ortho.updateMatrixWorld();
   u.shadowMatrix.value.multiplyMatrices(ortho.projectionMatrix,ortho.matrixWorldInverse);
  }
  if(actual.daylight>.01||!target)bake(renderer,quality==='low'?1024:quality==='high'?3072:mobile?1536:2048,winter);
 }
 const actor=(joints,room=0)=>actorMaterial(common+lighting,u,maps.print,joints,room);
 return {material,actor,update,setFir,invalidate(){lastWinter=undefined},dispose(){
  target?.dispose();firDepth?.dispose();maps.fir?.dispose();fairDepth?.dispose();maps.fair?.dispose();depth.dispose();leafDepth.dispose();skyMesh.material.dispose();
  for(const m of materials.values())m.dispose();
 }};
}
