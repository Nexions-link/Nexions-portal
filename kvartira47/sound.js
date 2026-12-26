// All audio is synthesized locally, with no external samples.
let ct,master,radioBus,hiss,radioInside=false,enabled=true,started=false,timer,stepCount=0;
const layers={};
function tone(f,t,d,a=.035,wave='sine',end=f,bus=master){
 if(!ct||!enabled)return;
 const o=ct.createOscillator(),v=ct.createGain(),start=ct.currentTime+t;
 o.type=wave;o.frequency.setValueAtTime(f,start);o.frequency.exponentialRampToValueAtTime(end,start+d);
 v.gain.setValueAtTime(.0001,start);v.gain.exponentialRampToValueAtTime(a,start+.012);v.gain.exponentialRampToValueAtTime(.0001,start+d);
 o.connect(v);v.connect(bus);o.start(start);o.stop(start+d+.03);
}
function noise(f,a,d,loop=false,type='lowpass',bus=master){
 if(!ct)return;
 const n=ct.createBufferSource(),filter=ct.createBiquadFilter(),v=ct.createGain();
 n.buffer=hiss;n.loop=loop;filter.type=type;filter.frequency.value=f;
 n.connect(filter);filter.connect(v);v.connect(bus);
 v.gain.value=a;n.start();
 if(!loop){v.gain.exponentialRampToValueAtTime(.0001,ct.currentTime+d);n.stop(ct.currentTime+d+.01)}
 return {n,v,filter};
}
export function audioOn(value,open=false){
 enabled=value;
 try{
  if(open&&!ct){
   ct=new (window.AudioContext||window.webkitAudioContext)();
   master=ct.createGain();master.connect(ct.destination);
   radioBus=ct.createGain();radioBus.gain.value=+radioInside;radioBus.connect(master);
   hiss=ct.createBuffer(1,ct.sampleRate*2,ct.sampleRate);const data=hiss.getChannelData(0);
   for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  }
  if(!ct)return;
  if(enabled&&open)ct.resume().catch(()=>{});
  master.gain.setTargetAtTime(enabled?.65:0,ct.currentTime,.028);
 }catch{ct=null}
}
// Web Audio gain works for spatial volume on iPhone, where setting
// an HTML media element's volume may have no effect.
export function connectTelevisionSound(video){
 if(!ct||!master)return null;
 try{
  const source=ct.createMediaElementSource(video),gain=ct.createGain();
  gain.gain.value=0;source.connect(gain);gain.connect(master);
  let previous=0;
  return level=>{
   if(Math.abs(level-previous)<.008&&level!==0)return;
   if(level===previous)return;
   gain.gain.setTargetAtTime(level,ct.currentTime,.075);previous=level;
  };
 }catch{return null}
}
export function begin(){
 if(!ct)return;
 if(!started){layers.ambience=noise(335,.032,0,true);started=true}
 tone(690,0,.115,.045,'triangle',363);noise(1169,.074,.17);tone(87,.086,.37,.11,'sine',62);
 clearInterval(timer);
 timer=setInterval(()=>{
  if(!enabled)return;
  tone(1523,0,.166,.007,'sine',2366);tone(1840,.194,.177,.006,'sine',1427);
 },14300);
}
export function step(stone=false,outside=false){
 if(!ct||!enabled)return;
 if(outside){
  noise(990+Math.random()*570,.063,.17);noise(3390,.019,.093,false,'bandpass');
  tone(98,0,.093,.025,'sine',58);return;
 }
 if(stone){
  noise(765+Math.random()*280,.082,.117);tone(132,.039,.19,.031,'triangle',65);
  tone(109,.121,.24,.011,'triangle',62);tone(92,.195,.22,.006,'sine',58);return;
 }
 noise(412+Math.random()*135,.092,.218);tone(93+Math.random()*10,0,.134,.043,'sine',51);
 if(++stepCount%6===0)tone(276,.053,.18,.008,'sine',382);
}
// The whole radio mix, including notes already in flight, stays in apartment 47.
export function setRadioScene(player){
 const inside=!!player&&!player.stair&&!player.neighbor&&!player.yard;
 if(ct&&layers.ambience){
  layers.ambience.filter.frequency.setTargetAtTime(player?.yard?825:335,ct.currentTime,.18);
  layers.ambience.v.gain.setTargetAtTime(player?.yard ? .051 : .032,ct.currentTime,.22);
 }
 if(inside===radioInside)return;
 radioInside=inside;
 if(!ct||!radioBus)return;
 const now=ct.currentTime;
 radioBus.gain.cancelScheduledValues(now);
 if(inside)radioBus.gain.setTargetAtTime(1,now,.025);
 else radioBus.gain.setValueAtTime(0,now);
}
let radioTimer;
const notes=[64,67,71,76,74,71,69,67,62,66,69,74,72,69,67,66,60,64,67,72,71,67,64,62,59,63,66,71,69,66,63,59];
export function effect(id,on=true){
 if(!ct)return;
 if(layers[id]){layers[id].n.stop();delete layers[id]}
 if(id==='radio')clearInterval(radioTimer);
 if(id==='fridge'||id==='freezer'){
  noise(on?630:310,on?.064:.031,on?.24:.12);
  tone(on?146:104,on?0:.38,.148,.086,'sine',on?79:47);
  return;
 }
 if(id==='cap'){
  noise(3500,.063,.085,false,'bandpass');
  for(const t of [0,.084,.13])tone(2010,t,.095,.044-t*.24,'triangle',1540);
  return;
 }
 if(id==='hop'){
  step(false,true);
  tone([330,370,415,494,554,659,740][on],0,.19,.048,'triangle');
  return;
 }
 if(id==='slip'){noise(1300,.059,.17);tone(296,0,.26,.068,'triangle',121);return}
 if(id==='finish'){
  [494,622,740,988].forEach((f,i)=>tone(f,i*.087,.32,.053,'triangle'));
  return;
 }
 if(id==='knock'){for(const t of [0,.16,.29]){tone(151,t,.105,.108,'triangle',58);tone(113,t+.089,.19,.027,'sine',66)}return}
 if(id==='bell'){
  noise(1669,.055,.086);
  for(const [t,hz] of [[.031,831],[.334,659]]){
   tone(hz,t,1.12,.071);tone(hz*2.7,t,.316,.017);tone(hz*.996,t+.059,1.21,.021);
  }return;
 }
 if(id==='buzzer'){for(let i=0;i<17;i++)tone(448,.027*i,.064,.033,'triangle',378);return}
 if(id==='neighbor'){
  if(on===0)for(let i=0;i<3;i++)tone(935+i%2*186,.82+i*.83,.053,.011,'triangle',574);
  if(on===1)for(let i=0;i<5;i++)tone(1765+i*79,.805+i*.047,.13,.012,'sine',1352);
  if(on===2)for(let i=0;i<4;i++)tone(123,.755+i*.391,.22,.031-i*.004,'sine',56);
  if(on===3)[330,392,440,494,392].forEach((f,i)=>tone(f,.74+i*.305,.51,.012,'triangle'));
  return;
 }
 if(id==='post'){noise(2800,.105,.56,false,'bandpass');tone(582,.024,.31,.043,'triangle',418);return}
 if(id==='cellar'){for(let t of [0,.09,.26])tone(678,t,.246,.04,'triangle',317);return}
 if(id==='street'){noise(710,.085,2.4);tone(101,0,2.16,.11,'triangle',55);tone(211,0,1.9,.021,'sine',116);return}
 if(id==='doorway'){tone(108,0,.26,.09,'triangle',55);noise(802,.06,.33);return}
 if(id==='tulle'){noise(1130,.042,.38,false,'bandpass');return}
 if(!on){noise(1744,.076,.073);return}
 noise(1777,.043,.095);
 switch(id){
 case 'pickup':tone(710,0,.065,.037,'sine',510);break;
 case 'putdown':noise(1050,.085,.12);tone(358,0,.076,.044,'triangle',220);break;
 case 'lamp':tone(1164,0,.083,.05,'triangle',588);break;
 case 'tv':tone(1400,0,.13,.024,'sine',680);break;
 case 'tap':layers.tap=noise(1893,.105,0,true,'bandpass');break;
 case 'kettle':noise(1734,.078,1.93);tone(712,.27,2.77,.061,'sine',1655);tone(1412,.28,2.42,.022,'sine',3300);break;
 case 'phone':
  for(let k=0;k<2;k++)for(let j=0;j<7;j++){
   let t=k*1.15+j*.106;
   tone(1283,t,.216,.047);tone(1671,t+.049,.187,.041);tone(2414,t,.113,.015);
  }break;
 case 'cat':
  for(let i=0;i<55;i++){let t=i*.044; tone(67+4*Math.sin(i*.19),t,.097,.082+.021*Math.sin(i*.15),'triangle',46)}
  noise(178,.103,2.6);break;
 case 'radio':{
  layers.radio=noise(3600,.01,0,true,'bandpass',radioBus);
  let i=0;radioTimer=setInterval(()=>{
   if(enabled&&radioInside){
    const hz=440*2**((notes[i]-69)/12);
    tone(hz,0,.68,.038,'triangle',hz,radioBus);
    if(i%4===0){
     const bass=220*2**((notes[i-i%8]-69)/12);
     tone(bass,0,1.22,.037,'sine',bass,radioBus);
    }
   }
   i=(i+1)%notes.length;
  },257);break;
 }
 default:noise(944,.081,.303);
 }
}
export function quiet(){setRadioScene(null);clearInterval(timer);clearInterval(radioTimer);for(let id in layers)if(id!=='ambience'){layers[id].n.stop();delete layers[id]}audioOn(false)}


