import {newYear} from './fir.js?v=35';
import {clearStand} from './holiday.js?v=35';
import {vehicle} from './auto/vehicle.js?v=33';
import {playHopscotch} from './hopscotch.js';
import * as T from '../vendor/three.js';
import {createRoute,X,STREET,BAY} from './route.js?v=33';
import {builder,random} from './mesh.js?v=34';
import {makeLight} from './light.js?v=35';
import {textures} from './maps.js?v=31';
import {houses} from './houses.js?v=34';
import {playground,street} from './street.js?v=34';
import {neighbours} from './neighbours.js?v=35';
import {avenue} from './avenue.js?v=34';
import {cars} from './cars.js?v=33';
import {plants} from './plants.js?v=33';

const yieldFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
function halos(scene,glows){
 const pixels=new Uint8Array(64*64*4);
 for(let i=0;i<4096;i++){
  const r=Math.hypot(i%64-31.5,(i>>6)-31.5)/32;
  pixels.set([255,208,132,Math.round(255*Math.max(0,1-r)**3)],i*4);
 }
 const map=new T.DataTexture(pixels,64,64);map.needsUpdate=true;map.magFilter=T.LinearFilter;
 const material=new T.SpriteMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
 for(const [x,z,y,d] of glows){
  const sprite=new T.Sprite(material);sprite.position.set(x,y,z);sprite.scale.set(d,d,1);
  scene.add(sprite);
 }
 return {update(a){material.opacity=Math.max(1-a.daylight,a.autoLights?.4:0)*.73},
  dispose(){material.dispose();map.dispose()}};
}
function flurries(scene){
 const coords=[],r=random(7347);
 for(let i=0;i<3500;i++)coords.push(96*r()-32,18*r(),44*r()-22);
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
 const time={value:0},carCentre={value:new T.Vector2()};
 const mat=new T.ShaderMaterial({uniforms:{time,carCentre},transparent:true,depthWrite:false,
  vertexShader:`uniform float time;uniform vec2 carCentre;
   void main(){
    vec3 p=position;p.y=mod(p.y-time*(.52+fract(p.x)*.45),18.);
    p.x+=sin(.91*time+position.y)*.32;
    if(p.y<1.46&&length(p.xz-carCentre)<1.73)p.y=-1.;
    vec4 view=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*view;gl_PointSize=clamp(12./max(.2,-view.z),1.,6.);
   }`,
  fragmentShader:`void main(){gl_FragColor=vec4(.91,.94,1.,.63*(1.-smoothstep(.1,.49,length(gl_PointCoord-.5))));}`});
 const points=new T.Points(geo,mat);scene.add(points);
 return {update(a,t,reduced,car){points.visible=a.season==='winter'&&!reduced;time.value=t;carCentre.value.set(car.x,car.z)},dispose(){mat.dispose()}};
}
export async function makeYard(loader,shared,renderer){
 const scene=new T.Scene(),route=createRoute(),glows=[];
 const assets=await textures(loader,shared);
 const light=makeLight(scene,assets.maps),b=builder(scene,light.material,route,assets.shade);
 const frustum=new T.Frustum(),clip=new T.Matrix4();
 const tree=newYear(scene,light);
 let lights,snow,auto,locals;
 function dispose(){
  renderer.domElement.removeEventListener('webglcontextrestored',light.invalidate);
  tree.dispose();locals?.dispose();auto?.dispose();
  for(const object of scene.children)if(!object.isSprite)object.geometry?.dispose();
  snow?.dispose();lights?.dispose();light.dispose();assets.dispose();
 }
 try{
  await yieldFrame();
  const homes=[];
  houses(b,glows,homes);
  await yieldFrame();
  street(b,glows);avenue(b,glows);playground(b,true);cars(b,true);
  await yieldFrame();
  plants(b);b.flush();auto=vehicle(scene,route);
  locals=neighbours(scene,light,homes);
  lights=halos(scene,glows);snow=flurries(scene);
  renderer.domElement.addEventListener('webglcontextrestored',light.invalidate);
 }catch(e){dispose();throw e}
 return {free:(x,z,r)=>route.free(x,z,r)&&!auto.blocked(x,z,r)&&!tree.blocked(x,z,r),height:route.height,dispose,playHopscotch,auto,
  clearStand,
  get caption(){return locals.caption},
  get visibleMotion(){return locals.visibleMotion},
  render(renderer,camera,actual,quality,t,reduced){
   lights.update(actual);snow.update(actual,t,reduced,auto.state);auto.update(actual,t);
   // Building sections are long and shallow. A sphere around one would
   // still intersect the camera frustum when the entire facade is behind it.
   for(const m of scene.children)if(m.isMesh&&m.geometry.boundingBox)m.visible=true;
   tree.update(actual,reduced?0:t,renderer);
   light.update(renderer,actual,quality,reduced?0:t,camera.position.x,auto.state);
   locals.update(actual,t,reduced,camera,auto.state.seated,quality);
   auto.mirror(renderer,camera,t,quality);
   camera.updateMatrixWorld();
   frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
   // Outside the narrow cone through both arch openings, the entire
   // opposite side of the block is occluded, even in a wide mobile FOV.
   const {x,z}=camera.position;
   const canSeeThrough=Math.abs(z)<BAY*(.5+Math.max(0,X-x,x-STREET)/(STREET-X));
   for(const m of scene.children){
    const box=m.isMesh&&m.geometry.boundingBox;
    if(!box)continue;
    if(!canSeeThrough&&((x<X&&box.min.x>=STREET-.02)||(x>STREET&&box.max.x<X+.02)))m.visible=false;
    else if(!frustum.intersectsBox(box))m.visible=false;
   }
   renderer.render(scene,camera);
  }};
}
