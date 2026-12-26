import {bed,dish,water,ground} from './pet-home.js?v=1';
import {PI,TAU,sat,ease,blend} from './coat.js?v=1';

const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const angle=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const point=(x,z)=>({x,z});
const offset=(p,a,d)=>point(p.x+Math.sin(a)*d,p.z+Math.cos(a)*d);
const radius=.297;
const matSpot=point(4.838,1.245);
const bedDoor=point(5.215,1.04);
const stations={
 bowl:point(dish.x+.019,dish.z-.305),tap:point(water.x+.252,water.z-.19),
 bed:point(bed.x+.039,bed.z+.008),mat:matSpot
};
const interests=[[7.3,2.15],[4.38,3.2],[1.604,.641],[7.25,5.46],[4.32,-.918],
 [2.846,.653],[6.317,1.87],[8.68,2.44],[1.451,-1.65],[5.213,-1.21]].map(([x,z])=>point(x,z));

// Nodes are safe turns on both sides of openings, not prescribed routes.
// Connectivity is tested against the current door leaves and the player.
const landmarks=[
 [1.32,.643],[2.39,.69],[3.43,.84],[4.241,.687],[4.303,1.414],[4.793,1.29],
 [5.32,1.65],[5.99,1.727],[7.19,1.953],[8.357,1.85],[8.826,3.223],
 [4.26,2.424],[4.279,3.54],[4.263,4.298],[4.959,4.24],[5.602,4.29],
 [6.422,4.27],[7.193,4.29],[7.52,3.353],[7.15,5.735],[8.61,5.872],
 [1.319,-.562],[1.36,-1.371],[1.497,-2.32],[4.238,-.649],[4.4,-1.449],
 [5.803,-1.37],[5.955,-2.193],[5.951,-4.27],[7.282,-1.396],
 [3.975,4.306],[4.11,5.32],[5.422,4.304],[5.42,5.272]
].map(([x,z])=>point(x,z));
export function navigator42(free){
 function clear(a,b,r=.012,player=null){
  const length=dist(a,b),n=Math.max(1,Math.ceil(length/(r<.05?.062:.103)));
  const initial=player?dist(player,a):1;
  for(let i=1;i<=n;i++){
   const x=blend(a.x,b.x,i/n),z=blend(a.z,b.z,i/n);
   if(!free(x,z,r))return false;
   if(r>.2){
    if(x>4.654&&x<5.832&&z<.85&&z>0)return false;
    if(x>6.759&&x<7.383&&z>3.208&&z<3.579)return false;
   }
   if(player&&Math.hypot(player.x-x,player.z-z)<Math.min(initial,.397)-.001)return false;
  }
  return true;
 }
 function route(a,b,player=null){
  if(clear(a,b,radius,player))return [b];
  const nodes=[a,b,...landmarks];
  if(player)for(let i=0;i<10;i++)nodes.push(offset(player,i*TAU/10,.485));
  const n=nodes.length,via=new Int16Array(n).fill(-1),cost=new Float32Array(n).fill(Infinity);
  const done=new Uint8Array(n);
  cost[0]=0;
  for(let k=0;k<n;k++){
   let chosen=-1,score=Infinity;
   for(let i=0;i<n;i++){
    if(done[i]||!Number.isFinite(cost[i]))continue;
    const estimate=cost[i]+dist(nodes[i],b);
    if(estimate<score){score=estimate;chosen=i}
   }
   if(chosen<0)return null;
   if(chosen===1){
    const path=[];
    for(let i=1;i>0;i=via[i])path.push(nodes[i]);
    return path.reverse();
   }
   done[chosen]=1;
   const from=nodes[chosen];
   for(let i=1;i<n;i++){
    if(done[i])continue;
    const length=dist(from,nodes[i]),newCost=cost[chosen]+length+.082;
    if(cost[i]<=newCost||i!==1&&length>3.38)continue;
    if(!clear(from,nodes[i],radius,player))continue;
    via[i]=chosen;cost[i]=newCost;
   }
  }
  return null;
 }
 return {clear,route};
}

