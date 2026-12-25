import {winterLap,winterPath} from './holiday.js?v=35';
import * as T from '../vendor/three.js';
import {awake,lap,playgroundPath,conversation} from './routine.js?v=34';
import {appearance,figure} from './figures.js?v=34';
import {pose} from './pose.js?v=34';
import {builder} from './mesh.js?v=34';
import {benches,sandpit,swingFrame,swingSeat,pivot} from './street.js?v=34';
import {STREET,X} from './route.js?v=33';

function anchor([x,z,yaw],dx,dz,y,turn){
 const c=Math.cos(yaw),s=Math.sin(yaw);
 return {x:x+c*dx+s*dz,z:z-s*dx+c*dz,y,yaw:yaw+turn};
}
export function outdoorCast(){
 const people=[
  {activity:'run',seed:8,size:.733,distance:4.29,pace:1},
  {activity:'run',seed:5,size:.688,distance:1.02,pace:1},
  {activity:'swing',seed:10,size:.721,x:0,y:.616,z:.016,yaw:0},
  {activity:'dig',seed:12,size:.601,...anchor(sandpit,.166,1.182,.373,2.594)}
 ];
 for(const [index,activity,seed] of [[0,'friends',14],[3,'ladies',18],[1,'neighbours',21]]){
  for(const side of [-1,1]){
   people.push({activity,side,seed:seed+(side+1)/2,offset:index*1.96,
    ...anchor(benches[index],side*.488,.038,.621,-side*.39)});
  }
 }
 return people;
}
function chase(runners,eye,time,dt,reduced,winter){
 const length=winter?winterLap:lap,track=winter?winterPath:playgroundPath;
 // Keep the relative spacing when switching scenes, even across the seam.
 for(const p of runners){
  if(p.trackLength!==length)p.distance*=length/(p.trackLength??lap);
  p.trackLength=length;
 }
 for(const p of runners){
  const path=track(p.distance),other=runners[1-runners.indexOf(p)];
  const dx=eye.x-path.x,dz=eye.z-path.z;
  const close=Math.hypot(dx,dz)<.94&&dx*Math.sin(path.yaw)+dz*Math.cos(path.yaw)>-.162;
  const gap=(other.distance-p.distance+length)%length;
  const speed=close||gap<1.1||reduced?0:1;
  p.pace+=(speed-p.pace)*Math.min(1,dt*12);
  if(reduced)p.pace=0;
  p.wave=close&&!reduced?1:0;
  p.distance=(p.distance+dt*p.pace*(2.18+.35*Math.sin(1.63*time+p.seed)))%length;
  Object.assign(p,track(p.distance));
  // Use a whole number of strides per lap, including across the seam.
  p.stride=2*Math.PI*p.distance/length*(p.seed===8?13:14);
  p.hip=.916-p.pace*(.073-.038*Math.cos(2*p.stride-2.45));
  p.y=.003+p.hip*p.size;
 }
}

const jointPalette=()=>Array.from({length:18},()=>new T.Matrix4());
function makeSwing(root,light){
 const support=new T.Group(),moving=new T.Group();
 support.position.set(swingFrame[0],pivot,swingFrame[1]);support.rotation.y=swingFrame[2];
 moving.position.y=-pivot;support.add(moving);root.add(support);
 const b=builder(moving,()=>light.actor(jointPalette()));
 b.joint(0);swingSeat(b);b.flush();
 return {moving,support};
}

