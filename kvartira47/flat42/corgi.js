import * as T from '../vendor/three.js';
import {sculpt,profile,V,PI,TAU,sat,ease,blend,rgb,dye,shade,signed,bone} from './coat.js?v=1';
import {lamps} from './geometry.js';
import {roomAt} from './plan.js';
import {ground} from './pet-home.js?v=1';

const cream=rgb(0xfff3db),ivory=rgb(0xfffcf5),wheat=rgb(0xe2b57c),tan=rgb(0xcf904d),
 sable=rgb(0x985e35),brown=rgb(0x513023),lip=rgb(0x26171a),black=rgb(0x110f13);
const spot=(x,y)=>Math.exp(-x*x-y*y);
const head=bone(3),jaw=bone(6);
const groom=(density,flow)=>({density,flow});
const unit=(x,y,z,length)=>V(x,y,z).setLength(length);

function face({patch,oval,line,random}){
 // One continuous skull, from the occiput through the stop and down
 // the bridge. A separate mandible hinges behind the corners of the lips.
 const section=profile([
  [-7.05,.15,.15,.36],[-6.42,3.55,3.66,.27],[-4.67,5.94,5.52,.27],
  [-2.1,7.01,6.44,.24],[.06,7.22,6.66,.14],[2.2,6.98,6.12,.02],
  [3.85,6.23,5.15,-.18],[5,5.41,4.41,-.55],[5.9,4.35,3.65,-1.03],
  [6.63,3.64,2.91,-1.52],[7.73,3.12,2.32,-1.88],[9.23,2.86,1.88,-2.12],
  [10.72,2.52,1.67,-2.27],[11.64,2.07,1.33,-2.26],[12.15,1.2,.88,-2.09],[12.25,.04,.04,-2.03]
 ]);
 function mask(x,y,z){
  const ax=Math.abs(x);
  const fleck=.12*Math.sin(9*x+3*y+4*z)+.064*Math.sin(23*z-13*x);
  let c=dye(tan,wheat,.24+.14*Math.sin(.49*y-.34*z));
  c=dye(c,sable,.24*ease((y+1)/6)+.22*spot(x/2,(y-3)/4));
  c=dye(c,cream,.54*spot((ax-3.94)/1.32,(y-1.94-.16*(ax-3.4))/1.13)*ease((z-2)/3));
  c=dye(c,sable,.47*spot((ax-2.92)/1.64,(y+.38)/1.26)*ease((z-3)/2));
  c=dye(c,cream,ease((-y+.13*ax-1.21+(z-6)*.47+fleck)/2.83));
  c=dye(c,ivory,ease((-y-2.18+.17*ax+fleck)*1.07));
  // Narrow, slightly offset white flash above the truffle.
  const width=.17+1.07*ease((z-7.54)/3.85)+.47*ease((z-10)/2);
  c=dye(c,ivory,ease((width-Math.abs(x+.18+.11*Math.sin(z*2))+fleck)*2.02)*ease((z-6)/3.55));
  if(z>3.1){
   const eye=spot((ax-3.51)/1.32,(y-.21-.14*(ax-3.52))/1.02);
   c=dye(c,brown,sat(eye*1.074));
   c=dye(c,sable,.27*spot((ax-5.41)/1.04,(y-.47)/.28));
  }
  return c;
 }
 patch(72,70,(u,v)=>{
  const a=u*TAU,[z,w,h,mid]=section(v),x=w*Math.sin(a),ax=Math.abs(x);
  let y=mid+h*Math.cos(a);
  const cheek=spot((ax-4.1)/2.41,(y+1.44)/1.8)*ease((z-1)/3);
  const socket=spot((ax-3.61)/1.46,(y-.21)/1.04)*ease((z-3)/2);
  const brow=spot((ax-3.57)/1.85,(y-1.84)/.97)*ease((z-2)/2);
  const bridge=spot(x/1.5,(z-6.51)/1.9)*ease((y+.71)/1.53);
  y+=.32*bridge;
  if(z>6.63&&y<-3)y-=.26*spot((ax-1.22)/.93,(z-10.22)/1.7);
  return {p:V(x*(1+.055*cheek),y,z+.42*cheek-.11*socket+.47*brow),c:mask(x,y,z),j:head};
 },{flip:true,groom:groom(24,(p,n)=>{
  const x=Math.abs(p.x),eye=spot((x-3.6)/1.67,(p.y-.26)/1.42);
  const length=(.205+.44*ease((6-p.z)/5)+.29*spot((p.y+2)/2,(x-6)/2))*(1-.85*eye);
  return unit(p.x*.25,-.58+p.y*.44,-2.76+n.y*.58,length);
 })});
 const lower=profile([[3.63,2.24,-3.7,1.55],[5.61,3.47,-3.79,1.48],[7.3,2.88,-4.04,1.14],
  [9.57,2.47,-4.27,.88],[10.91,1.94,-4.31,.65],[11.56,.18,-4.15,.16]]);
 patch(36,22,(u,v)=>{
  const a=u*TAU,[z,w,y,r]=lower(v);
  return {p:V(w*Math.sin(a),y+r*Math.cos(a),z),c:dye(cream,lip,ease((Math.cos(a)-.08)*2.84)),j:jaw};
 },{flip:true,groom:groom(9,(p,n)=>n.y<-.1?unit(p.x,-.3,-2,.31):null)});
 oval(jaw,V(0,-3.65,8.51),[2.39,.33,2.73],rgb(0x3b181d));
 oval(jaw,V(0,-3.78,9.84),[1.46,.244,1.67],p=>dye(rgb(0xda7984),rgb(0x923d4c),.47*spot(p.x/.13,p.z/2)+.4*sat(-p.z)),1);
 for(const s of [-1,1]){
  const P=(x,y,z)=>V(s*x,y,z);
  line(head,[P(4.53,-3.34,5.41),P(3.84,-3.42,6.08),P(2.64,-3.47,7.27),P(2.06,-3.63,9.45),P(1.44,-3.72,11.07),P(.06,-3.48,11.77)],v=>.024+.068*Math.sin(PI*v),lip);
  for(let i=0;i<12;i++){
   const x=2.54+i%3*.19,y=-2.38-(i%3)*.31,z=10.93-Math.floor(i/3)*.643-i%3*.18;
   const a=P(x+(10.52-z)*.17,y,z);
   oval(head,a,[.045,.048,.052],rgb(0x957956),4,1,6,4);
   if(i%2===1)line(head,[a,P(x+1.52,y+.03,z-.05),P(x+3.15+random(),y-.33-random()*.58,z-1.59-random())],t=>.021*(1-t)+.003,rgb(i%4===1?0x826a4f:0xfff8df),4,7,3);
  }
 }
 // Velvet-black nose with lobes, recessed nares and philtrum.
 patch(48,22,(u,v)=>{
  const a=u*TAU,y=signed(Math.sin((v-.5)*PI),.82),r=signed(Math.cos((v-.5)*PI),.8);
  const x=1.76*signed(Math.sin(a),.84)*r*(.933+.196*y);
  const hole=spot((Math.abs(x)-1.09)/.424,(y-.08)/.245);
  const z=11.972+r*signed(Math.cos(a),.87)*1.12-.26*hole-.13*spot(x/.12,(y+.61)/.47);
  return {p:V(x,-1.82+1.24*y,z),c:dye(rgb(0x1c191b),rgb(0x060508),hole+.51*sat(-y)),j:head};
 },{kind:1});
 line(head,[V(0,-2.48,12.71),V(0,-2.95,12.27),V(0,-3.57,11.93)],.038,lip);
 for(const s of [-1,1]){
  const P=(x,y,z)=>V(s*x,y,z);
  oval(head,P(1.0,-1.73,12.79),[.437,.237,.144],rgb(0x040305),4);
  line(head,[P(.72,-1.53,12.897),P(1.22,-1.46,12.723),P(1.61,-1.79,12.39)],.067,rgb(0x2b292a),1);
  eye(s,{patch,line,oval});
  ear(s,{patch,line});
 }
}