export function petLife(free,sound=()=>{},random=Math.random){
 const nav=navigator42(free);
 const between=(a,b)=>blend(a,b,random());
 const a={...matSpot,y:ground(matSpot.x,matSpot.z),yaw:-1.31,time:0,sit:1,lie:0,sleep:0,
  stride:0,stepLength:0,pace:0,headYaw:0,look:.56,tilt:0,blink:0,wag:0,chew:0,open:0,earL:0,earR:0,
  mode:'welcome',elapsed:0,attention:1};
 let route=[],goal=null,stop=3.52,velocity=0,affection=0,blinkAt=between(.9,2.4),earAt=.34,
  left=0,right=0,tiltUntil=1.16,tilt=.197,nextTilt=2.286,watch=7,joy=3.62,lastNear=-12,
  meal=between(16,21),nap=between(51,59),drink=Infinity,lastFollow=-12,moved=-12,
  observer=null,see=false,sense=0,wasClose=false,petUntil=-1,excursion=0,age=0,
  lastStep=0,lastChew=0,decision=0,detour=0,lastSound=0,trail=null,blocked=0;
 const nudge=(k,to,rate,dt)=>{a[k]=blend(a[k],to,1-Math.exp(-dt*rate))};
 function mode(name,duration=0){
  a.mode=name;a.elapsed=0;stop=duration;route=[];goal=null;blocked=0;
 }
 function go(kind,target,p){
  const path=nav.route(a,target,p);
  if(!path)return false;
  mode('walk');route=path;goal={kind,target};return true;
 }
 function interest(p,d){
  if(d<.91&&see){mode('wait',between(3.4,5.7));return true}
  const toward=angle(p,a);
  for(const turn of [0,.76,-.76,1.61,-1.61,PI]){
   const dest=offset(p,toward+turn,.812);
   if(!free(dest.x,dest.z,radius)||!nav.clear(p,dest,.115))continue;
   if(go('follow',dest,p)){
    trail=point(p.x,p.z);lastFollow=a.time;watch=a.time+5.1;return true;
   }
  }
  return false;
 }
 function arrive(kind){
  switch(kind){
   case 'bowl':mode('eat',between(5.9,8.22));break;
   case 'tap':mode('drink',between(3.2,4.91));break;
   case 'bedDoor':mode('climb');break;
   case 'follow':mode('wait',between(3.5,6.6));watch=a.time+5.1;joy=a.time+2.9;break;
   case 'away':mode('look',between(1.8,3.1));break;
   case 'mat':mode('wait',between(4.8,8.3));break;
   default:mode('sniff',between(1.52,3.46));
  }
 }
 function choose(p,d){
  if(a.time<petUntil){mode('wait',2.4);return}
  if(meal<=a.time&&go('bowl',stations.bowl,p))return;
  if(drink<=a.time&&go('tap',stations.tap,p))return;
  if(nap<=a.time&&go('bedDoor',bedDoor,p))return;
  if((see||a.time-moved<2.3)&&d>1.22&&d<5.66&&a.time-lastFollow>6.7&&interest(p,d))return;
  if(++excursion%3===0&&go('mat',matSpot,p))return;
  for(let i=0;i<4;i++){
   const target=interests[Math.floor(random()*interests.length)];
   if(dist(a,target)>.72&&go('explore',target,p))return;
  }
  mode('look',1.66);
 }
 function proximity(p,d){
  const now=a.time;
  see=d<4.87&&nav.clear(a,p);
  if(observer){
   const change=dist(p,observer);
   if(change>.02&&change<.95&&d<5.9){
    moved=now;
    if(see&&d<3.8)watch=Math.max(watch,now+2.58);
   }
  }
  observer=point(p.x,p.z);
  const close=see&&d<(wasClose?1.87:1.32);
  if(close&&!wasClose&&now-lastNear>3.4){
   joy=now+3.25;watch=now+4.52;lastNear=now;
   left=now+.31;tiltUntil=now+1.26;tilt=(random()>.5?1:-1)*.226;
   if(a.mode==='sleep'&&a.elapsed>3.4){mode('wake',1.86)}
   else if(['look','sniff'].includes(a.mode)||a.mode==='walk'&&goal.kind==='explore'){
    mode('wait',between(2.37,4.23));
   }
  }
  wasClose=close;
 }
 function avoid(p,d){
  if(d>.355||!see||a.time<detour||a.lie>.22||['climb','leave','wake','sleep'].includes(a.mode))return;
  detour=a.time+.71;
  const away=angle(p,a);
  for(const turn of [0,1,-1,1.7,-1.7,2.3,-2.3]){
   const target=offset(a,away+turn,.57);
   if(dist(target,p)<.5||!nav.clear(a,target,radius,p))continue;
   go('away',target,p);break;
  }
 }
 function decide(p,d){
  const now=a.time,done=a.elapsed>=stop;
  avoid(p,d);
  if(a.mode==='welcome'&&(done||a.elapsed>.84&&now-moved<.45)){
   if(!interest(p,d))mode('wait',2.2);
  }else if(a.mode==='walk'){
   if(goal.kind==='follow'){
    if(see&&d<.837){arrive('follow');return}
    if(dist(trail,p)>.35&&now-lastFollow>.55){
     if(now>meal||now>nap||a.elapsed>9){mode('look',.6);return}
     if(!interest(p,d))mode('look',1.4);
    }
   }
  }else if(a.mode==='eat'&&done){
   meal=now+between(92,161);drink=now+.65;mode('look',.85);
  }else if(a.mode==='drink'&&done){
   drink=Infinity;mode('look',between(2.4,3.84));
  }else if(a.mode==='sleep'&&done){
   mode('wake',between(1.83,3.32));
  }else if(a.mode==='wake'&&done){
   mode('leave');
  }else if(['wait','sniff','look'].includes(a.mode)){
   const due=now>=Math.min(meal,nap,drink)&&a.elapsed>1.82;
   const follow=now<watch&&see&&now-moved<.8&&d>1.57&&now-lastFollow>2.1&&a.elapsed>1.45;
   if((done||due||follow)&&now>=petUntil)choose(p,d);
  }
 }
 function turn(to,rate,dt){
  const delta=wrap(to-a.yaw);
  const step=clamp(delta*(1-Math.exp(-dt*9.5)),-rate*dt,rate*dt);
  a.yaw=wrap(a.yaw+step);
  return Math.abs(delta-step);
 }
 function travel(dt,p,d){
  const walking=a.mode==='walk',climb=a.mode==='climb',leave=a.mode==='leave';
  if(!walking&&!climb&&!leave)return 0;
  if(a.sit>.058||a.lie>.054||a.look<-.32)return 0;
  const dest=walking?route[0]:climb?stations.bed:bedDoor,length=dist(a,dest);
  if(length<.009){
   if(climb){mode('sleep',between(19,37));nap=a.time+between(81,142)}
   else if(leave){mode('look',.91);watch=a.time+2.36}
   else if(route.shift()&&route.length===0)arrive(goal.kind);
   return 0;
  }
  const yaw=angle(a,dest),delta=turn(yaw,walking?5.31:4.58,dt);
  const rush=walking&&(goal.kind==='follow'||goal.kind==='away');
  let max=rush?1.389:walking?.897:.503;
  if(walking&&goal.kind==='explore')max*=.87+.115*Math.sin(a.time*2.29);
  if(delta>1.09)max=0;
  else max*=Math.cos(delta);
  max=Math.min(max,Math.sqrt(5.7*length));
  velocity+=clamp(max-velocity,-dt*5.79,dt*(rush?4.11:2.39));
  if(delta>1.22||velocity<.003)return 0;
  const amount=Math.min(length,velocity*dt);
  const x=blend(a.x,dest.x,amount/length),z=blend(a.z,dest.z,amount/length);
  if(!free(x,z,radius)||walking&&Math.hypot(x-p.x,z-p.z)<Math.min(d,.366)-.00001){
   velocity=0;
   if(a.time>=blocked){
    blocked=a.time+.55;
    const next=walking?nav.route(a,goal.target,p):null;
    if(next)route=next;
    else if(walking)mode('look',1.24);
   }
   return 0;
  }
  a.x=x;a.z=z;
  return amount;
 }
 function frame(dt,p,reduced){
  const previousYaw=a.yaw;
  const now=a.time+=dt;age+=dt;a.elapsed+=dt;
  const d=dist(a,p);
  if(now>=sense){proximity(p,d);sense=now+.092}
  if(now>=decision){decide(p,d);decision=now+.108}
  const motion=travel(dt,p,d);
  const moving=['walk','leave','climb'].includes(a.mode),feeding=a.mode==='eat'||a.mode==='drink';
  const resting=a.mode==='sleep'||a.mode==='wake',startled=a.mode==='wake',watching=now<watch&&see;
  const speed=motion/dt;
  if(!motion)velocity=0;
  if(!moving){
   if(resting)turn(bed.yaw,3.42,dt);
   else if(feeding)turn(angle(a,a.mode==='eat'?dish:water),4.6,dt);
   else if(watching&&Math.abs(wrap(angle(a,p)-a.yaw))>(a.sit>.6?.68:.21))turn(angle(a,p),3.29,dt);
  }
  const stride=.228+.197*sat(speed/1.4);
  const turnStep=Math.abs(wrap(a.yaw-previousYaw))*(1-a.sit)*(1-a.lie);
  a.stride+=turnStep*.392;
  a.stride+=motion/stride;
  nudge('pace',sat(speed/.87+turnStep*.071/dt),16,dt);
  nudge('stepLength',stride*sat(speed/.39),18,dt);
  const sit=a.mode==='welcome'||a.mode==='wait'&&a.elapsed>.35||resting&&a.elapsed<1.18&&!startled;
  nudge('sit',sit?1:0,moving?8.5:resting?4.3:6.6,dt);
  nudge('lie',resting&&!startled&&a.elapsed>1.18?1:0,startled?4.4:3.7,dt);
  nudge('sleep',resting&&!startled&&a.elapsed>2.23?1:0,startled?6.9:2.4,dt);
  const platform=ease((.919-a.z)/.33)*ease((a.x-4.65)/.26)*ease((5.82-a.x)/.2)*ease(a.z/.135);
  const here=ground(a.x,a.z);
  const edge=ease((a.z-2.9)/.29)*ease((7.48-a.x)/.21)*ease((a.x-6.82)/.21);
  a.y=blend(here,.101,platform);
  if(a.z<3.304&&edge>0&&a.z>2.9)a.y=blend(.033,0,edge);
  const food=feeding&&a.elapsed>.56&&Math.abs(wrap(a.yaw-angle(a,a.mode==='eat'?dish:water)))<.22;
  const nibble=age*(a.mode==='eat'?13.8:19.8);
  const pause=Math.sin(a.elapsed*3.04)>.8;
  const sniff=a.mode==='sniff'&&!watching;
  const headTo=angle(a,p);
  let aim=.061*Math.sin(now*.98),pitch=.035+.035*Math.sin(now*2.142);
  if(moving&&route[0])aim=clamp(wrap(angle(a,route[0])-a.yaw),-.33,.33);
  if(watching&&(!moving||goal?.kind==='follow')&&!feeding){
   aim=clamp(wrap(headTo-a.yaw),-.88,.88);
   pitch=Math.min(1.015,Math.atan2(p.y-.302,Math.max(.31,d-.12)))*.931;
  }
  if(food){aim=.021*Math.sin(nibble*.62);pitch=(pause?-.394:a.mode==='eat'?-.545:-.501)+.014*Math.sin(nibble)}
  if(sniff){aim=.242*Math.sin(now*4.3);pitch=-.607+.016*Math.sin(now*14.36)}
  if(resting&&!startled){aim=.11+.115*a.sleep;pitch=.018-.129*a.sleep}
  if(a.mode==='climb'||a.mode==='leave'){aim=0;pitch=-.101}
  if(now>nextTilt){
   nextTilt=now+between(2.83,5.62);tiltUntil=now+between(.73,1.53);
   tilt=(random()>.5?1:-1)*between(.139,.313);
  }
  if(now>=earAt){
   earAt=now+between(1.63,4.33);
   if(random()>.5)left=now+.3;else right=now+.277;
  }
  if(now>blinkAt+.167)blinkAt=now+between(2.03,5.52);
  const pat=now<petUntil;
  nudge('headYaw',aim,8.27,dt);
  nudge('look',pat?.721+.092*Math.sin(now*6.12):pitch,food?11.1:6.84,dt);
  nudge('tilt',pat?.24:watching&&now<tiltUntil&&!moving&&!feeding?tilt:.035*Math.sin(now*2.7)*(1-a.sleep),6.66,dt);
  nudge('chew',food&&!pause?.5+.48*Math.sin(nibble):0,23,dt);
  nudge('open',food?.167:pat?.744:watching&&now<joy?.245+.098*Math.sin(now*9.3):speed>1?.54:0,7.5,dt);
  nudge('attention',watching?1:0,4.3,dt);
  nudge('earL',pat?.81:.229*a.sleep+Math.sin(PI*sat((left-now)/.3))*.68+.095*a.pace,22,dt);
  nudge('earR',pat?.65:.307*a.sleep+Math.sin(PI*sat((right-now)/.277))*.65+.061*a.pace,22,dt);
  nudge('blink',Math.max(a.sleep,pat?.78+.199*Math.sin(now*4):0,
   Math.sin(PI*sat((now-blinkAt)/.167))),31,dt);
  affection=blend(affection,pat||now<joy?1:.173*a.attention+.16*a.pace,1-Math.exp(-dt*5));
  a.wag=affection*Math.sin(now*22.69)*(1-a.sleep);
  const volume=(see?1:.11)*sat(1-d/4.6);
  if(Math.floor(a.stride*2)>lastStep){
   lastStep=Math.floor(a.stride*2);
   if(volume>.055&&now-lastSound>.105){sound('paw',volume*(here?.32:1));lastSound=now}
  }
  if(food&&!pause&&Math.floor(nibble/TAU)>lastChew){
   lastChew=Math.floor(nibble/TAU);
   if(volume>.055)sound(a.mode,volume);
  }
  if(reduced)a.wag*=.37;
 }
 function tick(dt,p,reduced=false){
  if(!(dt>0))return;
  const n=Math.ceil(dt/.032);
  for(let i=0;i<n;i++)frame(dt/n,p,reduced);
 }
 function pet(p){
  if(dist(a,p)>1.385||!nav.clear(a,p))return;
  joy=a.time+4.53;watch=a.time+5.67;petUntil=a.time+2.14;
  if(a.mode==='sleep'||a.mode==='wake')mode('wake',2.57);
  else if(a.mode!=='leave'&&a.mode!=='climb')mode('wait',4.83);
  sound('pat',.62);
 }
 return {state:a,tick,pet,reachable:p=>dist(a,p)<1.34&&nav.clear(a,p)};
}
