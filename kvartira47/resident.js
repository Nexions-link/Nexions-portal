import * as T from './vendor/three.js';

const PI=Math.PI, {sin,cos,sqrt,pow,exp,abs,max,min}=Math;
const clamp=(v,l=0,h=1)=>max(l,min(h,v));
const smooth=(a,b,t)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
const bell=(v,w)=>exp(-v*v/(w*w));
function profile(rows,y){
 let i=0;
 while(i+2<rows.length&&y>rows[i+1][0])++i;
 const a=rows[max(i-1,0)],b=rows[i],c=rows[i+1],d=rows[min(rows.length-1,i+2)];
 const u=clamp((y-b[0])/(c[0]-b[0])), u2=u*u, h=c[0]-b[0];
 return b.map((val,k)=>{
  const m0=h*(c[k]-a[k])/(c[0]-a[0]),m1=h*(d[k]-b[k])/(d[0]-b[0]);
  return val+(c[k]-val)*u2*(3-2*u)+u*(1-u)*((1-u)*m0-u*m1);
 })
}
function surface(node,mat,nu,nv,fn,name){
 const pos=[],uv=[],faces=[],occlusion=[];
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
  const [x,y,z,tx,ty,shade=1]=fn(i/nu,j/nv);
  pos.push(x,209-y,z);uv.push(tx/1024,1-ty/1536);occlusion.push(shade);
  if(i<nu&&j<nv){
   const f=j*(nu+1)+i,g=f+nu+1;
   faces.push(f,g,f+1,f+1,g,g+1)
  }
 }
 const geo=new T.BufferGeometry();
 for(const [key,val,count] of [['position',pos,3],['uv',uv,2],['ao',occlusion,1]])geo.setAttribute(key,new T.Float32BufferAttribute(val,count));
 geo.setIndex(faces);geo.computeVertexNormals();
 const mesh=new T.Mesh(geo,mat);mesh.name=name;node.add(mesh);
 return mesh;
}
function makeMaterial(tex,lights){
 return new T.ShaderMaterial({
  uniforms:{albedo:{value:tex},...lights},
  side:T.DoubleSide,
  vertexShader:`
  varying vec2 coord;
  varying vec3 n, p, local;
  attribute float ao;
  varying float occ;
  void main(){
   local=position;coord=uv;occ=ao;p=(modelMatrix*vec4(position,1.)).xyz;
   n=normalize(mat3(modelMatrix)*normal);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,
  fragmentShader:`
  uniform sampler2D albedo;
  uniform vec4 cut;
  uniform vec3 lightDir,ambient,back;
  varying vec3 n,p,local;
  varying vec2 coord;
  varying float occ;
  void main(){
   if(dot(vec4(p,1.),cut)<0.)discard;
   vec3 col=texture2D(albedo,coord).rgb;
   if(local.y>-8.&&abs(local.x)>80.&&local.z<114.&&coord.y>.857) {
    float a=atan(abs(local.x),local.z*.82);
    float h=209.-local.y;
    float lengthMask=(1.-smoothstep(191.,218.+3.*sin(a*20.),h))*smoothstep(.88,1.28,a);
    float fade=smoothstep(.58,1.42,a)*(1.-smoothstep(157.,211.,h));
    float side=sign(local.x);
    vec2 samplePt=vec2(510.+side*(47.-(a-1.0)*50.+.117*(h-70.)),73.+22.*sin(h*.048+2.6*a));
    vec3 grain=texture2D(albedo,vec2(samplePt.x/1024.,1.-samplePt.y/1536.)).rgb;
    float tone=.58+.6*smoothstep(80.,203.,h);
    vec3 tint=mix(vec3(.246,.219,.19),vec3(.445,.377,.315),smoothstep(89.,220.,h));
    vec3 strands=mix(tint,grain*tone,.38);
    col=mix(col,strands,lengthMask*mix(.44,.9,fade));
   }
   vec3 V=normalize(cameraPosition-p);
   vec3 N=normalize(n);
   if(dot(N,V)<0.)N=-N;
   float fres=pow(max(0.,1.-dot(N,V)),2.35);
   float key=clamp(.555*dot(lightDir,N)+.42,0.,1.);
   float spec=pow(max(dot(normalize(V+lightDir),N),0.),26.);
   float fill=.94+.085*N.y;
   float hair=1.-smoothstep(.15,.37,col.r+col.g*.18);
   vec3 color=col*ambient*(fill*(.815+.335*key))*occ;
   color+=back*fres*(.055+.135*max(dot(N,normalize(vec3(.44,.9,-.08))),0.))*(.92+.19*hair);
   color+=ambient*spec*(.026+.025*hair);
   color*=.94+.06*smoothstep(.6,1.56,p.y);
   gl_FragColor=vec4(clamp(color,0.,1.),1.);
  }`
 })
}
function buildHead(head,mat){
 // Sections follow the chin, the arch of the cheek, the temples and the cranium.
 // y, half breadth, front plane, side plane, back, front curvature, lateral offset.
 const skull=[
 [27,.3,-6,-7,-8,1,-1],[32,33,40,-9,-55,1,-1],[43,61,79,-10,-92,1,-1],
 [60,84,108,-9,-119,.91,-1],[84,106,129,-8,-136,.84,-1],[114,115,137,-10,-146,.83,-1],
 [136,115,137,-10,-150,.79,-1],[160,113,139,-8,-152,.78,0],[181,111,143,-7,-153,.76,0],
 [198,109,139,-5,-152,.76,0],[213,106,136,-3,-149,.78,0],[232,104,141,1,-140,.8,0],
 [252,102,142,6,-129,.82,0],[270,98,141,12,-114,.87,0],[291,94,144,18,-87,.86,0],
 [310,90,144,26,-64,.9,0],[330,84,140,38,-27,.95,0],[350,72,142,60,8,.95,0],
 [370,54,141,84,42,.95,-1],[382,35,135,102,76,1,-1],[389,16,126,108,95,1,-1],[391,.1,114,114,113,1,-1]
 ];
 const nose=[[177,0,20],[193,6,16],[214,16,15],[234,26,15],[246,33,15],[254,37,16],[262,30,15],[270,17,13],[275,8,7],[281,0,5]];
 const facePoint=(u,v)=>{
  const y=27+v*364, [,w,front,side,back,c,dx]=profile(skull,y);
  const a=2*PI*(u-.5),s=sin(a),f=cos(a),x=w*s+dx,lat=abs(x+3);
  let z=side+(f>=0?(front-side)*pow(f,c):(side-back)*f);
  if(f>0){
   const [,nz,nw]=profile(nose,y);
   let relief=nz*bell(x+3,nw)+12*bell(lat-18,9)*bell(y-263,10);
   relief+=6*bell(lat-56,26)*bell(y-244,24);
   relief-=13*bell(lat-46,23)*bell(y-209,18);
   relief+=5.2*bell(lat-47,21)*bell(y-188,11);
   relief+=4.4*bell(lat-46,12)*bell(y-211,9);
   relief+=3.2*bell(lat-6,4)*bell(y-285,11);
   relief+=bell(lat,30)*(5.7*bell(y-305,6)+7.1*bell(y-318,7)-3.4*bell(y-332,6));
   relief-=3*bell(lat-34,8)*bell(y-312,12);
   relief+=3.2*bell(lat,24)*bell(y-355,13);
   z+=relief*smooth(.0,.44,f);
  }
  const temple=smooth(190,229+14*abs(f),y)*(1-smooth(279,339,y)),shade=1-.14*(1-smooth(-.04,.55,f))-.055*bell(y-381,12);
  let tx=510+dx+clamp(s,-.98+.065*temple,.98-.065*temple)*max(0,w-1.6);
  let ty=y+max(0,(67-y)/8)-12*smooth(.84,1.47,abs(a))*smooth(136,210,y)*(1-smooth(210,234,y));
  if(f<0){
   const t=smooth(-.06,-.88,f);
   tx=tx*(1-t)+(s<0?413:605)*t;
   ty=ty*(1-t)+min(182,ty)*t;
  }
  return [x,y,z,tx,ty,shade]
 };
 surface(head,mat,148,136,facePoint,'Face');
 // Tapered tufts break the outline of the crew cut at grazing angles.
 const hairPos=[],hairUV=[],hairNormals=[],hairShade=[];
 let seed=470332;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<3700;i++){
  const u=.5+(rand()-.5)*.732,a=(u-.5)*2*PI;
  const h=abs(a),hairline=104+11*smooth(.3,.84,h)+91*smooth(.855,1.34,h)+7*smooth(1.34,1.71,h);
  const y=27+(hairline-27)*rand();
  const [x,_,z,tx,ty]=facePoint(u,(y-27)/364);
  const n=new T.Vector3(x*.0093,(151-y)*.0091,z*.0063).normalize();
  const upper=1-smooth(88,194,y);
  const r=rand(),width=.31+.44*rand(),len=(2.3+rand()*3.8)*(.62+.52*upper);
  const direct=new T.Vector3(n.x*(.27+.2*upper)-.24*upper+rand()*.28-.14,.54+.38*upper+rand()*.22,n.z*.26-.25*upper+rand()*.48-.24).normalize();
  const w=new T.Vector3().crossVectors(direct,new T.Vector3(rand()-.5,rand()-.5,rand()-.38)).normalize().multiplyScalar(width);
  const origin=new T.Vector3(x,209-y,z).addScaledVector(n,-.56-r*.82);
  const tip=origin.clone().addScaledVector(direct,len);
  const left=origin.clone().sub(w),right=origin.clone().add(w);
  hairPos.push(...left,...right,...tip);
  const deep=rand(),strength=.63+deep*.55+.08*(1-upper),U=(438+rand()*135)/1024,V=1-(58+rand()*40)/1536;
  hairUV.push(U,V,U+.0006,V,U,V+.0022);
  hairShade.push(strength*.9,strength*.9,strength*1.25);
  hairNormals.push(...n,...n,...n);
 }
 const fuzz=new T.BufferGeometry();
 for(const [name,array,size] of [['position',hairPos,3],['normal',hairNormals,3],['uv',hairUV,2],['ao',hairShade,1]])fuzz.setAttribute(name,new T.Float32BufferAttribute(array,size));

 const hairMaterial=new T.ShaderMaterial({
  uniforms:mat.uniforms,side:T.DoubleSide,
  vertexShader:`
   attribute float ao;varying float intensity;varying float planeDist;uniform vec4 cut;
   uniform vec3 lightDir;
   void main(){
    planeDist=dot(modelMatrix*vec4(position,1.),cut);
    vec3 n=normalize(mat3(modelMatrix)*normal);
    intensity=(.91+.24*dot(n,lightDir))*(.48+.52*ao);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying float intensity;varying float planeDist;uniform vec3 ambient;
   void main(){if(planeDist<0.)discard;gl_FragColor=vec4(vec3(.263,.228,.201)*intensity*ambient,1.);}
  `
 });
 const strands=new T.Mesh(fuzz,hairMaterial);strands.name='Crew cut';head.add(strands);
 const lids=[];
 for(const k of [-1,1]){
  const cx=k<0?459:553;
  const lidPoint=(u,v,degree)=>{
   const q=2*u-1,w=sqrt(max(0,1-q*q)),x=cx+k*24*q;
   const crease=211+2.1*q-13*w,edge=211+1.6*q+6*w;
   const y=crease+(edge-crease)*v*degree;
   const [,r,,,,,off]=profile(skull,y),a=Math.asin((x-510-off)/r);
   const [px,py,pz]=facePoint(.5+a/(2*PI),(y-27)/364);
   return [px,py,pz+1.1+1.5*w*sin(v*PI),x,222+v*5,.83-.16*(1-v)-.48*smooth(.84,1,v)]
  };
  const lid=surface(head,mat,24,8,(u,v)=>lidPoint(u,v,1),'Lid');
  lids.push(degree=>{
   lid.visible=degree>.015;
   if(!lid.visible)return;
   const g=lid.geometry,z=g.attributes.position;
   for(let j=0;j<=8;j++)for(let i=0;i<=24;i++){
    const [x,y,d]=lidPoint(i/24,j/8,degree);
    z.setXYZ(j*25+i,x,209-y,d);
   }
   z.needsUpdate=true;g.computeVertexNormals()
  });
 }
 head.userData.blink=d=>{for(const update of lids)update(d)};
 for(const k of [-1,1]){
  surface(head,mat,36,36,(u,v)=>{
   const a=2*PI*(u-.5),b=PI*v,sy=sin(b),sx=sin(a)*sy,y=259-39*cos(b),w=15.8;
   let d=110.2+w*sx-3.1*(y-259)/39;
   const z=4+13*cos(a)*sy-6*sx+6*bell(sx-.52,.19)-4*bell(y-251,10);
   return [k*d,y,z,510+k*(109.5+13*sx-3.2*(y-259)/39),y,.985]
  },'Ear');
 }
}
function buildBody(body,mat,joints){
 const neck=[[238,66,35,-115],[300,80,54,-109],[349,81,69,-106],[400,82,80,-105],[445,81,75,-105],[468,83,77,-109],[502,93,76,-117]];
 surface(body,mat,72,48,(u,v)=>{
  const y=238+262*v,a=2*PI*(u-.5),f=cos(a),s=sin(a),[,r,z1,z2]=profile(neck,y);
  const x=s*r,d=abs(s),t=clamp((y-335)/124),z=(z1+z2)/2+(z1-z2)*f/2;
  const ty=min(452-43*d*d,368+t*86-27*d*d);
  return [x,y,z,511+min(1,80/r)*x,ty,.575+.43*smooth(360,431,y)-.075*bell(y-457,9)]
 },'Neck');

 const shirt=[
 // center height, half width, front depth, back depth, outer height
 [446,80,68,-105,407],[462,92,87,-132,374],[473,112,96,-153,382],
 [488,127,107,-175,411],[499,148,116,-184,428],[513,190,126,-193,446],
 [528,244,133,-209,468],[546,280,140,-223,499],[568,276,150,-238,539],
 [612,255,162,-242,600],[685,235,174,-237,685],[775,219,168,-219,775],[867,219,158,-208,867],
 [990,235,166,-205,990],[1080,237,164,-213,1080],[1170,248,172,-223,1165],
 [1250,253,179,-239,1192],[1319,253,184,-245,1208],[1335,249,180,-241,1217],[1340,246,166,-234,1225]];
 surface(body,mat,126,126,(u,v)=>{
  const a=2*PI*(u-.5),s=sin(a),f=cos(a);
  const y=450+890*v;
  const [,r,zf,zb,outer]=profile(shirt,y);
  const x=r*s;
  const chest=pow(max(0,f),.76);
  const yc=y+(outer-y)*pow(abs(s),1.81+1.15*smooth(950,1250,y));
  const hem=smooth(1030,1335,y);
  let z=(zf+zb)*.5+(zf-zb)*.5*(f>0?chest:f);
  if(f>0){
   z+=f*(6*bell(y-683,122)*bell(abs(x)-154,82)+6*bell(x,25)+3.5*sin(.046*x+sin(y/91))*smooth(600,930,y));
  }
  let tx=510+x*(.993-hem*.015),ty=yc;
  if(y<485){tx=510+x*(.95+.043*smooth(451,485,y));ty=max(469-28*s*s,yc+3)}
  if(f<0){tx=510+(.55*x)+42;ty=909+330*clamp((yc-480)/840)}
  return [x,yc,z,tx,min(ty,1327),1-.07*(1-chest)]
 },'Overshirt');
 for(const k of [-1,1]){
  const limb=(x,y,z)=>{
    const anchor=new T.Group(),skin=new T.Group();
    anchor.position.set(k*x,209-y,z);skin.position.copy(anchor.position).multiplyScalar(-1);
    anchor.add(skin);body.add(anchor);return {anchor,skin}
  };
  const arm=limb(253,536,-31),hip=limb(123,1300,-20);
  const sleeve=[[468,221,2,0,-55],[480,237,20,58,-52],[500,252,35,76,-47],[523,264,37,93,-43],[565,269,53,97,-40],[630,274,65,101,-45],[713,282,73,93,-49],[810,298,74,89,-43],[885,302,76,90,-30],[941,311,70,88,-18],[1000,318,65,87,0],[1085,326,63,79,21],[1140,331,58,74,35],[1185,333,52,63,44],[1214,331,52,60,48],[1224,328,52,58,49],[1279,325,47,51,53],[1286,325,43,48,53]];
  surface(arm.skin,mat,50,73,(u,v)=>{
   const a=2*PI*(u-.5),s=sin(a),f=cos(a),y=468+v*818;
   const [,c,r,d,m]=profile(sleeve,y),x=k*(c+r*s),z=m+d*f;
   const yc=y+smooth(1190,1270,y)*7*s;
   const tx=(k<0?510:508)+k*(c+(r-2)*s);
   return [x,yc,z,tx,min(1274+7*s,yc),.99-.11*max(0,-s)*smooth(410,760,y)*(1-smooth(820,925,y))]
  },'Sleeve');
  const palm=[[1254,324,34,37],[1285,324,38,44],[1317,323,42,51],[1350,320,43,52],[1378,317,40,47],[1391,318,33,39],[1398,318,15,20]];
  surface(arm.skin,mat,44,30,(u,v)=>{
   const a=2*PI*(u-.5),y=1254+v*144,[,c,r,d]=profile(palm,y),x=c+sin(a)*r;
   return [k*x,y,56+d*cos(a),510+k*x,max(y,1294)]
  },'Palm');
  for(let j=0;j<5;j++){

   surface(arm.skin,mat,20,26,(u,v)=>{
    const a=2*PI*(u-.5),thumb=j===4;
    const r=(thumb?15:13.6-j*.68)*(1-.24*v)*sqrt(max(.001,1-pow(v,9)));
    const dy=thumb?92:[75,94,102,93][j];
    const y=thumb?1321+dy*v:1369+v*dy;
    const x=thumb?288-26*v-6*sin(PI*v):346-15*j-(35+2*j)*pow(v,1.66);
    const z=thumb?88+38*v:31+24*j+v*(j<2?5:1)+24*pow(v,2);
    const b=Math.atan2(thumb?26+6*PI*cos(PI*v):1.66*(35+2*j)*pow(v,.66),dy);
    return [k*(x+r*sin(a)*cos(b)),y+r*sin(a)*sin(b),z+r*cos(a),510+k*clamp(x+r*1.35*sin(a),275,343),min(y,1397),.91+.014*j]
   },'Finger');
  }
  const leg=[[1160,111,113,142,-22],[1280,121,121,155,-35],[1370,127,126,160,-29],[1450,123,122,155,-14],[1540,128,114,143,-12],[1675,136,104,115,-26],[1785,144,99,102,-20],[1910,152,91,86,-23],[2015,163,76,82,-31],[2130,173,79,83,-56],[2310,184,64,69,-50],[2520,195,58,57,-32],[2600,195,54,49,-24]];
  surface(hip.skin,mat,48,90,(u,v)=>{
   const a=2*PI*(u-.5),y=1160+1440*v,[,c,r,d,m]=profile(leg,y);
   const s=sin(a),f=cos(a),x=c+r*s,ty=min(1526,max(1355,y));
   return [k*x,1160+(y-1160)*.861,m+d*f,508+k*(118+92*s),ty,.81+.13*smooth(1300,1450,y)+.04*sin(.031*y+.4*s)]
  },'Trouser');
  const foot=[[-114,1,2445,2446],[-101,44,2377,2465],[-58,61,2326,2473],[12,64,2318,2473],
    [76,63,2366,2471],[157,72,2396,2473],[217,66,2408,2472],[250,42,2421,2466],[267,1,2443,2445]];
  const shoe=surface(hip.skin,mat,34,32,(u,v)=>{
   const a=2*PI*(u-.5),z=-114+381*v,[,w,top,bottom]=profile(foot,z);
   const y=(bottom+top)*.5+(bottom-top)*.5*sin(a);
   return [k*(192+w*cos(a)+.045*z),y,z,656+48*cos(a),1400+v*113,.63-.21*sin(a)]
  },'Sock');
  shoe.position.set(k*192,209-2372,-20);
  shoe.geometry.translate(-shoe.position.x,-shoe.position.y,-shoe.position.z);
  joints.push({k,arm:arm.anchor,leg:hip.anchor,shoe});
 }
}

function contactShadow(body,cut){
 const strength={value:1};
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{cut,strength},
  vertexShader:`
   varying vec2 offset;varying vec3 p;
   void main(){
    offset=uv*2.-1.;
    p=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   varying vec2 offset;varying vec3 p;
   uniform float strength;uniform vec4 cut;
   void main(){
    if(dot(vec4(p,1.),cut)<0.)discard;
    vec2 v=offset*vec2(4.1,2.18);
    float core=exp(-dot(v,v)*1.23);
    float falloff=exp(-5.*dot(offset,offset));
    gl_FragColor=vec4(.042,.028,.023,.44*core*strength+.22*falloff);
   }`
 });
 const plane=new T.Mesh(new T.PlaneGeometry(790,1100),mat);
 plane.rotation.x=-PI/2;
 body.add(plane);
 return {plane,strength};
}

// One player in world space. His eyes stay at the original first-person
// camera height, including head bob. Only mirror passes see his geometry.
export function makeReflectionActor(tex){
 tex.anisotropy=4;
 const root=new T.Group(),body=new T.Group(),head=new T.Group(),joints=[];
 const lights={ambient:{value:new T.Vector3()},lightDir:{value:new T.Vector3()},back:{value:new T.Vector3()},cut:{value:new T.Vector4()}};
 const mat=makeMaterial(tex,lights),eye=new T.Vector3(),scale=.000684;
 root.name='Resident';root.scale.set(-scale,scale,scale);root.add(body);body.add(head);
 buildBody(body,mat,joints);buildHead(head,mat);
 for(const j of joints)j.shadow=contactShadow(body,lights.cut);
 const start=new T.Vector3(),dayColor=new T.Vector3(1.09,1.05,.975),backDay=new T.Vector3(1,.94,.9);
 const blinkTimes=[.93,3.83,6.17,9.43,12.21,15.46,18.3];
 let prev=-1,phase=0,stride=0,bodyYaw=0,side=0,fwd=0,sceneID;
 function update(cam,t,reduced,id){
  const pos=cam.position,dt=t-prev,dx=pos.x-start.x,dz=pos.z-start.z,dist=Math.hypot(dx,dz);
  const a=cam.rotation.y;
  if(prev<0||id!==sceneID||dt<0||dt>.4||dist>.65||reduced){
   stride=side=fwd=phase=0;bodyYaw=a;
  }else if(dt>0){
   const diff=Math.atan2(sin(a-bodyYaw),cos(a-bodyYaw));
   bodyYaw=a-clamp(diff*exp(-dt*(dist>.002?12:7)),-.36,.36);
   const blend=1-exp(-dt*15);
   if(dist>1e-5){
    const amt=min(1,dist/(dt*1.35));
    const forward=(-sin(a)*dx-cos(a)*dz)/dist;
    const lateral=(cos(a)*dx-sin(a)*dz)/dist;
    phase=(phase+dist*PI/.632)%(2*PI);
    fwd+=(forward-fwd)*blend;side+=(lateral-side)*blend;
    stride+=(amt-stride)*blend;
   }else stride*=1-blend;
  }
  prev=t;sceneID=id;start.copy(pos);
  const time=reduced?0:t,breath=sin(time*1.46);
  const cycle=sin(phase)*stride,turn=bodyYaw-a;
  root.rotation.y=bodyYaw+PI;
  body.rotation.y=cycle*.042*fwd;
  const nod=clamp(cam.rotation.x*.68,-.46,.44)+.009*breath;
  head.rotation.set(-nod,turn-body.rotation.y+.018*sin(time*.95),.016*cycle+.006*sin(1.32*time),'YXZ');
  body.scale.z=1+.009*breath;
  let blink=0;
  for(const n of blinkTimes){
   const s=time%20-n;
   blink=max(blink,smooth(-.097,-.008,s)*(1-smooth(.019,.15,s)))
  }
  head.userData.blink(blink);
  eye.set(0,0,136).applyQuaternion(head.quaternion).applyQuaternion(body.quaternion)
     .multiply(root.scale).applyQuaternion(root.quaternion);
  root.position.copy(pos).sub(eye);
  // Compensate for camera pitch and footfall while keeping the soles grounded.
  for(const {k,leg,arm,shoe,shadow} of joints){
   const swing=cycle*k;
   arm.rotation.x=.158*swing*fwd+.011*breath;
   arm.rotation.z=-.027*swing*side;
   leg.rotation.x=-.274*swing*fwd;
   leg.rotation.z=.139*swing*side;
   const lift=max(0,k*cos(phase))*stride*.056;
   const height=(root.position.y-lift)/scale+leg.position.y;
   const fx=cos(leg.rotation.x),fz=cos(leg.rotation.z);
   leg.scale.y=clamp((height+69*k*fx*sin(leg.rotation.z))/(1072*fx*fz+101),.85,1.12);
   shoe.quaternion.copy(leg.quaternion).invert();
   const {plane,strength}=shadow;
   plane.position.set(k*69,-1072*leg.scale.y,0).applyQuaternion(leg.quaternion).add(leg.position);
   // Clear the entrance mat as well as bare boards.
   plane.position.y=(.017-root.position.y)/scale;
   plane.position.z+=91;
   strength.value=exp(-lift*22);
  }
 }
 function illuminate(day,power,plane){
  lights.cut.value.copy(plane);
  const level=.19+.56*day+(.81-.56*day)*power;
  lights.ambient.value.set(1.14,1.005,.847).lerp(dayColor,day).multiplyScalar(level);
  lights.back.value.set(1,.79,.51).lerp(backDay,day).multiplyScalar(level);
  lights.lightDir.value.set(.42,.81,.39).applyQuaternion(root.quaternion).normalize();
 }
 return {root,update,illuminate}
}