function eye(s,{patch,line,oval}){
 const j=bone(s<0?7:8);
 // The eyelid follows an almond-shaped dome, tilted up at the temple.
 const at=(x,y,z)=>V(s*(3.553+x*.85+z*.519),.258+y+.069*x,5.94-x*.519+z*.85);
 const dome=(x,y)=>.669*Math.pow(Math.max(.001,1-(x/1.186)**2-(y/1.115)**2),.62);
 patch(48,23,(u,v)=>{
  const a=TAU*u,x=Math.sin(a)*v*1.264,y=Math.cos(a)*v*(Math.cos(a)>0?.963:.862);
  const z=dome(x*.914,y)+.038;
  const r=Math.hypot(x-.019,y-.081),iris=spot((r-.713)/.185,0);
  let c=dye(rgb(0x110d11),rgb(0x78422a),iris*(.5-y*.35));
  c=dye(c,rgb(0x07070c),1-ease((r-.49)*8));
  c=dye(c,rgb(0x4c5260),.38*spot(x/.92,(y-.44)/.302));
  c=dye(c,lip,ease((v-.86)/.14));
  return {p:at(x,y,z),c,j};
 },{flip:s<0,kind:2});
 for(const k of [-1,1]){
  const points=[];
  for(let i=-6;i<=6;i++){
   const a=PI*i/12,x=Math.sin(a)*1.262,y=k*Math.cos(a)*(k>0?1.005:.91);
   points.push(at(x,y,dome(x*.914,y)+.035));
  }
  line(j,points,v=>.045+(k===1?.121:.066)*Math.sin(v*PI),black,4,22);
 }
 for(const [x,y,r] of [[-.335*s,.43,.143],[.18*s,.252,.058],[.366*s,-.51,.04]])
  oval(j,at(x,y,dome(x*.914,y)+.043),[r,r*.87,r*.64],rgb(r>.1?0xfff8e9:0xc5e1ef),3,1,9,6);
 // Visible lash line even while the eye closes.
 line(head,[at(-1,-.11,.004),at(0,-.25,.146),at(1.29,.018,.07),at(1.56,.169,.01)],t=>.058+.032*Math.sin(t*PI),brown);
}

