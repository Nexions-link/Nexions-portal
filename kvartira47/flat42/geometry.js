import * as T from '../vendor/three.js';

// Coordinates are in metres. Local assemblies face +Z. Batch opaque surfaces
// by room and finish, leaving hinges, fabric and switches independent.
export const PI=Math.PI, Q=PI/2, V=(...p)=>new T.Vector3(...p);
export const milk=0xf7f5f0, chalk=0xe9e6df, black=0x23232a, iron=[0x302f32,'',.34],
 chrome=[0xb2b6bb,'',.96], brass=[0xb99259,'',.75], porcelain=[0xfffef9,'',.43],
 oak=[0xba8a5c,'oak',.17], ash=[0xd6b184,'oak',.12], dark=[0x413330,'oak',.19],
 white=[0xf9f6ef,'',.24], pvc=[0xfdfbf8,'',.45], door=[0xebe5dd,'oak',.18],
 linen=(color,u=1,v=1)=>[color,'linen',0,0,u,v], blue=0x445568;
export const lamps=[
 [1.7,2.39,1.04],[1.7,2.38,-2.3],[5.16,2.39,-2.45],[7.65,2.31,-1.45],
 [7.64,2.41,1.78],[7.66,2.12,6.32],[4.64,2.11,5.78],[5.38,2.42,5.65],
 [4.35,2.38,2.72]
];
export const atlasSize=2560;
export function workshop(){
 const batches=new Map(), patches=[], obstacles=[], pivots=[], actions=new Map(), planes=[];
 let zone=0, mat=new T.Matrix4(), pivot=null, hot='', seed=42;
 const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 const area=n=>{zone=n};
 function matrix(x,y,z,rot){
  const a=Array.isArray(rot)?rot:[0,rot||0,0];
  return new T.Matrix4().makeRotationFromEuler(new T.Euler(...a,'YXZ')).setPosition(x,y,z);
 }
 function place(x,y,z,rot,fn){
  const save=mat;mat=mat.clone().multiply(matrix(x,y,z,rot));fn();mat=save;
 }
 function animate(id,x,y,z,fn,initial=0){
  const parent=pivot,save=mat;
  pivot=new T.Group();pivot.name=id;
  mat.clone().multiply(matrix(x,y,z,0)).decompose(pivot.position,pivot.quaternion,pivot.scale);
  const data={id,group:pivot,parent,n:initial,goal:initial,base:pivot.quaternion.clone()};
  pivots.push(data);mat=new T.Matrix4();fn();pivot=parent;mat=save;return data;
 }
 function hit(id,fn){const old=hot;hot=id;fn();hot=old}
 function block(x,z,w,d){
  const p=V(x,0,z).applyMatrix4(mat),a=mat.elements;
  obstacles.push([p.x,p.z,Math.abs(a[0])*w/2+Math.abs(a[8])*d/2,Math.abs(a[2])*w/2+Math.abs(a[10])*d/2]);
 }
 const tmp=V(),nrm=V();
 function add(g,c,x=0,y=0,z=0,rot=0,patch=null){
  const [rgb,tex='',gloss=.05,glow=0,u=1,v=1]=Array.isArray(c)?c:[c];
  const key=[zone,pivot?.id,tex,hot].join('/');
  let b=batches.get(key);
  if(!b){
   b={zone,pivot,tex,hot,pos:[],norm:[],uv:[],color:[],fx:[],lm:[],idx:[]};
   batches.set(key,b);
  }
  const trans=mat.clone().multiply(matrix(x,y,z,rot)),start=b.pos.length/3;
  const {position:p,normal:n,uv:t}=g.attributes;
  for(let i=0;i<p.count;i++){
   tmp.fromBufferAttribute(p,i).applyMatrix4(trans);
   nrm.fromBufferAttribute(n,i).transformDirection(trans);
   b.pos.push(tmp.x,tmp.y,tmp.z);b.norm.push(nrm.x,nrm.y,nrm.z);
   b.color.push(rgb>>16,(rgb>>8)&255,rgb&255);
   b.fx.push(gloss,glow);b.uv.push(t.getX(i)*u,t.getY(i)*v);b.lm.push(0,0);
  }
  for(const i of g.index.array)b.idx.push(start+i);
  if(patch&&!pivot&&tex!=='glass'&&tex!=='mirror'&&!glow){
   const [w,h,d,k,bevel]=patch,dimensions=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];
   for(let face=0;face<6;face++){
    const [a,bh]=dimensions[face];
    if(a*bh<.021||Math.min(a,bh)<.048)continue;
    const offset=(start+face*k*k)*3,point=i=>V().fromArray(b.pos,offset+i*3);
    const o=point(0),du=point(k-1).sub(o),dv=point(k*(k-1)).sub(o);
    const normal=du.clone().cross(dv).normalize().negate();
    // The corner of a bevel sits below the flat face. Do not cast rays from inside the mesh.
    o.addScaledVector(normal,bevel*(1-1/Math.sqrt(3)));
    patches.push({b,face,k,start:start+face*k*k,o,du,dv,normal,
     w:Math.max(3,Math.ceil(a*56)),h:Math.max(3,Math.ceil(bh*56)),zone});
   }
  }
 }
 const cache=new Map();
 function B(x,y,z,w,h,d,c,r=0,rot=0){
  r=Math.min(r,w*.49,h*.49,d*.49);
  const key=[w,h,d,r].join(',');
  let g=cache.get(key);
  if(!g){
   const k=r?3:1;
   g=new T.BoxGeometry(w,h,d,k,k,k);
   if(r){
    const {position:p,normal:n,uv:t}=g.attributes;
    const half=[w/2,h/2,d/2],out=V(),inside=V(),normal=V();
    for(let i=0;i<p.count;i++){
     const axis=Math.floor(i/32);
     out.fromBufferAttribute(p,i);
     for(let j=0;j<3;j++){
      const s=Math.sign(out.getComponent(j)),a=half[j],edge=Math.abs(out.getComponent(j))>a*.8;
      out.setComponent(j,s*(edge?a:a-r));
      inside.setComponent(j,s*(a-r));
     }
     normal.copy(out).sub(inside).normalize();
     out.copy(inside).addScaledVector(normal,r);
     p.setXYZ(i,out.x,out.y,out.z);n.setXYZ(i,normal.x,normal.y,normal.z);
     const map=(s,a)=>s===0||s===1?s:s<.5?r/a:1-r/a;
     t.setXY(i,map(t.getX(i),axis===0?d:w),map(t.getY(i),axis===1?d:h));
    }
   }
   cache.set(key,g);
  }
  add(g,c,x,y,z,rot,[w,h,d,r?4:2,r]);
 }
 function C(x,y,z,r,h,c,top=r,rot=0,segments=16){
  add(new T.CylinderGeometry(top,r,h,segments),c,x,y,z,rot);
 }
 function rod(a,b,r,c,top=r,segments=9){
  const A=V(...a),D=V(...b).sub(A),L=D.length();
  if(L<.0001)return;
  const mid=A.addScaledVector(D,.5),g=new T.CylinderGeometry(top,r,L,segments,1,false);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),D.normalize()));
  add(g,c,...mid.toArray());
 }
 function tube(points,r,c,segments=16,sides=7,loop=false){
  const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)),loop);
  add(new T.TubeGeometry(curve,segments,r,sides,loop),c);
 }
 function ring(x,y,z,r,thick,c,rot=0,segments=24){
  add(new T.TorusGeometry(r,thick,7,segments),c,x,y,z,rot);
 }
 function grid(u,v,coord,c,x=0,y=0,z=0,rot=0){
  const g=new T.PlaneGeometry(1,1,u,v),p=g.attributes.position;
  for(let i=0;i<p.count;i++)p.setXYZ(i,...coord((i%(u+1))/u,Math.floor(i/(u+1))/v));
  g.computeVertexNormals();add(g,c,x,y,z,rot);
 }
 // Squared-off soft forms, full dimensions. A slightly irregular seam is
 // preferable to perfectly flat upholstery.
 function soft(x,y,z,w,h,d,c,p=.68,rot=0,detail=16){
  const f=a=>Math.sign(a)*Math.pow(Math.abs(a),p);
  grid(detail,Math.max(6,Math.floor(detail/2)),(u,v)=>{
   const a=u*2*PI,b=(.5-v)*PI,k=f(Math.cos(b));
   return [w*.5*f(Math.sin(a))*k,h*.5*f(Math.sin(b)),d*.5*f(Math.cos(a))*k];
  },c,x,y,z,rot);
 }
 function lathe(x,y,z,points,c,rot=0,segments=20){
  add(new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),segments),c,x,y,z,rot);
 }
 function reflect(x,y,z,w,h,rot=0,tint=1){
  const trans=mat.clone().multiply(matrix(x,y,z,rot));
  planes.push({trans,w,h,tint,zone});
 }
 // Deterministic shelf packing, with a two-pixel bleed around every island.
 function pack(){
  patches.sort((a,b)=>b.h-a.h||b.w-a.w);
  let x=0,y=0,row=0;
  for(const p of patches){
   if(x+p.w+4>atlasSize){x=0;y+=row;row=0}
   if(y+p.h+4>atlasSize)throw Error('Flat 42 atlas overflow');
   p.x=x+2;p.y=y+2;row=Math.max(row,p.h+4);x+=p.w+4;
   for(let i=p.start;i<p.start+p.k*p.k;i++){
    const rel=V().fromArray(p.b.pos,i*3).sub(p.o);
    p.b.lm[2*i]=(p.x+.5+rel.dot(p.du)/p.du.lengthSq()*(p.w-1))/atlasSize;
    p.b.lm[2*i+1]=(p.y+.5+rel.dot(p.dv)/p.dv.lengthSq()*(p.h-1))/atlasSize;
   }
  }
  cache.clear();
 }
 return {B,C,rod,tube,ring,soft,lathe,grid,place,area,rand,block,hit,animate,reflect,
  obstacles,batches,actions,pivots,planes,patches,pack};
}
