// Blown glass decorations. Local +Z points away from the fir.
const tau=2*Math.PI,gold=0xffbc41,silver=0xdce9ee,scarlet=0xe52b26,cream=0xfff0c2;
const colours=[0xde1924,0x24b6a4,0xf8a329,0xbf386f,0x3287db,0xd64423,0xffcb61];
const point=(r,y,a)=>[r*Math.sin(a),y,r*Math.cos(a)];

function profile(b,y,rows,paint,n=10){
 for(let i=1;i<rows.length;i++){
  const [v,s]=rows[i-1],[h,r,c=paint]=rows[i];
  b.tube([0,y+v,0],[0,y+h,0],s,c,r,n,'bauble',false);
 }
}
function disk(b,x,y,z,r,paint,n=12){
 b.tube([x,y,z],[x,y,z+.012],r,paint,r,n,'bauble');
}
function clock(b,y){
 disk(b,0,y,-.069,.18,gold,20);
 b.tube([0,y,-.056],[0,y,.031],.207,scarlet,.21,20,'bauble');
 disk(b,0,y,.032,.196,gold,20);
 disk(b,0,y,.045,.176,cream,20);
 for(let i=0;i<12;i++){
  const a=i*tau/12;
  disk(b,.148*Math.sin(a),y+.148*Math.cos(a),.058,i%3?.009:.015,0x562926,6);
 }
 b.line([[-.067,y+.116,.073],[0,y,.073],[-.006,y+.088,.073]],.011,0x3c2330,5,'bauble');
 disk(b,0,y,.08,.022,scarlet,8);
 return .212;
}
function rocket(b,y){
 profile(b,y,[[-.298,.091],[-.214,.062,scarlet],[-.202,.092,gold],[.112,.089,silver],[.142,.092,gold],[.318,.002,scarlet]],silver,12);
 for(const a of [-1,1]){
  const z=[.079*a,y-.196,0];
  b.face(z,[.193*a,y-.309,0],[.177*a,y-.159,0],[.08*a,y-.018,0],scarlet,'bauble');
 }
 disk(b,0,y+.031,.086,.055,gold);disk(b,0,y+.031,.098,.039,0x266990);
 for(const a of [-1,1])b.box(a*.049,y-.103,.075,.011,.094,.014,scarlet,'bauble');
 return .302;
}
function corn(b,y){
 // Rows of gilded kernels and three pointed leaves.
 for(let i=0;i<10;i++){
  const r=.096-.052*(i/9)**3;
  b.tube([0,y-.167+i*.042,0],[0,y-.145+i*.042,0],r-.014,i%2?0xffbe24:0xff9a18,r,10,'bauble',false);
  b.tube([0,y-.145+i*.042,0],[0,y-.125+i*.042,0],r,gold,r-.014,10,'bauble',false);
 }
 for(let i=0;i<5;i++)b.at(0,0,i*tau/5,()=>{
  const tip=[0,y+.045+(i%3)*.035,.162];
  b.face([0,y-.256,0],[-.078,y-.123,.09],tip,[.078,y-.123,.09],0x40a45d,'bauble');
 });
 return .238;
}
function mushroom(b,y){
 profile(b,y,[[-.181,.012],[-.157,.075],[-.109,.079],[.012,.051],[.025,.165],[.036,.19,scarlet],
  [.123,.132,scarlet],[.178,.054,scarlet],[.184,.001,scarlet]],cream,12);
 for(let i=0;i<9;i++){
  const h=y+.064+.026*(i%2),a=i*tau/9;
  b.tube(point(.119,h,a),point(.176-.018*(i%2),h+.019,a),.022,cream,.019,6,'bauble');
 }
 return .181;
}
function icicle(b,y){
 profile(b,y,[[-.358,.001],[-.051,.071],[.014,.06,gold],[.103,.103],[.17,.094],[.258,.02]],0x77d6e5,9);
 return .257;
}
function bauble(b,y,i){
 const paint=colours[i%colours.length];
 profile(b,y,[[-.176,.002],[-.154,.093],[-.097,.151],[-.04,.174],[-.026,.178,gold],[.026,.178,cream],
  [.04,.174,gold],[.097,.151],[.154,.093],[.176,.008]],paint,12);
 return .174;
}
function bell(b,y){
 profile(b,y,[[-.174,.2],[-.136,.206,cream],[-.099,.159],[-.02,.133],[.117,.106],
  [.162,.073,scarlet],[.163,.015]],gold);
 disk(b,0,y-.202,0,.043,scarlet,8);
 for(const side of [-1,1]){
  const a=[0,y+.151,.057];
  b.face(a,[side*.146,y+.284,.044],[side*.164,y+.14,.023],a,scarlet,'bauble');
 }
 return .169;
}
function finial(b,y){
 profile(b,y,[[-.37,.003],[-.105,.06],[.01,.128,0xbc2252],[.044,.138,gold],[.066,.136,cream],
  [.121,.114,0xe0304b],[.144,.071],[.205,.078,0xc93241],[.26,.016]],gold);
 return .26;
}

const lamps=[0xffae38,0xffd385,0xff712c,0xffefbf,0xff3545,0xffae32,0xffffeb,0xff8927,0xffcd81,
 0xff5143,0xffeac1,0xc1ddff,0xffb335,0xfffbea,0xff9951,0xff5372,0xffd044,0xfff8d7,0x71e5ae];
function bulb(b,lights,p,paint,size,phase){
 const [x,y,z]=p,r=.043*size;
 b.tube([x,y+r*.96,z],[x,y-r,z],r*.72,paint,r,5,'bulb',false);
 lights.push([x,y,z,paint,size,phase]);
}

