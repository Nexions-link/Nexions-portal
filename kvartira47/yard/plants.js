import {random,scale} from './mesh.js';
import {roadEdge} from './road.js';
function leafFan(b,p,a,size,col,slope){
 const x=Math.cos(a)*size*.5,z=Math.sin(a)*size*.5;
 const dx=-2*z*Math.sin(slope),dz=2*x*Math.sin(slope),dy=size*Math.cos(slope);
 const [cx,cy,cz]=p,shade=scale(col,.69);
 b.face([cx-x,cy,cz-z],[cx+x,cy,cz+z],[cx+x+dx,cy+dy,cz+z+dz],[cx-x+dx,cy+dy,cz-z+dz],
  [shade,shade,col,col],'branch');
}
function tree(b,h,r,birch){
 const base=birch?.139:.19,mat=birch?'birch':'bark';
 const bark=birch?0xfffdeb:0xa49181;
 const hue=birch?0xe4ec9c:[0xa4c87d,0xe3dda2,0xadc797][Math.floor(r()*3)];
 const dx=(r()-.5)*1.29,dz=(r()-.5)*1.37;
 b.block(0,0,base*1.8,base*1.8);
 b.contact(0,0,1.358,1.24,.64);b.contact(0,0,6.62,7.58,.23);
 let last=[0,0,0],prev=base*1.33;
 for(let i=0;i<9;i++){
  const t=(i+1)/9,rad=base*(1.-.88*t);
  const p=[dx*t+(r()-.5)*t*.49,t*h,dz*t+(r()-.5)*t*.47];
  b.tube(last,p,prev,bark,rad,8,mat,false);
  if(i===0&&!birch)b.tube(last,p,prev+.003,0xd4ccad,rad+.004,8,'paint',false);
  last=p;prev=rad;
  if(p[1]<2.18)continue;
  for(let j=0;j<3;j++){
   const a=2.35*i+j*2.09+r()*.74,len=(1.25+r()*1.91)*(1.2-.56*t)*h/10.;
   const u=Math.sin(a)*len,v=Math.cos(a)*len;
   const joint=[p[0]+u*.431,p[1]+len*(.26+.42*r()),p[2]+v*.431];
   b.tube(p,joint,.047*(1.1-.61*t),0x695542,.026,5,'plain',false);
   for(let k=-1;k<=1;k+=2){
    const end=[p[0]+u*.84-v*.236*k,joint[1]+len*(r()-.29),p[2]+v*.84+u*.236*k];
    b.tube(joint,end,.026,0x64503f,.008,4,'plain',false);
    const tone=scale(hue,.72+.28*r());
    leafFan(b,end,a+k*.47,1.39+r()*.99,tone,(r()-.5)*2.878);
    leafFan(b,end,a+k*1.62,1.33+r()*.876,tone,(r()-.5)*2.86);
    leafFan(b,joint,a+k*.93,1.751+r()*.67,tone,k*(1.024+r()*.432));
   }
  }
 }
}
function shrub(b,r,h){
 b.contact(0,0,h*1.73,h*1.47,.42);
 for(let j=0;j<10;j++){
  const a=j*2.4,u=h*(.1+.32*r())*Math.cos(a),v=h*(.1+.32*r())*Math.sin(a);
  const end=[u,.21*h,v];
  b.tube([0,.024,0],end,.012,0x57392c,.009,4,'plain',false);
  leafFan(b,end,a,h*(.72+r()*.48),r()>.5?0xb4cf93:0xc5cf7a,r()-.5);
 }
}
export function plants(b){
 const r=random(66314);
 const trees=[
  [-18.48,15.93,11],[-23.7,16.87,9],[-25.4,12.84,10],[-2.26,17.63,10.3],[2.15,16.65,11.2],[24.11,15.97,10.3],[19.12,15.94,11.5],
  [-24,-16.5,9.1],[-18.34,-16,10.1],[-25.72,-12.762,9.5],[-2.08,-16.31,11.1],[2.06,-15.81,10.4],[24.74,-15.469,9.01],[18.6,-15.767,11.01],
  [-26.84,-4.1,9.6],[-26.94,4.76,11.72],[27.036,-3.2,8.2],[27.16,5.82,10.21],
  [-12.3,6.146,11.45],[-9.67,6.94,9.71],[8.92,7.11,12.22],[11.12,5.01,11.11],[18.28,2.06,9.41],
  [-8.75,-4.96,10.32],[-4.04,-7.46,10.91],[2.79,-7.28,8.967],[8.19,-6.791,12.47],[16.77,-5.97,11.2],[-18.3,4.03,11.15],[-19.095,-6.19,10.7],
  [43.86,-16.41,10.3],[43.41,14.84,10.8],[54.16,-9.62,10.27],[54.01,6.28,9.9],[54.18,16.68,10.2],
  [43.71,-5.91,9.23],[43.63,5.27,11.13]
 ];
 for(let j=0;j<trees.length;j++){
  const [x,z,h]=trees[j];b.at(x,z,r()*6.28,()=>tree(b,h,r,j%3!==1));
  if(j%8===7)b.flush();
 }
 for(let i=0;i<93;i++){
  const x=r()*54-27,z=(r()>.5?1:-1)*(12.584+r()*4.33);
  if(roadEdge(x,z)<.68||Math.abs(x)<2.612||Math.abs(Math.abs(x)-21.35)<1.81)continue;
  b.at(x,z,0,()=>shrub(b,r,.62+r()*.59));
 }
 for(let i=0;i<75;i++){
  const z=r()*15-7.5,x=(r()>.5?1:-1)*(10.805+r()*8.79);
  if(roadEdge(x,z)<.62||Math.abs(z-.19*x-1.25+.8*Math.cos(.31*x))<.94)continue;
  b.at(x,z,0,()=>shrub(b,r,.635+r()*.633));
 }
 b.flush();
 // Tufts only on the verges and around the island. Keep paths and parking clear.
 for(let j=0;j<7300;j++){
  const x=r()*57.5-28.75,z=r()*36-18,X=Math.abs(x),Z=Math.abs(z);
  if(roadEdge(x,z)<.1)continue;
  if(X<20&&Z<9){
   if(Math.hypot((x+.65)/10,(z-.8)/6)<1)continue;
   if(Math.abs(x+.55*Math.sin(.45*z))<.774||Math.abs(z-.19*x-1.25+.8*Math.cos(.31*x))<.776)continue;
  }else if(X<1.42||Math.abs(X-21.35)<1.461||X>25&&Math.abs(Z-9.15)<1.51)continue;
  const a=r()*6.28,h=.062+r()*.19;
  for(let k=0;k<3;k++){
   const dx=h*.86*Math.sin(a+k*2.12),dz=h*.86*Math.cos(a+k*2.12);
     b.face([x-dx,-.014,z-dz],[x+dx,-.014,z+dz],[x+dx+dz*.24,h,z+dz-dx*.24],[x-dx+dz*.24,h,z-dz-dx*.24],
    [0xb6be89,0xb1b875,0xffffcf,0xfff9cd],'grass');
  }
 }
 b.flush();
}