function ear(s,{patch,line}){
 const j=bone(s<0?4:5),section=profile([[0,2.13,.83],[.17,2.88,1.12],[.39,2.84,1.09],[.61,2.31,.845],
  [.82,1.66,.633],[.955,.8,.418],[1,.042,.047]]);
 const root=V(s*4.6,3.41,-.78);
 function earPoint(u,v){
  const a=TAU*u,[t,w,r]=section(v),x=Math.sin(a),front=Math.cos(a);
  const cup=front>0?Math.pow(front,2.3)*Math.sin(PI*t)*1.47:0;
  const z=r*front-.26*x-cup+.52*t-.63*Math.sin(PI*t);
  const p=root.clone().add(V(s*(w*x*.905+4.298*t),9.02*t-w*x*.426,z));
  let c=dye(tan,wheat,.32+.4*t);
  if(front>0){
   const deep=ease((front-.38)*2.5)*ease(t*7)*ease((1-t)*5);
   c=dye(c,cream,ease((front-.03)*3.2));
   c=dye(c,dye(rgb(0xa65448),rgb(0xffd6dc),ease(t*1.82)+x*.09),deep);
   c=shade(c,1-.16*deep*spot((x+.36)/.31,(t-.3)/.24));
  }
  return {p,c,j};
 }
 patch(44,32,earPoint,{flip:s<0,groom:groom(28,(p,n)=>{
  const h=p.y-root.y;
  return unit(s*(.49-(s*p.x-6.63)*.53),1.33,n.z*.26,n.z>.36?.42+.51*spot((h-3.51)/2.36,0):.36);
 })});
 for(let i=0;i<3;i++){
  const a=.128-i*.116;
  const ps=[.112,.197,.268,.37].map(t=>earPoint(a+.032*Math.sin(9*t+i),t).p);
  line(j,ps,t=>.18*(1-t),rgb(0xf2b4a3),0,10);
 }
}