// Interior sounds use the same master gain, mute and pause as the yard.
export function carEffect(id){
 if(!ct||!enabled)return;
 switch(id){
  case 'starter':
   for(let i=0;i<8;i++){
    tone(139,i*.093,.128,.143,'sawtooth',68);tone(362,i*.093+.01,.086,.044,'triangle',224);
   }
   noise(1090,.18,.56);break;
  case 'catch':tone(68,0,.49,.25,'triangle',112);noise(488,.29,.46);break;
  case 'stop':tone(102,0,.535,.135,'triangle',28);noise(650,.164,.303);break;
  case 'latch':tone(805,0,.13,.091,'triangle',152);tone(258,.077,.26,.116,'triangle',82);noise(2450,.13,.177);break;
  case 'slam':tone(145,0,.363,.26,'sine',43);tone(304,.05,.16,.094,'triangle',94);noise(826,.473,.25);break;
  case 'horn':for(const f of [374,472])tone(f,0,.523,.128,'sawtooth',f*.97);break;
  case 'wipe':noise(731,.123,.47,false,'bandpass');tone(323,0,.22,.014,'sine',152);break;
  case 'crank':noise(930,.15,1.17,false,'bandpass');break;
  case 'gear':case 'bump':tone(91,0,.27,.127,'triangle',48);noise(517,.147,.147);break;
  case 'brake':for(let i=0;i<5;i++)tone(645,.032*i,.061,.058,'triangle',301);break;
  default:tone(id==='tock'?529:933,0,.073,.063,'triangle',235);noise(2030,.086,.052);
 }
}
let motor;
export function motorSound(s){
 if(!ct)return;
 if(!s||!(s.engine||s.fan||s.radio||s.speed)){
  if(motor){
   motor.bus.gain.setTargetAtTime(0,ct.currentTime,.025);
   for(const node of motor.sources)node.stop(ct.currentTime+.15);
   motor=null;
  }
  return;
 }
 if(!motor){
  const bus=ct.createGain();bus.connect(master);
  const sources=[];
  function voice(type){
   const node=ct.createOscillator(),volume=ct.createGain();
   volume.gain.value=0;node.type=type;node.connect(volume);volume.connect(bus);
   sources.push(node);node.start();
   return (hz,level)=>{
    node.frequency.setTargetAtTime(hz,ct.currentTime,.049);
    volume.gain.setTargetAtTime(level,ct.currentTime,.041);
   };
  }
  const exhaust=noise(243,0,0,true,'lowpass',bus),air=noise(940,0,0,true,'bandpass',bus);
  sources.push(exhaust.n,air.n);
  motor={bus,sources,exhaust,air,voices:[voice('triangle'),voice('sine'),voice('triangle')],tuner:voice('triangle'),note:-1};
 }
 const {exhaust,air,voices}=motor,now=ct.currentTime;
 const pitch=Math.max(25,s.rpm/30)*(1+.021*Math.sin(now*9)+.01*Math.sin(now*41));
 const level=s.engine?.172+.000021*s.rpm:0;
 voices[0](pitch,level);voices[1](pitch*2,.59*level);voices[2](pitch*3,.239*level);
 exhaust.filter.frequency.setTargetAtTime(183+pitch*2,now,.08);
 exhaust.v.gain.setTargetAtTime(level*.577,now,.04);
 air.v.gain.setTargetAtTime(.039*s.fan+Math.abs(s.speed)*(.006+s.window*.01),now,.07);
 const n=Math.floor(now*4)%notes.length;
 if(n!==motor.note||!s.radio){
  motor.tuner(440*2**((notes[n]-69)/12),s.radio?.042:0);
  motor.note=s.radio?n:-1;
 }
}

// Short one-shots only. The companion supplies attenuation and never starts
// its own AudioContext, so mute and suspension behave like player footsteps.
export function puppySound(kind,level){
 if(!ct||!enabled||level<.025)return;
 const f=Math.random();
 if(kind==='paw'){
  noise(835+f*504,.031*level,.088);
  tone(314+f*77,.006,.05,.012*level,'triangle',126);
  if(level>.33)noise(3800+f*630,.011*level,.036,false,'bandpass');
 }else if(kind==='eat'){
  noise(2510+f*1264,.046*level,.075,false,'bandpass');
  noise(667+f*172,.038*level,.122);
 }else if(kind==='drink'){
  noise(2172+f*513,.029*level,.105,false,'bandpass');
  tone(306+f*129,.035,.073,.014*level,'sine',710+f*80);
 }else if(kind==='pat'){
  noise(1005,.052*level,.457,false,'bandpass');
 }
}
