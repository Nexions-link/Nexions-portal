import {Euler,Quaternion,Vector3} from '../vendor/three.js';

const v=(x,y,z)=>new Vector3(x,y,z);
const down=v(0,-1,0),rotation=new Euler(),q=new Quaternion();
const axis=v(),sideways=v(),middle=v(),dir=v(),scale=v();
const {sin,cos,PI}=Math;
function place(m,x,y,z,pitch=0,yaw=0,roll=0,k=1){
 m.makeRotationFromEuler(rotation.set(pitch,yaw,roll,'YXZ'));
 if(k!==1)m.scale(scale.setScalar(k));
 return m.setPosition(x,y,z);
}
function segment(m,a,b,length){
 dir.subVectors(b,a);
 const stretch=dir.length()/length;
 q.setFromUnitVectors(down,dir.normalize());
 m.compose(a,q,scale.set(1,stretch,1));
}
// Solve both links in the bend plane. The hand stays on its target even
// when the shoulder moves with the torso or a swing reaches its highest point.
function limb(j,index,start,end,pole,upper,lower){
 axis.subVectors(end,start);
 const length=Math.max(.001,axis.length());
 axis.multiplyScalar(1/length);
 sideways.copy(pole).addScaledVector(axis,-axis.dot(pole)).normalize();
 const along=length>=upper+lower?length*upper/(upper+lower):
  (upper*upper-lower*lower+length*length)/(2*length);
 const bend=length>=upper+lower?0:Math.sqrt(Math.max(0,upper*upper-along*along));
 middle.copy(start).addScaledVector(axis,along).addScaledVector(sideways,bend);
 segment(j[index],start,middle,upper);
 segment(j[index+1],middle,end,lower);
}
function arm(j,a,hand,out=.42){
 const i=a<0?10:13,shoulder=v(a*.195,.414,0).applyMatrix4(j[1]);
 const wrist=hand.clone().lerp(shoulder,.055);
 limb(j,i,shoulder,wrist,v(out*a,-1,-.61),.305,.266);
 j[i+2].extractRotation(j[i+1]).setPosition(hand);
}
function leg(j,a,y,z,tilt=0,spread=.128){
 const i=a<0?4:7,ankle=v(a*spread,y,z);
 limb(j,i,v(a*.099,0,0),ankle,v(.06*a,.23,1),.435,.408);
 place(j[i+2],ankle.x,ankle.y,z,tilt,a*.094);
}
function smooth(x){
 const a=Math.min(1,Math.max(0,x));
 return a*a*(3-2*a);
}
const pulse=(t,up,down,end)=>smooth(t/up)*(1-smooth((t-down)/(end-down)));
const mix=(a,b,s)=>a+(b-a)*s;
function torso(j,p,tilt,turn,nod,look,roll=0,talk=0){
 place(j[1],0,0,0,tilt,turn,roll);
 const head=v(0,.662,.019).applyMatrix4(j[1]);
 place(j[2],head.x,head.y,head.z,tilt*.53+nod,turn+look,roll*.54,p.kid?1.23:1);
 j[3].copy(j[2]);
 if(talk>0){
  j[3].elements[13]-=.004*talk;
  j[3].elements[9]-=.04*talk;
 }
}
const rest=(a,z=.316)=>v(a*.145,.119,z);
function indoor(j,p,t){
 const a=p.activity,breath=sin(2.45*t)*.012;
 if(a==='meal'){
  const s=t%5.74,bite=pulse(s,1.52,2.02,3.24),dip=sin(PI*bite);
  torso(j,p,.168+.13*bite+breath,.008,.34-.26*bite,.041*sin(t*2),-.028,pulse(s-.96,.41,.85,1.25));
  const mouth=v(0,-.064,.118).applyMatrix4(j[2]);
  const x=mix(-.044,mouth.x,bite),y=mix(.326,mouth.y,bite)+.036*dip;
  const z=mix(.432,mouth.z,bite)+.037*dip;
  const r=-.55+.49*bite;
  place(j[16],x-.139*cos(r),y-.139*sin(r),z,0,0,r);
  arm(j,-1,v(0,0,0).applyMatrix4(j[16]),1.33);
  arm(j,1,v(.167,.298,.405),.33);
 }else if(a==='tv'){
  const tap=pulse(t%10.8,.82,1.54,2.28);
  torso(j,p,-.086+tap*.185+breath,-.08,.136+.028*sin(t*1.47),-.19+.063*sin(t*.8));
  const palm=v(-.157,.143+.203*tap,.342+.132*tap);
  place(j[16],palm.x,palm.y+.031,palm.z,-.106-.18*tap,-.201);
  arm(j,-1,palm);arm(j,1,rest(1));
 }else if(a==='tea'){
  const drink=pulse(t%9,1.32,2.39,3.66);
  torso(j,p,.044+breath,0,.115-.206*drink,.47*sin(t*.57)*(1-drink));
  const x=-.065*(1-drink),y=.326+drink*.23,z=.305-.109*drink;
  place(j[16],x,y,z,-.423*drink);
  arm(j,-1,v(-.068,.005,0).applyMatrix4(j[16]));
  arm(j,1,v(.089,-.035,0).applyMatrix4(j[16]));
 }else{
  const paper=a==='paper',s=t%8.64,page=pulse(s,.63,1.5,2.24);
  const glance=pulse((t+3.68)%12.52,.51,1.26,2.03);
  torso(j,p,.086+breath+.044*page,.047,.405-.516*glance,.118*sin(t*1.67)+.18*glance,-.03);
  const y=(paper?.391:.355)-.091*glance+.033*page;
  place(j[16],0,y,.382+.032*glance,(paper?.346:.624)+.078*page+.31*glance,.041*sin(t),.039*sin(1.6*t));
  if(!paper){
   place(j[17],0,0,0,0,.284+2.574*smooth((s-.53)/1.01));
   j[17].premultiply(j[16]);
  }
  for(const a of [-1,1]){
   const hand=v(a*(paper?.249:.146),paper?-.086:-.046,paper?-.059:-.017);
   if(a===1){
    hand.x-=page*(paper?.037:.124);
    hand.y+=.074*page;hand.z-=.046*page;
   }
   arm(j,a,hand.applyMatrix4(j[16]));
  }
 }
 for(const a of [-1,1]){
  if(p.activity==='tea')leg(j,a,-.842,.029);
  else leg(j,a,.086-p.height,.422+a*.036);
 }
}
function chat(j,p,t){
 const a=-p.side,beat=(t+p.offset+(a===1?0:5.5))%11;
 const speak=pulse(beat,1.03,3.69,4.97),nod=pulse(beat-6.15,.58,1.13,1.98);
 const emphasis=sin(4.3*beat)*speak;
 const glance=pulse((t+p.seed)%17,.84,2.3,3.2);
 torso(j,p,(p.elder?.153:.088)+.078*speak+.027*sin(t*2.3+p.seed),
  a*(.168+.081*speak),.083+.126*nod*sin(beat*7)-.042*emphasis,
  a*(.691+.082*sin(t*1.96)-.963*glance),-.067*a*speak,.5*speak*(1+sin(beat*24)));
 for(const side of [-1,1]){
  const point=side===a?speak:.3*speak,wide=p.elder?.11:.159;
  const hand=v(side*(wide+.138*point+.048*emphasis),
   .127+.281*point+.092*emphasis,.32+.084*point+.04*emphasis);
  arm(j,side,hand,.59);
  place(j[side<0?12:15],hand.x,hand.y,hand.z,-1.36-.58*point,.13*side,.07*side+.24*side*point);
  leg(j,side,-.531,.42+.061*side*a,0,wide);
 }
}
function running(j,p,t){
 const stride=p.stride,pace=p.pace;
 const wave=(1-pace)*p.wave;
 torso(j,p,.176*pace,.157*sin(stride)*pace,-.064-.306*wave,
  -.153*sin(stride)*pace+.184*sin(t),.059*cos(stride)*pace);
 for(const a of [-1,1]){
  const phase=(stride/(2*PI)+(a<0?.5:0))%1;
  const free=Math.max(0,(phase-.39)/.61);
  const lift=sin(free*PI)*pace;
  const z=pace*(phase<.39?.427-.854*phase/.39:-.427*cos(PI*free)-.153*sin(2*PI*free));
  leg(j,a,.087-p.hip+lift*(.294+.116*cos(free*PI)),z,.873*lift,.104);
  const swing=-a*cos(stride+.31)*pace;
  const hand=v(a*.246,-.144+.344*pace+.123*swing,.068+.113*pace+swing*.315);
  if(a===1)hand.lerp(v(.352+.101*cos(7*t),.804,.236),wave);
  arm(j,a,hand);
 }
}
function play(j,p,t){
 if(p.activity==='run')return running(j,p,t);
 if(p.activity==='swing'){
  const push=sin(t*2.36);
  torso(j,p,-.044-.157*push,0,-.17*push,.137*sin(t*1.15));
  for(const a of [-1,1]){
   arm(j,a,v(a*.344/p.size,.484,-.021),.25);
   leg(j,a,-.443+.122*push,.444+.198*push,-.268*push);
  }
 }else{
  const scoop=.5+.5*sin(t*2.08),tip=-.21+.495*scoop;
  torso(j,p,.231+.243*scoop,-.134,.392+.18*scoop,-.246);
  arm(j,1,rest(1,.301));
  const palm=v(-.319,.366-.282*scoop,.518-.119*scoop);
  arm(j,-1,palm);
  place(j[16],palm.x,palm.y,palm.z,tip,0,-.185);
  for(const a of [-1,1])leg(j,a,-.296,.538);
 }
}
export function pose(j,p,time){
 const t=time*(.94+.019*(p.seed%7))+(p.seed%17)*.71;
 if(p.kid)play(j,p,p.activity==='swing'?time:t);
 else if(p.side)chat(j,p,time);
 else indoor(j,p,t);
}
