import {Q,PI,V,black,iron,chrome,white,milk,oak,ash,brass,linen} from './geometry.js';

export function details(g){
 const {B,C,rod,tube,ring,soft,grid,place,rand,area}=g;
 const colors=[0xc1583c,0x3b91ad,0x5c4240,0xd5a644,0x639561,0xe08e49,0x655393,0xd4cca4,0x474454];
 function chain(start,end,sag,palette=colors,size=.047){
  const A=V(...start),D=V(...end).sub(A);
  const n=Math.max(2,Math.round(Math.hypot(D.length(),2.42*sag)/(size*1.43)));
  const point=t=>A.clone().addScaledVector(D,t).add(V(0,-4*sag*t*(1-t),0));
  for(let j=0;j<n;j++){
   const a=point(j/n),b=point((j+1)/n),u=b.clone().sub(a),length=u.length();
   const mid=a.lerp(b,.5),w=u.clone().normalize(),n1=V(0,1,0);
   if(Math.abs(w.y)>.92)n1.set(1,0,0);
   const n2=n1.cross(w).normalize().applyAxisAngle(w,j*Q+.33*Math.sin(j*.56)+.12),v=n2.clone().cross(w);
   const color=palette[palette===colors?Math.floor(rand()*palette.length):j%palette.length];
   grid(12,1,(s,t)=>{
    const k=2*PI*s,f=a=>Math.sign(a)*Math.pow(Math.abs(a),.76);
    return mid.clone().addScaledVector(w,(length*.5+size*.18)*f(Math.cos(k)))
     .addScaledVector(n2,.56*size*f(Math.sin(k))).addScaledVector(v,size*.63*(t-.5)).toArray();
   },color);
  }
 }
 function drape(x,y,z,w,h,c,angle=0,taper=0,fold=1){
  place(x,y,z,angle,()=>grid(26,15,(u,v)=>{
   const p=u*PI*7+.6*v+.16*Math.cos(9*v);
   return [(u-.5)*w*(1-taper*(1-v))+.014*v*Math.sin(6*v),
    -v*(h+.032*Math.cos(6*u)+.012*Math.cos(p)),fold*(.024*Math.cos(p)+.009*Math.sin(7*v+2*p)+.008*v)];
  },c));
 }
 function bundle(x,y,z,w,h,d,c,rot=0){
  soft(x,y+h*.31,z,w,h*.68,d,c,.57,rot);
  grid(28,21,(u,v)=>{
   const a=u*2*PI,k=.5*Math.sin(v*PI*.74),f=1+.105*Math.sin(9*a-v*6)+.043*Math.sin(16*a+v*14);
   return [Math.sin(a)*k*w*f,h*(1-.61*v+.08*Math.cos(7*a+14*v)*v+.07*Math.sin(22*v+4*a)),
    Math.cos(a)*k*d*f];
  },c,x,y,z,rot);
 }
 function book(x,y,z,w,d,h,c,angle=0,cover){
  place(x,y,z,angle,()=>{
   B(0,h/2,0,w,h,d,milk,.003);B(-w/2,h/2,0,.008,h+.004,d+.004,c,.003);
   for(const k of [0,h])B(0,k,0,w+.004,.004,d+.005,c);
   if(cover)B(0,h+.0022,0,w,.001,d,cover);
  });
 }
 function chair(x,z,angle,cushion=linen(0xc9b494),frame=ash){
  place(x,0,z,angle,()=>{
   for(const s of [-1,1]){
    for(const t of [-1,1])rod([s*.197,0,t*.202],[s*.169,.458,t*.165],.019,frame,.024,6);
    rod([s*.17,.415,-.174],[s*.174,.91,-.225],.021,frame,.019,6);
   }
   B(0,.431,0,.411,.047,.418,frame,.009);soft(0,.471,0,.426,.074,.431,cushion,.39);
   B(0,.794,-.213,.404,.256,.048,frame,.017,[-.096,0,0]);
   soft(0,.794,-.183,.337,.202,.034,cushion,.49,[-.096,0,0]);
  });
 }
 function plant(x,y,z){
  C(x,y+.065,z,.079,.133,white,.096);C(x,y+.132,z,.091,.008,0x443025);
  C(x,y+.006,z,.093,.011,white);
  for(let j=0;j<8;j++)place(x,y+.13,z,j*2.4,()=>{
   const h=.242+rand()*.225,d=.064+rand()*.105;
   rod([0,0,0],[d,h,0],.005,0x43562b,.002);
   for(let k=1;k<=8;k++){
    const t=k/8;
    soft(d*t+.016,h*t+.012,(k%2?1:-1)*.023,.047,.016,.088,[k%3===1?0x435e30:0x33492a,'',.2],.83,
     [(k%2?-.76:.76),k%2?.62:-.62,.36],8);
   }
  });
 }
 function packet(x,y,z,w,h,d,c,label,angle=0){
  place(x,y,z,angle,()=>{
   B(0,h/2,0,w,h,d,c,.005);
   B(0,h*.6,d/2+.001,w*.85,h*.59,.002,[0xffffff,label]);
  });
 }
 function decorations(){
  area(0);
  chain([.14,2.46,1.845],[1.42,2.55,.11],.281,[0x589fc2,0xc6cbd2,0x5e6575]);
  chain([1.38,2.55,.11],[2.95,2.55,1.93],.323,[0x68a059,0xeec657,0x66528a,0xd96437,0xdf8f38]);
  chain([3.611,2.31,.085],[5.585,2.35,.112],.185,[0x7f5840,0xaf8661]);
  chain([3.611,2.31,.085],[3.611,1.56,.085],0,[0x7f5840,0xaf8661]);
  chain([3.65,2.486,2.113],[5.555,2.497,2.38],.364,[0x64568a,0xeacd5a]);
  chain([5.59,2.37,.113],[5.59,2.398,2.382],.286);
  chain([5.59,2.37,.113],[5.63,.832,.113],0);
  chain([5.636,2.397,2.378],[5.636,.63,2.378],0,[0x865d3b,0xab875c],.039);
  for(const [x,y] of [[1.98,1.61],[2.313,1.33],[2.558,1.835],[2.91,1.544],[3.134,1.106],[2.421,1.011]]){
   B(x,y,.064,.103,.095,.004,[0xe2ceb4,'house']);
  }
  for(let j=0;j<6;j++)C([5.076,5.395,5.055,5.31,4.953,5.462][j],1.975-j*.213,.065,.035,.005,
    [colors[(j+2)%9],'orb'],.035,[Q,0,0]);
  area(8);
  for(let j=0;j<3;j++)B(3.625,1.097+j*.299,2.42+.285*j,.004,.107,.112,[0xe8d1ab,'house']);
  area(4);
  const center=[7.64,2.483,1.784];
  const blue=[0x3894be,0xc6d7eb,0x3f728f],gold=[0x604e91,0xe3c45e],rg=[0x498750,0xc04935];
  for(const [x,z,c,d] of [[5.83,.109,rg,.249],[7.75,.091,gold,.321],[9.331,.112,blue,.428],[9.474,3.311,rg,.317],[6.985,3.624,gold,.24],[5.83,2.32,blue,.318]])
   chain(center,[x,2.43,z],d,c);
  for(const k of [-1,0,1])for(let i=0;i<9+k;i++)soft(7.64+k*.103,2.4-i*.06,1.785+k*.048,.024,.031,.021,brass,.66,0,6);
  chain([5.854,2.23,3.565],[6.65,2.086,3.561],.359);
  chain([6.65,2.086,3.561],[6.65,1.802,3.561],0);
  const str='ВСЁ СБУДЕТСЯ!';
  const bun=t=>[6.084+1.844*t,2.208-1.245*t*(1-t),.109];
  tube(Array.from({length:9},(_,i)=>bun(i/8)),.0014,black,24,4);
  for(let i=0;i<str.length;i++){
   if(str[i]===' ')continue;
   const t=(i+.5)/str.length,[x,y,z]=bun(t);
   place(x,y,z,[0,0,Math.atan(.675*(2*t-1))],()=>{
    grid(2,1,(u,v)=>[(u-.5)*.128,-v*(.166-.034*(1-Math.abs(u*2-1))),.004*v],[0xffffff,'flag'+str[i]]);
   });
  }
  for(let i=0;i<10;i++)C(9.567,.87+1.258*rand(),2.789+.743*rand(),.026,.006,colors[i%9],.026,[0,Q,0]);
  for(let j=0;j<4;j++)C(6.03+.49*rand(),1.179+.447*rand(),3.612,.024,.005,colors[j],.024,[Q,0,0]);
  area(5);
  const peak=[7.682,2.48,5.482];
  for(const [x,z] of [[6.059,4.863],[6.935,3.724],[9.48,3.724],[9.526,5.91],[7.4,6.52]])
   chain([x,2.293,z],peak,.305);
  chain([6.935,2.3,3.724],[9.48,2.3,3.724],.207);
  for(const x of [6.935,9.474])chain([x,2.284,3.732],[x,.776,3.732],0);
 }
 return {drape,bundle,book,chair,plant,packet,decorations};
}
