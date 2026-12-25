import {buildings,BAY} from './route.js?v=31';
import {room} from './rooms.js?v=34';
import {atHome} from './routine.js?v=34';
import {sign} from './maps.js?v=31';
import {random,scale} from './mesh.js';

const H=2.7,base=.52;
const rails=[0x748378,0x7a867b,0x6a7c89,0x9e7961,0x698d8d,0x3e635d,0xb7aa98];
const frames=[0xd9d0b5,0xe4dfc8,0xf0e8cf,0xe3d9c2,0xe7d7b6,0x88634b,0xe9e1d3];
function balcony(b,y,r){
 const paint=rails[Math.floor(r()*rails.length)],glazed=r()<.34;
 b.box(0,y-.014,.507,2.71,.143,1.08,0xc9b8a1,'concrete');
 b.box(0,y+.556,1.023,2.598,.757,.055,paint,'paint');
 for(let i=-9;i<=9;i++)b.rect(i*.134,y+.556,1.055,.022,.75,scale(paint,.82));
 for(const a of [-1,1]){
  b.box(a*1.288,y+.542,.517,.048,.788,.988,paint,'paint');
  b.box(a*1.288,y+.991,.538,.049,.052,1.047,0x474940);
  b.box(a*1.288,y+.527,1.022,.043,.985,.048,0x474940);
 }
 b.box(0,y+.994,1.019,2.649,.056,.065,0x494333);
 if(glazed){
  const wood=r()>.5?0x87654c:0xc7bda4;
  b.rect(0,y+1.795,1.018,2.544,1.51,0x526268,'windshield');
  b.box(0,y+2.598,.51,2.68,.069,1.123,wood);
  for(let i=-2;i<=2;i++)b.rect(.642*i,y+1.796,1.044,.056,1.56,wood);
  for(const a of [-1,1])b.box(1.29*a,y+1.797,.503,.038,1.6,1.025,0x60665e,'windshield');
 }else if(r()>.47){
  b.line([[-1.25,y+1.52,.96],[0,y+1.441,.96],[1.25,y+1.52,.96]],.008,0x49413a,4);
  for(let j=0;j<3;j++)b.rect(j*.61-.71,y+1.128,1.062,.488,.704,[0x9a6358,0xc2cad9,0xddd4ba][j],'curtain');
 }
}
function windowBay(b,y,f,index,r,stair,hasBalcony,resident){
 const h=1.464,w=stair?1.48:1.687,cy=y+1.524;
 const color=frames[Math.floor(r()*frames.length)];
 const dark=scale(color,.62),z=-.132;
 if(!stair)room(b,y,f,index,r,resident);
 else{
  b.light(.425);
  b.rect(0,cy,-.343,w+.42,h+.24,0x8c937f,'curtain');
  b.rect(0,cy+.39,-.333,.29,.127,0xffefcf,'lit');b.light(0);
 }
 for(const a of [-1,1]){
  b.box(a*(w/2-.034),cy,z,.075,h,.116,color);
  b.box(0,cy+a*(h/2-.033),z,w,.068,.122,color);
  b.box(a*(w/2+.044),cy,-.123,.094,h+.045,.24,0xcaba9d,'concrete');
 }
 b.box(0,cy+h/2+.036,-.113,w+.01,.086,.231,0xbeb299,'concrete');
 b.box(0,cy-h/2-.029,-.123,w+.14,.064,.548,0xb1aba0,'paint');
 const split=stair?0:(index%2?1:-1)*.211;
 b.box(split,cy,z+.011,.08,h-.09,.089,color);
 if(stair)b.box(0,cy+.295,z,w,.05,.089,dark);
 else{
  const a=split>0?1:-1;
  b.box(a*.53,cy+.266,z,.604,.053,.089,color);
  if(f<2){
   b.rect(a*.233,cy-.01,z+.057,.024,.142,0x554632);
   b.box(a*.235,cy,z+.08,.018,.093,.045,0xc7bfa4);
  }
 }
 b.rect(0,cy,z-.004,w-.042,h-.042,0xffffff,'pane');
 if(hasBalcony)balcony(b,y,r);
}
// Reuse the original stairwell's notices and handwriting, including the
// door reminder and the missing-cat poster. Coordinates refer to the print atlas.
function clipping(b,x,y,z,w,h,l,t,r,d){
 b.rect(x,y,z,w,h,0xffffff,'print',[l/670,1-d/720,r/670,1-t/720]);
}
function door(b,no,entry,home,glows){
 const green=home?0x925f3d:[0x443b32,0x48655e,0x536b71,0x72473c][entry-1];
 b.box(0,.081,.833,2.65,.136,1.69,0xe1d8ce,'concrete');
 b.block(0,.842,2.66,1.75,true);b.block(0,.16,2.04,.394);
 b.contact(0,.558,3.84,3.42,.67);
 b.box(0,1.246,.139,2.124,2.42,.303,0x35342f);
 for(let i=0;i<2;i++){
  const w=home?.915:(i?.755:1.078),x=home?(i?.463:-.463):(i?.552:-.39);
  b.box(x,1.216,.297,w,2.138,.061,green,'paint');
  if(home){
   const wood=0x593720;
   b.box(x,1.738,.334,.742,.842,.052,wood,'wood');
   b.light(.378);
   b.rect(x,1.738,.362,.675,.769,0xc3ceca,'frost');
   b.light(0);
   b.rect(x,1.842,.37,.695,.027,wood);
   for(const j of [-1,0,1])b.rect(x+j*.171,1.738,.371,.019,.785,wood);
   b.box(x,.756,.333,.732,.755,.046,wood,'wood');
   b.rect(x,.756,.357,.664,.683,0xcb9062,'wood');
  }else for(let j=0;j<6;j++)b.rect(x-w*.416+j*w/6,1.215,.329,.009,2.072,scale(green,.63));
  b.rect(x,.274,.333,w-.017,.239,0x555447,'paint');
 }
 b.box(-.008,1.173,.353,.107,.286,.052,0x26231e);
 b.line([[-.013,1.271,.377],[-.013,1.274,.449],[-.013,1.072,.449],[-.013,1.071,.377]],.017,0xcdc9ad,8,'chrome');
 for(const a of [-1,1]){
  b.box(a*1.036,1.2,.314,.116,2.481,.143,0x5c5240,'paint');
  b.line([[a*1.172,1.97,.049],[a*1.172,2.648,1.471]],.033,0x464035);
 }
 b.box(0,2.705,.821,2.89,.143,1.795,0xd9cabe,'concrete');
 b.box(0,2.79,.823,2.933,.044,1.84,0x645e54);
 b.box(0,2.538,.855,.272,.142,.274,0xffdb90,'lit');
 glows.push([...b.point(0,.91),2.488,1.63]);
 sign(b,entry-1,0,2.381,.302,1.061,.258);
 sign(b,4+(no-10)/2,-1.692,2.222,.035,.963,.252);
 b.box(1.579,1.47,.08,.793,.923,.087,0x483623,'wood');
 // Four different cards, with some tear-off strips already gone.
 for(let i=0;i<4;i++){
  const left=144*((i+entry)%4);
  clipping(b,1.403+i%2*.361,1.242+.445*(i>>1),.132,.318,.402,left+4,3,left+138,175);
 }
 if(home){
  clipping(b,-.464,1.72,.373,.308,.133,487,362,611,413);
  clipping(b,-1.622,1.215,.009,.408,.334,575,2,663,81);
  clipping(b,1.806,.824,.007,.48,.176,3,432,143,479);
  b.tube([-.027,2.097,.398],[-.027,2.139,.399],.028,0x4d362b);
  for(let i=-6;i<=6;i++)b.box(i*.12,.154,.798,.056,.014,.551,0x514535);
  b.box(0,.153,.794,1.584,.006,.567,0x292923);
 }
}
function building(b,desc,id,glows,homes){
 const {n,entries,first,no}=desc,r=random(231+id),width=n*BAY;
 const brick=id!==2&&id!==5,skin=brick?'brick':'concrete';
 const tint=[0xe6d2ae,0xeed3a2,0xd7d3c5,0xd8c9b4,0xd8c9b4,0xddd7ce][id];
 for(let j=0;j<n;j++){
  const bay=j-(n-1)/2,x=bay*BAY,entry=entries.indexOf(bay);
  const hall=entry>=0,bal=!hall&&entries.some(e=>Math.abs(e-bay)===2);
  b.at(x,0,0,()=>{
   const step=brick?2:3;
   const wall=(l,r,low,top,color=tint)=>{
    b.rect((l+r)*.5,(low+top)*.5,0,r-l,top-low,color,skin,
     [(x+l)/step,low/step,(x+r)/step,top/step]);
   };
   // The end bays meet the perpendicular blocks. Use a solid corner
   // instead of letting a pair of rooms intersect along the party wall.
   if(j===0||j===n-1){
    wall(-BAY/2-.002,BAY/2+.002,0,14.14);
    if(id>=2)b.box(Math.sign(x)*BAY/2,7.03,-.2,.45,14.16,.401,tint,skin);
    return;
   }
   const w=hall?.74:.8435;
   const pass=desc.arch&&bay===0;
   if(!pass)b.rect(0,base*.5,.006,BAY,base+.04,0x9b9691,'concrete',[0,0,1.85,.325]);
   if(!pass&&!hall&&j%2){
    b.rect(.07,.301,.012,.639,.258,0x26211e);
    for(let i=-3;i<=3;i++)b.rect(.07+i*.081,.301,.021,.021,.255,0x746f65);
   }
   for(let f=0;f<5;f++){
    const y=base+f*H;
    if(pass&&!f)continue;
    if(hall&&!f){
     wall(-BAY/2,BAY/2,y,y+H);
     door(b,no,first+entry,id===0&&entry===1,glows);
     continue;
    }
    const color=scale(tint,.953+.047*r());
    wall(-BAY/2,BAY/2,y,y+.792,color);
    wall(-BAY/2,-w,y+.792,y+2.256,color);
    wall(w,BAY/2,y+.792,y+2.256,color);
    wall(-BAY/2,BAY/2,y+2.256,y+H,color);
    if(!brick){
     b.rect(0,y+.022,.006,BAY,.034,0x69675e);
     b.rect(-BAY/2,y+H/2,.005,.029,H,0x858279);
    }
    const index=(j+id+f*2)%6,balcony=bal&&f>0;
    const resident=!hall&&atHome(id,j,f,index%3,balcony);
    windowBay(b,y,f,index,r,hall,balcony,resident);
    if(resident){
     const [x,z]=b.point(resident.dx,resident.dz);
     homes.push({...resident,x,y:y+resident.height,z,yaw:desc.yaw+resident.turn,wall:desc.yaw});
    }
   }
   if(j%6===1){
    b.line([[1.26,14.28,.27],[1.26,13.75,.14],[1.26,.556,.14],[1.26,.211,.383]],.078,0x777668,10,'paint');
    for(let i=0;i<7;i++)b.tube([1.26,.733+i*2,.14],[1.26,.798+i*2,.14],.086,0x544d40,.086,8,'plain',false);
   }
  });
 }
 b.box(0,14.127,.06,width+.22,.19,.532,0xe2dfcf,'concrete');
 b.box(0,14.325,-4.82,width+.32,.249,10.58,0x555249,'paint');
 for(let i=-2;i<=2;i++){
  const x=i*width*.184;
  b.box(x,14.843,-2.54,1.02,1.06,.781,0xc6baa7,'brick');
  b.box(x,15.371,-2.54,1.146,.105,.926,0x686763);
  b.line([[x+1.85,14.21,-.355],[x+1.85,16.47,-.355]],.024,0x363630);
  for(let k=0;k<5;k++)b.line([[x+1.36,15.5+k*.21,-.355],[x+2.36,15.5+k*.21,-.355]],.017,0x393931,4);
 }
 b.flush();
}
export function houses(b,glows,homes=[]){
 buildings.forEach((desc,id)=>b.at(desc.x,desc.z,desc.yaw,()=>building(b,desc,id,glows,homes)));
}
