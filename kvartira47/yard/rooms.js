// Window bays use their own floors, side walls and props. The lower row has
// full furniture at walking height. Upstairs the ceiling and lamps matter most.
const fabric=[0x985a38,0x6c866d,0x894644,0xc8905e,0x647989,0xdfbd8f];
const china=[0xe3dee0,0x8fc1b9,0xf9e3ac,0x984734];
const choose=(a,r)=>a[Math.floor(r()*a.length)];

function flower(b,x,y,z,r){
 const h=r()*.07+.104,clr=choose([0x975434,0x8d3f20,0xead5be],r);
 b.tube([x,y,z],[x,y+h,z],.063,clr,.089,9);
 b.tube([x,y+h,z],[x,y+h+.018,z],.096,clr,.099,9);
 for(let j=0;j<8;j++){
  const a=r()*6.28,k=.06+r()*.119,c=Math.cos(a)*k,s=Math.sin(a)*k;
  const t=y+h+.09+r()*.24;
  b.face([x,y+h,z],[x+c*.5-s*.32,t-.04,z+s*.5+c*.32],[x+c,t,z+s],[x+c*.5+s*.32,t-.05,z+s*.5-c*.32],choose([0x647536,0x567240,0x425c2e],r));
  if(j%3===0){
   for(let k=0;k<5;k++){
    const a=k*1.257,px=x+c+.017*Math.cos(a),py=t+.017*Math.sin(a);
    b.tube([px,py,z+s],[px,py,z+s+.014],.014,0xc45149,.01,6);
   }
  }
 }
}
function pendant(b,y,z,r){
 const radius=.136+r()*.108,cy=y+2.08+r()*.21;
 b.tube([0,cy,z],[0,y+2.61,z],.012,0x463626,.012,5,'plain',false);
 b.tube([0,cy-.071,z],[0,cy+.105,z],radius,choose([0xffdfab,0xebc78f,0xffefdc,0xe8ae73],r),.083,12,'lit');
 b.tube([0,cy-.116,z],[0,cy-.065,z],.055,0xffecd0,.095,8,'lit');
}
function kitchen(b,y,r,person){
 const front=choose([0xa6b7a3,0xe7d8b3,0xb87740,0x88a9a3,0xc98452],r);
 b.box(.29,y+.416,-2.51,2.13,.83,.52,front);
 b.box(.29,y+.85,-2.51,2.16,.06,.58,0xe4ddc9);
 for(let i=0;i<4;i++){
  const x=-.5+.53*i;
  b.box(x,y+1.883,-2.69,.514,.667,.335,front);
  b.box(x+.175,y+1.667,-2.503,.083,.019,.034,0xffdfa8);
  b.rect(x,y+.41,-2.245,.51,.72,front);
  b.box(x+.18,y+.7,-2.22,.083,.019,.034,0x372819);
 }
 b.box(-1.061,y+.89,-2.453,.6,1.78,.666,0xe6e3ce);
 b.box(-1.061,y+1.27,-2.106,.594,.035,.03,0x473a2e);
 b.box(-.82,y+1.07,-2.08,.034,.32,.041,0x9e9487);
 b.rect(-1.1,y+1.58,-2.11,.24,.24,0xffffff,'calendar');
 b.box(.562,y+.895,-2.482,.54,.045,.49,0x242527);
 b.tube([.59,y+.91,-2.447],[.59,y+1.08,-2.447],.113,0xbc5033,.088,10);
 b.tube([.59,y+1.08,-2.447],[.59,y+1.109,-2.447],.086,0x3a3231,.034,10);
 b.line([[.505,y+1.04,-2.44],[.505,y+1.205,-2.44],[.676,y+1.205,-2.44],[.676,y+1.04,-2.44]],.012,0x38312f);
 b.box(-.21,y+1.19,-2.785,.76,.034,.219,0x784026);
 for(let i=0;i<4;i++){
  const x=-.48+.169*i;
  b.tube([x,y+1.21,-2.75],[x,y+1.34,-2.75],.058,choose(china,r),.059,7);
  b.box(x,y+1.343,-2.75,.114,.019,.115,0x84442c);
 }
 b.box(-.55,y+.758,-1.13,1.16,.1,.66,0xefd7b0,'check');
 for(let i=0;i<3;i++){
  const x=-.927+i*.215;
  b.tube([x,y+.808,-1.208], [x,y+.909,-1.208],.038,choose(china,r),.052,8);
 }
 const seat={dx:.197,dz:-1.204,turn:-1.165,height:.564};
 if(person)Object.assign(person,seat);
 b.at(seat.dx,seat.dz,seat.turn,()=>{
  const wood=0x7d4429;
  b.box(0,y+.444,0,.394,.049,.411,wood);
  b.box(0,y+.906,-.195,.384,.193,.034,wood);
  for(const x of [-.17,.17]){
   b.box(x,y+.49,-.19,.036,.98,.044,wood);
   b.box(x,y+.22,.17,.036,.44,.044,wood);
  }
  // A bowl of soup with the same centre as the spoon's resting position.
  b.tube([-.044,y+.811,.432],[-.044,y+.873,.432],.073,0xebe6dc,.128,16);
  b.tube([-.044,y+.874,.432],[-.044,y+.88,.432],.112,0xb04427,.114,16);
  b.tube([-.069,y+.881,.42],[-.069,y+.884,.42],.038,0xffdfb9,.035,9);
 });
}
function living(b,y,r,bedroom,person){
 if(person)Object.assign(person,bedroom?
  {dx:-.134,dz:-2.491,height:.577,turn:.19}:
  {dx:.282,dz:-2.431,height:.577,turn:-.811});
 const c=choose(fabric,r),a=bedroom?-.28:.29,sign=bedroom?1:-1;
 if(!bedroom)b.rect(a,y+1.55,-3.219,2.04,1.358,0xffebdf,'rug');
 b.box(a,y+.61,-2.916,1.9,.76,.228,c);
 b.box(a,y+.31,-2.586,1.87,.34,.737,c);
 for(const z of [-1,1]){
  b.box(a+z*.91,y+.516,-2.62,.165,.325,.735,c);
  b.box(a+z*.602,y+.679,-2.68,.404,.381,.135,choose([0xd5a370,0xeadbc6,0xe4c8ac],r),'check');
 }
 if(bedroom){
  b.rect(-.25,y+1.67,-3.2,1.041,.739,0x4c291b);
  b.rect(-.25,y+1.67,-3.185,.959,.652,0xffffff,'lilac');
  b.box(.165,y+.432,-1.387,1.38,.084,.59,0x8d4926,'wood');
  b.rect(1.056,y+1.831,-3.184,.21,.34,0xd0b390,'calendar');
 }else{
  // Wooden CRT with a recessed screen, grille, channel selectors and aerial.
  b.at(-.608,-1.827,1.164,()=>{
   const x=0,z=0;
   b.box(x,y+.41,z,.82,.72,.498,0x91512b,'wood');
   b.box(x,y+1.043,z,.777,.554,.492,0x9e6036,'wood');
   b.box(x,y+1.047,z+.255,.72,.478,.024,0x282423);
   b.box(x-.061,y+1.053,z+.27,.555,.398,.041,0x495152);
   b.rect(x-.061,y+1.053,z+.293,.52,.359,0x7a929d,person?'broadcast':'plain');
   for(let j=0;j<2;j++)b.tube([x+.283,y+1.19-j*.109,z+.259],[x+.283,y+1.19-j*.109,z+.298],.039,0xccba96,.036,9);
   for(let j=0;j<6;j++)b.rect(x+.283,y+.88+j*.019,z+.272,.089,.006,0x967f64);
   b.line([[x-.24,y+1.72,z],[x,y+1.31,z],[x+.24,y+1.69,z]],.008,0x392e25,4);
  });
 }
 // Lacquered modular wall unit, glass shelves and coloured book spines.
 const x=1.24*sign;
 b.box(x,y+1.08,-2.39,.4,2.16,1.61,0x90542f,'wood');
 for(let i=0;i<4;i++){
  b.box(.998*sign,y+1.014+i*.335,-2.306,.064,.036,1.45,0xba8051,'wood');
  if(i===3)break;
  for(let j=0;j<10;j++){
   const h=.122+r()*.167;
   b.box(.984*sign,y+1.036+i*.335+h/2,-2.9+j*.126,.111,h,.095,choose([0x4b5a57,0x75412b,0x9d3628,0xdab688,0xe6d3b9],r));
  }
 }
 b.at(-1.455*sign,-1.48,sign*Math.PI/2,()=>{
  b.rect(0,y+1.57,0,.705,.501,0x612e1e);
  b.rect(0,y+1.57,.014,.659,.456,0xffffff,'forest');
 });
}
export function room(b,y,f,index,r,person){
 const type=index%3,k=type===1,deep=k?2.87:3.23;
 const power=choose([.031,.085,.17,.258,.438,.816],r);
 const watts=person?Math.max(power,person.activity==='tv'?.184:.324):power;
 if(person)person.watts=watts;
 // Opaque walls enclose each bay. Light the back wall most strongly below the shade.
 b.light(watts);
 const wallpaper=k?'tile':type===0?'wallpaper':'rose';
 const tint=choose([0xffe7bd,0xe0e7c3,0xf6dada,0xeac89d,0xfffcf8],r);
 b.rect(0,y+1.315,-deep,3,2.66,[0x786250,0x836950,tint,tint],wallpaper,[0,0,2.2,2.2]);
 b.flat(0,y+2.622,-deep/2,3,deep,0xdfd1b8);
 b.flat(0,y,-deep/2,3,deep,0x623d24,'wood');
 for(const a of [-1,1]){
  const x=1.481*a;
  b.face([x,y,-deep],[x,y,0],[x,y+2.65,0],[x,y+2.65,-deep],[0x977452,0x6b5241,0xb4a585,tint],wallpaper,[0,0,2,2.2]);
  b.rect(a*1.17,y+1.32,-.198,.696,2.64,0x574534,wallpaper);
 }
 pendant(b,y,-deep*.55,r);
 if(f===0){
  if(k)kitchen(b,y,r,person);else living(b,y,r,type===2,person);
  if(r()>.25)flower(b,(r()>.5?1:-1)*(.45+r()*.206),y+.787,-.331,r);
 }else{
  if(person)Object.assign(person,{dx:index%2?-.142:.142,dz:-.656,height:.928,turn:index%2?.32:-.32});
  b.rect(.05,y+1.56,-deep+.021,1.96,1.26,0xe6c4a0,k?'wood':'rug');
  b.box(-1.08,y+1.,-deep+.287,.684,2.,.481,0x986946,'wood');
 }
 const clr=choose(fabric,r),curtain=f===0?.19+r()*.142:.19+r()*.643;
 const open=person?Math.min(.252,curtain):curtain;
 for(const a of [-1,1]){
  const width=open*(.77+.28*r());
  b.rect((.933-width/2)*a,y+1.555,-.269,width,1.994,clr,'curtain');
  b.rect((.914-width*.69)*a,y+1.533,-.249,width*1.38,1.76,0xf8eddd,'lace');
 }
 b.light(0);
}
