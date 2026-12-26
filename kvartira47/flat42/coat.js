import * as T from '../vendor/three.js';

// Bind space is in centimetres. The rig uses two influences per vertex,
// including the roots and tips of the guard hairs, in a single draw.
export const V=(...a)=>new T.Vector3(...a), PI=Math.PI, TAU=2*PI;
export const sat=x=>Math.min(1,Math.max(0,x)), ease=x=>sat(x)**2*(3-2*sat(x));
export const blend=(a,b,t)=>a+(b-a)*t;
export const rgb=c=>[c>>16&255,c>>8&255,c&255];
export const dye=(a,b,t)=>a.map((c,i)=>blend(c,b[i],sat(t)));
export const shade=(a,t)=>a.map(c=>c*t);
export const signed=(v,k)=>Math.sign(v)*Math.pow(Math.abs(v),k);
export const bone=(a,b=a,t=0)=>[a,b,t];

// A cubic loft through measured cross-sections, including the two end caps.
export function profile(rows){
 return v=>{
  const k=sat(v)*(rows.length-1),j=Math.min(rows.length-2,Math.floor(k)),f=k-j;
  const a=rows[Math.max(0,j-1)],b=rows[j],c=rows[j+1],d=rows[Math.min(rows.length-1,j+2)];
  return b.map((n,i)=>n+.5*f*(c[i]-a[i]+f*(2*a[i]-5*n+4*c[i]-d[i]+f*(3*(n-c[i])+d[i]-a[i]))));
 };
}

const vertexShader=`
attribute vec3 pigment,rig;
attribute float finish;
uniform mat4 bones[28];
varying vec3 P,N,tint,rest;
varying float kind;
void main(){
 mat4 a=bones[int(rig.x+.1)],b=bones[int(rig.y+.1)];
 vec4 p=mix(a*vec4(position,1.),b*vec4(position,1.),rig.z);
 vec4 world=modelMatrix*p;
 P=world.xyz;
 rest=position;
 N=normalize(mat3(modelMatrix)*mix(mat3(a)*normal,mat3(b)*normal,rig.z));
 tint=pigment;
 kind=finish;
 gl_Position=projectionMatrix*viewMatrix*world;
}`;
const fragmentShader=`
varying vec3 P,N,tint,rest;
varying float kind;
uniform vec4 cut;
uniform vec3 ambient,key,bulb;
uniform float floorY;
float noise3(vec3 p){
 p=fract(p*.1031);
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
void main(){
 if(dot(cut,vec4(P,1.))<0.)discard;
 vec3 n=normalize(N),eye=normalize(cameraPosition-P),l=normalize(bulb-P);
 float facing=clamp(dot(n,eye),0.,1.);
 float scatter=clamp(.34+.66*dot(n,l),0.,1.);
 float h=clamp(dot(n,normalize(eye+l)),0.,1.);
 float rim=pow(1.-facing,3.);
 float occlusion=.64+.36*smoothstep(.0,.056,P.y-floorY);
 float grain=noise3(floor(rest*vec3(30.,31.,30.)))-.5;
 float visibility=1.-smoothstep(.018,.21,length(fwidth(rest)));
 vec3 light=ambient*(.935+.125*n.y)+key*scatter;
 vec3 color=tint*light;
 if(kind<.5){
  color+=key*(.026+.089*rim)*pow(h,9.);
  color+=ambient*vec3(1.,.93,.81)*(.109*rim);
  vec3 fibreAxis=vec3(rest.xy*vec2(.155,.17),-1.);
  float band=noise3(vec3(floor((rest.xy+rest.z*.26*fibreAxis.xy)*10.9),1.))-.5;
  color*=1.+(.109*grain+.168*band)*visibility;
 }else if(kind<2.5){
  // Wet nose and cornea have different specular lobes.
  bool eyeGlass=kind>1.5;
  float wet=eyeGlass?1.:.64;
  float gloss=pow(h,eyeGlass?157.:58.);
  vec3 refl=reflect(-eye,n);
  color+=wet*(ambient+key)*((.028+.11*rim)*smoothstep(.05,.7,refl.y)+gloss*.51);
  if(!eyeGlass)color*=1.+grain*visibility*.55;
 }else if(kind<3.5){
  color=tint*min(vec3(1.),ambient+key+.22);
 }
 color*=occlusion*.905;
 color=mix(color,vec3(.795)+.21*(1.-exp(-(color-.795)*4.76)),step(vec3(.795),color));
 gl_FragColor=vec4(color,1.);
}`;

