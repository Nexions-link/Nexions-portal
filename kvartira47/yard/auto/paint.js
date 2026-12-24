import * as T from '../../vendor/three.js';
import {builder} from '../mesh.js';
import {instrumentAtlas} from './scales.js';

// The car moves as one rigid frame. Bake fixed parts together per material,
// leaving just the hinges, column, six instruments and moving controls separate.
const vs=`
 attribute vec3 tint;
 varying vec3 N,P,C,local;
 varying vec2 st;
 void main(){
  local=position;st=uv;C=tint;
  P=(modelMatrix*vec4(position,1.)).xyz;
  N=normalize(mat3(modelMatrix)*normal);
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`;
const fs=`
 uniform float day,lamp,interior,motor,blinkL,blinkR,hot,seated,winter,wiped,clean;
 uniform int kind;
 uniform vec3 centre;
 uniform sampler2D atlas,mirrorImage;
 varying vec3 N,P,C,local;
 varying vec2 st;
 float hash(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
 }
 float bladePass(float x){
  vec2 q=vec2(x-local.x,(local.y-.924)/.679);
  float r=length(q);
  float arc=atan(q.y,q.x)-asin(clamp(.067/max(r,.001),0.,1.));
  return smoothstep(.07,.10,r)*(1.-smoothstep(.46,.474,r))*
    smoothstep(-.025,0.,arc)*(1.-smoothstep(1.617*wiped,1.617*wiped+.027,arc));
 }
 void main(){
  vec3 n=normalize(N),v=normalize(cameraPosition-P);
  if(dot(n,v)<0.)n=-n;
  vec3 r=reflect(-v,n);
  float edge=pow(1.-max(0.,dot(n,v)),3.);
  float up=clamp(.5+.5*n.y,0.,1.);
  float spec=pow(max(0.,dot(normalize(vec3(-.6,.7,.34)),r)),28.);
  float sun=max(0.,dot(n,normalize(vec3(-.78,.94,.41))));
  vec3 env=mix(vec3(.193,.21,.23),vec3(.79,.861,.93),smoothstep(-.08,.15,r.y));
  env*=.65+.35*smoothstep(-.41,.02,r.y);
  vec3 sky=mix(vec3(.28,.34,.445),vec3(.97,.96,.94),day);
  vec3 base=C;
  float a=1.;
  if(kind==3||kind==4)base*=texture2D(atlas,st).rgb;
  if(kind==5){
   float t=local.y*280.+sin(local.x*48.+local.y*17.)*1.12;
   base*=.93+.083*sin(4.5*t)+.071*sin(t*.3+local.x*6.)+.09*hash(floor(vec2(local.x*45.,local.y*950.)));
  }
  if(kind==0||kind==6){
   float fleck=hash(floor(vec2(local.x+.73*local.z,local.y+local.z*.49)*740.));
   base*=.87+.24*fleck;
  }
  float ao=.65+.35*smoothstep(.28,.9,P.y);
  vec3 col=base*sky*(.56+up*.35+.53*sun*day)*ao;
  if(kind==0||kind==5||kind==6||kind==3||kind==4||kind==10){
   vec3 fill=vec3(.96,.64,.34)*interior*(.65+.35*up);
   vec3 light=mix(vec3(.385,.41,.47),vec3(.99,.961,.917),day);
   light*=.675+.415*up+.16*sun*day;
   col=base*(light+fill)*ao;
   if(kind==0||kind==6)col+=sky*(edge*.092+spec*.054+up*up*.041);
   if(kind==5)col+=sky*(edge*.13+spec*.096);
   if(kind==4||kind==10)col=base*(vec3(.53+day*.5)+lamp*vec3(.71,.65,.31)+interior*.25);
   if(kind==4)col+=env*sky*(.045+.085*edge);
  }
  if(kind==1)col=mix(col,env*sky,.11+.33*edge)+sky*(spec*.59+.038*up);
  if(kind==2)col=sky*(mix(C,env,.82)+.4*spec+.08*edge);
  if(kind==7||kind==8){
   float inside=1.-smoothstep(1.07,1.82,length(cameraPosition.xz-centre.xz));
   a=mix(.34,.049,inside)+edge*.31;
   col=env*sky+vec3(0.,.025,.036)+spec*.4;
   if(kind==8){
    // A little condensation around the cold edges. The demister clears it.
    float d=min(min(st.x,1.-st.x),min(st.y,1.-st.y));
    float mist=(1.-smoothstep(.0,.11,d+.021*sin(st.x*62.)))*(.33-hot*.29);
    if(winter>.5){
     float swept=max(bladePass(-.216),bladePass(.427))*clean;
     float frost=.064+.62*smoothstep(.912,.999,hash(floor(local.xy*224.)));
     mist+=frost*(1.-swept)*(1.-hot*.72);
    }
    a+=mist;col=mix(col,vec3(.69,.73,.77),mist);
   }
  }
  if(kind==9){col=C;a=(1.-smoothstep(.48,1.,length(2.*st-1.)))*.64;}
  if(kind==11)col=mix(sky*env,texture2D(mirrorImage,vec2(1.-st.x,st.y)).rgb,seated);
  if(kind==13)col=C*(.13+.18*day+1.1*blinkL);
  if(kind==14)col=C*(.13+.18*day+1.1*blinkR);
  if(kind==15)col=C*(.27+.4*day+1.28*lamp);
  if(kind==16)col=C*(.09+.17*day+1.46*motor);
  if(kind==17)col=C*(.09+.17*day+1.45*interior);
  gl_FragColor=vec4(col,a);
 }`;
const modes={plain:0,paint:1,chrome:2,label:3,face:4,wood:5,trim:6,glass:7,screen:8,shade:9,needle:10,mirror:11,left:13,right:14,bulb:15,ignition:16,dome:17};
export function coachwork(root,mirror){
 const atlas=instrumentAtlas(),uniforms={atlas:{value:atlas},mirrorImage:{value:mirror},centre:{value:root.position}};
 for(const k of ['day','lamp','interior','motor','blinkL','blinkR','hot','seated','winter','wiped','clean'])uniforms[k]={value:0};
 const materials=new Map();
 function material(name){
  if(!materials.has(name)){
   const kind=modes[name]??0,transparent=kind===7||kind===8||kind===9;
   materials.set(name,new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms:{...uniforms,kind:{value:kind}},
    transparent,depthWrite:!transparent,side:T.DoubleSide,forceSinglePass:true}));
  }
  return materials.get(name);
 }
 function part(parent,x=0,y=0,z=0){
  const group=new T.Group();group.position.set(x,y,z);parent.add(group);
  const b=builder(group,material);
  // Shapes on the vertical dashboard use metres in XY. Its front faces +Z.
  b.disk=(x,y,z,r,d,c,m='plain',n=32)=>b.tube([x,y,z-d/2],[x,y,z+d/2],r,c,r,n,m);
  b.ring=(x,y,z,r,w,c,m='plain',n=36)=>{
   const pts=[];
   for(let i=0;i<=n;i++){
    const angle=i*Math.PI*2/n;pts.push([x+r*Math.cos(angle),y+r*Math.sin(angle),z]);
   }
   b.line(pts,w,c,8,m);
  };
  b.finish=()=>{b.flush();return group};
  return b;
 }
 function dispose(){
  root.traverse(o=>o.geometry?.dispose());
  for(const m of materials.values())m.dispose();
  atlas.dispose();root.removeFromParent();
 }
 return {part,uniforms,dispose};
}
