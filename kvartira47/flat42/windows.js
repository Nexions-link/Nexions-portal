import {Q,PI,pvc,iron,milk,chrome,white,brass} from './geometry.js';

export function glazing(g){
 const {B,C,rod,tube,area,place,block,animate,actions,hit}=g;
 const glass=[0xffffff,'glass',.45],shadow=0x777674;
 function heat(x,z,w){
  const n=Math.round(w/.033);
  B(x,.404,z,w,.507,.103,white,.009);block(x,z,w,.131);
  for(let k=0;k<n;k++){
   const a=x+(k+.5)*w/n-w/2;
   B(a,.4,z+.055,.025,.466,.017,pvc,.006);
   B(a,.659,z+.003,.009,.003,.08,0x8c8a85);
  }
  for(const k of [-1,1]){
   const a=x+k*(w/2+.04);
   C(a,.114,z,.009,.228,chrome);C(a,.021,z,.028,.009,chrome);
   rod([a,.198,z],[a-k*.072,.198,z],.014,chrome);
   C(a,.161,z,.02,.041,chrome);
  }
  rod([x+w/2,.61,z],[x+w/2+.128,.61,z],.024,chrome);
  rod([x+w/2+.072,.61,z],[x+w/2+.15,.61,z],.029,pvc);
 }
 function blind(id,w,h,drop,reverse=false){
  const sign=reverse?-1:1;
  const data=animate(id,0,h-.054,.073,()=>hit(id,()=>{
   B(0,-(h-.102)/2,0,w-.065,h-.102,.009,[0xd6d2c9,'blind',.04,0,1,(h-.102)/.136]);
   B(0,.1-h,.001,w-.057,.018,.017,pvc,.004);
  }),drop);
  data.blind=drop;actions.set(id,{data,name:'рулонную штору'});
  hit(id,()=>B(0,h-.048,.07,w-.022,.053,.057,pvc,.01));
  tube([[sign*(w/2-.015),h-.046,.09],[sign*(w/2-.015),h-.72,.09],
   [sign*(w/2-.029),h-.72,.09],[sign*(w/2-.029),h-.046,.09]],.0018,white,20,4);
 }
 function leaf(w,h,side=1,shade=null,control=''){
  B(0,h/2,0,w-.073,h-.084,.006,glass);
  hit(control,()=>{
   for(const k of [-1,1]){
    B(k*(w/2-.033),h/2,.009,.064,h,.065,pvc,.004);
    B(k*(w/2-.069),h/2,.023,.006,h-.109,.009,shadow);
    B(k*(w/2-.058),h/2,.039,.017,h-.096,.016,pvc,.004);
    B(0,h/2+k*(h/2-.032),.009,w-.11,.064,.065,pvc,.004);
    B(0,h/2+k*(h/2-.066),.024,w-.13,.006,.011,shadow);
    if(side)C(-side*(w/2-.009),h/2+k*(h/2-.128),.048,.009,.106,pvc);
   }
   if(side){
    const x=side*(w/2-.031),y=h*.5;
    B(x,y,.056,.03,.069,.03,pvc,.009);
    B(x,y,.083,.019,.022,.05,pvc,.006);
    B(x,y-.052,.111,.023,.13,.023,pvc,.009);
    if(control)B(x,y+.105,.089,.151,.762,.019,[0xffffff,'touch']);
   }
   if(control)B(0,.19,-.054,w,.36,.01,[0xffffff,'touch']);
  });
  if(shade)blind(...[shade[0],w,h,shade[1],side===1]);
 }
 function windowFrame(x,y,z,w,h,split,shade,rad=.58){
  place(x,y,z,0,()=>{
   B(0,-.014,.049,w+.125,.036,.247,pvc,.006);
   for(const k of [-1,1]){
    B(k*(w/2-.018),h/2,0,.037,h,.106,pvc,.004);
    B(0,h/2+k*(h/2-.019),0,w,.04,.104,pvc,.004);
   }
   let a=-w/2+.032;
   split.forEach((f,i)=>{
    const width=(w-.064)*f;
    place(a+width/2,.032,.021,0,()=>leaf(width,h-.064,i===0&&split.length>1?1:-1,shade[i]));
    a+=width;
   });
  });
  if(rad)heat(x,z+.155,rad);
 }
 area(1);windowFrame(1.568,.81,-4.671,1.664,1.48,[.407,.593],[['tulleStudyL',.032],['tulleStudyR',1]],.598);
 area(2);windowFrame(5.775,.81,-5.04,.89,1.48,[1],[['tulleBedroom',1]],.451);
 place(6.837,0,-1.64,-Q,()=>{
  heat(1.118,.159,.397);
  B(0,.042,0,1.59,.084,.204,pvc,.008);
  B(0,.016,0,1.596,.032,.293,doorColor());
  B(0,2.268,0,1.6,.045,.11,pvc);
  for(const k of [-1,1])B(k*.784,1.164,0,.039,2.22,.116,pvc,.003);
  place(-.389,.084,.006,0,()=>leaf(.754,2.17,0,['tulleLeft',.85]));
  B(0,1.166,-.034,.044,2.165,.024,pvc,.003);
  block(-.396,0,.8,.103);
  const data=animate('balcony',.765,.084,.044,()=>{
   place(-.378,0,-.026,0,()=>leaf(.756,2.17,-1,['tulleRight',.87],'balcony'));
  });
  Object.assign(data,{angle:Q,width:-.756,door:true});
  actions.set('balcony',{data,name:'дверь на лоджию'});
 });
 area(3);
 place(8.376,0,-2.57,-Q,()=>windowFrame(0,.86,0,4.26,1.53,[.2,.2,.2,.2,.2],[],0));
 area(4);
 place(9.64,0,1.805,-Q,()=>{
  windowFrame(0,.82,0,1.83,1.45,[.647,.353],[['tulleLiving',.025]],.597);
  for(const [x,h] of [[-.56,.305],[-.326,.402],[-.102,.299]]){
   C(x,.831,.132,.044,.007,brass);C(x,.949,.132,.004,.239,brass);
   C(x,1.067,.132,.014,.031,brass);C(x,1.08+h*.5,.132,.012,h,0xe2c899);
   C(x,1.084+h,.132,.0016,.014,iron);
  }
 });
 area(5);
 place(9.64,0,4.99,-Q,()=>{
  windowFrame(0,.34,0,1.97,1.9,[.61,.39],[],0);
  B(0,1.113,.063,1.91,.066,.071,pvc);
  B(0,.728,.088,1.87,.697,.016,[0xcfd4d6,'blind',0,0,1,5]);
  B(0,.23,.103,1.879,.202,.061,white,.008);
 });
}
function doorColor(){return [0xd3c6ac,'oak']}