function trunk({patch,oval}){
 const torso=profile([[-18.7,.3,.6,14.1],[-17.44,4.7,5.81,14.14],[-13.72,7.38,7.79,14.51],
  [-9.41,7.93,8.32,14.85],[-3.74,7.68,7.58,15.35],[2.02,7.87,7.95,15.39],
  [7.51,8.29,8.68,15.41],[11.2,7.87,8.15,15.3],[14.83,5.56,6.88,15.19],[16.44,2.68,4.07,14.47],[16.94,.15,.3,14.57]]);
 patch(42,42,(u,v)=>{
  const a=TAU*u,[z,w,h,mid]=torso(v),x=w*Math.sin(a),y=mid+h*Math.cos(a);
  const d=y-11.84+1.08*Math.sin(z*.42)+.46*Math.sin(x*2+z);
  let c=dye(wheat,tan,ease(d/10)*.91);
  c=dye(c,sable,.44*spot(x/5.56,(z+5)/10)*ease((y-18)/3));
  c=dye(c,cream,ease((-d+1.64)/5));
  c=dye(c,ivory,ease((z-12.6-.16*Math.abs(x))/2.05));
  return {p:V(x,y,z),c,j:bone(0,1,ease((z+11)/20))};
 },{flip:true,groom:groom(10,(p,n)=>unit(.12*p.x,-1.1+.04*p.y,-1.83,.65+.49*sat((18-p.y)/11)))});
 // The white bib and ruff stretch between the shoulder blades and the skull.
 const neck=profile([
  [10.32,11.54,4.96,5.66],[13.39,11.31,6.67,6.55],[16.84,11.37,7.42,6.76],
  [19.8,11.63,7.14,6.61],[22.23,12.92,6.28,6.12],[24.63,14.09,5.68,5.32],[26.13,15.05,3.88,4.61]
 ]);
 patch(48,30,(u,v)=>{
  const a=TAU*u,[y,z,w,d]=neck(v),x=Math.sin(a)*w,b=Math.cos(a),t=ease((y-14.43)/11.1);
  let c=dye(tan,wheat,.32+.5*Math.cos(a));
  c=dye(c,ivory,ease((b+.04+.06*Math.sin(4*y+x)- .18*Math.sin(y*.57))/ .54));
  c=shade(c,1-.19*ease((y-17)/5)*sat(b+.32));
  return {p:V(x,y,z+d*b),c,j:bone(1,2,t)};
 },{groom:groom(16,(p,n)=>unit(p.x*.13,-1.48,-.51+n.z*.41,1.04+.55*sat(n.z)))});
 oval(bone(9),V(0,17.4,-19.45),[2.72,2.78,3.47],p=>dye(wheat,cream,ease((-p.z-1.22)*.76)),0,.89,22,14,{
  groom:groom(14,(p,n)=>unit(n.x*.55,-.41,-1,.96))
 });
}
const legs=[];
for(const front of [true,false])for(const s of [-1,1]){
 const i=legs.length;
 legs.push({front,s,b:10+3*i,x:s*(front?5.42:5.56),z:front?10.43:-10.52,phase:[0,.5,.63,.13][i]});
}
function limbs({patch,oval,line}){
 for(const {front,s,b,x,z} of legs){
  const section=profile(front?[
   [1.74,.25,1.89,1.98],[3.35,0,2.24,2.35],[5.21,-.26,2.18,2.36],[8.11,-1.05,2.68,2.84],
   [10.78,-1.38,3.22,3.66],[13.75,-.64,3.46,4.34],[16.51,.08,2.82,4.37],[19.42,-.18,1.68,2.87],[20.73,0,.01,.01]
  ]:[
   [1.21,.02,1.78,1.91],[3.26,-1.38,2.14,2.36],[5.21,-2.42,2.45,2.76],[6.47,-1.55,2.84,3.89],
   [8.98,.18,3.62,5.27],[12.13,.53,3.95,5.86],[15.74,.48,3.65,5.53],[18.26,.73,2.85,4.57],[20.35,1.16,.04,.1]
  ]);
  patch(25,26,(u,v)=>{
   const a=u*TAU,[y,d,w,h]=section(v),lat=w*Math.sin(a),fore=h*Math.cos(a);
   const y1=front?8.67:6.12;
   const j=y>11.5?bone(b,front?1:0,ease((y-11.5)/7.5)):y>y1?bone(b+1,b,ease((y-y1)/(11.5-y1))):bone(b+2,b+1,ease((y-2.6)/(y1-2.6)));
   const c=dye(ivory,dye(wheat,tan,ease((y-6)/10)),ease((y-5.31+.46*Math.sin(fore*2+lat)+.32*s+(!front?.8:0))/2.46));
   return {p:V(x+lat-s*ease((y-14)/6),y,z+d+fore),c:shade(c,.91+.09*s*Math.sin(a)),j};
  },{groom:groom(9,p=>unit(.1*s,-1,-.42,.42+sat(p.y*.055)*.36))});
  const j=bone(b+2);
  oval(j,V(x,2.09,z+.83),[2.68,1.989,3.52],p=>dye(cream,ivory,ease(p.y+.51)),0,.81,20,12,{
   groom:groom(10,(p,n)=>n.y>-.24?unit(p.x*.51,-.48,1,.43):null)
  });
  for(let k=0;k<4;k++){
   const dx=(k-1.5)*1.23,f=3.28-.24*dx*dx;
   oval(j,V(x+dx,1.49,z+f),[.91,1.389,1.59],p=>shade(ivory,.91+.07*p.y),0,.88,12,8);
   line(j,[V(x+dx,1.41,z+f+1.37),V(x+dx,1.18,z+f+1.65),V(x+dx,.88,z+f+1.78)],v=>.155*(1-v*.82),rgb(0xb59b82),1,4,5);
  }
 }
}

