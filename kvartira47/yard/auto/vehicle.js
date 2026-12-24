import {buildCar} from './model.js';
import {advance,blocks,boarding,byDoor,clamp,courtClear,driverView,operate,parked,point} from './drive.js?v=33';
import {motorSound,carEffect} from '../../sound.js?v=32';

const $=name=>document.getElementById(name);
const buttons={
 engine:['Зажигание','I'],brake:['Ручник','Пробел'],gear:['Передача','R'],
 lights:['Фары','L'],wiper:['Дворники','V'],fan:['Вентилятор','B'],heat:['Печка','T'],
 left:['Левый поворот','Z'],hazard:['Аварийка','X'],right:['Правый поворот','C'],
 horn:['Сигнал','H'],radio:['Радио','U'],window:['Стекло','F'],glove:['Бардачок','G'],
 light:['Плафон','J'],centre:['Взгляд вперёд','Q']
};
const keys={Space:'brake',KeyE:'exit',KeyM:'panel'};
for(const [id,[,key]] of Object.entries(buttons))if(key.length===1)keys['Key'+key]=id;
function describe(s,id){
 switch(id){
  case 'engine':return s.crank?'Стартер…':s.engine?'Работает':'Выкл.';
  case 'brake':return s.brake?'Затянут':'Снят';
  case 'gear':return s.reverse?'R · назад':'1 · вперёд';
  case 'fan':case 'wiper':return ['Выкл.','I','II'][id==='fan'?s.fan:s.wipers];
  case 'heat':return s.heater?(s.fan?'Тепло':'Включите обдув'):'Холод';
  case 'window':return s.open?'Открыто':'Закрыто';
  case 'glove':return s.glove?'Открыт':'Закрыт';
  case 'horn':case 'centre':return '';
  default:return (id==='left'?s.turn<0:id==='right'?s.turn>0:s[id])?'Вкл.':'Выкл.';
 }
}
const text=(el,value)=>{if(el.textContent!==value)el.textContent=value};
export function vehicle(scene,route){
 const s=parked(),car=buildCar(scene),look={yaw:0,pitch:-.283};
 const panel=$('carPanel'),ui=$('carUI'),held=new Map();
 const fx=carEffect;
 let passage=null,notice=0,changed=true,resetZoom,abort,stalled=0,lastWarning=-10;
 const active=()=>!!passage||s.seated;
 function note(msg,ms=1600){
  if(!ui.hidden){text($('carNote'),msg);notice=ms/1000;$('carNote').hidden=false}
 }
 function release(){
  held.clear();
  ui.querySelectorAll('.pushed').forEach(el=>el.classList.remove('pushed'));
 }
 function values(){
  text($('carStart'),s.crank?'Стартер…':s.engine?'Заглушить':'Завести');
  text($('carBrake'),s.brake?'Снять ручник':'Ручник');
  text($('carGear'),s.reverse?'R':'1');
  $('carStart').classList.toggle('running',s.engine);
  $('carBrake').classList.toggle('locked',s.brake);
  $('carGear').classList.toggle('reverse',s.reverse);
  $('carStart').disabled=!!s.crank;
  ui.classList.toggle('rolling',!s.brake);
  if(!panel.hidden)for(const el of panel.querySelectorAll('#carGrid [data-car]')){
   const id=el.dataset.car,value=describe(s,id);
   text(el.querySelector('span'),value);
   el.classList.toggle('on',['Тепло','Включите обдув','Открыто','Открыт','Работает','Затянут','Вкл.','I','II','R · назад'].includes(value));
  }
 }
 function toggle(open){
  panel.hidden=!open;release();values();$('carSwitch').setAttribute('aria-expanded',String(open));
 }
 function act(id){
  if(!s.seated||passage)return;
  if(id==='panel'){toggle(panel.hidden);return}
  if(id==='exit'){
   if(Math.abs(s.speed)>.05){note('Сначала остановитесь');return}
   const side=point(s,-1.54,.298);
   if(!clearDoor()){note('Дверь заблокирована. Переставьте машину.',2700);return}
   Object.assign(s,{engine:false,radio:false,brake:true,crank:0,turn:0,hazard:false,wipers:0,fan:0,light:false,lights:false,speed:0,rpm:0,phase:0,sweep:0,flash:false});
   motorSound(null);toggle(false);resetZoom();ui.hidden=true;
   const out={...side,yaw:s.yaw-1.134,pitch:-.24,y:route.height(side.x,side.z)+1.55};
   passage={exit:true,from:out,progress:1,head:{...look}};
   fx('latch');return;
  }
  if(id==='centre'){look.yaw=0;look.pitch=s.brake?-.283:-.191;resetZoom();toggle(false);changed=true;return}
  if(id==='park'){
   if(Math.abs(s.speed)>.06){note('Сначала остановитесь');return}
   Object.assign(s,parked());s.seated=true;act('centre');values();return;
  }
  const old=s.brake;
  const msg=operate(s,id,fx);changed=true;values();
  if(s.brake!==old){
   look.yaw=0;look.pitch=s.brake?-.283:-.185;resetZoom();toggle(false);
  }
  if(msg)note(msg);
  else if(id==='brake'&&!s.brake)note(!s.engine?'Поверните ключ зажигания':s.reverse?'Включён задний ход':'После остановки нажмите «1» для заднего хода',2500);
  else if(!['horn','engine'].includes(id)&&panel.hidden)note(buttons[id][0]+' · '+describe(s,id),1150);
 }
 function bind(){
  if(abort)return;
  abort=new AbortController();
  const opts={signal:abort.signal};
  const grid=$('carGrid');
  grid.replaceChildren();
  for(const [id,[title,k]] of Object.entries(buttons)){
   const btn=document.createElement('button');
   btn.type='button';btn.dataset.car=id;
   btn.innerHTML='<b>'+title+'</b><kbd class="desktop">'+k+'</kbd><span></span>';
   grid.appendChild(btn);
  }
  ui.addEventListener('click',e=>{
   const el=e.target.closest('[data-car]');
   if(el)act(el.dataset.car);
   else if(e.target===panel)toggle(false);
  },opts);
  // Safari can start its text loupe on a long press even with pointer capture.
  // Suppress native gestures only on the four continuous controls.
  const prevent=e=>{if(e.cancelable)e.preventDefault()};
  for(const b of ui.querySelectorAll('[data-pedal]')){
   for(const type of ['touchstart','touchmove','selectstart','contextmenu','dragstart'])
    b.addEventListener(type,prevent,{...opts,passive:false});
   b.addEventListener('pointerdown',e=>{
    e.preventDefault();b.setPointerCapture(e.pointerId);held.set(e.pointerId,b.dataset.pedal);b.classList.add('pushed');
   },opts);
   const up=e=>{
    held.delete(e.pointerId);
    if(![...held.values()].includes(b.dataset.pedal))b.classList.remove('pushed');
   };
   for(const k of ['pointercancel','pointerup','lostpointercapture'])b.addEventListener(k,up,opts);
  }
 }
 function clearDoor(){
  for(const [x,z] of [[-1.54,.298],[-1.42,-.057],[-1.49,-.303],[-1.14,.164]]){
   const p=point(s,x,z);
   if(!route.free(p.x,p.z,.199))return false;
  }
  return true;
 }
 function enter(p,zoom){
  if(active()||!byDoor(s,p)||!clearDoor())return false;
  resetZoom=zoom;resetZoom();bind();release();
  look.yaw=0;look.pitch=-.283;passage={progress:0,from:{...p},exit:false};
  $('hud').hidden=true;fx('latch');return true;
 }
 function step(p,dt,t,keys,reduced){
  if(passage){
   const q=passage;
   q.progress=clamp(q.progress+(q.exit?-1:1)*dt/(reduced?.45:2.01),0,1);
   const pos=boarding(s,q.from,q.progress);
   if(q.exit){
    const f=clamp((q.progress-.81)/.19,0,1);
    pos.yaw+=q.head.yaw*f;pos.pitch+=(q.head.pitch+.283)*f;
   }
   Object.assign(p,pos);
   if(q.progress===0&&q.exit||q.progress===1&&!q.exit){
    s.seated=!q.exit;passage=null;fx('slam');
    if(s.seated){
     ui.hidden=false;toggle(false);
     note('Касайтесь приборов или откройте панель',2850);
    }else{
     Object.assign(p,q.from);p.ground=route.height(p.x,p.z);
     $('hud').hidden=false;
    }
   }
   return true;
  }
  if(!s.seated)return false;
  const down=(code,arrow,pedal)=>keys.has(code)||keys.has(arrow)||[...held.values()].includes(pedal);
  const input=panel.hidden?{steer:+down('KeyD','ArrowRight','right')-down('KeyA','ArrowLeft','left'),
   throttle:+down('KeyW','ArrowUp','gas'),stop:down('KeyS','ArrowDown','stop')}:{steer:0,throttle:0,stop:true};
  const starting=!!s.crank,blink=s.flash,prev=s.speed;
  const moving=(!reduced&&s.engine)||Math.abs(s.rpm-(s.engine?868:0))>8||input.throttle||
   s.wipers||s.phase||s.crank||s.steer||input.steer||s.speed||
   s.lid!==+s.glove||s.window!==+s.open||changed;
  advance(s,dt,input,route.obstacles,fx);
  if(starting&&!s.crank){values();if(s.brake&&panel.hidden)note('Мотор работает. Снимите ручник.',2100)}
  if(s.blocked&&input.throttle){
   if(stalled<.55&&stalled+dt>=.55&&t-lastWarning>8){
    note(s.reverse?'Попробуйте проехать вперёд':'Попробуйте сдать назад',1250);
    lastWarning=t;
   }
   stalled+=dt;
  }else stalled=0;
  if(!prev&&input.throttle&&(s.brake||!s.engine)&&notice<=0)note(s.engine?'Снимите ручник':'Сначала заведите машину');
  notice-=dt;if(notice<=0)$('carNote').hidden=true;
  text($('carSpeed'),Math.round(Math.abs(s.speed)*3.6)+' км/ч');
  $('indLeft').classList.toggle('flash',s.flash&&(s.turn<0||s.hazard));
  $('indRight').classList.toggle('flash',s.flash&&(s.turn>0||s.hazard));
  Object.assign(p,driverView(s,look,reduced,t));
  changed=false;
  return !!moving||blink!==s.flash;
 }
 function key(e){
  if(!active())return false;
  if(e.code==='Escape'&&!panel.hidden){toggle(false);return true}
  const id=keys[e.code];if(!id)return false;
  if(!e.repeat)act(id);
  return true;
 }
 return {
  get active(){return active()},get seated(){return s.seated},get driving(){return s.seated&&!s.brake},
  state:s,enter,step,release,key,courtClear:()=>courtClear(s),
  near:p=>byDoor(s,p),blocked:(x,z,r)=>blocks(s,x,z,r),
  tap(camera,x,y){
   if(!panel.hidden){toggle(false);return}
   const id=car.pick(camera,x,y);
   if(id)act(id);
  },
  turn(x,y){
   if(passage||!panel.hidden)return;
   look.yaw=clamp(look.yaw-x,-2.67,2.67);look.pitch=clamp(look.pitch-y,-1.38,1.23);
  },
  sound(){if(s.seated)motorSound(s)},
  update(actual,t){car.update(s,actual,t)},
  mirror(renderer,camera,t,quality){car.mirror(s,renderer,camera,t,quality)},
  dispose(){
   if(active()){$('hud').hidden=false;ui.hidden=true}
   motorSound(null);abort?.abort();car.dispose();
  }
 };
}