// Lights strung lengthwise from the crown. Each run has its own drift,
// spacing, colour group and phase, as if wired by hand.
export function trim(b,radius,rand){
 const lights=[],gaps=[];
 const toys=[clock,bauble,finial,mushroom,bauble,rocket,icicle,corn,bauble,icicle,bauble,bell,finial,
  icicle,rocket,bauble,mushroom,icicle,corn,clock,bauble,finial,bell,bauble,icicle,corn,bauble,bauble];
 // Leave the dials and painted details visible. Run wires behind the
 // outlines of the hanging toys.
 const underToy=(a,y)=>gaps.some(([angle,h,r])=>Math.abs(h-y)<.34&&
  Math.abs(Math.sin(.5*(a-angle)))*2*r<.239);
 let index=0;
 for(const [tier,y,count] of [[0,2.29,14],[1,3.54,13],[2,4.76,12],[3,5.94,11],
    [4,7.11,9],[5,8.35,8],[6,9.42,6],[7,10.48,4],[8,11.38,3]]){
  for(let i=0;i<count;i++){
   const h=y+(rand()-.5)*.62,a=tau*(i+tier*.427)/count+(rand()-.5)*.14;
   const r=radius(h)+.135;
   gaps.push([a,h,r]);
   const [x,,z]=point(r,h,a);
   b.at(x,z,a+(rand()-.5)*.7,()=>{
    const top=h+toys[index%toys.length](b,h,tier+i);
    b.tube([0,top-.006,0],[0,top+.051,0],.038,gold,.034,7,'bauble');
    b.line([[0,top+.051,0],[0,top+.266,-.21]],.008,0xeccc72,3,'bauble');
   });
   index++;
  }
 }
 for(let j=0;j<20;j++){
  const phase=rand()*tau,run=41+Math.round(rand()*14);
  const end=j%2?9.6+rand()*1.34:j%4?11.33+rand()*.49:12.05;
  const start=1.14+rand()*.31;
  let previous;
  for(let i=0;i<=run;i++){
   const t=i/run,y=start+(end-start)*t;
   const a=tau*j/20+.064*Math.sin(1.81*y+phase)+.087*Math.sin(.87*y+phase)+.29*t;
   const inside=underToy(a,y);
   const d=radius(y)+.027+.095*Math.sin(3.12*y+phase)-(inside?.173:0);
   const p=point(d,y,a);
   if(previous)b.tube(previous,p,.008,0x62431d,.008,3,'cord',false);
   previous=p;
   if(inside)continue;
   const hue=j%5===0?[0xffab22,0xffd255,0xffef96][i%3]:lamps[Math.floor(rand()*lamps.length)];
   const size=(j%5===0?.735:.545)*(.8+rand()*.4);
   bulb(b,lights,point(d+.019,y-.023,a),hue,size,phase+i*.29);
   if(i%11===5)lights.push([...point(d+.033,y,a),hue,1.52+rand()*.94,phase]);
  }
 }
 // Scalloped garlands of reflective foil with bright bulbs in their folds.
 for(let k=0;k<8;k++){
  const h=2.32+k*1.287,loops=9-Math.floor(k*.8),steps=loops*13;
  let last;
  for(let i=0;i<=steps;i++){
   const a=tau*i/steps+k*.32;
   const y=h-.473*Math.sin(i*Math.PI/13)**2+.13*Math.sin(3*a);
   const inside=underToy(a,y);
   const d=radius(y)+(inside?-.16:.047);
   const p=point(d,y,a);
   if(last)b.tube(last,p,.024,i%3===0?cream:k%2?gold:0xcd4430,.035,4,'bauble',false);
   last=p;
   if(i%2||i===steps||inside)continue;
   const paint=lamps[(i/2+3*k)%lamps.length];
   bulb(b,lights,point(d+.041,y-.051,a),paint,.65,i*1.73+k*5);
  }
 }
 return lights;
}

export function star(b,top,lights){
 const r=.73,y=top-r;
 b.tube([0,y-r-.16,0],[0,y-.154,0],.055,gold,.038,9,'bauble');
 const ray=(j,z)=>{
  const a=j*Math.PI/5,d=j%2?r*.446:r;
  return [Math.sin(a)*d,y+Math.cos(a)*d,z];
 };
 for(let i=0;i<10;i++){
  for(const a of [-1,1]){
   const u=ray(i,a*.052),v=ray(i+1,a*.052),center=[0,y,a*.273];
   b.face(center,u,v,v,i%2?0xc00611:0xff2b13,'ruby');
   b.tube(u,v,.017,gold,.017,5,'bauble',false);
   for(let j=0;j<4;j++){
    const t=j/4;
    lights.push([u[0]*(1-t)+v[0]*t,u[1]*(1-t)+v[1]*t,a*.081,0xffb54a,.34,0]);
   }
  }
  b.face(ray(i,-.052),ray(i+1,-.052),ray(i+1,.052),ray(i,.052),0xd80915,'ruby');
 }
 for(const side of [-1,1])lights.push([0,y,side*.318,0xff4418,5.55,0]);
}
export function smallLights(b,lights,tree,center,rand){
 const {x,z,top:h,radius:r}=tree;
 for(let j=0;j<38;j++){
  const a=.733*j,t=j/38,y=h*(.16+.797*t);
  const p=point(r*(1.008-.889*t),y,a);
  const color=lamps[Math.floor(rand()*lamps.length)];
  b.tube(p,[p[0],y-.036,p[2]],.022,color,.026,5,'bulb',false);
  lights.push([p[0]+x-center.x,y-.012,p[2]+z-center.z,color,.49+rand()*.21,a]);
 }
 lights.push([x-center.x,h*.922,z-center.z,0xff9827,2.08,0]);
}
