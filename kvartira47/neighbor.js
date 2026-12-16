import * as T from './vendor/three.js';
import {makeWeatherFeed,weatherLook} from './weather46.js?v=23b';
import {weatherGLSL} from './weather46-glsl.js?v=27';
import {landscape} from './field46.js?v=27';

const vertexShader=`
 attribute vec2 lm;
 attribute vec3 incident;
 attribute float electric;
 attribute vec4 surface;
 varying vec2 coord,baked;
 varying vec4 irradiance,finishColor;
 varying vec3 normalV,point;
 #ifdef HOME46
 varying vec3 surfacePoint,facets;
 #endif
 void main(){
  #ifdef HOME46
  surfacePoint=position;facets=normal;
  #endif
  coord=uv;baked=lm;irradiance=vec4(incident,electric);finishColor=surface;
  mat3 basis=mat3(modelMatrix);
  // Inverse transpose for rigid objects and curtains compressed along their rail.
  normalV=basis*(normal/vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2])));
  vec4 p=modelMatrix*vec4(position,1.);
  point=p.xyz;
  gl_Position=projectionMatrix*viewMatrix*p;
 }`;
const fragmentShader=`
 varying vec2 coord,baked;
 varying vec4 irradiance,finishColor;
 varying vec3 normalV,point;
 uniform sampler2D diffuseMap,dayMap,lampMap,reflection;
 uniform vec2 screenSize;
 uniform int mode,room;
 uniform float power,clipPass,motion;
 uniform vec4 cutPlane;
 uniform vec3 bulb;
 uniform vec4 applianceTime;
 #ifdef HOME46
 uniform vec4 lights;
 uniform float loggiaPower;
 uniform sampler2D relief;
 varying vec3 surfacePoint,facets;
 // Surface-space bump gradients work on both stationary and moving parts.
 vec3 bumpNormal(vec3 normal, float height){
  vec3 dx=dFdx(point),dy=dFdy(point);
  vec3 u=cross(dy,normal),v=cross(normal,dx);
  float area=dot(dx,u);
  vec3 bump=(dFdx(height)*u+dFdy(height)*v)*sign(area);
  float scale=max(max(abs(area),length(bump)*7.5),1.e-10);
  return normalize(normal-bump/scale);
 }
 uniform vec3 openings;
 uniform vec2 gathered;
 uniform vec4 doorLines[3];
 float threshold(vec2 centre,float radius){
  vec2 p=point.xz-centre;
  return 1./(1.+dot(p,p)*radius);
 }
 float doorShadow(vec4 line){
  vec2 p=point.xz-line.xy,d=line.zw;
  float k=clamp(dot(p,d)/max(.001,dot(d,d)),0.,1.);
  vec2 offset=p-d*k;
  return exp(-dot(offset,offset)*137.);
 }
 #endif
 float noise(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
 float rectangle(vec2 p,vec2 b,float edge){
  return 1.-smoothstep(-edge,edge,max(abs(p.x)-b.x,abs(p.y)-b.y));
 }
 ${weatherGLSL}
 float displayDigit(float d,vec2 p){
  float bits=63.;
  if(d>.5)bits=6.;if(d>1.5)bits=91.;if(d>2.5)bits=79.;
  if(d>3.5)bits=102.;if(d>4.5)bits=109.;if(d>5.5)bits=125.;
  if(d>6.5)bits=7.;if(d>7.5)bits=127.;if(d>8.5)bits=111.;
  float ink=0.;
  if(mod(floor(bits),2.)>.5)ink+=rectangle(p-vec2(0.,.34),vec2(.17,.032),.017);
  if(mod(floor(bits/2.),2.)>.5)ink+=rectangle(p-vec2(.18,.17),vec2(.038,.148),.017);
  if(mod(floor(bits/4.),2.)>.5)ink+=rectangle(p-vec2(.18,-.17),vec2(.038,.148),.017);
  if(mod(floor(bits/8.),2.)>.5)ink+=rectangle(p+vec2(0.,.34),vec2(.17,.032),.017);
  if(mod(floor(bits/16.),2.)>.5)ink+=rectangle(p-vec2(-.18,-.17),vec2(.038,.148),.017);
  if(mod(floor(bits/32.),2.)>.5)ink+=rectangle(p-vec2(-.18,.17),vec2(.038,.148),.017);
  if(mod(floor(bits/64.),2.)>.5)ink+=rectangle(p,vec2(.17,.032),.017);
  return ink;
 }
 void main(){
  if(clipPass>.5 && dot(cutPlane.xyz,point)<cutPlane.w+.003)discard;
  vec3 n=normalize(normalV);
  if(!gl_FrontFacing)n=-n;
  vec3 eye=normalize(cameraPosition-point);
  vec3 albedo=finishColor.rgb;
  if(mode==15){
   vec3 city=texture2D(diffuseMap,coord).rgb;
   vec3 street=outside46(city,coord,point);
   float glow=smoothstep(.72,.93,max(city.r,city.b))*(1.-smoothstep(.59,.62,coord.y));
   gl_FragColor=vec4(mix(street,city,glow*(1.-climate.x)*.83),1.);return;
  }
  if(mode==3){
   vec3 viewCol=texture2D(diffuseMap,coord).rgb;
   gl_FragColor=vec4(outside46(viewCol,coord,point),1.);return;
  }
  if(mode==12||mode==13){
   vec2 q=vec2(coord.x*2.7-1.35,coord.y-.5);
   float sig=0.;
   if(q.x<-.62)sig=displayDigit(applianceTime.x,q+vec2(.91,0.));
   else if(q.x<-.11)sig=displayDigit(applianceTime.y,q+vec2(.395,0.));
   else if(q.x>.62)sig=displayDigit(applianceTime.w,q-vec2(.91,0.));
   else if(q.x>.11)sig=displayDigit(applianceTime.z,q-vec2(.395,0.));
   else sig=1.-smoothstep(.032,.068,length(vec2(q.x,abs(q.y)-.125)));
   gl_FragColor=vec4(vec3(.029,.031,.034)+min(1.,sig)*(mode==12?vec3(.87,.133,.071):vec3(.14,.55,.98)),1.);return;
  }
  #ifdef HOME46
  if(mode==17){
   gl_FragColor=vec4(mix(vec3(.32,.68,.78),vec3(.54,.55,.53),power),1.);return;
  }
  if(mode==23){
   float glow=pow(max(0.,dot(n,eye)),.54);
   vec3 shell=vec3(.39,.396,.408)+vec3(.22,.233,.25)*climate.x+.095*glow;
   gl_FragColor=vec4(mix(shell,albedo*(.87+.235*glow),power),1.);return;
  }
  #endif
  if(mode==4&&power>.1){
   #ifdef HOME46
    gl_FragColor=vec4(albedo*mix(.72,1.02,power),1.);
   #else
    gl_FragColor=vec4(albedo,1.);
   #endif
   return;
  }
  if(mode==7||mode==14){
   vec2 uv=gl_FragCoord.xy/screenSize;
   vec3 mirror=texture2D(reflection,vec2(1.-uv.x,uv.y)).rgb;
   gl_FragColor=vec4(mode==14?mirror*.115+.039:mirror*vec3(.923,.964,.951)+.025,1.);return;
  }
  vec4 sky=irradiance;
  if(baked.x>0.)sky=vec4(texture2D(dayMap,baked).rgb,texture2D(lampMap,baked).r);
  sky=pow(sky*2.25664,vec4(2.10526));
  #ifdef HOME46
  // Local white points and exposure are in linear irradiance, before albedo.
  vec3 white=room==2?vec3(1.102,.993,.839):room==3?vec3(1.042,1.02,.966):
    room==4?vec3(1.129,.969,.782):vec3(1.065,1.012,.937);
  float veil=room==2?gathered.y:room==1?gathered.x:1.;
  float day=climate.x,late=climate.y*(1.-meteo.x*.84)*(1.-smoothstep(.51,.845,climate.x));
  float windowLight=mix(.046,1.08,day)*(1.-.236*meteo.x-.097*meteo.y+.095*climate.z);
  windowLight*=mix(.724,1.,veil);
  vec3 tintDay=mix(vec3(.647,.79,1.18),vec3(.992,1.,1.02),day);
  tintDay=mix(tintDay,vec3(1.37,.886,.627),late*.875);
  // Ambient light from adjacent rooms.
  float sleepEdge=threshold(vec2(1.45,2.599),1.95)*openings.x;
  float bathEdge=threshold(vec2(.391,4.02),2.72)*openings.y;
  float kitchenEdge=threshold(vec2(1.45,3.575),1.94);
  float spill=0.;
  if(room==0)spill=lights.y*sleepEdge+lights.w*bathEdge+lights.z*kitchenEdge;
  if(room==1)spill=lights.x*sleepEdge;
  if(room==2)spill=lights.x*kitchenEdge;
  if(room==3)spill=lights.x*bathEdge;
  if(room==4)spill=lights.z*threshold(vec2(6.26,4.435),1.1)*(.5+.5*openings.z);
  spill*=.214*(1.-.641*power);
  vec3 light=sky.rgb*windowLight*tintDay+power*sky.w*white;
  light+=white*spill*(.92+.19*n.y);
  // Light through the glazed part and the open doorway, with a warm return
  // on the jamb. The kitchen switch stays independent of the balcony.
  if(room==2){
   float portal=threshold(vec2(6.294,4.19),2.7)*(.25+.75*openings.z+.28*smoothstep(.82,1.,point.y));
   light+=loggiaPower*vec3(.16,.119,.078)*portal;
  }
  if(room==0)light+=tintDay*windowLight*(.082*kitchenEdge+.071*sleepEdge);
  // Keep the glazed loggia below clipping in full daylight.
  if(room==4)light*=vec3(.895,.89,.887)*mix(1.,.817,day);
  if(room==2){
   float glow=power*threshold(vec2(3.92,4.23),2.2)*smoothstep(2.23,2.61,point.y);
   light+=vec3(.322,.132,.029)*glow;
  }
  // The hall and kitchen share a level tiled threshold without a door.
  if(mode==18&&(room==0||room==2)&&point.z>3.18&&point.z<4.02){
   float mixFloor=1.-smoothstep(.009,.405,abs(point.x-1.5));
   vec3 through=(lights.x+lights.z)*vec3(.279,.251,.211)+windowLight*tintDay*.147;
   light=mix(light,through,mixFloor);
  }
  // Moving doors and drawers retain contact at the hinge but receive light
  // from their new orientation when the panel swings out of its recess.
  if(motion>.001&&mode!=8){
   float incidence=max(0.,dot(n,normalize(bulb-point)));
   float bounce=.472+.243*incidence+.063*n.y;
   float opening=room==1||room==2||room==4?.126+.486*smoothstep(2.,6.4,point.x):.056;
   vec3 shifted=(tintDay*opening*windowLight+white*(power*bounce+spill));
   light=mix(light,shifted+.155*light,smoothstep(0.,.77,motion)*.84);
  }
  if(point.y<.078&&n.y>.73){
   float contact=max(doorShadow(doorLines[0]),max(doorShadow(doorLines[1]),doorShadow(doorLines[2])));
   light*=1.-.241*contact*(1.-smoothstep(.0,.078,point.y));
  }
  light=max(light,vec3(.013,.016,.024)+.087*power*white);
  #else
  vec3 white=room==2?vec3(1.09,.98,.806):room==3?vec3(1.07,1.018,.909):vec3(1.015,1.,.992);
  float windowLight=mix(.16,1.,climate.x)*(1.-.33*meteo.x-.15*meteo.y);
  vec3 light=sky.rgb*windowLight+power*sky.w*white;
  // Closed wardrobe doors have a shaded back face. Once it swings into the
  // room, let indirect light follow the panel instead of keeping that shadow.
  if(motion>.001){
   float scatter=.12+.025*n.y+.54*power+.14*power*max(0.,dot(n,normalize(bulb-point)));
   light=mix(light,max(light,white*scatter),smoothstep(.0,.8,motion));
  }
  #endif
  float grain=noise(gl_FragCoord.xy)-.5;
  #ifdef HOME46
  // Use object coordinates so that pores stay on a moving drawer. A single
  // mipmapped lookup supplies the three kinds of fine detail used here.
  vec3 face=abs(facets);
  vec2 flatUV=face.y>.64?surfacePoint.xz:(face.x>face.z?surfacePoint.zy:surfacePoint.xy);
  bool wovenSurface=mode==5||mode==11||mode==25;
  bool plank=mode==2||mode==18;
  bool mineral=mode==19||mode==20;
  vec2 detailUV=wovenSurface?coord*1.83:flatUV*(mode==10?1.87:2.483);
  vec3 detail=texture2D(relief,detailUV).rgb-.5;
  float micro=detail.r;
  float rough=.82;
  #endif
  float edge=pow(clamp(1.-abs(dot(n,eye)),0.,1.),4.);
  vec3 reflected=reflect(-eye,n);
  float gloss=finishColor.w;
  #ifdef HOME46
  float height=0.;
  if(mode==1||plank||mineral||mode==25){
   vec3 tex=texture2D(diffuseMap,coord).rgb;
   albedo*=tex;
   if(plank){
    // Recess narrow grout lines, preserving their width at glancing angles.
    float coat=smoothstep(.45,.755,tex.g);
    height=.00096*coat+.00040*tex.g+.00018*detail.g;
    rough=mode==18?.35:.535;
    gloss*=mix(.12,1.,coat)*(.884+.72*(tex.r-.729)+.31*detail.g);
    albedo*=1.+.072*detail.g;
   }else if(mineral){
    height=(mode==20?.00019:.00057)*(tex.r+.58*micro);
    rough=mode==20?.388:.593;
    albedo*=1.+.063*micro;
    gloss*=.896+.54*(tex.r-.695);
   }
  }
  if(wovenSurface){
   float yarn=detail.b+.35*detail.g;
   height=.00054*yarn;
   albedo*=1.+.163*yarn+.058*micro;
   gloss=.017;
  }else if(mode==21){
   height=micro*.00043;
   albedo*=1.+.073*micro;
   rough=.917;
  }else if(mode==22||mode==9){
   height=micro*.00013;
   rough=.693;
   albedo*=1.+.044*micro+.024*detail.g;
  }else if(mode==10){
   height=.000084*detail.g;
   albedo*=.976+.125*detail.g;
   rough=.422;
  }else if(mode==24){
   rough=.109;
  }else if(mode==0){
   rough=mix(.89,.252,gloss);
  }
  rough=clamp(rough+.096*micro,.1,1.);
  n=bumpNormal(n,height);
  reflected=reflect(-eye,n);
  #else
  if(mode==1 || mode==2){
   vec3 tex=texture2D(diffuseMap,coord).rgb;
   albedo*=tex;
   if(mode==2)gloss*=.56+.95*(tex.r-.42);
  }
  if(mode==5||mode==11)albedo*=.989+.022*grain;
  #endif
  if(mode==11){
   vec3 tint=vec3(.986,.746,.418);
   float stripe=sin(coord.x*21.13274+coord.y*1.6)+.26*cos(coord.y*13.+coord.x*4.);
   albedo=mix(albedo,tint,smoothstep(.36,.397,stripe-abs(coord.y-.51-.092*cos(coord.x*18.))*3.06));
  }
  if(mode==9)albedo*=.98+.017*sin(coord.y*112.+sin(coord.x*5.))+.014*grain;
  #ifndef HOME46
  if(mode==10)albedo*=.974+.022*noise(vec2(0.,floor(point.y*2400.)))+.012*grain;
  #endif
  vec3 col=albedo*pow(max(light,vec3(.008)),vec3(.465));
  col*=room==2?vec3(.956,.966,.985):room==1?vec3(.946,.945,.94):vec3(.964,.965,.957);
  vec3 delta=bulb-point,ray=normalize(delta);
  float spec=max(0.,dot(reflected,ray));
  float dist=length(delta);
  #ifdef HOME46
  // Broad sheen on paint, narrow highlights on the range and glazed tile.
  float litSurface=clamp(.24+sky.w*1.1,.2,1.);
  float width=1.-rough;
  float sparkle=pow(spec,6.+175.*width*width);
  float energy=.211*pow(spec,5.)+(.36+1.53*width*width)*sparkle;
  vec3 shine=white*energy*power*litSurface/(.81+.244*dist*dist);
  if(wovenSurface){
   col+=sqrt(light)*(.021+.082*edge)*(.8+.34*detail.b);
  }
  if(mode==10){
   float band=exp(-abs(reflected.y-.29)*4.7);
   vec3 surround=mix(vec3(.43,.412,.397),vec3(1.,.992,.98),smoothstep(-.35,.67,reflected.y));
   col*=surround*.53+.41;
   shine+=sqrt(light)*(.21*band+.076*pow(abs(reflected.z),6.));
  }
  if(mode==24){
   vec3 wall=mix(vec3(.048,.044,.038),vec3(.137,.151,.158),smoothstep(-.45,.52,reflected.y));
   shine+=wall*sqrt(light)*(.41+.93*edge);
  }
  #else
  vec3 shine=white*(.085*pow(spec,7.)+1.6*pow(spec,100.))*power/(.61+.28*dist*dist);
  #endif
  if(room==1||room==2||room==4){
   #ifdef HOME46
   float t=((room==4?7.54:6.32)-point.x)/max(.001,reflected.x);
   vec2 uv=point.zy+t*reflected.zy-vec2(room==1?1.49:4.45,room==4?1.78:1.532);
   float blur=.024+rough*rough*(.45+.123*min(4.,abs(t)));
   float win=rectangle(uv,vec2(room==4?1.16:.79,.713),blur);
   win*=.41+.59*smoothstep(.018,.022+blur,abs(uv.x));
   shine+=tintDay*win*(.114+.316*width+.524*edge)*step(.02,reflected.x)*windowLight;
   #else
   float t=(6.32-point.x)/max(.001,reflected.x);
   vec2 uv=point.zy+t*reflected.zy-vec2(room==1?1.49:4.45,1.532);
   float blur=.12+.4*(1.-gloss);
   float win=rectangle(uv,vec2(.79,.735),blur);
   win*=.47+.53*smoothstep(.02,blur,abs(uv.x));
   shine+=vec3(.66,.8,1.)*win*(.68+edge*.54)*step(.02,reflected.x)*windowLight;
   #endif
  }
  #ifndef HOME46
  if(mode==10)shine+=vec3(.29,.33,.365)*pow(max(0.,1.-abs(reflected.z-.312)),3.);
  #endif
  if(mode==16){
   vec3 tint=mix(vec3(.384,.445,.515),vec3(.839,.91,.962),climate.x);
   float reflectivity=.009+edge*.123+min(.048,.097*shine.b);
   gl_FragColor=vec4(tint+min(vec3(.17),shine*.187),reflectivity);return;
  }
  if(mode==6){
   gl_FragColor=vec4(vec3(.64,.74,.772)+shine,.09+edge*.24+.085*shine.b);return;
  }
  if(mode==8){
   #ifdef HOME46
   float fold=1.-abs(n.x);
   float band=1.-smoothstep(.017,.021,coord.y);
   band+=smoothstep(.958,.963,coord.y);
   float hem=smoothstep(.988,.993,coord.x)+.31*band;
   float fiber=sin(coord.x*579.)*max(0.,1.-224.*fwidth(coord.x));
   float density=.251+.244*fold+.161*edge+.085*hem+.236*motion+.018*grain+.019*fiber;
   vec3 glow=white*(.641*power+.028)+windowLight*tintDay*.83;
   vec3 woven=pow(glow,vec3(.48))*(.952-.154*fold-.065*motion+.012*grain);
   gl_FragColor=vec4(min(woven,vec3(.993)),clamp(density,.21,.933));return;
   #else
   gl_FragColor=vec4(vec3(.96,.967,.985)*(.942+.052*abs(n.x)),.47+.14*edge+.022*grain);return;
   #endif
  }
  col+=gloss*shine*min(vec3(1.),.3+light);
  col+=.036*gloss*edge;
  #ifdef HOME46
  // Smooth shoulder to preserve folds and painted surfaces near the windows.
  vec3 above=max(col-.688,0.);
  col=min(vec3(.688),col)+.301*(1.-exp(-above*3.323));
  col=(col-.45)*1.029+.448+grain*.0056;
  #else
  vec3 above=max(col-.865,0.);
  col=min(vec3(.865),col)+.144*(1.-exp(-above*6.79));
  col=(col-.45)*1.046+.444+grain*.007;
  if(room==2&&point.y>2.42){
   col+=vec3(.24,.114,.011)*power*exp(-3.3*length(delta));
  }
  #endif
  gl_FragColor=vec4(col,1.);
 }`;

