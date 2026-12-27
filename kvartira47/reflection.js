import * as T from './vendor/three.js';
import {makeReflectionActor} from './resident.js';

const clamp=T.MathUtils.clamp;
const cameraMatrix=new T.Matrix4(),point=new T.Vector3(),foot=new T.Vector3();
const box=new T.Box3(),screen=new T.Vector2();

// Mirror sampling is in screen coordinates. Keep the whole projection and
// scissor the GPU draw to the projected glass, including a filtering margin.
export function limitToMirror(target,mirror,cam){
 const g=mirror.geometry;
 if(!g.boundingBox)g.computeBoundingBox();
 cam.updateMatrixWorld();
 cameraMatrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).multiply(mirror.matrixWorld);
 const {min,max}=g.boundingBox,w=target.width,h=target.height;
 let left=w,bottom=h,right=0,top=0;
 target.scissorTest=false;
 for(let i=0;i<8;i++){
  point.set(i&1?max.x:min.x,i&2?max.y:min.y,i&4?max.z:min.z);
  const a=cameraMatrix.elements;
  if(a[3]*point.x+a[7]*point.y+a[11]*point.z+a[15]<=.001)return;
  point.applyMatrix4(cameraMatrix);
  const x=(point.x+1)*w*.5,y=(point.y+1)*h*.5;
  left=Math.min(left,x);right=Math.max(right,x);bottom=Math.min(bottom,y);top=Math.max(top,y);
 }
 left=clamp(Math.floor(left)-3,0,w);bottom=clamp(Math.floor(bottom)-3,0,h);
 right=clamp(Math.ceil(right)+3,0,w);top=clamp(Math.ceil(top)+3,0,h);
 target.scissor.set(left,bottom,Math.max(0,right-left),Math.max(0,top-bottom));
 target.scissorTest=true;
}

export function targetSize(width,height,quality,near){
 const pixels=near?(quality==='low'?300000:quality==='high'?2300000:1650000)
                  :(quality==='low'?51000:quality==='high'?330000:165000);
 const ratio=Math.min(1,Math.sqrt(pixels/(width*height)),(near?1980:900)/Math.max(width,height));
 return [Math.max(1,Math.round(width*ratio)),Math.max(1,Math.round(height*ratio))];
}
export function makeResident(loader){
 const cut=new T.Vector4();
 let camera,day,quality,visible=false,actor,loading;
 function prepare(){
  return loading??=loader.loadAsync('./assets/resident.png').then(tex=>{
   actor=makeReflectionActor(tex);
  }).catch(error=>{loading=null;throw error});
 }
 function begin(cam,t,actual,reduced,level,location){
  camera=cam;quality=level;day=actual.daylight;visible=false;
  if(location&&actor)actor.update(cam,t,reduced,location);
 }
 function near(mirror,normal,distance){
  if(!actor||distance>5.9)return false;
  mirror.updateWorldMatrix(true,false);
  if(!mirror.geometry.boundingBox)mirror.geometry.computeBoundingBox();
  box.copy(mirror.geometry.boundingBox).applyMatrix4(mirror.matrixWorld);
  foot.copy(camera.position).addScaledVector(normal,-distance);
  const gap=box.distanceToPoint(foot);
  return gap<.37;
 }
 function render(renderer,scene,cam,mirror,target,n,distance,power,dim=false){
  const show=near(mirror,n,distance);
  const clear=renderer.getRenderTarget();
  renderer.getDrawingBufferSize(screen);
  const sizes=targetSize(screen.x,screen.y,quality,show&&!dim);
  target.setSize(...sizes);
  limitToMirror(target,mirror,cam);
  if(show){
   visible=true;
   cut.set(n.x,n.y,n.z,distance-camera.position.dot(n)-.002);
   actor.illuminate(day,power,cut);
   scene.add(actor.root);
  }
  try{
   renderer.setRenderTarget(target);renderer.render(scene,cam);
  }finally{
   if(show)scene.remove(actor.root);
   renderer.setRenderTarget(clear);
  }
 }
 return {prepare,begin,near,render,get visible(){return visible}}
}
