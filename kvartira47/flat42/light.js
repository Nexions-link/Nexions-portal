import * as T from '../vendor/three.js';
import {V,lamps} from './geometry.js';
import {finishes} from './finishes.js';
import {roomAt} from './plan.js';
import {petShadowGLSL} from './pet-home.js?v=1';

const vertexShader=`
attribute vec3 albedo;
attribute vec2 finish,lightUV;
varying vec3 P,N,tint;
varying vec2 st,baked,f;
void main(){
 vec4 world=modelMatrix*vec4(position,1.);
 P=world.xyz;N=normalize(mat3(modelMatrix)*normal);
 tint=albedo;st=uv;f=finish;baked=lightUV;
 gl_Position=projectionMatrix*viewMatrix*world;
}`;
const fragmentShader=`
${petShadowGLSL}
varying vec3 P,N,tint;
varying vec2 st,baked,f;
uniform vec4 cut,weather;
uniform sampler2D tex,bounce;
uniform float zone,on[9],day,deskLamp,strip,mode,monitor,tv;
uniform vec3 sources[9];
void main(){
 if(dot(cut,vec4(P,1.))<0.)discard;
 vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.),eye=normalize(cameraPosition-P);
 vec3 color=tint*texture2D(tex,st).rgb;
 float face=abs(dot(n,eye));
 if(mode==1.){
  int room=int(zone+.1);
  vec3 reflected=reflect(-eye,n);
  vec3 luminaire=sources[room]-P;
  float separation=length(luminaire-reflected*max(0.,dot(luminaire,reflected)));
  float blur=exp(-9.*separation)*on[room]*(1.-.84*day);
  vec3 pane=mix(vec3(.46,.47,.53),vec3(1.,.948,.851),blur);
  gl_FragColor=vec4(pane,.043+.17*pow(1.-face,3.)+.72*blur);return;
 }
 if(mode==2.||mode==3.){
  float s=mode==2.?monitor:tv;
  gl_FragColor=vec4(mix(tint*.9+pow(1.-face,3.)*.11,texture2D(tex,st).rgb,s),1.);return;
 }
 vec3 q=P+n*.025;
 int id=int(zone+.1);
 if(q.z<.051)id=q.x<3.42?1:(q.x<6.84?2:3);
 else if(q.z<2.03)id=q.x<5.71?0:4;
 else if(q.z<3.68)id=q.x<5.71?8:4;
 else if(q.x>5.972)id=5;
 else if(q.z<4.9)id=8;
 else id=q.x<4.957?6:7;
 vec3 source=sources[id];
 if(id==0)source=mix(source,vec3(4.43,2.34,1.061),smoothstep(1.72,4.41,q.x));
 if(id==5)source=mix(vec3(7.68,2.17,5.47),source,smoothstep(4.84,6.55,q.z));
 float power=on[id];
 vec3 toLamp=source-P;
 float r=length(toLamp);
 vec3 l=toLamp/max(r,.001);
 vec3 h=normalize(l+eye);
 float ndl=max(0.,dot(n,l)),spec=pow(max(0.,dot(h,n)),38.+f.x*63.);
 vec3 lm=texture2D(bounce,baked).rgb;
 float ao=baked.x>0.?lm.r:.94;
 float visible=baked.x>0.?clamp((lm.g-.53*lm.r)*2.13,0.,1.):.92;
 float ambient=.61+.39*ao;
 float light=.523+.089*n.y+.091*min(P.y*.52,1.);
 float direct=(.10+.44*ndl)*min(1.65,1.72/(.86+.29*r*r));
 float lamp=(light+direct*(.28+.72*visible))*.94;
 vec3 warm=id==2||id==6||id==8?vec3(1.04,.948,.832):
    (id==1||id==4||id==5?vec3(1.0,.993,.976):vec3(1.04,.972,.883));
 float farWindow=id==1?q.z+4.61:id==2?min(q.z+4.98,6.8-q.x):id==3?8.4-q.x:
   id==4||id==5?9.58-q.x:6.;
 float sky=clamp(1.-farWindow*.215,0.,1.);
 float daylight=(.73+.31*sky+.124*n.y)*day*(.99-weather.x*.14);
 if(id==8||id==6||id==7)daylight*=.24;
 if(id==0)daylight*=.65;
 if(id==3)daylight*=1.07;
 vec3 room=power*lamp*warm;
 vec3 lightColor=vec3(.063,.071,.093)+room*(.97-.61*daylight)+vec3(.93,.976,1.025)*daylight;
 float indirect=.0;
 if(id==0)indirect+=.114*max(on[2],on[4]);
 if(id==3)indirect+=.539*on[2]*clamp(1.284-abs(P.z+1.47)*.36,.14,1.);
 if(id==4)indirect+=.106*on[5]+.086*on[0];
 if(id==5)indirect+=.332*on[4];
 if(id==8)indirect+=.236*on[0]+.095*on[6]+.089*on[5];
 if(id==1||id==2)indirect+=.162*on[0]*clamp(1.+P.z*.31,0.,1.);
 if(id==6||id==7)indirect+=.092*on[8];
 lightColor+=vec3(.98,.935,.89)*indirect*(1.-.71*power);
 if(id==5){
  float dx=max(P.x-8.85,0.);
  vec3 a=vec3(P.x,1.484,6.596)-P,b=vec3(6.37,1.484,clamp(P.z,4.928,6.69))-P;
  float cabinet=min(length(a)+dx*3.,length(b));
  lightColor+=strip*vec3(.641,.659,.689)*max(0.,1.-cabinet*1.08)*smoothstep(.2,1.0,P.y)*(1.-smoothstep(1.51,1.59,P.y));
 }
 if(id==2)lightColor+=deskLamp*vec3(.83,.655,.415)/(1.+1.63*distance(P,vec3(3.72,1.73,-1.65)));
 if(id==6)lightColor+=power*vec3(.152,.147,.12)*max(0.,1.-distance(P,vec3(4.72,2.0,5.924))*.78);
 float sheen=spec*(.31+.61*f.x)*visible*power/(.41+.32*r*r);
 vec3 refl=reflect(-eye,n);
 float fresnel=.04+pow(clamp(1.-face,0.,1.),4.);
 float metal=smoothstep(.62,.94,f.x);
 vec3 base=color*lightColor*ambient;
 base*=1.-.27*metal;
 base+=(sheen+fresnel*.28*(.11+power+day))*f.x;
 base+=metal*(.037+.29*max(0.,refl.y)+.14*smoothstep(.325,.346,refl.y))*(.145+.81*power+day*.47);
 float emission=f.y*(id==5&&f.y>1.?strip:id==2&&f.y<.4?deskLamp:power);
 base+=color*emission;
 if(P.y<.164&&n.y>.19)base*=1.-vec3(.889,.93,.959)*petShadow(P);
 base=clamp(base,0.,1.4);
 base=mix(base,vec3(.923)+.077*(1.-exp(-(base-.923)*11.)),step(vec3(.923),base));
 gl_FragColor=vec4(base,1.);
}`;