// Move a joint around its bind pivot without scaling neighbouring bones.
const move=new T.Matrix4(),euler=new T.Euler(0,0,0,'YXZ');
function pivot(m,from,to,pitch=0,yaw=0,roll=0){
 m.makeRotationFromEuler(euler.set(pitch,yaw,roll,'YXZ')).setPosition(to);
 return m.multiply(move.makeTranslation(-from.x,-from.y,-from.z));
}
function pose(bones,state){
 const {time:t,sit,lie,sleep,stride,pace,headYaw,look,tilt,blink,wag,chew,open,earL,earR}=state;
 const bob=Math.sin(stride*TAU*2-.55)*pace*.63;
 const breath=Math.sin(t*(sleep?2.69:4.3))*(.158+.13*sleep),lean=Math.sin(stride*TAU)*pace*.51;
 const hips=V(-lean,15-7.26*sit-7.02*lie+bob*.65,-10+5.38*sit+.36*lie);
 const chest=V(lean,15+.16*sit-6.49*lie+bob+breath,10-.35*sit+.68*lie);
 pivot(bones[0],V(0,15,-10),hips,-.375*sit,.037*lean,.018*wag);
 pivot(bones[1],V(0,15,10),chest,-.28*sit,lean*.09,-.04*lean);
 const down=ease(-look/.61),up=ease(look/.91);
 const headPos=V(lean+Math.sin(headYaw)*4.3,
  chest.y+9.56+2.28*up+.64*sit-12.36*down-5.59*lie-2.49*sleep+.28*chew,
  chest.z+5.68-.48*sit+4.89*down+3.8*lie+1.34*sleep-.76*up);
 pivot(bones[2],V(0,24.56,15.68),headPos,-look*.86,headYaw*.56,tilt*.65);
 pivot(bones[3],V(),headPos,-look,headYaw,tilt);
 for(const s of [-1,1]){
  const root=V(s*4.6,3.41,-.78),flick=s<0?earL:earR;
  pivot(bones[s<0?4:5],root,root,-.05-.38*flick-.18*sleep,s*(.18+.45*flick),-s*(.056+.26*flick+.15*sleep));
  bones[s<0?4:5].premultiply(bones[3]);
  const m=bones[s<0?7:8],scale=1-.967*blink;
  m.makeScale(1,scale,1).setPosition(0,(1-scale)*.068,0).premultiply(bones[3]);
 }
 const hinge=V(0,-3.43,4.57);
 pivot(bones[6],hinge,hinge,-.089+.285*open+.118*chew).premultiply(bones[3]);
 const tail=V(0,16.6,-16.33);
 pivot(bones[9],tail,tail,.29+.197*wag+sit*.64,wag*1.05,0).premultiply(bones[0]);
 for(const {front,s,b,x,z,phase} of legs){
  // Lock a paw on the floor for the stance part of the stride. During
  // swing its toe clears the floor and turns over before the wrist lands.
  const phase01=(stride+phase)%1,stance=.6-.129*pace;
  const swing=sat((phase01-stance)/(1-stance));
  const h=Math.sin(PI*swing)*pace;
  const length=state.stepLength*100*stance;
  const dz=(phase01<stance?.5-phase01/stance:ease(swing)-.5)*length;
  const foot=V(x+s*(front?.29*sit+1.32*lie:3.22*sit+2.98*lie)+h*.54*s,
   1.88+h*(front?4.13:3.32),z+dz+(front?.12*sit+9.26*lie:12.66*sit+6.5*lie));
  const upper=front?chest:hips;
  // Evaluate the local support under each paw independently at rug edges.
  const cy=Math.cos(state.yaw),sy=Math.sin(state.yaw);
  const wx=state.x+.01*(cy*foot.x+sy*(foot.z+1.73));
  const wz=state.z+.01*(cy*(foot.z+1.73)-sy*foot.x);
  const floor=ground(wx,wz);
  const onCushion=state.y>.039;
  const adjust=onCushion?0:(floor-state.y)*100;
  foot.y+=adjust;
  const elbow=V(x+s*(front?.48*sit+2.37*lie:3.32*sit+3.13*lie)+lean*.29,
   (front?8.67:6.12)+.45*adjust+h*1.77+(front?-.2*sit-5.15*lie:-2.17*sit-2.54*lie),
   z+(front?-1.05:-2.42)+dz*.58+(front?.69*sit+3.32*lie:8.65*sit+3.44*lie));
  const knee=V(x+upper.x+s*(front?1.03*lie:2.28*sit+2.1*lie),
   upper.y-2.71+(!front?1.22*sit:0),z+dz*.28+(front?-.65+1.14*lie+.43*sit:9.31*sit+3.14*lie));
  pivot(bones[b],V(x,12.29,z+(front?-.65:0)),knee,-dz*.039+(front?-.43*lie:-.37*sit));
  pivot(bones[b+1],V(x,front?8.67:6.12,z-(front?1.05:2.42)),elbow,-dz*.044-(front?.9*lie:.83*sit+.26*lie));
  pivot(bones[b+2],V(x,1.88,z),foot,.41*h*Math.cos(PI*swing)-.082*lie,s*(.07+(front?-.10*lie:.31*sit+.28*lie)));
 }
 return headPos;
}

