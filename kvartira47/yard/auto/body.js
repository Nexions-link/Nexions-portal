import {Group} from '../../vendor/three.js';
import {strip,dialUV} from './scales.js';
const red=0xa33221,trim=0x151516,chrome=0xb4b1a8,ivory=0xd3bf9d;
const dark=0x281c1b,hide=0x753026,black=0x121213;

function tyres(part,root,s,z){
 const w=part(root,s*.68,.304,z);
 const disc=(x,x2,r,c,m='plain',to=r)=>w.tube([s*x,0,0],[s*x2,0,0],r,c,to,32,m);
 disc(-.096,.073,.304,0x202020);disc(.073,.11,.304,0x1f1e1e,'plain',.26);
 disc(.11,.116,.259,trim,'plain',.18);disc(.116,.124,.187,chrome,'chrome',.17);
 disc(.124,.129,.161,0x79766b);
 for(let j=0;j<10;j++){
  const a=j*Math.PI/5,y=Math.sin(a)*.133,v=Math.cos(a)*.133;
  w.tube([s*.128,y,v],[s*.133,y,v],.019,trim,.019,8);
 }
 disc(.131,.152,.109,chrome,'chrome',.101);disc(.152,.156,.101,chrome,'chrome',.06);
 return w.finish();
}
function doorPanel(part,parent,s,front,targets){
 // Driver's door is modelled around its front hinge.
 const z0=front?-.811:.222,z1=front?.206:1.148;
 const pivot=new Group();parent.add(pivot);
 const group=part(pivot),x=v=>s*v;
 const p=(u,y,z)=>[x(u),y,z];
 const f=(a,b,c,d,col,m)=>group.face(p(...a),p(...b),p(...c),p(...d),col,m);
 const width=z1-z0,mid=(z1+z0)/2;
 const box=(u,y,z,w,h,d,col,m)=>group.box(x(u),y,z,w,h,d,col,m);
 box(.763,.61,mid,.095,.53,width,red,'paint');
 box(.769,.889,mid,.072,.054,width,red,'paint');
 box(.794,.752,mid,.041,.152,width,red,'paint');
 box(.813,.766,mid,.015,.018,width,chrome,'chrome');
 box(.793,.37,mid,.03,.044,width,trim);
 box(.821,.827,z1-.138,.021,.047,.161,trim);
 box(.835,.832,z1-.138,.012,.021,.148,chrome,'chrome');
 box(.82,.799,z1-.135,.008,.012,.012,chrome,'chrome');
 const corners=front?[[.764,.92,z0],[.64,1.366,-.419],[.64,1.366,z1],[.764,.92,z1]]:
  [[.764,.92,z0],[.64,1.366,z0],[.64,1.366,.89],[.764,.92,z1]];
 const path=corners.map(v=>p(...v));
 group.line([...path,path[0]],.024,trim,8);
 group.line([...path,path[0]].map(([u,y,z])=>[u+.019*s,y,z]),.009,chrome,6,'chrome');
 let panePath=path;
 if(front){
  const a=[.763,.92,-.548],b=[.662,1.278,-.51];
  panePath=[p(...a),p(...b),path[2],path[3]];
  group.line([p(...a),p(...b)],.013,trim);
  f(corners[0],b,a,a,0xffffff,'glass');
  f(b,corners[1],corners[2],corners[2],0xffffff,'glass');
  group.line([p(.78,.924,-.715),p(.899,1.003,-.721)],.017,chrome,8,'chrome');
  box(.94,1.031,-.721,.166,.108,.053,trim);
  box(.94,1.031,-.692,.152,.095,.009,0x80939b,'chrome');
  // The two outside mirrors use the edges of the wide rear view.
  group.rect(x(.94),1.031,-.686,.15,.094,0xd5dada,'mirror',s<0?[0,0,.34,.97]:[.66,0,1,.97]);
 }
 const pane=part(pivot);
 pane.face(...panePath,0xffffff,'glass');
 const window=pane.finish();
 // Stamped door card, vinyl piping, lock pin, pull, handle and hand crank.
 box(.706,.625,mid,.028,.51,width-.024,hide);
 box(.707,.885,mid,.044,.073,width,trim);
 box(.682,.864,mid,.012,.009,width,chrome,'chrome');
 for(let i=0;i<15;i++)box(.689,.443,mid+width*(i-7)/16,.011,.108,width/18,0x61261c);
 for(const y of [.414,.506,.571,.802])box(.682,y,mid,.009,.004,width-.041,0xc17e56);
 const z=mid+.05;
 group.line([p(.675,.64,z-.206),p(.608,.644,z-.174),p(.604,.644,z+.133),p(.676,.748,z+.157)],.029,dark,10);
 group.line([p(.622,.62,z-.16),p(.621,.62,z+.142)],.004,chrome,6,'chrome');
 box(.682,.791,mid+.095,.042,.048,.131,trim);
 box(.656,.797,mid+.095,.023,.022,.102,chrome,'chrome');
 group.line([p(.713,.898,z1-.074),p(.713,.968,z1-.074)],.008,trim);
 const crank=part(pivot,x(.677),.724,mid-.154);
 crank.tube([0,0,0],[-s*.033,0,0],.023,chrome,.017,10,'chrome');
 crank.line([[-s*.034,0,0],[-s*.035,-.057,-.051]],.009,chrome,6,'chrome');
 crank.tube([-s*.033,-.057,-.051],[-s*.057,-.057,-.051],.014,trim,.016,12);
 const handle=crank.finish();
 group.finish();
 if(front&&s===-1){
  pivot.position.set(-.766,0,z0);
  for(const o of pivot.children){o.position.x+=.766;o.position.z-=z0}
  targets.pivot=pivot;targets.handle=handle;targets.window=window;
 }
}
export function body(part,root){
 const b=part(root),door={},wheels=[];
 for(const s of [-1,1]){
  const p=(x,y,z)=>[s*x,y,z];
  for(const z of [-1.22,1.22])wheels.push(tyres(part,root,s,z));
  for(const front of [true,false])doorPanel(part,root,s,front,door);
  // Pillars and rubber seals, roof rails, sills and seat belts.
  b.box(s*.758,.315,0,.123,.072,1.877,red,'paint');
  b.box(s*.724,.363,0,.068,.041,1.718,trim);
  b.line([p(.77,.908,.214),p(.642,1.377,.214)],.04,trim,7);
  b.line([p(.719,.373,.216),p(.73,.955,.215),p(.614,1.344,.215)],.018,0x45403a,6);
  b.line([p(.65,1.406,-.472),p(.65,1.406,1.016)],.012,chrome,6,'chrome');
  b.line([p(.767,.902,-.952),p(.635,1.38,-.46),p(.635,1.38,.964),p(.767,.907,1.374)],.034,red,9,'paint');
  b.face(p(.765,.913,1.13),p(.633,1.391,.89),p(.633,1.391,1.034),p(.765,.913,1.446),red,'paint');
  b.face(p(.768,.913,-.955),p(.653,1.371,-.437),p(.764,.913,-.794),p(.764,.913,-.794),red,'paint');
  b.box(s*.426,1.361,-.373,.437,.037,.167,0xb7a687);
  for(const z of [-.34,.617])b.line([p(.628,1.358,z-.084),p(.581,1.349,z-.081),p(.581,1.349,z+.081),p(.628,1.358,z+.084)],.011,0x504238);
  // Wheel arches and both wings. The doors occupy the middle of the sides.
  for(const a of [-1,1]){
   const lo=a===1?1.15:-2.013,hi=a===1?2.013:-.811;
   const arch=z=>.313+Math.sqrt(Math.max(0,.348**2-(z-1.22*a)**2));
   const cut=[[lo,arch(lo)]];
   for(let j=0;j<=20;j++){
    const z=1.22*a-.348*Math.cos(j*Math.PI/20);
    if(z>lo&&z<hi)cut.push([z,arch(z)]);
   }
   cut.push([hi,arch(hi)]);
   for(let j=1;j<cut.length;j++){
    const [z,y]=cut[j-1],[u,v]=cut[j];
    b.face(p(.798,y,z),p(.799,v,u),p(.808,.894,u),p(.808,.894,z),red,'paint');
    b.face(p(.798,y,z),p(.799,v,u),p(.523,v,u),p(.523,y,z),trim);
    b.line([p(.805,y,z),p(.805,v,u)],.011,red,5,'paint');
   }
   b.box(s*.809,.765,(lo+hi)/2,.012,.016,hi-lo,chrome,'chrome');
   b.box(s*.78,.902,(lo+hi)/2,.057,.043,hi-lo,red,'paint');
  }
  b.box(s*.5,.588,1.998,.445,.169,.081,trim);
  b.box(s*.756,.669,-1.764,.133,.067,.089,0xe59439,s<0?'left':'right');
  b.box(s*.43,.588,2.046,.277,.116,.012,0x982018,'paint');
  b.box(s*.636,.588,2.046,.111,.116,.012,0xff991a,s<0?'left':'right');
  b.box(s*.527,.664,-2.044,.457,.231,.053,trim);
  b.box(s*.57,.514,-2.054,.231,.046,.021,0xfb9729,s<0?'left':'right');
  for(const x of [.431,.631]){
   b.disk(s*x,.676,-2.075,.094,.052,chrome,'chrome');
   b.disk(s*x,.676,-2.104,.078,.01,ivory,'bulb');
   for(let k=-3;k<=3;k++)b.box(s*x+.018*k,.676,-2.111,.003,.143-Math.abs(k)*.015,.003,0x99865f,'chrome');
  }
  b.box(0,.394,2.064*s,1.653,.104,.094,chrome,'chrome');
  b.box(0,.396,2.115*s,1.665,.038,.014,trim);
  for(const v of [-1,1])b.box(v*.536,.406,s*2.123,.062,.158,.064,trim);
  b.at(0,s*(s<0?2.138:2.057),s<0?Math.PI:0,()=>{
   b.box(0,s<0?.386:.616,0,.515,.133,.02,black);
   b.rect(0,s<0?.386:.616,.012,.503,.121,0xffffff,'label',strip(930,0,598,150));
  });
 }
 // Windscreen, rear window, headliner and bodywork.
 for(const [lo,hi,mat] of [[-.958,-.46,'screen'],[1.432,.992,'glass']]){
  const v=[[-.757,.923,lo],[.757,.923,lo],[.63,1.382,hi],[-.63,1.382,hi]];
  b.face(...v,0xffffff,mat);
  b.line([...v,v[0]],.024,trim,8);
  b.line([...v,v[0]].map(([x,y,z])=>[x,y+.009,z+Math.sign(z)*.019]),.009,chrome,6,'chrome');
 }
 b.box(0,.576,-1.45,1.066,.62,1.145,trim);
 b.box(0,.576,1.611,1.078,.62,.785,dark);
 b.box(0,.624,-1.99,1.592,.53,.092,red,'paint');
 b.box(0,.624,1.99,1.592,.53,.061,red,'paint');
 b.box(0,.89,-1.49,1.546,.066,1.084,red,'paint');
 b.box(0,.889,1.714,1.543,.07,.608,red,'paint');
 b.box(0,.859,1.343,1.398,.074,.202,hide);
 for(const s of [-1,1]){
  b.box(s*.554,.925,-1.46,.027,.008,.99,red,'paint');
  for(let j=0;j<15;j++)b.box(s*(.165+.016*j),.926,-1.039,.008,.008,.083,trim);
 }
 b.box(0,.676,-2.048,.655,.232,.039,trim);
 for(let i=0;i<9;i++)b.rect(0,.576+.023*i,-2.072,.651,.006,chrome,'chrome');
 b.box(0,.678,-2.083,.063,.092,.021,0x902721);
 b.at(0,-2.095,Math.PI,()=>b.rect(0,.678,0,.061,.086,ivory,'label',dialUV(6)));
 b.box(0,1.408,.267,1.294,.066,1.497,red,'paint');
 b.box(0,1.385,.27,1.276,.043,1.427,ivory);
 for(let j=0;j<4;j++)b.box(0,1.364,-.209+j*.321,1.244,.008,.004,0x978871);
 b.box(0,1.354,.03,.137,.02,.088,trim);b.box(0,1.341,.03,.121,.016,.071,0xffedbe,'dome');
 b.line([[0,1.37,-.421],[0,1.291,-.535]],.011,trim,8);
 b.box(0,1.271,-.512,.258,.078,.037,trim);
 b.rect(0,1.271,-.491,.244,.064,0xc5d2cb,'mirror',[.11,.065,.89,.935]);
 b.flat(0,.012,0,2.51,5.55,0x180d09,'shade');b.flat(0,.014,0,2.25,4.92,0x140c09,'shade');
 b.finish();
 // Each arm and blade rotate on the actual inclined plane of the glass.
 const arms=[];
 for(const x of [-.216,.427]){
  const frame=part(root,x,.924,-.988);
  frame.disk(0,0,0,.018,.025,trim);
  const carrier=frame.finish();carrier.rotation.x=.825;
  const w=part(carrier);
  w.line([[0,0,0],[-.168,.036,0],[-.234,.065,0]],.007,trim,7);
  w.box(-.255,.067,0,.421,.018,.013,trim);
  w.box(-.255,.069,-.01,.308,.007,.006,0x646160,'chrome');
  arms.push(w.finish());
 }
 return s=>{
  door.pivot.rotation.y=-s.door*1.118;
  door.handle.rotation.x=s.window*12.56;
  const glass=door.window.children[0];
  glass.scale.y=1-s.window*.99;glass.position.y=.92*(1-glass.scale.y);
  wheels.forEach((w,i)=>{w.rotation.order='YXZ';w.rotation.y=i%2===0?-s.steer*.652:0;w.rotation.x=-s.travel/.304});
  for(const arm of arms)arm.rotation.z=-s.sweep*1.617;
 };
}