// A view above a street, with layered towers. View direction and eye position
// are both used so the skyline moves slowly behind the nearer facades.
const city=`
varying vec3 wp;
uniform float day,time;
uniform vec4 weather;
float hash(vec2 v){return fract(sin(dot(v,vec2(71.86,43.14)))*3532.18);}
void main(){
 vec3 ray=normalize(wp-cameraPosition);
 float yaw=atan(ray.z,ray.x);
 vec2 p=vec2(yaw,ray.y/max(length(ray.xz),.001));
 vec3 cloud=mix(vec3(.46,.69,.916),vec3(.79,.829,.86),weather.x);
 vec3 color=mix(vec3(.082,.091,.154),mix(vec3(.92,.9,.879),cloud,smoothstep(.0,.78,ray.y)),day);
 for(int k=0;k<3;k++){
  float j=float(k);
  float x=(p.x+4.3)*8./(1.+j*.6)+dot(cameraPosition.xz,vec2(-sin(yaw),cos(yaw)))*(.018+.004*j);
  float a=hash(vec2(floor(x),j));
  float top=(a-.43)*(.52+.163*j);
  float bot=-.129-.146*j;
  if(p.y<top&&p.y>bot&&fract(x)<.81&&a>.24){
   vec2 cells=vec2(fract(x)*13.,(p.y-bot)*68./(1.+j*.65));
   vec2 f=fract(cells);
   vec2 border=(abs(f-.5)-vec2(.266,.227))/max(fwidth(cells),vec2(.002));
   float window=1.-smoothstep(-.48,.48,max(border.x,border.y));
   float light=hash(floor(cells)+floor(x)*33.);
   float split=step(.05,abs(f.x-.535));
   vec3 wall=mix(vec3(.058,.062,.084),vec3(.619,.63,.653)+vec3(a*.12),day);
   wall*=.93+.07*step(.045,f.y)-.045*step(.887,f.x);
   vec3 pane=mix(vec3(.07,.079,.118),vec3(.284,.386,.468),day);
   vec3 lamp=mix(vec3(.988,.698,.424),vec3(.705,.862,1.),hash(floor(cells)));
   pane=mix(pane,lamp*(.42+.55*split)*(.48+.48*f.y),step(.737,light)*(1.-day));
   color=mix(wall,pane,window);
   color+=lamp*step(.737,light)*.102*(1.-day)*exp(-6.*dot(f-.5,f-.5));
  }
 }
 if(p.y<-.281){
  vec2 at=cameraPosition.xz+ray.xz*(-8.42/ray.y);
  float x=abs(at.x-22.+.28*at.y);
  float ground=step(3.21,x);
  color=mix(vec3(.113,.113,.129),vec3(.328,.342,.378)+ground*(.096+.518*weather.w),day);
  if(x<.081&&fract(at.y*.21)<.44)color+=.167;
  vec2 cell=vec2(x-3.3,mod(at.y,5.)-2.5);
  color+=(1.-day)*vec3(.789,.526,.257)*exp(-1.7*length(cell));
  float lane=at.x-22.+.28*at.y;
  vec2 car=vec2(x-1.58,mod(at.y+step(0.,lane)*4.,9.5)-4.75);
  if(abs(car.x)<.82&&abs(car.y)<1.83){
   color*=.56+.44*step(.641,abs(car.y));
   vec2 delta=vec2(abs(car.x)-.52,abs(car.y)-1.63);
   color+=mix(vec3(.956,.084,.047),vec3(.956,.853,.698),step(0.,car.y*lane))*exp(-12.*dot(delta,delta));
  }
 }
 float mist=weather.y*(.94-.5*abs(ray.y));
 color=mix(color,mix(vec3(.152,.153,.188),vec3(.842,.86,.88),day),mist);
 vec2 fl=p*vec2(112.,69.)+vec2(time*1.768,time*(weather.z<0.?49.:10.5));
 float da=length(fract(fl)-.5);
 color+=abs(weather.z)*smoothstep(.88,.94,hash(floor(fl)))*(1.-smoothstep(.018,.127,da))*.64;
 gl_FragColor=vec4(color,1.);
}`;
export function interior(g,atlas,pet){
 const scene=new T.Scene(),paint=finishes(),targets=[],opaque=[],groups=[],reflectors=[];
 const uniforms={
  dogAt:{value:new T.Vector4()},resting:{value:new T.Vector4()},paws:{value:[V(),V(),V(),V()]},
  cut:{value:new T.Vector4(0,0,0,1)},bounce:{value:atlas},on:{value:new Float32Array(9)},
  day:{value:0},time:{value:0},weather:{value:new T.Vector4()},deskLamp:{value:0},strip:{value:1},
  monitor:{value:0},tv:{value:0},sources:{value:lamps.map(a=>V(...a))}
 };
 const sky=new T.Mesh(new T.SphereGeometry(29,24,12),new T.ShaderMaterial({
  uniforms,side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 wp;void main(){wp=position+cameraPosition;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,fragmentShader:city
 }));
 if(pet)scene.add(pet.root);
 sky.frustumCulled=false;sky.renderOrder=100;scene.add(sky);
 for(const d of g.pivots)(d.parent||scene).add(d.group);
 for(const b of g.batches.values()){
  const geo=new T.BufferGeometry();
  for(const [attr,a,k] of [['position',b.pos,3],['normal',b.norm,3],['uv',b.uv,2],['lightUV',b.lm,2],['finish',b.fx,2]]){
   geo.setAttribute(attr,new T.Float32BufferAttribute(a,k));
  }
  geo.setAttribute('albedo',new T.Uint8BufferAttribute(b.color,3,true));
  geo.setIndex(b.idx);geo.computeBoundingBox();geo.computeBoundingSphere();
  const glass=b.tex==='glass',mode=glass?1:b.tex==='display'?2:b.tex==='tv'?3:0;
  const material=new T.ShaderMaterial({
   vertexShader,fragmentShader,side:T.DoubleSide,transparent:glass,depthWrite:!glass,
   uniforms:{...uniforms,tex:{value:paint.make(b.tex)},zone:{value:b.zone},mode:{value:mode}}
  });
  material.forceSinglePass=true;
  const mesh=new T.Mesh(geo,material);mesh.userData.action=b.hot;mesh.userData.zone=b.zone;
  mesh.userData.invisible=b.tex==='touch';mesh.visible=!mesh.userData.invisible;
  (b.pivot||scene).add(mesh);
  if(b.hot)targets.push(mesh);
  else if(!glass)opaque.push(mesh);
  groups.push(mesh);
 }
 g.batches.clear();g.patches.length=0;
 const glowMap=(()=>{
  const n=64,pixels=new Uint8Array(n*n*4);
  for(let i=0;i<n*n;i++){
   const d=Math.hypot(i%n-31.5,Math.floor(i/n)-31.5)/32;
   pixels.set([255,244,225,Math.floor(144*Math.max(0,1-d)**3)],i*4);
  }
  const tex=new T.DataTexture(pixels,n,n);tex.needsUpdate=true;tex.magFilter=T.LinearFilter;return tex;
 })();
 const glows=[];
 for(const [id,x,y,z,r] of [[0,1.7,2.307,1.04,.593],[8,4.35,2.307,2.72,.63],[1,1.7,2.4,-2.3,.926],
  [2,5.16,2.4,-2.45,1.165],[4,7.64,2.4,1.78,.957],[6,4.727,2.03,5.946,.673],[7,5.38,2.546,5.65,.679]]){
  const m=new T.SpriteMaterial({map:glowMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  const halo=new T.Sprite(m);halo.position.set(x,y,z);halo.scale.set(r,r,1);scene.add(halo);glows.push([halo,id]);
 }
 for(const p of g.planes){
  const target=new T.WebGLRenderTarget(384,448);
  const mirror=new T.Mesh(new T.PlaneGeometry(p.w,p.h),new T.ShaderMaterial({
   uniforms:{image:{value:target.texture},tint:{value:p.tint}},
   vertexShader:`varying vec4 proj;void main(){proj=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=proj;}`,
   fragmentShader:`varying vec4 proj;uniform sampler2D image;uniform float tint;void main(){
    vec2 uv=proj.xy/proj.w*vec2(-.5,.5)+.5;gl_FragColor=vec4(texture2D(image,uv).rgb*tint+vec3(.033,.029,.025),1.);
   }`
  }));
  mirror.applyMatrix4(p.trans);scene.add(mirror);
  reflectors.push({mirror,target,n:V(0,0,1).transformDirection(p.trans),area:p.zone});
 }
 const clip=uniforms.cut.value,frustum=new T.Frustum(),matrix=new T.Matrix4(),cam=new T.PerspectiveCamera();
 const ray=new T.Raycaster();ray.far=2.22;
 const rooms=[
  [0,1,2,3,4,5,6,7,8],[0,1,2,4,8],[0,1,2,3,4,6,8],[0,2,3,4,5],
  [0,1,2,3,4,5,6,7,8],[0,2,3,4,5,6,7,8],[0,2,4,5,6,7,8],[0,4,5,6,7,8],[0,1,2,4,5,6,7,8]
 ];
 function draw(renderer,camera,t,time,lights,look,reduced){
  const zone=roomAt(camera.position.x,camera.position.z);
  uniforms.day.value=time.daylight;uniforms.time.value=reduced?0:t;
  uniforms.weather.value.set(look.cloud,look.mist,look.snow||-look.rain,look.cover);
  uniforms.on.value.set(lights);
  pet?.update(camera,time,lights,look,clip,uniforms);
  uniforms.deskLamp.value=+g.actions.get('torchiere').on;
  uniforms.strip.value=+g.actions.get('strip').on;
  uniforms.monitor.value=+g.actions.get('monitor').on;
  uniforms.tv.value=+g.actions.get('screen').on;
  for(const [o,i] of glows)o.visible=!!lights[i]&&rooms[zone].includes(i);
  for(const m of groups)m.visible=rooms[zone].includes(m.userData.zone)&&!m.userData.invisible;
  renderer.setClearColor(0x2c3441);
  camera.updateMatrixWorld();scene.updateMatrixWorld();
  frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  for(const r of reflectors)r.mirror.visible=false;
  for(const {n,mirror,target,area} of reflectors){
   if(area===6&&zone!==6&&zone!==8||area===8&&![0,4,5,8].includes(zone))continue;
   const side=camera.position.clone().sub(mirror.position).dot(n);
   if(side<.01||side>3.84||!frustum.intersectsObject(mirror))continue;
   cam.copy(camera);cam.position.addScaledVector(n,-2*side);
   cam.up.set(0,1,0).applyQuaternion(camera.quaternion).reflect(n);
   cam.lookAt(camera.getWorldDirection(V()).reflect(n).add(cam.position));
   clip.set(n.x,n.y,n.z,-mirror.position.dot(n)-.002);
   const prev=renderer.getRenderTarget();
   renderer.setRenderTarget(target);renderer.render(scene,cam);renderer.setRenderTarget(prev);
  }
  clip.set(0,0,0,1);
  for(const r of reflectors)r.mirror.visible=true;
  renderer.render(scene,camera);
 }
 function pick(camera,x,y){
  ray.setFromCamera({x,y},camera);
  ray.far=2.22;
  const first=ray.intersectObjects(targets,false)[0];
  if(!first)return;
  ray.far=first.distance-.004;
  // Only test occlusion if the pointer actually hit an interactive object.
  for(const m of opaque){
   if(m.visible&&ray.intersectObject(m,false).length)return;
  }
  return first.object.userData.action;
 }
 function dispose(){
  scene.traverse(o=>{if(o.isMesh||o.isSprite){if(o.isMesh)o.geometry.dispose();o.material.dispose()}});
  reflectors.forEach(m=>m.target.dispose());glowMap.dispose();atlas.dispose();paint.dispose();scene.clear();
 }
 return {draw,pick,dispose};
}
