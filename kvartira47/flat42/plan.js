import {PI,Q,black,milk,white,chrome,iron,door,pvc,brass,lamps} from './geometry.js';

export const spaces=[
 ['Прихожая',0,0,5.71,2.03, 3.12,1.65,-.55,-.19],
 ['Кабинет',0,-4.61,3.42,4.67, 1.33,-.5,-.17,-.17],
 ['Спальня',3.42,-4.98,3.42,5.04, 4.31,-.62,-.43,-.23],
 ['Лоджия',6.84,-4.98,1.54,5.04, 7.27,-1.48,-.53,-.29],
 ['Гостиная',5.71,.06,3.87,3.62, 5.96,1.92,-1.28,-.21],
 ['Кухня',5.71,3.68,3.87,3.29, 7.146,3.786,-2.865,-.212],
 ['Ванная',2.96,4.84,1.997,2.11, 4.015,5.18,-2.825,-.294],
 ['Туалет',4.957,4.84,.953,1.53, 5.46,5.155,PI,-.549],
 ['Коридор',3.62,2.03,2.09,2.81, 4.33,3.05,PI,-.21]
];
export function roomAt(x,z){
 if(x<5.98&&z>3.63&&z<4.88)return 8;
 for(let i=0;i<spaces.length;i++){
  const [,a,b,w,d]=spaces[i];
  if(x>=a&&x<=a+w&&z>=b&&z<=b+d)return i;
 }
 if(x>5.7&&z>3.65)return 5;
 return z<.08?(x>3.4?2:1):0;
}
export function buildShell(g){
 const {B,C,place,area,block,rod,ring,soft,hit,animate,actions}=g;
 const H=2.67,paint=[0xf4eddf,'plaster'],trim=[0xfffbf0,'',.18],tile=[0xf7f6f2,'tile',.26];
 // Floorboards follow the long dimension of the room. The laminate continues
 // through the arch and the passage behind the television.
 const floor=(x,z,w,d,axis=0,kind='floor')=>{
  const u=axis?d:w,v=axis?w:d;
  B(x+w/2,-.035,z+d/2,u,.07,v,[0xffffff,kind,.19,0,u/2.55,v/2.55],0,axis?Q:0);
  B(x+w/2,H+.04,z+d/2,w,.08,d,[0xfbf9f5,'plaster']);
 };
 for(const [i,[,x,z,w,d]] of spaces.entries()){
  area(i);
  if(i===8)floor(3.56,2.03,2.15,2.81,1);
  else if(i===5)floor(5.71,3.68,3.87,3.29,1);
  else floor(x,z,w,d,[1,2,3,4].includes(i),i===6||i===7?'stone':'floor');
 }
 // Local walls run along X. Reveal depths, skirting, crown and door
 // thresholds share coordinates with the walkable openings.
 function wall(z,x1,x2,c=paint,lo=0,hi=H,t=.12){
  const w=x2-x1,x=(x1+x2)/2;if(w<.001)return;
  B(x,(hi+lo)/2,z,w,hi-lo,t,c===tile?[...tile,0,w/1.2,(hi-lo)/1.2]:c);
  if(!lo){
   block(x,z,w,t);
   if(c!==tile)for(const s of [-1,1]){
    B(x,.043,z+s*(t/2+.008),w,.086,.018,trim,.004);
    B(x,.087,z+s*(t/2+.005),w,.008,.014,trim,.003);
   }
  }
  if(hi===H&&c!==tile)for(const s of [-1,1]){
   B(x,H-.022,z+s*(t/2+.011),w,.046,.025,trim,.008);
   B(x,H-.009,z+s*(t/2+.024),w,.018,.028,trim,.006);
  }
 }
 const side=(x,a,b,...args)=>place(x,0,a,-Q,()=>wall(0,0,b-a,...args));
 function gap(z,x1,x2,lo=.81,hi=2.29){
  wall(z,x1,x2,paint,0,lo);wall(z,x1,x2,paint,hi);
 }
 function socket(x,z,rot,y=.29,count=2){
  place(x,y,z,rot,()=>{
   B(0,0,0,.077*count,.079,.014,pvc,.008);
   for(let i=0;i<count;i++){
    const a=(i-(count-1)/2)*.077;
    C(a,0,.009,.026,.006,0xdad5cb,.026,[Q,0,0]);
    for(const k of [-1,1])C(a+k*.009,0,.013,.0028,.003,0x645e56,.0028,[Q,0,0],7);
   }
  });
 }
 function light(i,x,z,rot,y=.98){
  const id='light'+i;
  hit(id,()=>place(x,y,z,rot,()=>{
   B(0,0,0,.089,.09,.015,pvc,.009);
   B(0,0,.012,.059,.06,.011,0xf7f5eb,.004,[-.08,0,0]);
   B(0,0,.009,.142,.148,.005,[0xffffff,'touch']);
   B(0,-.021,.018,.014,.003,.001,[0xedbc7f,'',.12,.48]);
  }));
 }
 function handle(x,y,z,facing){
  for(const k of [-1,1]){
   B(x,y,z+k*.024,.052,.054,.009,chrome,.004);
   C(x,y,z+k*.044,.011,.04,chrome,.011,[Q,0,0]);
   B(x+facing*.053,y,z+k*.062,.132,.019,.023,chrome,.007);
   B(x,y-.089,z+k*.024,.05,.05,.008,chrome,.005);
   C(x,y-.089,z+k*.034,.011,.015,chrome,.011,[Q,0,0]);
   B(x,y-.089,z+k*.044,.004,.014,.005,black);
  }
 }
 function roomDoor(id,name,a,b,z,sign,initial,vent=false){
  const w=b-a-.058,h=2.073;
  wall(z,a,b,paint,2.115);
  for(const s of [-1,1]){
   for(const x of [a,b])B(x,1.063,z+s*.065,.079,2.126,.021,door,.004);
   B((a+b)/2,2.116,z+s*.065,b-a+.079,.077,.022,door,.003);
  }
  for(const x of [a+.014,b-.014])B(x,1.053,z,.029,2.106,.123,door);
  B((a+b)/2,2.097,z,w,.035,.122,door);
  const data=animate(id,sign>0?a+.029:b-.029,0,z-.061,()=>hit(id,()=>{
   B(sign*w/2,h/2+.01,0,w-.005,h,.039,door,.004);
   for(const k of [-1,1]){
    for(let j=0;j<7;j++)B(sign*w/2,.225+j*.271,k*.0203,w-.119,.005,.0015,0x776c61);
    for(const x of [.057,w-.057])B(sign*x,1.047,k*.0201,.002,2.063,.0013,0xb9b2a9);
    if(vent){
     B(sign*w/2,.118,k*.023,w*.62,.119,.012,0xd6cfc2,.005);
     for(let i=-10;i<=10;i++)B(sign*w/2+.017*i,.118,k*.031,.009,.088,.004,0x6a6159);
    }
   }
   for(const y of [.25,1.86])C(0,y,-.022,.008,.108,chrome);
   handle(sign*(w-.087),.999,0,-sign);
  }),initial);
  Object.assign(data,{angle:sign*Q,width:w*sign,door:true});
  actions.set(id,{data,name});
 }
 area(0);
 side(-.06,-4.67,2.03);
 wall(0,0,.82);roomDoor('office','кабинет',.82,1.77,0,1,1);
 wall(0,1.77,3.72);roomDoor('sleep','спальню',3.72,4.67,0,1,1);wall(0,4.67,5.77);
 wall(2.03,0,2.59);wall(2.03,3.57,3.62);wall(2.03,2.59,3.57,paint,2.15);
 block(3.08,2.03,.98,.12);
 hit('out',()=>{
  B(3.08,1.077,2.05,.98,2.154,.087,white,.005);
  for(const x of [2.593,3.567])B(x,1.083,1.979,.07,2.166,.083,door,.006);
  B(3.08,2.152,1.979,1.04,.07,.083,door,.007);
  B(3.08,.013,1.98,.96,.026,.13,chrome);
  handle(2.715,.997,1.982,1);
  C(2.717,1.287,1.999,.036,.026,chrome,.036,[Q,0,0]);
  B(2.717,1.287,1.98,.014,.041,.019,chrome,.005);
  for(const [y,r,c] of [[1.522,.016,chrome],[1.522,.007,black],[1.472,.007,chrome]])
   C(3.08,y,c===black?1.991:1.999,r,.016,c,r,[Q,0,0]);
 });
 actions.set('out',{label:'Выйти в парадную'});
 light(0,2.43,1.96,PI);
 area(1);
 side(3.42,-4.98,-.06);
 wall(-4.67,0,.736);gap(-4.67,.736,2.4);wall(-4.67,2.4,3.42);
 light(1,1.955,-.071,PI);socket(.011,-3.16,Q);socket(.011,-1.01,Q);
 socket(3.349,-3.85,-Q,.29,3);
 area(2);
 wall(-5.04,3.36,5.33);gap(-5.04,5.33,6.22);wall(-5.04,6.22,8.38);
 side(6.84,-4.98,-2.44);side(6.84,-2.44,-.84,paint,2.29);side(6.84,-.84,-.06);
 light(2,4.886,-.071,PI);socket(4.91,-.071,PI);socket(3.492,-4.08,Q);socket(3.492,-1.75,Q);
 area(3);
 side(8.38,-5.1,-.06,paint,0,.86);side(8.38,-5.1,-.06,paint,2.39);
 side(8.38,-.44,-.06);side(8.38,-5.1,-4.7);
 wall(0,5.77,9.64);
 area(4);
 side(5.71,.06,2.4,paint,2.34);side(5.71,2.4,3.68);
 side(9.64,.06,.89);side(9.64,.89,2.72,paint,0,.82);side(9.64,.89,2.72,paint,2.27);
 side(9.64,2.72,3.68);
 wall(3.68,5.71,6.89);wall(3.68,6.89,9.64,paint,2.32);
 light(4,5.604,.133,0);socket(6.27,3.609,PI,.53,3);light(5,6.757,3.609,PI);
 area(5);
 side(9.64,3.68,4.005);side(9.64,4.005,5.975,paint,0,.34);side(9.64,4.005,5.975,paint,2.24);
 side(9.64,5.975,7.03);wall(7.03,5.91,9.64);
 side(5.97,4.84,7.03);side(5.97,3.74,4.84,paint,2.29);
 area(8);
 side(3.56,1.97,4.9);side(5.04,1.97,3.65);wall(3.68,5.0,5.71);
 wall(2.03,5.04,5.71);
 wall(4.9,2.9,3.685);roomDoor('bath','ванную',3.685,4.57,4.9,1,1,true);
 wall(4.9,4.57,5.044);roomDoor('wc','туалет',5.044,5.793,4.9,-1,0,true);wall(4.9,5.793,6.03);
 light(6,4.686,4.829,PI);light(7,4.858,4.829,PI);light(8,3.632,3.28,Q);
 area(6);side(2.90,4.9,7.01,tile);side(4.957,4.9,7.01,tile);
 wall(7.01,2.91,5.018,tile);
 area(7);wall(6.43,5.018,5.97,tile);
 // Bonded tile lining on the outside-facing partition.
 B(5.904,1.335,5.665,.012,H,1.41,[...tile,0,1.16,2.22]);
 for(const i of [6,7]){
  area(i);
  const a=i===6?2.96:5.017,b=i===6?4.897:5.91,l=i===6?3.685:5.044,r=i===6?4.57:5.793;
  for(const [x,w,lo] of [[a,l-a,0],[r,b-r,0],[l,r-l,2.116]])
   B(x+w/2,(H+lo)*.5,4.965,w,H-lo,.009,[...tile,0,w/1.2,(H-lo)/1.2]);
 }
 // Pendant wire cages in the entrance and the hall.
 for(const i of [0,8]){
  area(i);
  const [x,,z]=lamps[i];
  C(x,2.651,z,.075,.025,chrome);C(x,2.53,z,.003,.234,black);
  const lit=[0xfff8df,'',.3,1.4];
  for(let j=0;j<6;j++){
   const pt=(k,r,y)=>[x+r*Math.cos(k*PI/3),y,z+r*Math.sin(k*PI/3)];
   const m=pt(j,.128,2.25);
   rod(m,pt(j+1,.128,2.25),.004,white);rod(m,pt(j,.037,2.439),.005,white);
   for(const n of [-.5,.5])rod(m,pt(j+n,.068,2.187),.004,white);
  }
  soft(x,2.316,z,.084,.121,.084,lit,1);
 }
 for(const i of [1,2,4,7]){
  area(i);
  const [x,,z]=lamps[i],count=[0,5,3,0,4,0,0,1][i];
  C(x,2.643,z,.099,.054,i===2?chrome:iron);
  if(i===7){C(x,2.606,z,.128,.038,[0xffffff,'',0,1.1]);continue}
  C(x,2.538,z,.009,.19,iron);
  for(let j=0;j<count;j++)place(x,2.436,z,j*2*PI/count,()=>{
   rod([0,.08,0],[.204,.01,0],.009,i===2?chrome:iron);
   C(.205,-.005,0,.023,.058,chrome);
   soft(.22,-.049,0,.134,.137,.14,[0xfffcf3,'',.2,1.25],.86,[0,0,.36]);
  });
 }
 return {socket,light};
}