async function inflate(bytes){
 if(typeof DecompressionStream!=='undefined'){
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 }
 const f=await import('./vendor/fflate.module.js');
 return f.gunzipSync(bytes).slice().buffer
}
async function loadFiles(payload){
 const n=new DataView(payload).getUint32(0,true);
 const config=JSON.parse(new TextDecoder().decode(new Uint8Array(payload,4,n)));
 let offset=n+4;
 const maps=new Map(),loader=new T.TextureLoader();
 let buffer;
 try{
  const loaded=await Promise.allSettled(config.files.map(async ([name,length])=>{
   const bytes=new Uint8Array(payload,offset,length);offset+=length;
   if(name==='flat.bin'){buffer=await inflate(bytes);return}
   const url=URL.createObjectURL(new Blob([bytes],{type:'image/webp'}));
   try{
    const key=name.slice(0,-5),texture=await loader.loadAsync(url);
    if(key==='light'||key==='electric'){
     texture.flipY=false;texture.minFilter=T.LinearFilter;texture.generateMipmaps=false
    }else if(['meadow','district','atmosphere'].includes(key)){
     texture.flipY=false;texture.anisotropy=2
    }else{
     texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.anisotropy=4
    }
    maps.set(key,texture)
   }finally{URL.revokeObjectURL(url)}
  }));
  if(loaded.some(v=>v.status!=='fulfilled'))throw Error('texture');
  return {config,buffer,maps}
 }catch(e){maps.forEach(t=>t.dispose());throw e}
}

