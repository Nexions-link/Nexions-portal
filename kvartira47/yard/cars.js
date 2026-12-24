import {sign} from './maps.js?v=31';
import {scale} from './mesh.js';
import {home,stalls} from './road.js';
const trim=0x151617,chrome=0x8a8980,glass=0x223036;
const halfTurn=Math.PI/2;
// Static cars face local +Z. Leave two of the eight outer spaces free.
const parking=[
 [0,home.yaw+Math.PI,0x943628],
 [1,-halfTurn+.036,0xc3bc97],
 [4,-halfTurn-.037,0x336155],
 [8,-halfTurn-.026,0x4a7288],
 [5,halfTurn+.043,0x994f21],
 [6,halfTurn-.036,0xdacfb9],
 [2,-halfTurn+.036,0x52615f],
 [9,0,0xa6afa4],[10,Math.PI,0x803a22]
];
function wheel(b,s,z,hub){
 const axis=(x,y=.307,dz=0)=>[s*x,y,z+dz];
 const disk=(a,d,r,to,c,mat)=>b.tube(axis(a),axis(d),r,c,to,20,mat,false);
 disk(.57,.604,.258,.309,trim);
 disk(.604,.757,.309,.309,0x232220);
 disk(.757,.787,.309,.261,0x262524);
 disk(.787,.791,.261,.191,0x161619);
 disk(.791,.797,.191,.172,chrome,'chrome');
 b.tube(axis(.789),axis(.792),.173,0x7c776a,.17,16);
 for(let j=0;j<8;j++){
  const k=j*Math.PI/4,dy=.306+.139*Math.cos(k),dz=.139*Math.sin(k);
  b.tube(axis(.792,dy,dz),axis(.794,dy,dz),.021,trim,.023,6);
 }
 disk(.79,.809,.113,.09,hub,'chrome');
 b.tube(axis(.805),axis(.818),.09,hub,.061,14,'chrome');
 b.contact(s*.701,z,.47,.748,.91);
}
function car(b,color,id){
 const estate=id===2||id===4,square=id===1||id===3||id===6;
 const hub=square?0x383d40:0xa7a69e;
 const tail=estate?-1.975:-1.418,roof=estate?-1.836:-.984;
 const front=.486,top=1.395,high=.934;
 const paint=(a,d,e,f,c=color)=>b.face(a,d,e,f,c,'car');
 // Cabin, gasket strips, stamped roof and rain gutter.
 for(const s of [-1,1]){
  const side=(x,y,z)=>[s*x,y,z];
  const line=(points,r,c,m)=>b.line(points.map(([x,y,z])=>side(x,y,z)),r,c,5,m);
  const wind=(a,d,e,f)=>{
   b.face(a,d,e,f,glass,'windshield');
   b.line([a,d,e,f,a],.018,trim,5);b.line([a,d,e],.009,chrome,4,'chrome');
  };
  const A=side(.756,high,1.068),B=side(.633,top,front),C=side(.633,top,roof),D=side(.756,high,tail);
  paint(A,B,C,D);
  const cap=side(.769,high+.014,1.016);
  wind(cap,side(.653,top-.024,front-.041),side(.653,top-.024,-.223),side(.769,high+.014,-.223));
  wind(side(.769,high+.014,-.278),side(.653,top-.024,-.278),side(.653,top-.024,-.904),side(.769,high+.014,estate?-1.065:-1.248));
  if(estate)wind(side(.768,high+.016,-1.12),side(.652,top-.026,-.968),side(.652,top-.026,-1.767),side(.768,high+.016,-1.884));
  line([[.782,high+.016,.628],[.679,1.288,.575]],.013,trim);
  line([[.784,high,tail],[.784,high,1.079]],.014,chrome,'chrome');
  line([[.654,top,roof],[.654,top,front]],.016,chrome,'chrome');
  paint(B,side(.559,1.445,front-.061),side(.559,1.445,roof+.044),C);
  // Fender cutouts follow the tyres, leaving real gaps at the front and rear.
  const path=[[-2.014,.352],[-1.592,.295]];
  for(const w of [-1.216,1.206]){
   for(let j=0;j<=12;j++){
    const a=Math.PI*j/12;
    path.push([w-.353*Math.cos(a),.307+.365*Math.sin(a)]);
   }
   wheel(b,s,w,hub);
  }
  path.push([2.022,.368]);
  for(let j=1;j<path.length;j++){
   const [u,h]=path[j-1],[v,k]=path[j];
   const a=side(.796,h,u),d=side(.796,k,v);
   paint(a,d,side(.812,.825,v),side(.812,.825,u),scale(color,.88));
   b.face(a,d,side(.534,k,v),side(.534,h,u),trim);
   if(k>.314||h>.314)b.line([a,d],.014,scale(color,.87),5,'car');
  }
  paint(side(.812,.825,-2.014),side(.812,.825,2.022),side(.77,.941,2.018),side(.77,.941,-2.012));
  line([[.819,.781,-1.961],[.819,.781,1.983]],.013,chrome,'chrome');
  line([[.803,.331,-.865],[.803,.331,.845]],.024,trim);
  for(const z of [-.237,.776])line([[.781,.939,z],[.82,.817,z],[.806,.319,z]],.007,trim);
  line([[.779,.938,-1.203],[.82,.817,-1.18],[.808,.664,-1.091]],.007,trim);
  for(const z of [-.94,-.046]){
   b.box(s*.816,.846,z,.027,.038,.164,trim);
   b.box(s*.837,.853,z,.026,.024,.146,chrome,'chrome');
  }
  line([[.778,.934,.804],[.908,1.014,.781]],.019,trim);
  b.box(s*.944,1.044,.785,.144,.113,.062,square?trim:chrome,'chrome');
  b.box(s*.944,1.044,.749,.13,.093,.012,0x6a7679,'windshield');
  // Front and rear glass.
  const low=s>0?1.075:tail,up=s>0?front:roof;
  paint([-.644,top,up],[.644,top,up],[.559,1.445,up-s*.06],[-.559,1.445,up-s*.06]);
  const a=[-.744,.941,low],d=[.744,.941,low],e=[.628,top,up],f=[-.628,top,up];
  b.face(a,d,e,f,glass,'windshield');b.line([a,d,e,f,a],.023,trim,6);
  b.line([a,d,e,f,a],.012,chrome,6,'chrome');
  b.box(0,.452,s*2.047,1.64,.114,.097,chrome,'chrome');
  b.box(0,.452,s*2.101,1.653,.04,.018,trim);
  for(let j of [-1,1])b.box(j*.563,.458,s*2.099,.06,.174,.066,trim);
  b.at(0,0,s<0?Math.PI:0,()=>{
   b.box(0,s>0?.344:.659,2.068,.543,.141,.039,trim);
   sign(b,8+(id%7),0,s>0?.344:.659,2.09,.524,.123);
  });
  b.box(s*.565,.696,-2.032,.342,.162,.053,trim);
  b.box(s*.523,.697,-2.069,.224,.121,.018,0x962416,'car');
  b.box(s*.692,.697,-2.07,.087,.121,.021,0xd38626,'car');
  b.box(s*.551,.576,2.04,.221,.07,.025,0xe78923,'car');
  b.box(s*.814,.714,1.736,.021,.058,.092,0xe58713);
 }
 b.box(0,.578,0,1.079,.573,4.025,trim);
 b.box(0,.653,-1.998,1.59,.54,.058,color,'car');
 b.box(0,.664,2.001,1.59,.543,.058,color,'car');
 b.box(0,.913,1.557,1.552,.062,.976,color,'car');
 b.box(0,.917,(tail-2.018)/2,1.545,.054,2.019+tail,color,'car');
 b.box(0,1.417,(roof+front)/2,1.153,.058,front-roof,color,'car');
 b.box(0,.755,2.035,1.468,.237,.021,trim);
 for(let i=0;i<7;i++)b.rect(0,.668+i*.029,2.052,.749,.009,chrome,'chrome');
 b.box(0,.759,2.065,.056,.084,.025,0x792512,'chrome');
 for(const s of [-1,1]){
  if(square){
   b.box(s*.559,.746,2.057,.344,.169,.049,0xcabf9d,'chrome');
   b.box(s*.723,.746,2.085,.053,.169,.01,0xc78138);
  }else for(let k=0;k<2;k++){
   const x=s*(.465+k*.182);
   b.tube([x,.748,2.049],[x,.748,2.078],.093,chrome,.093,14,'chrome');
   b.tube([x,.748,2.078],[x,.748,2.106],.078,0xb8ad8a,.057,14,'chrome');
  }
  const x=s*.314;
  b.line([[x-.201,.962,1.073],[x-.036,.999,1.039],[x+.24,.996,1.039]],.012,trim,4);
 }
 b.contact(0,0,2.57,5.81,.76);b.contact(0,0,1.917,4.4,.72);
 b.block(0,0,1.698,4.17);
}
export function cars(b,hasDriver=false){
 parking.forEach(([spot,yaw,c],id)=>{
  if(hasDriver&&id===0)return;
  const {x,z}=stalls[spot];
  b.at(x,z,yaw,()=>car(b,c,id));
 });
 b.flush();
}
