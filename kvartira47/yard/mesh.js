import * as T from '../vendor/three.js';

// Small static details share indexed buffers. One draw per texture in each
// section, regardless of how many bricks, railings or leaves the section holds.
export function random(seed){
 return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
}
export const scale=(rgb,k)=>[16,8,0].reduce((value,s)=>
 value+(Math.min(255,Math.round(((rgb>>s)&255)*k))<<s),0);
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{const d=Math.hypot(...a)||1;return a.map(x=>x/d)};
const up=[0,1,0],uv01=[0,0,1,1];
export function builder(scene,materials,route,shade){
 const parts=new Map(),origin=[0,0,1,0];
 let [ox,oz,c,s]=origin,energy=0,jointIndex;
 function at(x,z,yaw,fn){
  const save=[ox,oz,c,s];
  [ox,oz]=point(x,z);
  const C=Math.cos(yaw),S=Math.sin(yaw);
  [c,s]=[c*C-s*S,s*C+c*S];
  fn();
  [ox,oz,c,s]=save;
 }
 function point(x,z){return [ox+c*x+s*z,oz-s*x+c*z]}
 function block(x,z,w,d,porch=false){route.block(...point(x,z),w,d,Math.atan2(s,c),porch)}
 function contact(x,z,w,d,opacity=.58){shade(...point(x,z),w,d,opacity,-Math.atan2(s,c))}
 function light(value){energy=value}
 function joint(index){jointIndex=index}
 function face(a,b,f,d,col,mat='plain',uv=uv01,normals){
  let g=parts.get(mat);
  if(!g){
   g={p:[],n:[],uv:[],color:[],e:[],i:[]};parts.set(mat,g);
  }
  const idx=g.p.length/3;
  const n=normals?null:unit(cross(sub(b,a),sub(d,a)));
  const pts=[a,b,f,d];
  for(let i=0;i<4;i++){
   const [x,y,z]=pts[i],[nx,ny,nz]=normals?normals[i]:n;
   g.p.push(ox+c*x+s*z,y,oz-s*x+c*z);
   g.n.push(Math.round((nx*c+nz*s)*127),Math.round(ny*127),Math.round((nz*c-nx*s)*127));
   const rgb=Array.isArray(col)?col[i]:col;
   g.color.push((rgb>>16)&255,(rgb>>8)&255,rgb&255);
   g.e.push(Math.round(energy*255));
   if(jointIndex!==undefined)(g.joints??=[]).push(jointIndex);
  }
  const [l,j,r,k]=uv;
  g.uv.push(l,j,r,j,r,k,l,k);
  g.i.push(idx,idx+1,idx+2);
  if(d!==f)g.i.push(idx,idx+2,idx+3);
 }
 function rect(x,y,z,w,h,col,mat,uv){
  const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2;
  face([l,b,z],[r,b,z],[r,t,z],[l,t,z],col,mat,uv);
 }
 function flat(x,y,z,w,d,col,mat,uv){
  const l=x-w/2,r=x+w/2,b=z+d/2,t=z-d/2;
  face([l,y,b],[r,y,b],[r,y,t],[l,y,t],col,mat,uv);
 }
 function box(x,y,z,w,h,d,col,mat,top=col){
  const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,z0=z-d/2,z1=z+d/2;
  rect(x,y,z1,w,h,col,mat);
  face([r,b,z0],[l,b,z0],[l,t,z0],[r,t,z0],col,mat);
  face([r,b,z1],[r,b,z0],[r,t,z0],[r,t,z1],col,mat);
  face([l,b,z0],[l,b,z1],[l,t,z1],[l,t,z0],col,mat);
  flat(x,t,z,w,d,top,mat);
  face([l,b,z0],[r,b,z0],[r,b,z1],[l,b,z1],col,mat);
 }
 function tube(a,b,ra,col,rb=ra,sides=8,mat='plain',caps=true){
  const axis=unit(sub(b,a)),u=unit(cross(axis,Math.abs(axis[1])>.96?[1,0,0]:up)),v=cross(axis,u);
  const end=(p,n,r)=>[p[0]+r*n[0],p[1]+r*n[1],p[2]+r*n[2]];
  let prev=u,lo=end(a,u,ra),hi=end(b,u,rb);
  for(let j=1;j<=sides;j++){
   const t=j*2*Math.PI/sides,cs=Math.cos(t),sn=Math.sin(t);
   const n=[0,1,2].map(i=>cs*u[i]+sn*v[i]),l=end(a,n,ra),h=end(b,n,rb);
   face(lo,l,h,hi,col,mat,[(j-1)/sides,0,j/sides,1],[prev,n,n,prev]);
   if(caps){
    face(hi,h,b,b,col,mat);
    face(l,lo,a,a,col,mat);
   }
   lo=l;hi=h;prev=n;
  }
 }
 function line(points,r,col,sides=6,mat){
  for(let i=1;i<points.length;i++)tube(points[i-1],points[i],r,col,r,sides,mat,false);
 }
 function flush(){
  for(const [name,b] of parts){
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
   geo.setAttribute('normal',new T.Int8BufferAttribute(b.n,3,true));
   geo.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));
   geo.setAttribute('tint',new T.Uint8BufferAttribute(b.color,3,true));
   geo.setAttribute('energy',new T.Uint8BufferAttribute(b.e,1,true));
   if(b.joints)geo.setAttribute('joint',new T.Uint8BufferAttribute(b.joints,1));
   geo.setIndex(b.i);geo.computeBoundingBox();
   const mesh=new T.Mesh(geo,materials(name));
   mesh.name=name;mesh.matrixAutoUpdate=false;
   mesh.renderOrder=name==='pane'?3:name==='lace'?2:name==='ground'?-1:0;
   scene.add(mesh);
  }
  parts.clear();
 }
 return {at,point,block,contact,light,joint,face,rect,flat,box,tube,line,flush};
}