export function makeCorgi(){
 const s=sculpt();
 trunk(s);limbs(s);face(s);
 const {mesh,bones,uniforms:u,detail}=s.build();
 const dog=new T.Group();
 dog.add(mesh);
 const muzzle=V(),skull=V(),bulb=V(),sun=V();
 function update(a){
  dog.position.set(a.x,a.y,a.z);dog.rotation.y=a.yaw;
  const pos=pose(bones,a);
  dog.updateMatrixWorld();
  skull.copy(pos).applyMatrix4(mesh.matrixWorld);
  muzzle.set(0,-1.82,13).applyMatrix4(bones[3]).applyMatrix4(mesh.matrixWorld);
  u.floorY.value=a.y;
 }
 function lighting(camera,time,lights,weather,cut,low){
  const {x,z}=dog.position,room=roomAt(x,z),power=lights[room];
  const dim=room===0?.68:room>5?.29:1;
  const day=time.daylight*dim*(1-.12*weather.cloud);
  const indirect=(room===0?.093*Math.max(lights[2],lights[4]):room===5?.23*lights[4]:.079*lights[0])*(1-.73*power);
  const lamp=power*(1-.56*day);
  u.ambient.value.set(.089+day*.62+lamp*.546+indirect,.098+day*.648+lamp*.519+indirect,.119+day*.68+lamp*.481+indirect);
  u.key.value.set(.478*lamp+.36*day,.46*lamp+.369*day,.413*lamp+.38*day);
  bulb.set(...lamps[room]);
  if(room===0)bulb.x=blend(1.7,4.43,ease((x-1.72)/2.69));
  if(room===5)bulb.z=blend(5.47,6.32,ease((z-4.84)/1.71));
  sun.set(x+2.1,2.32,z-.85);
  u.bulb.value.copy(bulb).lerp(sun,.81*day);
  u.cut.value=cut;
  detail(camera.position.distanceTo(skull)/camera.zoom,low);
 }
 const shadePoint=V();
 function shadow(a,u){
  u.dogAt.value.set(a.x,a.z,Math.sin(a.yaw),Math.cos(a.yaw));
  shadePoint.set(0,0,2).applyMatrix4(bones[3]).multiplyScalar(.01);
  u.resting.value.set(shadePoint.x,shadePoint.z,a.lie+.6*a.sit,a.y);
  for(let i=0;i<4;i++)u.paws.value[i].set(i%2?5.4:-5.4,1.88,i<2?11.64:-9.33).applyMatrix4(bones[12+i*3]).multiplyScalar(.01);
 }
 return {dog,update,lighting,skull,muzzle,mesh,shadow};
}