const defaultBulbs=[[.72,2.52,1.87],[3.92,2.51,1.56],[3.93,2.49,4.26],[.16,2.51,4.68],[6.85,2.23,2.85]];
export function curtainFold(m,v){
 const eased=v*v*(3-2*v),scale=1-(1-m.gather)*eased;
 return {scale,offset:m.pivot[2]*(1-scale)}
}
function transform(obj,m,v){
 if(m.gather){
  const {scale,offset}=curtainFold(m,v);
  obj.material.uniforms.motion.value=v;obj.scale.z=scale;obj.position.z=offset;return
 }
 // A panel in a recessed frame has occluded corner samples even
 // when closed. Keep diffuse illumination across both faces.
 obj.material.uniforms.motion.value=m.panelLight?1:v;
 obj.rotation.set((m.tilt||0)*v,m.turn*v,0);
 obj.position.fromArray(m.pivot).multiplyScalar(-1).applyQuaternion(obj.quaternion);
 obj.position.x+=m.pivot[0]+m.delta[0]*v;
 obj.position.y+=m.pivot[1]+m.delta[1]*v;
 obj.position.z+=m.pivot[2]+m.delta[2]*v
}
function nearDoor(x,z,m,v,r){
 const [a,,b]=m.pivot,dx=m.edge[0]-a,dz=m.edge[2]-b;
 const c=Math.cos(m.turn*v),s=Math.sin(m.turn*v),u=dx*c+dz*s,w=dz*c-dx*s;
 const t=T.MathUtils.clamp(((x-a)*u+(z-b)*w)/(u*u+w*w),0,1);
 return (x-a-u*t)**2+(z-b-w*t)**2<(r+.027)**2
}
export function canWalk(blocks,doors,x,z,r,[left,top,right,bottom]=[-1,0,7.54,5.64]){
  if(x<=left||x>=right||z<=top||z>=bottom)return false;
  for(const b of blocks){
   const dx=x-T.MathUtils.clamp(x,b[0],b[2]),dz=z-T.MathUtils.clamp(z,b[1],b[3]);
   if(dx*dx+dz*dz<r*r)return false
  }
  return !doors.some(m=>nearDoor(x,z,m,m.value,r))
 }
