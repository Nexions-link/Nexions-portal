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
export function trim(b,radius,rand){
 const lights=[],toys=[clock,bauble,rocket,bauble,icicle,corn,bauble,mushroom,icicle,bauble];
 let index=0;
 for(const [tier,y,count] of [[0,2.77,17],[1,3.98,15],[2,5.09,12],[3,6.17,10],[4,7.23,7],[5,8.24,4]]){
  for(let i=0;i<count;i++){
   const h=y+(rand()-.5)*.298,a=tau*(i+tier*.427)/count;
   const r=radius(h+.284)+.051;
   const [x,,z]=point(r,h,a);
   b.at(x,z,a+(rand()-.5)*.47,()=>{
    const top=h+toys[index%toys.length](b,h,tier+i);
    b.tube([0,top-.006,0],[0,top+.051,0],.038,gold,.034,7,'bauble');
    b.line([[0,top+.051,0],[0,top+.258,-.253]],.009,0xeccc72,4,'bauble');
   });
   index++;
  }
 }
 // Sagging loops of fine cord. Lamps and their light share identical centres.
 const lamps=[0xff381c,0xffcc37,0x42c8fa,0xff8137,0x46ed7d,0xff4664,0xffeb89];
 for(let k=0;k<6;k++){
  const h=3.56+k*1.019,loops=10-k,steps=loops*8;
  let previous;
  for(let i=0;i<=steps;i++){
   const a=tau*i/steps+k*.32;
   const y=h-.357*Math.sin(i*Math.PI/8)**2+.083*Math.sin(3*a);
   const p=point(radius(y)+.096,y,a);
   if(previous)b.tube(previous,p,.012,0x67512a,.012,4,'cord',false);
   previous=p;
   if(i%2||i===steps)continue;
   const paint=lamps[(i/2+3*k)%lamps.length];
   const q=point(radius(y)+.135,y-.078,a);
   b.tube(p,q,.021,gold,.023,6,'bauble',false);
   b.tube(q,[q[0],q[1]-.079,q[2]],.053,paint,.032,7,'bulb');
   lights.push([q[0],q[1]-.036,q[2],paint,.779,i*1.73+k*5]);
  }
 }
 lights.push([0,9.78,.26,0xff260c,2.97,0],[0,9.78,-.26,0xff260c,2.97,0]);
 return lights;
}

export function star(b,top){
 const r=.89,y=top-r;
 b.tube([0,y-.895,0],[0,y-.154,0],.062,gold,.039,9,'bauble');
 const ray=(j,z)=>{
  const a=j*Math.PI/5,d=j%2?r*.438:r;
  return [Math.sin(a)*d,y+Math.cos(a)*d,z];
 };
 for(let i=0;i<10;i++){
  for(const a of [-1,1]){
   const u=ray(i,a*.052),v=ray(i+1,a*.052),center=[0,y,a*.298];
   b.face(center,u,v,v,i%2?0xdb0713:0xff4031,'ruby');
   b.tube(u,v,.014,gold,.014,5,'bauble',false);
  }
  b.face(ray(i,-.052),ray(i+1,-.052),ray(i+1,.052),ray(i,.052),0xd80915,'ruby');
 }
}

export function stand(b){
 b.tube([0,.006,0],[0,.58,0],.552,0x8e2222,.493,12,'cord');
 b.tube([0,.58,0],[0,.624,0],.514,0xe7eeed,.511,12,'cord');
 for(let i=0;i<12;i++)b.at(0,0,tau*(i+.5)/12,()=>{
  const top=[0,.472,.51],base=[0,.102,.539];
  b.face(top,[.094,.283,.526],base,[-.094,.283,.526],gold,'bauble');
 });
}