export function neighbours(scene,light,homes){
 const root=new T.Group(),cast=outdoorCast(),runners=cast.filter(p=>p.activity==='run');
 scene.add(root);
 const {moving,support}=makeSwing(root,light);
 const shadow=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`varying vec2 st;
   void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 st;
   void main(){float a=1.-smoothstep(.0,.5,length(st-.5));gl_FragColor=vec4(.061,.043,.035,.52*a);}`
 });
 const patch=new T.PlaneGeometry(.758,1.174);
 for(const p of runners){
  p.shadow=new T.Mesh(patch,shadow);root.add(p.shadow);
  p.shadow.rotation.x=-Math.PI/2;
 }
 const people=[...cast,...homes];
 for(const p of people){
  p.parent=p.activity==='swing'?moving:root;
  p.size??=1;
 }
 const shapes=new Map();
 function dress(p,winter){
  const cold=!p.watts&&winter;
  if(p.mesh&&p.winter===cold)return;
  Object.assign(p,appearance(p.activity,p.seed,cold));
  const key=p.activity+':'+p.seed%60+':'+cold;
  if(!shapes.has(key))shapes.set(key,figure(p));
  const geometry=shapes.get(key);
  if(p.mesh){p.mesh.geometry=geometry;return}
  p.joints=jointPalette();
  p.mesh=new T.Mesh(geometry,light.actor(p.joints,p.watts));
  p.mesh.name=p.activity;
  p.mesh.scale.setScalar(p.size);
  p.parent.add(p.mesh);
 }
 const frustum=new T.Frustum(),clip=new T.Matrix4(),bounds=new T.Sphere();
 const direction=new T.Vector3(),talk=conversation();
 let last,visibleMotion=false,caption='';
 function update(actual,t,reduced,camera,driving,quality){
  const hour=actual.hour??(actual.daylight>.3?14:21),winter=actual.season==='winter';
  const time=reduced?0:t,eye=camera.position;
  const dt=last===undefined||reduced?0:Math.min(.15,Math.max(0,t-last));last=t;
  const playing=awake(runners[0],hour);
  if(playing)chase(runners,eye,time,dt,reduced,winter);
  support.rotation.x=playing?-.386*Math.sin(time*2.36):0;
  camera.updateMatrixWorld();
  frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  visibleMotion=false;
  camera.getWorldDirection(direction);
  let nearby;
  for(const p of people){
   if(p.mesh)p.mesh.visible=false;
   if(p.shadow)p.shadow.visible=false;
   if(!awake(p,hour))continue;
   const swing=p.parent===moving;
   bounds.center.set(swing?swingFrame[0]:p.x,swing?.9:p.y,swing?swingFrame[1]:p.z);
   bounds.radius=swing?1.7:1.19*p.size;
   const distance=eye.distanceTo(bounds.center);
   const onStreet=bounds.center.x>STREET-3.4;
   if(p.watts){
    const dx=eye.x-p.x,dz=eye.z-p.z;
    const front=dx*Math.sin(p.wall)+dz*Math.cos(p.wall);
    // Reject a bay from behind, across the block or at an angle where
    // its side wall will hide the entire figure.
    if(front<0||Math.abs(dx*Math.cos(p.wall)-dz*Math.sin(p.wall))>front*1.78+1.1)continue;
    if((eye.x<X&&onStreet)||(eye.x>STREET&&!onStreet))continue;
    if(distance>(quality==='low'?22:32)*Math.min(camera.zoom,1.8))continue;
   }else if(eye.x>STREET+4)continue;
   if(!driving&&!frustum.intersectsSphere(bounds))continue;
   if(p.side===-1&&!driving&&distance<3.6){
    const dx=p.x-eye.x,dz=p.z-eye.z;
    if(dx*direction.x+dz*direction.z>.66*Math.hypot(dx,dz))nearby=p;
   }
   dress(p,winter);
   const mesh=p.mesh;
   mesh.visible=true;
   if(p.shadow){
    p.shadow.visible=true;
    p.shadow.position.set(p.x,.009,p.z);
   }
   mesh.position.set(p.x,p.y,p.z);mesh.rotation.y=p.yaw;
   if(p.activity==='tv')mesh.material.uniforms.screen.value=.253+.116*Math.sin(time*2.64+p.seed)+.038*Math.cos(6.2*time);
   pose(p.joints,p,time);
   visibleMotion=true;
  }
  caption=talk(nearby,t);
 }
 function dispose(){
  for(const geo of shapes.values())geo.dispose();
  for(const p of people)p.mesh?.material.dispose();
  moving.children[0].material.dispose();moving.children[0].geometry.dispose();
  patch.dispose();shadow.dispose();root.removeFromParent();
 }
 return {update,dispose,get caption(){return caption},get visibleMotion(){return visibleMotion}};
}