export async function makeNeighbor(payload){
 const {config,buffer,maps}=await loadFiles(payload);
 const {meta,blocks,moves,labels,targets,plan}=config;
 const bulbs=config.lights||defaultBulbs;
 const modern=maps.has('district'),windows=[];
 const lights={value:new T.Vector4(1,1,1,1)},openings={value:new T.Vector3()};
 const gathered={value:new T.Vector2()},doorLines={value:Array.from({length:3},()=>new T.Vector4())};
 const cutPlane={value:new T.Vector4()},mirrors=[];
 const planeX=config.bathFit?.mirrorX??-.91;
 const scene=new T.Scene(),materials=new Map(),parts=[],meshes=[],actions=[];
 const screenSize=new T.Vector2(),refCam=new T.PerspectiveCamera();
 const reflectedFrustum=new T.Frustum(),projectionView=new T.Matrix4();
 const mirrorNormal=new T.Vector3(1,0,0),look=new T.Vector3(),clipPass={value:0};
 const meteo={value:new T.Vector4(.45,0,0,0)},climate={value:new T.Vector4(.8,0,0,0)},weatherTime={value:0},applianceTime={value:new T.Vector4()};
 let storage;
 try{storage=window.localStorage}catch{}
 let weatherAck=null,weatherChanged=false,weatherPollAt=0;
 const feed=makeWeatherFeed({storage,onChange:()=>{weatherChanged=true;weatherAck?.()}});
 const power=bulbs.map(()=>({value:1}));
 const state={light0:true,light1:true,light2:true,light3:true,light4:true};
 const modes={boards:2,horizon:3,led:4,cloth:5,glass:6,mirror:7,voile:8,ash:9,steel:10,plush:11,digits:12,digitsCool:13,windowClear:16,reflectTV:14,city:15,
  locator:17,ceramic:18,mineral:19,quartz:20,paint:21,satin:22,opal:23,tinted:24,crowns:25,runner:25};
 let offset=0,ring;
 function take(Type,n){
  const view=new Type(buffer,offset,n);
  offset=(offset+view.byteLength+3)&~3;
  return view
 }
 for(const [name,n,k,area,part] of meta){
  const g=new T.BufferGeometry();
  const attr=(name,array,count,norm=false)=>g.setAttribute(name,new T.BufferAttribute(array,count,norm));
  attr('position',Float32Array.from(take(Int16Array,3*n),p=>p/2048),3);
  attr('normal',take(Int8Array,3*n),3,true);attr('incident',take(Uint8Array,3*n),3,true);
  attr('electric',take(Uint8Array,n),1,true);attr('surface',take(Uint8Array,4*n),4,true);
  attr('uv',Float32Array.from(take(Int16Array,2*n),u=>u/1024),2);
  attr('lm',take(Uint16Array,2*n),2,true);
  g.setIndex(new T.BufferAttribute(take(n>65535?Uint32Array:Uint16Array,k),1));
  g.computeBoundingSphere();g.computeBoundingBox();
  if(name==='windowClear')windows.push(g.boundingBox);
  const key=name+area+(moves[part]?part:'');
  if(!materials.has(key)){
   const transparent=name==='glass'||name==='voile'||name==='windowClear';
   const uniforms={lights,openings,gathered,doorLines,meteo,climate,weatherTime,applianceTime,motion:{value:0},mode:{value:(!modern&&modes[name]>16)?1:modes[name]??(name?1:0)},dayMap:{value:maps.get('light')},lampMap:{value:maps.get('electric')},
    relief:{value:maps.get('relief')||maps.get('boards')},loggiaPower:power[4],
    diffuseMap:{value:maps.get(name)||maps.get('boards')},room:{value:area},
    power:name==='locator'?power[Number(part.slice(-1))]:power[area],
    reflection:{value:null},screenSize:{value:screenSize},clipPass,cutPlane,
    bulb:{value:new T.Vector3(...bulbs[area])}};
   const mat=new T.ShaderMaterial({defines:modern?{HOME46:1}:{},vertexShader,fragmentShader,uniforms,side:T.DoubleSide,transparent,depthWrite:!transparent});
   mat.forceSinglePass=true;materials.set(key,mat)
  }
  const obj=new T.Mesh(g,materials.get(key));
  obj.renderOrder=name==='voile'?3:(name==='glass'||name==='windowClear')?2:0;
  if(name==='mirror'||name==='reflectTV'){
   const [nx,nz,d]=config.planes?.[area]??[1,0,planeX];
   const target=new T.WebGLRenderTarget(1,1);
   obj.material.uniforms.reflection.value=target.texture;
   mirrors.push({obj,nx,nz,d,target,area});
  }
  if(part==='rings'){ring=obj;obj.visible=false}
  else if(part?.startsWith('action:'))obj.name=part.slice(7);
  else if(part){
   const m=moves[part];obj.name=m.id;
   if(config.planes&&m.edge)m.panelLight=true;
   state[m.id]=m.initial;m.value=+m.initial;
   parts.push({obj,m});transform(obj,m,m.value)
  }
  scene.add(obj);meshes.push(obj);
  if(obj.name)actions.push(obj)
 }
 const exterior=modern?landscape(scene,maps,windows,{meteo,climate,weatherTime}):null;
 const doors=Object.values(moves).filter(m=>m.edge);
 const rails=Object.values(moves).filter(m=>m.rail);
 const byId=Object.fromEntries(Object.values(moves).map(m=>[m.id,m]));
 function syncLight(){
  if(!modern)return;
  lights.value.set(power[0].value,power[1].value,power[2].value,power[3].value);
  gathered.value.set(byId.tulleBedroom.value,byId.tulleKitchen.value);
  openings.value.set(byId.sleep.value,byId.wc.value,byId.balcony.value);
  doors.forEach((m,i)=>{
   const [x,,z]=m.pivot,dx=m.edge[0]-x,dz=m.edge[2]-z;
   const a=m.turn*m.value,c=Math.cos(a),s=Math.sin(a);
   doorLines.value[i].set(x,z,c*dx+s*dz,c*dz-s*dx)
  })
 }
 const ray=new T.Raycaster(),tap=new T.Vector2(),aux=new T.Vector3();
 const normalMap=document.getElementById('map');
 const custom=normalMap.cloneNode(false);
 custom.setAttribute('viewBox',config.viewBox||'-1.23 -.28 9.02 6.24');
 const marker=normalMap.querySelector('#here').cloneNode(true);
 function svg(tag,attr,parent=custom){
  const node=document.createElementNS(custom.namespaceURI,tag);
  for(const [k,v] of Object.entries(attr))node.setAttribute(k,v);
  parent.appendChild(node);return node
 }
 svg('path',{d:config.outline});svg('path',{stroke:'#c3e3ed',d:config.windows});
 for(const [name,,x,y,width,height] of plan){
  const el=svg('g',{'data-room':name,tabindex:0,role:'button','aria-label':name});
  svg('rect',{x,y,width,height},el);
  const a=x+width/2,b=y+height/2;
  svg('text',{x:a,y:b+.071,transform:width<1.6?'rotate(-90 '+a+' '+b+')':''},el).textContent=name
 }
 custom.appendChild(marker);
 function at(x,z){
  if(config.bounds){
   for(const [name,,a,b,w,h] of plan)if(x>=a&&x<a+w&&z>=b&&z<b+h)return name;
   return plan[0][0]
  }
  return plan[x>6.28?4:x>1.45?(z<3.13?1:2):z>4.02?3:0][0]}
 const free=(x,z,r)=>canWalk(blocks,doors,x,z,r,config.bounds);
 function jump(name){
  const [,dest]=plan.find(v=>v[0]===name);
  let [x,z,yaw,pitch]=dest;
  for(let r=0;r<=.52;r+=.08){
   for(let j=0;j<12;j++){
    const a=x+r*Math.cos(j*.524),b=z+r*Math.sin(j*.524);
    if(at(a,b)===name&&free(a,b,.173))return {neighbor:true,x:a,y:1.55,z:b,yaw,pitch}
   }
  }
  return null
 }

 function pick(camera,sx,sy){
  ray.setFromCamera(tap.set(sx,sy),camera);ray.far=2.18;
  // Match a movable mesh first. Only trace the full apartment for an occlusion check.
  let id='',limit=Infinity;
  let hit=ray.intersectObjects(actions,false)[0];
  if(hit){id=hit.object.name;limit=hit.distance}
  for(const t of targets){
   aux.fromArray(t.p);
   let dist=aux.distanceTo(camera.position);
   if(dist>t.range||dist>limit)continue;
   if(ray.ray.distanceToPoint(aux)<t.r){limit=dist;id=t.id}
  }
  if(modern){
   // A bare pane also closes the curtain. Keep the handle and the route
   // through the open balcony door usable from both sides.
   ray.far=2.68;
   const o=ray.ray.origin,d=ray.ray.direction;
   for(const m of rails){
    const {x,z0,z1,bottom,top}=m.rail;
    if(o.x>=x||d.x<=.001)continue;
    const t=(x-o.x)/d.x,z=o.z+t*d.z,y=o.y+t*d.y;
    if(t>ray.far||t>=limit||z<z0||z>z1||y<bottom||y>top)continue;
    if(m.id==='tulleKitchen'&&state[m.id]&&(id==='balcony'||(z>=3.65&&z<=4.55)))continue;
    if(id.startsWith('light'))continue;
    id=m.id;limit=t
   }
  }
  const closets=!config.bounds&&(state.closet||state.pax);
  if(!id&&!closets)return null;
  if(closets)ray.far=2.728;
  const first=ray.intersectObjects(meshes,false).find(h=>h.object.visible);
  if(first&&first.distance<limit-.035&&first.object.name!==id)id='';
  if(!id&&first&&closets){
   const {x,z}=first.point;
   if(state.closet&&x>1.49&&x<2.15&&z<2.035)id='closet';
   if(state.pax&&x<1.41&&z<.652)id='pax'
  }
  if(!id)return null;
  const verb=id.startsWith('tulle')?(state[id]?'Задвинуть ':'Раздвинуть '):id==='out'?'':id==='drape'?(state[id]?'Вернуть ':'Сдвинуть '):id.startsWith('light')||id==='hob'?(state[id]?'Выключить ':'Включить '):
    id.endsWith('Drawers')||id==='cutlery'?(state[id]?'Задвинуть ':'Выдвинуть '):(state[id]?'Закрыть ':'Открыть ');
  return {id,label:verb+labels[id]}
 }
 function act(id,player){
  const next=!state[id];
  if(modern){
   if(id==='tulleKitchen'&&!next&&(state.balcony||byId.balcony.value>.001))return 'Сначала закройте балконную дверь.';
   if(id==='balcony'&&next&&(!state.tulleKitchen||byId.tulleKitchen.value<.97))return 'Сначала раздвиньте тюль.'
  }
  for(const m of doors)if(m.id===id)for(let j=1;j<=18;j++){
   if(nearDoor(player.x,player.z,m,m.value+(+next-m.value)*j/18,.173))return 'Отойдите немного от двери.'
  }
  if(id==='closet'&&!next)state.bDrawers=false;
  state[id]=next;
  if(!modern&&id.startsWith('light'))power[+id.slice(-1)].value=+next;
  if(id==='hob')ring.visible=next;
 }
 function tick(dt,player){
  const now=Date.now();
  if(now>=weatherPollAt){weatherPollAt=now+1000;feed.poll()}
  let changed=false;
  for(const m of Object.values(moves)){
   const target=+state[m.id];
   if(target===m.value)continue;
   const val=m.value+T.MathUtils.clamp(target-m.value,-dt*2,dt*2);
   if(m.edge&&nearDoor(player.x,player.z,m,val,.173)){state[m.id]=!state[m.id];continue}
   m.value=val;changed=true
  }
  if(changed)for(let {obj,m} of parts)transform(obj,m,m.value);
  if(modern)power.forEach((p,i)=>{
   const goal=+state['light'+i];
   if(goal===p.value)return;
   p.value+=T.MathUtils.clamp(goal-p.value,-dt*5.8,dt*7.1);
   changed=true
  });
  const redraw=changed||weatherChanged;weatherChanged=false;return redraw
 }
 function render(renderer,camera,t,actual,reduced){
  const lookWeather=weatherLook(feed.state().sample,actual);
  meteo.value.set(lookWeather.cloud,lookWeather.mist,lookWeather.rain,lookWeather.snow);
  climate.value.set(actual.daylight,actual.twilight,lookWeather.cover,lookWeather.wind);
  weatherTime.value=reduced?0:t%10000;
  const mins=Math.floor(Math.round(actual.hands[0]*21600/Math.PI)/60);
  const h=Math.floor(mins/60)%24,m=mins%60;
  applianceTime.value.set(Math.floor(h/10),h%10,Math.floor(m/10),m%10);
  renderer.setClearColor(0x293342);camera.updateMatrixWorld();
  reflectedFrustum.setFromProjectionMatrix(projectionView.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  syncLight();
  exterior?.update(reflectedFrustum,actual);
  for(const {obj:mirror,nx,nz,d,target:mirrorTarget,area} of mirrors){
   // Skip reflections behind opaque partitions. Hall and bath mirrors
   // remain visible from adjoining rooms through their open doors.
   if(config.planes){
    const {x,z}=camera.position;
    if(area===1&&z<3.29)continue;
    if(area===3&&(x>3.1||(z>1.91&&!moves.wc.value)))continue;
    if(area===0&&(z<1.91&&!moves.wc.value||z>3.29&&!moves.sleep.value||x>3.09&&!moves.kitchen.value))continue;
   }
   mirrorNormal.set(nx,0,nz);
   const distance=camera.position.dot(mirrorNormal)-d;
   if(distance<.01||!reflectedFrustum.intersectsObject(mirror))continue;
   if(config.planes ? distance>5.9 : camera.position.z<=3.45||camera.position.x>=1.41)continue;
   cutPlane.value.set(nx,0,nz,d);
   renderer.getDrawingBufferSize(screenSize);
   const ratio=Math.min(1,(config.planes&&area===1?384:768)/Math.max(screenSize.x,screenSize.y));
   mirrorTarget.setSize(Math.ceil(screenSize.x*ratio),Math.ceil(screenSize.y*ratio));
   refCam.copy(camera);refCam.position.addScaledVector(mirrorNormal,-2*distance);
   refCam.up.set(0,1,0).applyQuaternion(camera.quaternion).reflect(mirrorNormal);
   camera.getWorldDirection(look).reflect(mirrorNormal);refCam.lookAt(look.add(refCam.position));
   clipPass.value=1;mirror.visible=false;renderer.setRenderTarget(mirrorTarget);
   try{renderer.render(scene,refCam)}
   finally{renderer.setRenderTarget(null);mirror.visible=true;clipPass.value=0}
  }
  renderer.render(scene,camera)
 }
 function dispose(){
  weatherAck=null;feed.dispose();exterior?.dispose();
  custom.replaceWith(normalMap);
  meshes.forEach(o=>o.geometry.dispose());
  materials.forEach(m=>m.dispose());maps.forEach(t=>t.dispose());mirrors.forEach(m=>m.target.dispose());
  scene.clear()
 }
 return {entry:{neighbor:true,...config.entry},render,tick,pick,act,at,jump,free,dispose,
  weather(){return feed.state()},
  startWeather(update){weatherAck=update;feed.start()},
  precipitating(p){const a=at(p.x,p.z);return (a==='Спальня'||a==='Кухня'||a==='Лоджия')&&meteo.value.z+meteo.value.w>.008},
  installMap(visit){
  normalMap.replaceWith(custom);
  for(const g of custom.querySelectorAll('[data-room]')){
   g.onclick=()=>visit(g.dataset.room);
   g.onkeydown=e=>{if(e.key==='Enter'||e.code==='Space'){e.preventDefault();visit(g.dataset.room)}}
  }
 }}
}
