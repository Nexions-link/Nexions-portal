import * as T from './vendor/three.js';
import {H,W,END,FRONT,WINDOW,N,STEP,doorPlan} from './stair-route.js?v=9';

const q=Math.PI/2;
function drawing(w,h,paint,repeat=true){
 const cn=document.createElement('canvas');cn.width=w;cn.height=h;
 paint(cn.getContext('2d'),w,h);
 const t=new T.CanvasTexture(cn);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
 if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;
 return t;
}
export function makeStairwell(){
 let seed=547;const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const scene=new T.Scene(), boxes=new Map(), rods=new Map(), labels=new Map();
 const lit=(color,map=null,roughness=.91)=>new T.MeshStandardMaterial({color,map,roughness});
 const basic=(color,map=null,alpha=false)=>new T.MeshBasicMaterial({color,map,transparent:alpha,depthWrite:!alpha});
 const cement=drawing(512,512,(c,w,h)=>{
  const d=c.createImageData(w,h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const k=4*(y*w+x), a=156+7*Math.sin(x*.024+Math.cos(y*.037))+5*Math.sin(y*.08+x*.017)+35*(r()-.5);
   d.data[k]=a+4;d.data[k+1]=a+2;d.data[k+2]=a-4;d.data[k+3]=255;
  }
  c.putImageData(d,0,0);
  for(let i=0;i<17000;i++){
   const x=r()*w,y=r()*h, a=r(),s=.35+r()*(i%13===0?5:1.6);
   c.fillStyle=a>.55?'rgba(246,239,216,.45)':'rgba(41,36,32,.32)';
   c.beginPath();c.ellipse(x,y,s,.55*s,r()*6,0,Math.PI*2);c.fill();
  }
  for(let i=0;i<12;i++){
   let x=r()*w,y=r()*h;
   c.beginPath();c.moveTo(x,y);
   for(let j=0;j<7;j++){x+=1+r()*11;y+=(r()-.63)*13;c.lineTo(x,y)}
   c.strokeStyle='rgba(53,45,38,.22)';c.lineWidth=.85;c.stroke();
  }
 });
 const plaster=drawing(256,256,(c,w,h)=>{
  c.fillStyle='#efe2ca';c.fillRect(0,0,w,h);
  for(let i=0;i<8200;i++){const a=r();c.fillStyle=a>.45?'#ab95782e':'#f9f0d477';c.fillRect(r()*w,r()*h,1+r()*3,1+r()*3)}
  for(let i=0;i<100;i++){const x=r()*w;c.fillStyle='#9c856329';c.fillRect(x,r()*h,.5+r()*1.7,r()*60)}
 });
 const grain=drawing(128,256,(c,w,h)=>{
  c.fillStyle='#decaaf';c.fillRect(0,0,w,h);
  for(let i=0;i<610;i++){const x=r()*w;c.strokeStyle=i%2?'#85624648':'#fff6d452';c.beginPath();c.moveTo(x,0);c.bezierCurveTo(x-3,85,x+4,165,x,h);c.lineWidth=.25+r()*1.8;c.stroke()}
 });
 const m={con:lit(0xd0c8b7,cement),riser:lit(0xa6a198,cement),edge:lit(0x918672,cement),
  white:lit(0xe5ddd0,plaster),green:lit(0x7d9281,plaster),stripe:lit(0x707c6c),night:lit(0x52483e,plaster),
  steel:lit(0x333632),wood:lit(0x8e5938,grain,.62),flaked:lit(0xa4a28d,plaster),glass:basic(0xa8becd),
  bulb:basic(0xffe6af),brass:lit(0xa38558,null,.47),black:lit(0x272925),mail:lit(0x626e64),
  ash:lit(0x58554c),butt:lit(0xc9a477),paper:lit(0xdbd1b5),tape:lit(0x9b834e),
  mat:[lit(0x774231,grain,.8),lit(0x798263,plaster),lit(0x704835,grain,.58),lit(0x505652,plaster),lit(0x925f37,grain)],
  trim:[lit(0x5b3928),lit(0x61694e),lit(0x512d20),lit(0x383c37),lit(0x694427)]};
 const obj=new T.Object3D(), vec=new T.Vector3(), middle=new T.Vector3(), up=new T.Vector3(0,1,0);
 const boxGeo=new T.BoxGeometry(1,1,1),radGeo=new T.CylinderGeometry(1,1,1,8);
 function add(map,material){
  if(!map.has(material))map.set(material,[]);
  obj.updateMatrix();map.get(material).push(obj.matrix.clone());
 }
 function box(x,y,z,a,b,d,material,rot=0){
  obj.position.set(x,y,z);obj.rotation.set(0,rot,0);obj.scale.set(a,b,d);add(boxes,material);
 }
 function beam(a,b,width,material){
  vec.fromArray(b).sub(middle.fromArray(a));const len=vec.length();
  obj.position.copy(middle).addScaledVector(vec,.5);obj.quaternion.setFromUnitVectors(up,vec.normalize());
  obj.scale.set(width,len,width);add(rods,material);
 }
 function decal(x,y,z,w,h,rot,key,paint,unlit=false){
  if(!labels.has(key)){
   const t=drawing(512,256,paint,false);
   labels.set(key,unlit?basic(0xffffff,t,true):new T.MeshStandardMaterial({map:t,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
  }
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),labels.get(key));
  mesh.position.set(x,y,z);mesh.rotation.y=rot;scene.add(mesh);return mesh;
 }
 function inscription(x,y,z,w,h,rot,text,{ink='#323330',align='center',style='bold 95px Arial',angle=0}={}){
  return decal(x,y,z,w,h,rot,text,(c,W,H)=>{
   c.translate(W/2,H/2);c.rotate(angle);c.font=style;c.fillStyle=ink;c.textAlign=align;c.textBaseline='middle';
   c.fillText(text,0,0,W-22);
  });
 }
 function buildWall(x,z,l,rot,base,dy=H){
  box(x,base+.562,z,l,1.124,.13,m.green,rot);
  box(x,base+1.134,z,l,.021,.132,m.stripe,rot);
  box(x,base+1.133+(dy-1.133)/2,z,l,dy-1.133,.13,m.white,rot);
 }
 function floorDoor(d,y){
  const u=(x,h,z,w,t,l,mat)=>box(d.x+x*Math.cos(d.rot)+z*Math.sin(d.rot),y+h,d.z-x*Math.sin(d.rot)+z*Math.cos(d.rot),w,t,l,mat,d.rot);
  const c=m.trim[d.style], door=m.mat[d.style];
  u(0,1.075,.026,.97,2.15,.095,c);u(0,1.037,.083,.83,2.05,.035,door);
  for(let s of [-1,1])u(s*.446,1.062,.081,.053,2.12,.032,c);
  u(0,2.098,.088,.952,.064,.045,c);
  if(d.style===0||d.style===2){
   for(const [h,a] of [[.49,.62],[1.445,.75]]){u(0,h,.107,.63,a,.024,c);u(0,h,.123,.555,a-.074,.017,door)}
  }else if(d.style===3){
   for(let i=1;i<5;i++)u(0,.35+i*.286,.106,.755,.006,.003,c);
  }else if(d.style===1){
   for(const s of [-1,1])u(s*.26,1.055,.112,.015,1.92,.012,c);
  }else {
   for(let i=-3;i<=3;i++)u(i*.103,1.01,.108,.009,1.87,.008,c);
  }
  u(.241,.997,.12,.099,.218,.019,c);u(.227,1.066,.161,.112,.022,.066,m.brass);u(.242,.984,.148,.029,.035,.01,m.black);
  u(0,1.5,.128,.021,.023,.02,m.brass);
  u(.0,1.764,.126,.159,.087,.013,d.number===47?m.brass:m.black);
  inscription(d.x+.142*Math.sin(d.rot),y+1.767,d.z+.142*Math.cos(d.rot),.151,.081,d.rot,String(d.number),
   {ink:d.number===47?'#2d2119':'#ede7cf',style:'bold 164px Arial'});
 }
 const rail=(a,b,x,y0,y1)=>{
  beam([x,y0+.865,a],[x,y1+.865,b],.025,m.steel);
  beam([x,y0+.909,a],[x,y1+.909,b],.037,m.wood);
  const count=10;
  for(let j=0;j<=count;j++){const v=j/count,z=a+(b-a)*v,y=y0+(y1-y0)*v;
   beam([x,y+.025,z],[x,y+.87,z],j%count===0?.016:.009,m.steel);}
 };
 for(let i=0;i<5;i++){
  const y=i*H,hallD=END-FRONT;
  box(W/2,y-.12,FRONT+hallD/2,W,.24,hallD,m.con);
  box(W/2,y-.007,FRONT+.005,W,.014,.026,m.edge);
  box(W/2,y+2.458,FRONT+hallD/2,W,.042,hallD,m.white);
  buildWall(W/2,END,W,0,y);buildWall(W,END/2,END,q,y);buildWall(0,END/2,END,q,y);
  // Wall toward the stair shaft (right-hand service strip).
  box(2.94,y+1.35,1.57,.14,2.7,3.15,m.white);
  box(2.86,y+.55,1.57,.02,1.1,3.15,m.green);
  box(3.84,y+1.35,3.11,1.81,2.7,.15,m.white);
  box(3.84,y+.55,3.2,1.81,1.1,.035,m.green);
  for(const d of doorPlan(i))floorDoor(d,y);
  for(const d of doorPlan(i).filter(d=>d.rot===Math.PI)){
   box(d.x,y+.006,END-.49,.72,.012,.33,i%2?m.wood:m.night);
   for(let k=0;k<8;k++)box(d.x,y+.013,END-.62+k*.031,.68,.003,.008,m.black);
  }
  // Old porcelain lamp and exposed braided electric cable.
  box(2.8,y+2.401,4.18,.27,.11,.21,m.flaked);box(2.8,y+2.336,4.18,.226,.025,.166,m.bulb);
  beam([2.8,y+2.43,4.18],[2.8,y+2.43,5.38],.009,m.black);
  beam([2.8,y+2.43,5.38],[2.8,y+1.12,5.38],.009,m.black);
  box(2.8,y+1.12,5.34,.14,.18,.07,m.flaked);
  inscription(3.55,y+1.69,3.224,1.10,.53,0,(i+1)+' ЭТАЖ',{ink:'#536053',style:'bold 104px Arial'});
  for(let j=0;j<15;j++){
   const x=.25+r()*(W-.5),h=.14+r()*.84;
   box(x,y+h,END-.067,.011+r()*.108,.004+r()*.025,.004,j%3===0?m.flaked:m.stripe);
  }
  if(i===0){
   box(.122,1.066,4.64,.132,2.13,1.23,m.black);
   for(const z of [4.354,4.93]){
    box(.196,1.018,z,.038,2.03,.557,m.mail);
    box(.219,1.378,z,.017,.456,.307,m.black);
    box(.23,1.378,z,.013,.391,.253,m.glass);
    box(.237,1.394,z,.017,.367,.019,m.black);
   }
   box(.252,1.01,4.66,.102,.048,.161,m.brass);
   box(.309,.008,4.64,.46,.016,1.11,m.black);
   inscription(.173,2.277,4.64,.92,.44,q,'ПАРАДНАЯ №3',{ink:'#536053',style:'bold 80px Arial'});
   for(let row=0;row<2;row++)for(let col=0;col<5;col++){
    const x=3.19+.26*col,h=.96+.29*row;
    box(x,h,3.291,.247,.265,.132,m.mail);
    box(x,h+.044,3.359,.145,.013,.008,m.black);
    box(x+.065,h-.062,3.362,.029,.03,.01,m.brass);
   }
   inscription(3.69,1.51,3.24,1.10,.49,0,'ПОЧТА',{ink:'#536053',style:'bold 91px Arial'});
  }else if(i===1){
   inscription(2.38,y+1.49,END-.07,1.41,.7,Math.PI,'Саша + Лена',{ink:'#54433e',style:'italic 88px cursive',angle:-.13});
   inscription(.071,y+.974,3.82,1.08,.54,q,'СПАРТАК',{ink:'#733b36',style:'bold italic 91px Arial',angle:.11});
   box(4.4,y+1.43,3.228,.34,.46,.017,m.paper);
   inscription(4.4,y+1.43,3.241,.33,.32,0,'СУББОТНИК',{ink:'#5d402c',style:'bold 56px Arial',angle:.03});
  }else if(i===3){
   inscription(2.6,y+1.43,END-.07,1.43,.58,Math.PI,'НЕ ХЛОПАЙ!',{ink:'#583d32',style:'italic bold 73px Arial',angle:.05});
  }
  if(i===4)continue;
  const mid=y+H/2;
  box(1.48,mid-.095,WINDOW/2,2.95,.19,WINDOW,m.con);
  box(1.5,mid+2.033,-.037,3,1.314,.2,m.white);
  box(1.5,mid+.364,-.037,3,.728,.2,m.green);
  box(.38,mid+1.042,-.037,.76,.635,.2,m.white);
  box(2.65,mid+1.042,-.037,.70,.635,.2,m.white);
  box(1.51,mid+.74,.093,1.92,.105,.369,m.flaked);
  for(const x of [.782,1.496,2.22])box(x,mid+1.049,.101,.054,.61,.106,m.flaked);
  box(1.501,mid+1.355,.092,1.495,.055,.12,m.flaked);box(1.501,mid+.946,.108,1.435,.032,.10,m.flaked);
  box(1.504,mid+1.038,-.18,1.48,.61,.015,m.glass);
  for(const [x,offset,slope] of [[.753,0,1],[2.187,H/2,-1]]){
   // Continuous cast-concrete soffit under the individual stair noses.
   obj.position.set(x,y+offset+H/4-.095,(WINDOW+FRONT)/2);
   obj.rotation.set(slope*Math.atan2(H/2,FRONT-WINDOW),0,0);
   obj.scale.set(1.397,.151,Math.hypot(H/2,FRONT-WINDOW));
   add(boxes,m.riser);
  }
  for(let j=0;j<N;j++){
   const z=FRONT-(j+.5)*STEP;
   const left=y+(j+1)*H/(2*N),right=y+H/2+(N-j)*H/(2*N);
   for(const [x,h,edge] of [[.753,left,1],[2.187,right,-1]]){
    box(x,h-.087,z,1.41,.174,STEP+.001,m.con);
    box(x,h-.027,z+edge*STEP*.496,1.414,.053,.015,m.riser);
    box(x,h+.002,z+edge*STEP*.41,1.382,.004,.027,m.edge);
    for(let k=0;k<3;k++)box(x+(r()-.5)*1.3,h-.008,z+edge*STEP*.497,.016+r()*.06,.014+r()*.015,.005,m.edge);
   }
  }
  rail(FRONT,WINDOW,1.46,y+.066,mid);rail(WINDOW,FRONT,1.52,mid+.06,y+H);
  if(i===0||i===1){
   const x=i===0?1.95:.988,z=.167,b=mid+.809;
   beam([x,b-.01,z],[x,b+.028,z],.081,m.ash);
   const inner=new T.Mesh(new T.TorusGeometry(.073,.010,7,18),m.ash);inner.rotation.x=-q;inner.position.set(x,b+.031,z);scene.add(inner);
   for(let j=0;j<6;j++){
    const xx=x-.04+r()*.085,zz=z-.052+r()*.10;
    beam([xx,b+.032,zz],[xx+.019,b+.036,zz+.012],.005,m.butt);
    beam([xx+.018,b+.036,zz+.011],[xx+.025,b+.037,zz+.016],.005,m.paper);
   }
  }
 }
 box(W/2,4*H+2.61,1.49,W,.15,3.25,m.white);
 // Compile the repeated stairs, hardware and architectural trim into instanced draw calls.
 for(const [map,geo] of [[boxes,boxGeo],[rods,radGeo]])for(const [mat,matrices] of map){
  const mesh=new T.InstancedMesh(geo,mat,matrices.length);matrices.forEach((v,i)=>mesh.setMatrixAt(i,v));mesh.computeBoundingSphere();scene.add(mesh);
 }
 box(1.5,.65,-.037,3,1.3,.2,m.green);
 const outdoors=basic(0xffffff);
 for(let i=0;i<4;i++){
  const panel=new T.Mesh(new T.PlaneGeometry(1.41,.591),outdoors);panel.position.set(1.501,(i+.5)*H+1.052,-.15);scene.add(panel);
  const haze=new T.Mesh(new T.PlaneGeometry(1.41,.59),new T.MeshBasicMaterial({color:0xb3c3cf,opacity:.09,transparent:true,depthWrite:false}));
  haze.position.copy(panel.position);haze.position.z=.036;scene.add(haze);
 }
 const ambient=new T.HemisphereLight(0xffebcc,0x89766d,1.45);scene.add(ambient);
 const fill=new T.DirectionalLight(0xffecc9,1.16);fill.position.set(-2,6,6);scene.add(fill);
 const blue=new T.DirectionalLight(0xc2dcff,.55);blue.position.set(1,4,-3);scene.add(blue);
 return {scene,update(actual,yard){
  if(yard&&outdoors.map!==yard){
   // Share the apartment's seasonal image pixels, not its shading or transform.
   outdoors.map=yard;outdoors.needsUpdate=true;
  }
  outdoors.color.setRGB(.22+.78*actual.daylight,.26+.74*actual.daylight,.33+.67*actual.daylight);
  blue.intensity=.14+actual.daylight*.62;ambient.intensity=1.28+actual.daylight*.22;
 }};
}
