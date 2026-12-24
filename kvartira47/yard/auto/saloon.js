import {dialUV,strip,switchUV} from './scales.js';
const ivory=0xece6cf,black=0x121315,vinyl=0x252424,chrome=0xb0ad9e,leather=0x87392a;


function seat(b,x,w,rear){
 const z=rear?1.008:.224;
 b.box(x,.429,z,w-.047,.196,.467,0x3a241f);
 for(let j=0;j<12;j++){
  const dx=x+(j-5.5)*w/12;
  const c=j<2||j>9?0x823a2d:0x9e4b34;
  const rise=.025*Math.pow(Math.abs(j-5.5)/5.5,3);
  b.box(dx,.519+rise,z,w/12-.002,.125,.486,c);
  b.box(dx,.524+rise,z-.241,w/12-.005,.103,.026,c);
  b.tube([dx,.575+rise,z-.226],[dx,.575+rise,z+.199],w/24,c,w/24,10);
  const back=z+.199;
  b.tube([dx,.552,back-rise],[dx,1.024,back+.139-rise],w/22,c,w/22,10);
  b.face([dx-w/24,.555,back-rise],[dx+w/24,.555,back-rise],[dx+w/24,1.04,back+.134-rise],[dx-w/24,1.04,back+.134-rise],c);
 }
 const base=z+.242;
 b.box(x,.772,base+.091,w-.032,.466,.116,0x5b261c);
 b.tube([x-w*.488,1.028,base+.072],[x+w*.488,1.028,base+.072],.055,leather,.055,14);
 for(const d of [-1,1]){
  b.line([[x+d*w*.47,.588,z-.215],[x+d*w*.47,.609,z+.152],[x+d*w*.47,.59,base-.032],[x+d*w*.47,1.024,base+.037]],.006,0xe2aa78);
 }
 if(rear)return;
 for(const s of [-1,1])b.line([[x+s*.072,1.02,base+.11],[x+s*.072,1.16,base+.11]],.009,chrome,8,'chrome');
 b.box(x,1.162,base+.095,.28,.143,.097,leather);
 for(const h of [1.107,1.218])b.tube([x-.139,h,base+.092],[x+.139,h,base+.092],.052,leather,.052,12);
}
function radio(b){
 b.box(0,.616,-.489,.328,.241,.136,black);
 b.box(0,.639,-.415,.292,.119,.014,chrome,'chrome');
 b.box(0,.639,-.406,.283,.108,.009,0x1c1b19);
 b.rect(0,.653,-.399,.195,.038,ivory,'face',strip(0,0,910,151));
 for(const s of [-1,1]){
  b.disk(s*.119,.637,-.393,.022,.024,chrome,'chrome');
  b.disk(s*.119,.637,-.376,.019,.024,vinyl);
  b.disk(s*.119,.637,-.363,.012,.002,chrome,'chrome');
 }
 for(let j=0;j<5;j++){
  const x=.036*(j-2);
  b.box(x,.606,-.388,.033,.024,.027,j===1?0x877b63:ivory);
  b.rect(x,.607,-.373,.014,.014,ivory,'label',switchUV(j+5));
 }
 b.box(0,.538,-.416,.164,.05,.012,0x333333);b.box(0,.552,-.406,.11,.009,.008,chrome,'chrome');
 b.disk(.12,.538,-.41,.02,.04,chrome,'chrome');
 b.disk(.12,.538,-.386,.017,.023,vinyl);
}
function wheel(part,root){
 const base=part(root,-.346,.862,-.243);
 base.disk(0,0,-.117,.055,.233,black);
 base.disk(0,0,-.172,.07,.068,vinyl);
 base.finish().rotation.x=-.26;
 const b=part(root,-.346,.862,-.243);
 b.ring(0,0,0,.201,.015,0x151619,'trim',84);
 b.ring(0,0,.012,.197,.0019,0x654733,'trim',76);
 b.disk(0,0,.002,.052,.036,vinyl);
 for(let j=0;j<66;j++){
  const a=j*Math.PI/33;
  b.disk(.20*Math.cos(a),.20*Math.sin(a),-.012,.009,.009,0x141519,'plain',7);
 }
 for(const s of [-1,1]){
  const p=(x,y,z)=>[s*x,y,z];
  b.face(p(.041,-.039,.014),p(.19,.021,.011),p(.19,.061,.011),p(.033,.046,.016),vinyl);
  b.face(p(.017,-.035,.024),p(.185,.027,.016),p(.185,.054,.016),p(.017,.029,.024),0x121216);
  b.line([p(.045,-.021,.026),p(.173,.031,.019)],.0027,chrome,5,'chrome');
  b.line([p(.039,.026,.022),p(.177,.05,.017)],.003,chrome,5,'chrome');
  b.line([p(.035,0,0),p(.18,.034,0)],.022,black,10);
 }
 b.box(0,0,.025,.177,.078,.025,black);
 b.box(0,.002,.039,.162,.064,.011,0x252526);
 for(let j=-4;j<=4;j++)for(const d of [-1,1])b.box(d*.047,j*.005,.046,.048,.002,.003,black);
 b.box(0,0,.046,.04,.057,.003,chrome,'chrome');
 b.rect(0,0,.049,.038,.055,ivory,'label',dialUV(6));
 const model=b.finish();model.rotation.x=-.26;
 return model;
}
function lever(part,root,s){
 const b=part(root,-.345+s*.053,.843,-.367);
 b.line([[0,0,0],[s*.128,.016,.012],[s*.181,.032,.029]],.006,black,8);
 b.tube([s*.15,.025,.024],[s*.215,.038,.038],.011,vinyl,.016,10);
 b.tube([s*.21,.037,.038],[s*.218,.039,.039],.016,chrome,.016,9,'chrome');
 return b.finish();
}
export function saloon(part,root,control){
 const b=part(root);
 const needles=[],switches=[];
 const wheelMesh=wheel(part,root),turn=lever(part,root,-1),wash=lever(part,root,1);
 // Footwells, ribbed rubber mats, tunnel, three pedals, stitched seats.
 b.box(0,.284,.133,1.515,.075,2.25,0x291919);
 b.box(0,.352,.063,.234,.172,1.259,0x3d2420);
 for(const s of [-1,1]){
  b.box(s*.409,.329,-.376,.469,.013,.602,0x151617);
  for(let j=-10;j<=10;j++)b.box(s*.409+.021*j,.337,-.376,.006,.007,.585,0x34302c);
  seat(b,s*.352,.528,false);
  b.box(s*.065,.498,.302,.053,.16,.062,black);
  b.box(s*.065,.581,.302,.044,.014,.049,0xb73821);
 }
 seat(b,0,1.406,true);
 for(const [x,size] of [[-.484,.072],[-.343,.081],[-.211,.048]]){
  b.line([[x,.621,-.73],[x,.418,-.605]],.016,0x373434);
  b.box(x,.409,-.585,size,.096,.028,black);
  for(let j=-4;j<=4;j++)b.box(x,.409+j*.01,-.568,size-.008,.004,.007,0x514947);
 }
 // Padded dash, brow, woodgrain insert and the three small gauges on the left.
 b.box(0,.803,-.772,1.445,.233,.466,0x1b1b1d);
 b.box(0,.939,-.76,1.438,.065,.443,vinyl);
 b.tube([-.712,.938,-.531],[.708,.938,-.531],.036,vinyl,.036,16);
 for(const x of [-.367,.367])for(let j=-1;j<=1;j++)b.box(x,.974,-.826+j*.013,.376,.006,.006,black);
 b.box(-.404,.881,-.534,.585,.2,.058,0x171513);
 b.rect(-.404,.87,-.493,.575,.161,0xa36b40,'wood');
 b.box(-.344,.958,-.654,.343,.128,.343,vinyl);
 b.rect(-.341,.96,-.48,.322,.099,0x965f37,'wood');
 b.tube([-.509,1.011,-.493],[-.184,1.011,-.493],.018,vinyl,.018,16);
 for(const s of [-1,1])b.line([[-.344+s*.2,.952,-.501],[-.344+s*.16,1.009,-.493]],.017,vinyl,10);
 b.box(-.404,.778,-.497,.584,.013,.013,chrome,'chrome');
 function needle(x,y,z,r,colour,w){
  const m=part(root,x,y,z);
  m.face([-w,-r*.21,0],[w,-r*.21,0],[w*.29,r,0],[-w*.29,r,0],colour,'needle');
  return m.finish();
 }
 for(const [i,x,y,r] of [[0,-.645,.898,.036],[1,-.562,.898,.036],[2,-.479,.898,.036],[3,-.366,.909,.065],[4,-.222,.909,.065],[5,0,.873,.046]]){
  const z=i>=3&&i!==5?-.472:i===5?-.506:-.481;
  b.disk(x,y,z-.009,r+.008,.029,black);
  b.ring(x,y,z+.007,r+.004,.0037,chrome,'chrome');
  b.disk(x,y,z+.008,r+.002,.006,0x262623);
  // A circular UV fan, so that the dial does not cover the corners of its bezel.
  const [l,d,h,u]=dialUV(i);
  const face=part(root,x,y,z+.012);
  face.disk(0,0,0,r,.001,0xffffff,'face',48);
  const geo=face.finish().children[0].geometry,uv=geo.attributes.uv,p=geo.attributes.position;
  for(let j=0;j<p.count;j++)uv.setXY(j,(l+h)/2+p.getX(j)*(h-l)/r*.5,(u+d)/2+p.getY(j)*(u-d)/r*.5);
  if(i===5){
   needles.push(needle(x,y,z+.014,r*.56,ivory,.0024),needle(x,y,z+.015,r*.81,ivory,.0014));
  }else needles.push(needle(x,y,z+.015,r*.87,i===3?0xfa7850:ivory,.00175));
  b.disk(x,y,z+.017,r*.112,.005,0x161614);b.disk(x,y,z+.02,r*.051,.003,chrome,'chrome');
 }
 for(const [x,c,m] of [[-.282,0x52ff76,'left'],[-.22,0x69bbff,'bulb'],[-.16,0x52ff76,'right'],[-.341,0xff5b27,'ignition']]){
  b.disk(x,.822,-.493,.01,.02,black);b.disk(x,.822,-.481,.0068,.005,c,m);
 }
 b.disk(-.292,.87,-.455,.009,.066,black);
 // Spherical air outlets, ventilation slides, four rocker switches.
 for(const s of [-1,1]){
  const v=part(root,s*.094,.956,-.55);
  v.disk(0,0,0,.05,.03,black);v.ring(0,0,.017,.047,.003,0x504e47);
  for(let j=-3;j<=3;j++)v.box(j*.011,0,.019,.005,.076-.004*j*j,.007,0x494943);
  v.finish().rotation.x=-.69;
 }
 for(let i=0;i<4;i++){
  const x=[-.645,-.566,-.488,.117][i],y=i===3?.759:.809,z=i===3?-.463:-.485;
  b.box(x,y,z,.05,.055,.024,black);
  const k=part(root,x,y,z+.01);
  k.box(0,0,0,.041,.043,.021,0x333333);
  k.rect(0,0,.011,.033,.035,ivory,'label',switchUV(i));
  switches.push(k.finish());
 }
 b.box(0,.758,-.501,.286,.084,.067,black);
 for(let i=0;i<2;i++){
  const y=.777-i*.038;
  b.box(-.02,y,-.466,.18,.014,.008,0x66625b);
  b.box(-.02,y,-.46,.18,.009,.007,black);
  b.box(.061-i*.164,y+.014,-.462,.02,.005,.012,i?0x669ab9:0xdd5a30);
 }
 const slider=part(root,-.092,.766,-.442);
 for(let i=0;i<2;i++)slider.box(-i*.009,.011-i*.038,0,.045,.014,.043,0xb8a287);
 const heat=slider.finish();
 radio(b);
 const hazard=part(root,-.119,.538,-.396);
 hazard.disk(0,0,0,.024,.032,0x922118);
 hazard.rect(0,0,.017,.035,.035,0xffffff,'label',switchUV(4));
 const alert=hazard.finish();
 // Key, chromed ignition barrel and a leather key fob.
 b.disk(-.472,.729,-.38,.024,.055,black);b.disk(-.472,.729,-.349,.018,.017,chrome,'chrome');
 const key=part(root,-.472,.729,-.343);
 key.box(0,0,.018,.008,.006,.046,chrome,'chrome');
 key.box(0,0,.043,.038,.03,.018,black);
 key.ring(0,-.022,.047,.014,.002,chrome,'chrome');key.box(0,-.066,.048,.035,.065,.009,0x69301d);
 key.rect(0,-.061,.054,.024,.036,ivory,'label',dialUV(6));
 const ignition=key.finish();
 // Passenger shelf and opening glovebox, with folded paper maps.
 b.box(.425,.686,-.544,.566,.036,.243,black);
 b.box(.426,.692,-.419,.56,.044,.012,vinyl);
 b.box(.426,.81,-.526,.501,.173,.043,0x0b0a08);
 b.box(.408,.749,-.495,.221,.027,.054,0xcebc94);
 const lid=part(root,.424,.728,-.46);
 lid.box(0,.091,0,.532,.186,.046,vinyl);
 lid.box(0,.049,.025,.523,.011,.008,chrome,'chrome');
 lid.box(-.13,.115,.024,.14,.035,.005,black);
 lid.rect(-.13,.115,.027,.129,.027,ivory,'label',strip(932,159,498,87));
 lid.disk(0,.132,.027,.016,.014,chrome,'chrome');
 lid.box(0,.132,.035,.003,.017,.003,black);
 const glove=lid.finish();
 b.box(0,.454,-.141,.159,.036,.183,black);
 for(let i=0;i<6;i++)b.tube([0,.46+i*.017,-.131],[0,.476+i*.017,-.131],.08-.01*i,vinyl,.069-i*.01,16);
 const stick=part(root,0,.533,-.13);
 stick.line([[0,0,0],[0,.136,.037],[0,.208,.083]],.011,chrome,10,'chrome');
 stick.tube([0,.2,.078],[0,.241,.101],.022,0x763218,.036,20);
 stick.disk(0,.247,.115,.034,.036,0xbd7436);
 const rose=part(root,0,.533,-.13);
 rose.disk(0,.247,.135,.03,.004,0xffffff,'label',32);
 const flower=rose.finish(),cap=flower.children[0].geometry;
 const coords=cap.attributes.position;
 for(let i=0;i<coords.count;i++)cap.attributes.uv.setXY(i,.875+coords.getX(i)*4,(.5+(coords.getY(i)-.247)*5.4));
 const gear=stick.finish();
 const brake=part(root,0,.456,.247);
 brake.line([[0,0,0],[0,.015,-.269]],.015,black,10);
 brake.tube([0,.013,-.119],[0,.015,-.272],.023,vinyl,.018,10);
 brake.tube([0,.015,-.27],[0,.015,-.293],.01,chrome,.009,8,'chrome');
 const handbrake=brake.finish();
 b.finish();
 for(const [id,x,y,z,r] of [
  ['engine',-.47,.704,-.308,.048],['left',-.594,.875,-.342,.046],['wiper',-.105,.88,-.329,.042],
  ['horn',-.346,.862,-.21,.096],['lights',-.645,.809,-.465,.033],['right',-.566,.809,-.465,.031],
  ['heat',-.031,.763,-.428,.067],['fan',.117,.759,-.44,.045],['hazard',-.119,.538,-.375,.039],
  ['glove',.426,.854,-.442,.134],['radio',0,.641,-.39,.11],['gear',0,.757,-.024,.056],['brake',0,.56,.043,.067],
  ['window',-.663,.739,-.435,.052],['exit',-.665,.825,-.179,.069],['light',0,1.36,.03,.06]
 ])control(id,x,y,z,r);
 return (s,clock,t)=>{
  const angles=[-72+s.fuel*144,-72+Math.max(0,s.temp-50)*1.8,-72+Math.min(8,s.rpm/860+1)*18,
   -132+264*s.rpm/8000,-132+264*Math.abs(s.speed)*3.6/180];
  for(let j=0;j<5;j++)needles[j].rotation.z=-(j<3&&!s.engine?-72:angles[j])*Math.PI/180;
  needles[5].rotation.z=-(clock/3600%12)*Math.PI/6;
  needles[6].rotation.z=-(clock/60%60)*Math.PI/30;
  wheelMesh.rotation.z=-s.steer*3.81;
  turn.rotation.z=-s.turn*.22;wash.rotation.z=-s.wipers*.12;
  [s.lights,s.turn===1,s.heater,s.fan].forEach((v,i)=>switches[i].rotation.x=v?.26:-.26);
  heat.position.x=-.092+s.heater*.149;alert.position.z=s.hazard?-.405:-.396;
  ignition.rotation.z=s.crank?-.95:s.engine?-.54:0;
  handbrake.rotation.x=s.brake?.46:0;flower.rotation.x=gear.rotation.x=s.reverse?.26:-.18;
  glove.rotation.x=s.lid*1.41;
 };
}