export function sculpt(){
 let seed=247819;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 // Grow typed buffers directly. Avoid the transient boxed arrays on iOS.
 let size=0,capacity=1<<18;
 let pos=new Float32Array(capacity*3),norm=new Float32Array(capacity*3),skin=new Float32Array(capacity*3),
  colors=new Uint8Array(capacity*3),fx=new Float32Array(capacity);
 const faces=[],fibres=[[],[],[]];
 function grow(array){
  const out=new array.constructor(array.length*2);
  out.set(array);return out;
 }
 const delta=.00035;
 function store(p,n,c,joint,k,scale=1){
  if(size===capacity){
   capacity*=2;pos=grow(pos);norm=grow(norm);skin=grow(skin);colors=grow(colors);fx=grow(fx);
  }
  const i=size++,offset=i*3;
  p.toArray(pos,offset);n.toArray(norm,offset);
  for(let j=0;j<3;j++){
   colors[offset+j]=Math.max(0,Math.min(255,Math.round(c[j]*scale)));
   skin[offset+j]=joint[j];
  }
  fx[i]=k;
  return i;
 }
 // Surface samples return position, colour and a two-bone skin binding.
 // Optional groom returns the direction of growth, length and density.
 function patch(w,h,sample,{flip=false,groom,kind=0,wrap=true}={}){
  const start=size,points=[],stride=w+1;
  for(let v=0;v<=h;v++)for(let u=0;u<=w;u++){
   points.push(sample(u/w,v/h));
  }
  const nearby=(u,v)=>points[Math.max(0,Math.min(h,v))*stride+(wrap?(u+w)%w:Math.min(w,Math.max(u,0)))].p;
  for(let v=0;v<=h;v++)for(let u=0;u<=w;u++){
   const t=points[v*stride+u];
   let row=v;
   const across=r=>nearby(u+1,r).clone().sub(nearby(u-1,r));
   let du=across(row);
   if(du.lengthSq()<delta*delta)du=across(v<h/2?v+1:v-1);
   const dv=nearby(u,v+1).clone().sub(nearby(u,v-1));
   const n=du.cross(dv).normalize();
   if(n.lengthSq()<.1)n.set(0,1,0);
   if(flip)n.negate();
   t.n=n;
   store(t.p,n,t.c,t.j,kind,groom?.972+.055*random():1);
  }
  for(let i=0;i<w;i++)for(let j=0;j<h;j++){
   const a=j*stride+i;
   for(const [ai,bi,ci] of [[a,a+1,a+stride],[a+1,a+stride+1,a+stride]]){
    faces.push(start+ai,start+bi,start+ci);
    if(!groom)continue;
    const A=points[ai],B=points[bi],C=points[ci];
    const area=B.p.clone().sub(A.p).cross(C.p.clone().sub(A.p)).length()*.5;
    const count=Math.floor(random()+area*groom.density);
    for(let f=0;f<count;f++){
     const r=Math.sqrt(random()),s=r*random(),t=r-s;
     const mix=(k)=>A[k].clone().multiplyScalar(1-r).addScaledVector(B[k],s).addScaledVector(C[k],t);
     const p=mix('p'),n=mix('n').normalize();
     const flow=groom.flow(p,n);
     if(!flow||flow.lengthSq()<1e-8)continue;
     const len=flow.length()*(.56+.71*random());
     const d=flow.normalize();
     d.addScaledVector(n,-d.dot(n)).add(V(random()-.5,random()-.5,random()-.5).multiplyScalar(.29));
     d.normalize();
     const side=n.clone().cross(d).normalize();
     const width=(.024+.036*random())*Math.min(1,len*2.55);
     const tip=p.clone().addScaledVector(n,len*(.12+.38*random())).addScaledVector(d,len*.91);
     const c=A.c.map((x,k)=>x*(1-r)+B.c[k]*s+C.c[k]*t);
     const bind=A.j;
     const joint=B.j[0]===bind[0]&&C.j[0]===bind[0]&&B.j[1]===bind[1]&&C.j[1]===bind[1]
      ?bone(bind[0],bind[1],bind[2]*(1-r)+B.j[2]*s+C.j[2]*t):bind;
     const gain=.762+.41*random(),id=size;
     p.addScaledVector(n,-Math.min(.017,len*.06));
     store(p.clone().addScaledVector(side,width),n,c,joint,0,gain);
     store(p.addScaledVector(side,-width),n,c,joint,0,gain);
     store(tip,n.clone().addScaledVector(d,.12),c,joint,0,gain+.12);
     fibres[Math.floor(random()*3)].push(id,id+1,id+2);
    }
   }
  }
 }
 function oval(j,center,rad,c,k=0,power=1,w=20,h=12,other={}){
  patch(w,h,(u,v)=>{
   const a=TAU*u,b=PI*(v-.5),cos=signed(Math.cos(b),power);
   const p=V(signed(Math.sin(a),power)*cos*rad[0],signed(Math.sin(b),power)*rad[1],signed(Math.cos(a),power)*cos*rad[2]);
   const color=typeof c==='function'?c(p,u,v):c;
   return {p:p.add(center),c:color,j};
  },{kind:k,...other});
 }
 function line(j,points,r,c,k=4,steps=14,width=6){
  const curve=new T.CatmullRomCurve3(points),frames=curve.computeFrenetFrames(steps,false);
  patch(width,steps,(u,v)=>{
   const a=TAU*u,i=Math.round(v*steps),rad=typeof r==='function'?r(v):r;
   return {p:curve.getPointAt(v).addScaledVector(frames.normals[i],rad*Math.cos(a)).addScaledVector(frames.binormals[i],rad*Math.sin(a)),c,j};
  },{kind:k});
 }
 function build(){
  const meshData=new T.BufferGeometry();
  for(const [name,data,width] of [['position',pos,3],['normal',norm,3],['rig',skin,3],['finish',fx,1],['pigment',colors,3]])
   meshData.setAttribute(name,new T.BufferAttribute(data.subarray(0,size*width),width,name==='pigment'));
  const cuts=[faces.length];
  for(const section of fibres)cuts.push(cuts[cuts.length-1]+section.length);
  const index=new Uint32Array(cuts[3]);index.set(faces);
  for(let i=0;i<3;i++)index.set(fibres[i],cuts[i]);
  meshData.setIndex(new T.BufferAttribute(index,1));
  meshData.boundingSphere=new T.Sphere(V(0,18,4),39);
  const bones=Array.from({length:28},()=>new T.Matrix4());
  const uniforms={bones:{value:bones},ambient:{value:V(.64,.6,.58)},key:{value:V(.54,.52,.48)},
   cut:{value:new T.Vector4(0,0,0,1)},bulb:{value:V(1,2,1)},floorY:{value:0}};
  const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,side:T.DoubleSide});
  const mesh=new T.Mesh(meshData,material);
  mesh.scale.setScalar(.01);mesh.name='Корги';
  const limits=cuts;
  function detail(distance,low){
   const level=distance>4.9?0:distance>3.1||low?1:distance>2.45?2:3;
   meshData.setDrawRange(0,limits[level]);
  }
  return {mesh,bones,uniforms,detail};
 }
 return {patch,oval,line,build,random};
}
