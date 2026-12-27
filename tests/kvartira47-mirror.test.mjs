import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../kvartira47/vendor/three.js';
import {makeResident,limitToMirror,targetSize} from '../kvartira47/reflection.js';
import {makeReflectionActor} from '../kvartira47/resident.js';

const camera=()=>new T.PerspectiveCamera(65,1,.01,40);
const glass=()=>new T.Mesh(new T.PlaneGeometry(.8,1.5));

test('eyes track the camera and feet stay level through steps and scene changes',()=>{
 const actor=makeReflectionActor(new T.Texture()),cam=camera(),head=actor.root.children[0].children[0];
 const soles=actor.root.getObjectsByProperty('name','Sock');
 assert.equal(soles.length,2);
 const up=new T.Vector3(0,1,0),pos=new T.Vector3();
 const lifted=[0,0];
 for(let i=0;i<96;i++){
  cam.position.set(2.6,1.55+.017*Math.sin(i/2),4.44+i*.051);
  cam.rotation.set(Math.sin(i*.09)*.68,Math.PI+i*.013,0,'YXZ');
  actor.update(cam,i/30,false,i<73?'flat47':'other');
  actor.root.updateMatrixWorld(true);
  const eye=head.localToWorld(new T.Vector3(0,0,136));
  assert.ok(eye.distanceTo(cam.position)<.002);
  for(const [j,sole] of soles.entries()){
   const bottom=sole.localToWorld(pos.set(0,-101,0)).y;
   assert.ok(bottom>-.004&&bottom<.067);
   assert.ok(up.clone().transformDirection(sole.matrixWorld).dot(up)>.998);
   if(bottom>.025)lifted[j]++;
  }
 }
 assert.ok(lifted.every(n=>n>10));
});

test('loading is shared, optional on the stairs and retryable after a network failure',async()=>{
 let calls=0;
 const actor=makeResident({async loadAsync(){
  if(++calls===1)throw Error('network');
  return new T.Texture();
 }});
 const cam=camera(),mirror=glass(),normal=new T.Vector3(0,0,1);
 cam.position.z=1;
 actor.begin(cam,0,{daylight:.5},false,'auto',null);
 assert.equal(calls,0);
 assert.equal(actor.near(mirror,normal,1),false);
 await assert.rejects(actor.prepare(),/network/);
 await Promise.all([actor.prepare(),actor.prepare()]);
 actor.begin(cam,1,{daylight:.5},false,'auto',mirror);
 assert.ok(actor.near(mirror,normal,1));
 assert.equal(calls,2);
});

test('reflection pass restores the scene and render target, including on a GPU error',async()=>{
 const actor=makeResident({loadAsync:async()=>new T.Texture()}),scene=new T.Scene(),cam=camera();
 await actor.prepare();
 const mirror=glass(),target=new T.WebGLRenderTarget(1,1),normal=new T.Vector3(0,0,1);
 const original={},r={
  target:original,
  getRenderTarget(){return this.target},
  setRenderTarget(v){this.target=v},
  getDrawingBufferSize(v){return v.set(450,920)},
  render(s){assert.ok(s.getObjectByName('Resident'));throw Error('test interruption')}
 };
 cam.position.z=2;
 actor.begin(cam,.25,{daylight:.1},false,'auto',scene);
 assert.throws(()=>actor.render(r,scene,cam,mirror,target,normal,2,1),/test interruption/);
 assert.equal(scene.children.length,0);assert.equal(r.target,original);assert.ok(actor.visible);
 cam.position.x=2;
 actor.begin(cam,.32,{daylight:.32},false,'auto',scene);
 r.render=s=>assert.equal(s.children.length,0);
 actor.render(r,scene,cam,mirror,target,normal,2,0);
 assert.equal(actor.visible,false);assert.equal(r.target,original);
});

test('reflection resolution scales to the display and quality setting',()=>{
 const area=([w,h])=>w*h;
 for(const [w,h] of [[1440,2720],[3840,2160],[360,800]]){
  const full=targetSize(w,h,'high',true),dim=targetSize(w,h,'high',false),low=targetSize(w,h,'low',true);
  assert.ok(area(full)>=area(dim)&&area(full)>=area(low));
  for(const [W,H] of [full,dim,low]){
   assert.ok(Math.abs(W/H-w/h)<.008);
   assert.ok(W<=w&&H<=h&&area([W,H])<=2302000);
  }
 }
});

test('mirror scissor covers the glass and falls back at the camera plane',()=>{
 const cam=camera(),target=new T.WebGLRenderTarget(1280,1280),mirror=glass();
 mirror.position.set(0,0,-2);mirror.updateMatrixWorld();
 limitToMirror(target,mirror,cam);
 assert.ok(target.scissorTest);
 const {x,y,z:w,w:h}=target.scissor;
 assert.ok(x>0&&y>0&&x<640&&y<640&&w<1280&&h<1280&&w>300&&h>700);
 assert.equal(x*2+w,1280);assert.equal(y*2+h,1280);
 mirror.position.z=0;mirror.updateMatrixWorld();
 limitToMirror(target,mirror,cam);assert.equal(target.scissorTest,false);
});
