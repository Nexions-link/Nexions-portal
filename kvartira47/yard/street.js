import {court} from './court.js';
import {avenue,bay,innerZ,outerZ,recess,ring,stalls} from './road.js';
import {random,scale} from './mesh.js';
import {sign} from './maps.js?v=31';
const red=0xb64627,ochre=0xe1ae4d,blue=0x367781,green=0x3b7057,steel=0x6f7976;
export const swingFrame=[-4.73,.633,-.162],sandpit=[3.578,4.296,-.25],pivot=2.226;
export const benches=[[-5.8,5.49,Math.PI-.2],[-7,-4,.71],[8.1,-4.56,-.801],[8.834,3.89,-1.83]];
export function swingSeat(b,x=0){
 for(const a of [-1,1]){
  const u=x+.344*a;
  b.line([[u,pivot,0],[u,.501,0],[u,.501,.224]],.021,x===0?red:green,7);
  b.line([[u,.503,-.197],[u,.884,-.191],[u,.856,.175],[u,.507,.18]],.017,green);
 }
 for(let i=0;i<3;i++)b.box(x,.522,.148-i*.137,.693,.043,.131,i%2?ochre:red);
 b.box(x,.761,-.186,.678,.194,.039,red);
}
function swings(b,moving){
 // Three rounded tubular frames like those in the Oryol newsreel.
 for(let j=-1;j<=1;j++){
  const x=j*1.58,clr=j===0?blue:ochre;
  const arch=[];
  for(let i=0;i<=16;i++){
   const a=i*Math.PI/16;
   arch.push([x-.766*Math.cos(a),1.936+.672*Math.sin(a),0]);
  }
  b.line(arch,.048,clr,9,'paint');
  for(const a of [-1,1]){
   const k=x+.766*a;
   b.tube([k,.035,0],[k,1.941,0],.049,j===0?blue:red,.047,9,'paint');
   b.tube([k,.025,0],[k,.157,0],.101,0xaaa390,.083,8,'concrete');
   b.block(k,0,.15,.15);b.contact(k,0,.54,.52);
   const u=x+.344*a;
   b.tube([u,2.226,-.066],[u,2.226,.065],.061,steel,.061,8);
  }
  b.line([[x-.679,pivot,0],[x+.679,pivot,0]],.034,clr,7);
  if(j||!moving)swingSeat(b,x);
  b.contact(x,0,.968,1.58,.42);b.block(x,0,.736,.486);
 }
}
function slide(b){
 for(let j=0;j<7;j++){
  const y=.203+j*.23,x=-1.922+j*.111;
  b.box(x,y,0,.167,.044,.648,scale(ochre,.94+.008*j),'paint');
  b.contact(x,0,.644,1.15,.095);
 }
 b.box(-.9,1.596,0,.732,.069,.729,blue,'paint');
 const profile=[[-.565,1.607],[-.311,1.553],[.206,1.3],[1.644,.353],[1.915,.229],[2.159,.199],[2.56,.209]];
 for(let i=1;i<profile.length;i++){
  const [x,y]=profile[i-1],[u,v]=profile[i];
  b.face([x,y,.32],[u,v,.32],[u,v,-.32],[x,y,-.32],0x938e86,'chrome');
  for(const a of [-1,1]){
   b.face([x,y-.045,.322*a],[u,v-.045,.322*a],[u,v+.119,.322*a],[x,y+.119,.322*a],red,'paint');
   b.line([[x,y+.111,.322*a],[u,v+.111,.322*a]],.019,0xcc6131);
  }
 }
 for(const a of [-1,1]){
  const z=.341*a;
  b.line([[-2.02,.045,z],[-1.263,1.602,z],[-.53,1.602,z]],.047,blue);
  b.line([[-1.93,.26,z],[-1.93,.791,z],[-1.22,2.171,z],[-.65,2.171,z],[-.431,2.01,z],[-.431,1.603,z]],.024,red);
  for(const x of [-1.183,-.574,1.845]){
   b.line([[x,.041,z],[x,x>0?.265:1.608,z]],.041,green);
   b.contact(x,z,.35,.43);
  }
  b.box(-.9,1.884,z,.661,.401,.038,ochre,'paint');
 }
 b.contact(.29,0,5.41,1.156,.29);b.block(.29,0,4.605,.737);
}
function sandbox(b){
 b.flat(0,.132,0,2.66,2.419,0xffe3a8,'sand');
 for(const a of [-1,1]){
  b.box(0,.171,1.202*a,2.734,.238,.091,blue,'paint');
  b.box(0,.29,1.202*a,2.77,.049,.229,ochre,'paint');
  b.box(1.308*a,.177,0,.082,.228,2.365,green,'paint');
  b.box(1.308*a,.29,0,.227,.046,2.194,red,'paint');
 }
 b.tube([0,.119,0],[0,2.22,0],.075,0xe7d7ae,.074,12,'paint');
 const rim=i=>[1.117*Math.cos(i*Math.PI/8),1.985,1.117*Math.sin(i*Math.PI/8)];
 for(let j=0;j<16;j++){
  const top=[0,2.652,0];
  b.face(rim(j+1),rim(j),top,top,[red,ochre,blue,ochre][(j>>1)%4],'paint');
  b.line([rim(j),rim(j+1)],.019,red);
 }
 b.tube([0,2.626,0],[0,2.768,0],.081,red,.011);
 b.tube([.727,.13,.776],[.727,.323,.776],.09,0xc0351e,.124,12);
 b.tube([.727,.323,.776],[.727,.332,.776],.105,0x793429,.105,12);
 b.line([[.613,.27,.77],[.66,.413,.77],[.79,.413,.77],[.841,.27,.77]],.009,ochre);
 b.box(-.606,.147,.566,.081,.047,.284,blue);
 b.box(-.606,.159,.38,.132,.049,.152,red);
 b.contact(0,0,3.52,3.29,.53);b.block(0,0,2.806,2.65);
}
function carousel(b){
 b.tube([0,.02,0],[0,1.05,0],.087,red,.081,10);
 b.tube([0,.247,0],[0,.331,0],1.147,green,1.15,28,'paint');
 for(let j=0;j<4;j++)b.at(0,0,j*Math.PI/2,()=>{
  b.line([[0,.869,0],[.769,.869,0],[.945,.725,0],[.945,.33,0]],.028,ochre,8);
  b.box(.606,.52,.468,.481,.054,.261,red,'paint');
  for(const x of [.459,.738])b.line([[x,.331,.47],[x,.51,.47]],.026,red);
 });
 b.block(0,0,1.88,1.88);b.contact(0,0,2.391,2.391,.73);
}
export function playground(b,moving=false){
 b.at(...swingFrame,()=>swings(b,moving));
 b.at(3.156,-.401,.663,()=>slide(b));
 b.at(...sandpit,()=>sandbox(b));
 b.at(-1.277,-3.893,.191,()=>carousel(b));
 b.flush();
}
function bench(b,paint){
 for(const a of [-1,1]){
  const x=.807*a;
  b.line([[x,.04,.244],[x,.467,.169],[x,.467,-.193],[x,.049,-.261]],.038,0x313c30,7);
  b.line([[x,.417,-.198],[x,.961,-.304]],.033,0x313c30,7);
  b.contact(x,0,.521,.781);
 }
 for(let j=0;j<4;j++)b.box(0,.502,.159-j*.111,2.093,.046,.101,scale(paint,.86+j*.044),'paint');
 for(let j=0;j<2;j++){
  b.box(0,.746+j*.145,-.211-j*.032,2.097,.121,.042,paint,'paint');
  for(const a of [-1,1])b.tube([a*.807,.747+j*.145,-.211-j*.032],[a*.807,.747+j*.145,-.177-j*.032],.012,0x403b2a,.012,6);
 }
 b.block(0,-.052,2.086,.58);b.contact(0,0,2.371,1.029,.48);
}
export function lamp(b,glows){
 b.tube([0,.01,0],[0,5.78,0],.128,0xc8c7bb,.074,10,'concrete');
 b.tube([0,.044,0],[0,1.11,0],.136,0xe4dac1,.121,10,'paint');
 b.line([[0,5.42,0],[.22,5.864,0],[.441,6.043,0],[1.257,6.169,0]],.037,steel);
 b.box(1.198,6.171,0,.721,.164,.29,0x534e43,'paint');
 b.box(1.205,6.046,0,.579,.099,.228,0xffdc92,'lit');
 glows.push([...b.point(1.199,0),5.97,4.43]);
 b.block(0,0,.258,.258);b.contact(0,0,.893,.86);
}
function kerbs(b,r){
 const {cx,cz,radius,half}=ring;
 function line(x,z,u,v){
  const length=Math.hypot(u-x,v-z),n=Math.ceil(length);
  b.at((x+u)/2,(z+v)/2,Math.atan2(z-v,u-x),()=>{
   for(let i=0;i<n;i++)b.box(((i+.5)/n-.5)*length,.044+r()*.012,0,length/n-.008,.095,.126,scale(0xc1b59e,.89+r()*.11),'concrete');
  });
 }
 function edge(sx,sz,base,slot){
  const pts=[[1.17,base]];
  if(slot){
   const {start,end,taper,depth}=slot;
   pts.push([start-taper,base],[start,base+depth],[end,base+depth],[end+taper,base]);
  }
  pts.push([cx,base]);
  for(let i=1;i<pts.length;i++){
   const [x,z]=pts[i-1],[u,v]=pts[i];
   line(sx*x,sz*z,sx*u,sz*v);
  }
 }
 for(const sx of [-1,1])for(const sz of [-1,1]){
  edge(sx,sz,outerZ,{start:bay.x-bay.length,end:bay.x+bay.length,taper:bay.taper,depth:bay.depth});
  edge(sx,sz,innerZ,sx<0&&sz>0?{start:-recess.x-recess.half,end:-recess.x+recess.half,
   taper:recess.taper,depth:-recess.depth}:null);
  for(const rad of [radius-half,radius+half]){
   const n=Math.ceil(rad*Math.PI/1.85);
   let x=sx*(cx+rad),z=sz*cz;
   line(x,sx>0&&rad>radius?sz*avenue.throat:0,x,z);
   for(let j=1;j<=n;j++){
    const a=j*Math.PI/(2*n),u=sx*(cx+rad*Math.cos(a)),v=sz*(cz+rad*Math.sin(a));
    line(x,z,u,v);x=u;z=v;
   }
  }
 }
}
function markSpaces(b,r){
 // Worn corner markings and crossbars. Leave the entrances to the bays flush.
 for(const {x,z,w,d} of stalls)b.at(x,z,d>w?Math.PI/2:0,()=>{
  const l=Math.max(w,d)/2-.062,h=Math.min(w,d)/2-.13;
  for(const a of [-1,1]){
   b.flat(l*a,.011,0,.092,2*h,scale(0xf8eac5,.83+.14*r()),'paint');
   for(const k of [-1,1])b.flat((l-.32)*a,.011,h*k,.72,.088,0xe9dfc6,'paint');
  }
 });
}
function lineDryer(b){
 for(let side of [-1,1]){
  const x=2.76*side;
  b.line([[x,.037,0],[x,2.32,0]],.032,green);
  b.line([[x,2.32,-.67],[x,2.32,.67]],.037,green);
  b.block(x,0,.15,.15);b.contact(x,0,.6,.6);
 }
 for(const a of [-1,0,1]){
  b.line([[-2.775,2.345,a*.58],[0,2.227,a*.58],[2.775,2.345,a*.58]],.008,0x817b64,4);
 }
 for(let i=0;i<4;i++){
  let x=i*1.052-1.47;
  b.rect(x,1.64+Math.abs(x)*.043,.58,.942,1.171,[0xb5c3ce,0xe4e0ce,0xb88e6e,0xd9d5cb][i],'curtain');
  for(let a of [-1,1])b.box(x+a*.36,2.226+Math.abs(x)*.044,.585,.03,.105,.036,red);
 }
 b.block(0,.581,4.18,.031);
}
export function street(b,glows){
 const r=random(8295);
 b.flat(16,.002,0,96,100,0xffffff,'ground');
 b.at(court.x,court.z,court.yaw,()=>b.flat(0,court.y,0,court.width,court.depth,0xf9eedc,'chalk'));
 kerbs(b,r);markSpaces(b,r);
 for(const a of [-1,1]){
  for(const d of [-1,1])b.at(14.82*d,7.82*a,d>0?Math.PI:0,()=>lamp(b,glows));
  for(const x of [-18.62,-9.9,9.97,18.62])b.at(x,(Math.abs(x)>17?17.4:18.04)*a,a>0?Math.PI:0,()=>bench(b,a>0?green:blue));
 }
 for(const [x,z,yaw] of benches)
  b.at(x,z,yaw,()=>bench(b,scale(0xa34d29,.94+r()*.06)));
 b.at(-15.76,-3.84,1.19,()=>lineDryer(b));
 for(const [x,z] of [[-6.69,11.936],[15.38,-12.982],[-23.56,-2.3],[22.73,6.8]]){
  b.tube([x,.004,z],[x,.014,z],.382,0x433f38,.382,22);
  b.tube([x,.013,z],[x,.019,z],.328,0x68594b,.328,22);
  for(let i=-4;i<=4;i++)b.box(x,.021,z+.062*i,.578-.018*i*i,.006,.021,0x322e28);
 }
 // A line between windows carries the old radio distribution cable.
 for(const d of [-1,1]){
  const line=[];
  for(let i=0;i<=16;i++)line.push([18*d+i*.042,14.117-1.67*Math.sin(Math.PI*i/16),-20+i*2.5]);
  b.line(line,.013,0x29241c,4);
 }
 sign(b,15,-1.68,1.29,-19.976,.866,.196);
 b.flush();
}
