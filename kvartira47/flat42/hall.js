import {PI,Q,black,iron,white,chrome,ash,linen,dark,milk,brass} from './geometry.js';
export function hall(g,{bundle}){
 const {area,B,C,rod,soft,grid,tube,ring,place,block,reflect}=g;
 const boot=0x332b2b,down=[0xeee9df,'pile'],quilt=[0xc1bdb7,'quilt',0,0,2,3];
 area(0);
 B(3.07,.008,1.554,1.159,.016,.717,[0x403736,'pile'],.007);
 function shoe(x,y,z,c,rot=0,height=.113,sport=false){
  place(x,y,z,rot,()=>{
   soft(0,.018,0,.105,.036,.266,sport?milk:0x38312e,.52);
   soft(0,.056,0,.103,.088,.245,c,.57);
   soft(0,.048+height*.4,-.054,.105,height*.89,.134,c,.56);
   soft(0,.052+height*.832,-.054,.074,.018,.089,0x231e1f,.69);
   for(let j=0;j<4;j++)rod([-.029,.127-.008*j,-.008+.017*j],[.029,.127-.008*j,.005+.017*j],.003,sport?0xe7dcca:0x4d4140,undefined,5);
  });
 }
 function hanger(x,y,z,rot){
  place(x,y,z,rot,()=>{
   tube([[-.02,.011,0],[0,.036,0],[.02,.013,0],[0,-.024,0],[0,-.053,0]],.0028,chrome);
   tube([[-.194,-.134,0],[0,-.051,0],[.194,-.134,0],[0,-.148,0]],.0036,iron,24,5,true);
  });
 }
 function coat(x,y,z,rot,h,c,puff=false){
  place(x,y,z,rot,()=>{
   hanger(0,0,0,0);
   soft(0,-h*.535,0,.422,h-.059,.149,c,.47);
   soft(0,-.154,.079,.159,.188,.037,0x40383a,.74);
   for(const k of [-1,1]){
    grid(14,19,(s,v)=>{
     const u=s*.196;
     return [k*(u+.065*Math.max(0,1-v*3.7)+v*v*.013),-.109-v*(h-.117+.019*Math.cos(24*u))-.04*Math.sin(s*1.1),
      .081+.012*Math.cos(13*s+2*v)+.015*Math.cos(v*14+s*7)+.014*Math.sin(s*5+v)];
    },c);
    soft(k*.085,-.157,.113,.129,.205,.061,c,.62,[0,0,-k*.502]);
    const l=Math.min(h,.718);
    soft(k*.233,-l*.53-.074,.031,.141,l*.922,.167,c,.61,[.053,0,k*.127]);
    if(puff)for(let j=0;j<5;j++)soft(.221*k+k*.014*j,-.163-j*l*.152,.046,.144,l*.207,.178,c,.64,[.044,0,k*.126]);
    soft(k*.26,-l+.008,.043,.119,.068,.155,c,.53);
    rod([k*.139,-h*.775,.114],[k*.055,-h*.679,.115],.008,c);
   }
   for(let j=0;j<3;j++)C(.016,-.306-.121*j,.112,.009,.007,iron,.009,[Q,0,0],10);
  });
 }
 place(.32,0,.985,Q,()=>{
  block(.006,0,1.118,.51);
  for(const x of [-.453,.453]){
   for(const z of [-.14,.14]){
    C(x,.883,z,.011,1.631,iron);soft(x,.04,z*1.37,.058,.068,.038,iron,.96);
    rod([x,1.696,z],[x,1.696,0],.012,iron);
   }
   B(x,.066,0,.036,.036,.49,iron,.008);
  }
  for(const z of [-.14,0,.14]){
   rod([-.46,.088,z],[.46,.088,z],.009,iron);
   rod([-.465,1.69,z],[.465,1.69,z],.012,iron);
  }
  coat(-.303,1.704,0,1.13,.874,linen(0x77553b));
  coat(-.016,1.704,.013,1.053,.771,[0xffefd6,'rose']);
  coat(.213,1.704,.02,.852,.736,quilt,true);
  hanger(.403,1.694,0,Q);
  rod([.451,.785,-.12],[.451,.785,.145],.009,iron);
  for(const j of [-1,1]){
   const z=j*.048;
   soft(.48,.703,z,.101,.256,.111,linen(0xa12432),.62,[.04,.26,j*.082]);
   soft(.531,.68,z+.012,.061,.121,.068,0x761e2c,.68);
   shoe(-.282+j*.054,.09,.017,0x895737,0,.154);shoe(.31+j*.054,.09,.017,black,.067,.154);
  }
 });
 for(let k=0;k<5;k++){
  const x=.685+.158*k;
  B(x,1.792,1.947,.029,.092,.034,chrome,.005);
  tube([[x,1.833,1.946],[x,1.884,1.891],[x,1.871,1.831]],.006,chrome);
 }
 for(const x of [.72,.91,1.117])coat(x,1.876,1.731,-2.34,1.277,linen(x>.95?0x302931:0x332d2c));
 coat(1.292,1.854,1.684,-2.678,.693,down,true);
 block(.974,1.72,.998,.48);
 place(1.948,0,1.742,PI,()=>{
  block(0,0,.946,.396);
  B(0,.486,0,.94,.032,.368,white,.006);
  for(const s of [-1,1]){
   for(const t of [-1,1])B(s*.453,.283,t*.155,.029,.566,.032,white,.004);
   B(s*.453,.55,0,.03,.029,.339,white,.004);
  }
  for(const y of [.092,.287]){
   for(let k=-3;k<=3;k++)B(0,y,k*.046,.891,.011,.019,iron,.004);
   for(let i=0;i<7;i++)shoe(-.358+i*.119,y+.008,.004,[0xf1ede6,0xe1dbcc,black,black,0xa79a8a,0x614e44,0xa02b35][(i+(y>.1?1:0))%7],.08,.108,true);
  }
  for(const s of [-1,1])shoe(-.333+.057*s,.001,.31,boot,-.15,.163);
  bundle(.273,.501,.003,.353,.127,.302,linen(0xe7dcc3));
  bundle(.26,.617,.021,.31,.193,.271,linen(black));
  tube([[.147,.686,.102],[.116,.488,.171],[.198,.345,.203],[.341,.453,.185],[.336,.671,.092]],.012,iron);
  for(let j=0;j<4;j++)B(-.455,.436,-.018+j*.023,.041,.146,.023,black,.009,[0,0,-.249]);
  C(-.181,.556,-.111,.026,.104,white);C(-.181,.653,-.111,.01,.093,chrome);
  ring(-.064,.506,.029,.025,.002,chrome,[Q,0,0]);
  for(let i=0;i<3;i++)B(-.057+.009*i,.509,-.014,.011,.006,.061,brass,0,i*.46);
 });
 place(1.897,1.471,1.949,PI,()=>{
  B(0,0,0,.186,.132,.037,white,.008);B(-.016,.004,.021,.116,.082,.009,black,.003);
  for(let j=-2;j<=2;j++)B(.064,j*.016,.023,.021,.005,.006,chrome,.002);
  for(const y of [-.191,.185])B(0,y,-.015,.106,.096,.005,[0xf7dd9c,'house']);
 });
 area(8);
 // Smoked glass cupboard opposite the front door.
 // Recessed cupboard. The face must clear the corridor wall (x=4.98)
 // and its 16 mm skirting, including at grazing viewing angles.
 place(5.274,0,2.859,-Q,()=>{
  B(0,1.172,0,1.239,2.344,.58,dark,.006);block(0,0,1.238,.592);
  B(0,1.175,.303,1.216,2.278,.024,0x332a28);
  for(const x of [-.595,0,.595])B(x,1.179,.327,.018,2.306,.025,chrome,.003);
  for(const y of [.046,2.314])B(0,y,.327,1.223,.017,.025,chrome);
  reflect(0,1.18,.319,1.174,2.24,.0,.32);
 });
}
