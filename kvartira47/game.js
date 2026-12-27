import {weatherLook} from './weather46.js?v=23b';
import {makePinch} from './pinch.js?v=21';
import {makeWorld} from './world.js?v=38';
import {views} from './yard/routine.js?v=34';
import {pad} from './door.js?v=38';
import {advanceTulle,tulleIds} from './tulle.js?v=7';
import {circuits,circuitOn,localTime,roomIndex} from './time.js?v=34';
import {audioOn,begin,step,effect,quiet,connectTelevisionSound,setRadioScene} from './sound.js?v=32';
import {makeTvPlayer,tvLevel} from './tv-player.js?v=18';
import {loadCassette,storeCassette,eraseCassette} from './tv-cassette.js?v=18';
import {doors,inSwing,blockedByDoor,advanceDoors} from './fridge.js';
import {stairSpawn,stairGround,floorSpawn,location as stairName,doorPlan,stairAim,EYE} from './stair-route.js?v=10';
import {yardSpawn,yardName,yardAim} from './yard/route.js?v=35';
import {ring,stalls} from './yard/road.js';
const playerRadius=.173;
const fromYard=()=>({...floorSpawn(0),x:1.55,z:-.76,yaw:Math.PI,pitch:-.11});
const yardView=()=>views[id('yardTime').value]??actual;
const $=s=>document.querySelector(s), id=s=>document.getElementById(s);
const touch=matchMedia('(pointer:coarse),(hover:none),(max-width:560px)').matches;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const keySet=new Set(),clamp=(n,l,h)=>Math.max(l,Math.min(n,h));
function get(name,d){try{return localStorage.getItem('k47.'+name)??d}catch{return d}}
function set(name,v){try{localStorage.setItem('k47.'+name,v)}catch{}}
let sound=get('audio','1')==='1',active=false,dialog='',world,loading,started=false,paused=false,progress=0;
let last=0,clock=0,dirty=true,prevDraw=0,current='',walk=0,foot=0,targets=[],focus=null;
const view=id('view'),button=id('enter'),stick=id('joy'),action=id('action');
let stickId=null,lookId=null,dx=0,dz=0,look=null,interactAt=0;
const zoomButton=id('resetZoom');
function setZoom(value){
 if(!world)return;
 const next=value<1.005?1:value;
 if(next===world.camera.zoom)return;
 world.setZoom(next);dirty=true;
 zoomButton.hidden=next===1;
}
const pinch=makePinch(()=>world.camera.zoom,setZoom);
zoomButton.onclick=()=>{setZoom(1);view.focus({preventScroll:true})};
// The public tape is fetched only when the television is switched on.
const defaultCassette=new URL('./assets/tv-98.mp4?v=19',import.meta.url).href;
let cassetteUrl=null,cassetteEdits=0;
const cassetteInput=id('cassetteInput'),cassetteLoad=id('cassetteLoad'),cassetteClear=id('cassetteClear');
const setCassette=blob=>{
 if(cassetteUrl)URL.revokeObjectURL(cassetteUrl);
 cassetteUrl=blob?URL.createObjectURL(blob):null;
 cassetteClear.hidden=!cassetteUrl;
 cassetteLoad.textContent=cassetteUrl?'Заменить своё видео':'Выбрать своё видео';
};
loadCassette().then(file=>{if(file&&!cassetteEdits)setCassette(file)}).catch(()=>{});
const tv=makeTvPlayer({
 src:()=>cassetteUrl||defaultCassette,
 connect:connectTelevisionSound,
 update:()=>{world?.setTvSignal(tv.texture,tv.ready);dirty=true},
 onError:()=>toast('Кассета не загрузилась. Выключите телевизор и попробуйте ещё раз.')
});
const tvHere=()=>!player.stair&&!player.neighbor&&!player.yard&&(current==='Гостиная'||current==='Прихожая');
const tvMix=()=>({near:tvHere(),level:tvLevel(player.x,player.z,current),audible:sound});
const syncTv=()=>{const {near,level,audible}=tvMix();tv.sync(active&&!paused&&states.tv,near,level,audible)};
const changeCassette=(file)=>{
 cassetteEdits++;
 if(states.tv){
  states.tv=false;tv.power(false,tvMix());prompt();
 }
 tv.unload();setCassette(file);
};
cassetteLoad.onclick=()=>cassetteInput.click();
cassetteClear.onclick=()=>{
 changeCassette(null);eraseCassette().catch(()=>{});

};
cassetteInput.onchange=()=>{
 const file=cassetteInput.files[0];cassetteInput.value='';
 if(!file)return;
 changeCassette(file);

 storeCassette(file).catch(()=>{});
 if(!paused)toast('Кассета вставлена. Теперь включите телевизор.',3400);
};
const spawn=()=>({x:4.29,z:5.705,y:1.55,yaw:-.018,pitch:-.116});
let player=spawn(),states={},toasts={},tipTimer;
function enterScene(next){player=next;setRadioScene(player)}
let neighbor=null;
const landing46=()=>({...floorSpawn(2),x:2.305,z:4.576,pitch:-.182});
const protectedDoor=n=>n===41||n===46;
const direct=()=>location.hash==='#42'?42:location.hash==='#41'?41:location.hash==='#46'?46:0;
let unit=46;
const landing=()=>unit===42?{...floorSpawn(1),x:2.305,z:4.576,pitch:-.182}:unit===41?{...floorSpawn(1),x:2.02,z:4.42,yaw:-Math.PI/2,pitch:-.182}:landing46();
const mirrorSpot=bath=>bath?
 {x:.717,z:3.825,y:EYE,yaw:Math.PI/2,pitch:-.112}:
 {x:2.675,z:4.996,y:EYE,yaw:Math.PI,pitch:-.151};
const mirrorZoom=bath=>world.camera.aspect<.86?(bath?1.54:1.55):(bath?1.32:1.22);
const entryLabel=()=>direct()===42?'Войти в квартиру №42':direct()?'К двери №'+direct():'Войти в квартиру';
$('#enter span').textContent=entryLabel();
function enterNeighbor(scene){
 neighbor=scene;world.setNeighbor(scene);scene.installMap(visit);scene.startWeather(updateWeatherNote);
 id('resident').textContent='Квартира '+unit;
 crossTo(scene.entry);
 tip('Нажмите на название комнаты, чтобы открыть план квартиры №'+unit+'.',4400)
}
const keypad=pad(id('lock'),scene=>{
 if(dialog!=='lock'||!active||!player.stair){scene.dispose();return}
 closeDialog();enterNeighbor(scene);
},()=>unit);
async function enter42(){
 if(crossing||paused||!active||!player.stair)return;
 const source=player;
 crossing=true;
 const timer=setTimeout(()=>{if(active&&!paused&&player===source)toast('Загрузка квартиры №42…',10000)},200);
 let scene;
 try{
  const {makeApartment42}=await import('./flat42/apartment.js?v=3');
  if(active&&!paused&&player===source)scene=await makeApartment42();
 }catch(error){
  console.error(error);
  if(active&&player===source)toast('Не удалось загрузить квартиру №42. Попробуйте ещё раз.');
 }finally{clearTimeout(timer);crossing=false}
 if(!scene)return;
 if(paused||!active||player!==source){scene.dispose();return}
 unit=42;enterNeighbor(scene);
}
function forgetNeighbor(){
 if(!neighbor)return;
 neighbor.dispose();neighbor=null;world.setNeighbor(null);
 id('resident').textContent='Квартира 47';
}
let actual=localTime(),wallSecond=-1;
const weatherTimeLabel=new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Moscow',hour:'2-digit',minute:'2-digit'});
function updateWeatherNote(){
 const box=id('weather46');box.hidden=!player.neighbor;
 if(box.hidden||!neighbor)return;
 const {sample,source}=neighbor.weather();
 const summary=id('weather46status');
 if(!sample){
  summary.textContent=source==='unavailable'?'Погода Петербурга недоступна · сезонный вид':'Погода Петербурга обновляется…';
 }else{
  const {label}=weatherLook(sample,actual);
  const c=sample.temperature_2m;
  const degrees=Number.isFinite(c)?', '+(c>0?'+':'')+Math.round(c)+' °C':'';
  summary.textContent='Санкт-Петербург: '+label+degrees+' · '+(source==='cache'?'последние данные на ':'данные на ')+weatherTimeLabel.format(sample.time*1000);
 }
 dirty=true
}
function syncTime(){
 const second=Math.floor(Date.now()/1000);
 if(second!==wallSecond){wallSecond=second;actual=localTime(new Date(second*1000));dirty=true}
}
id('quality').value=get('quality','auto');id('sense').value=get('sense','1');
for(let i=0;i<36;i++){
 const a=document.createElement('i'),size=.9+Math.random()*1.8;
 a.style.cssText='width:'+size+'px;height:'+size+'px;left:'+(32+Math.random()*68)+'%;top:'+(9+Math.random()*84)+'%;animation-delay:-'+Math.random()*26+'s;animation-duration:'+(9+Math.random()*15)+'s';
 id('motes').appendChild(a);
}
const tip=(s,t=5100)=>{
 clearTimeout(tipTimer);id('tip').textContent=s;id('tip').classList.add('show');
 tipTimer=setTimeout(()=>id('tip').classList.remove('show'),t);
};
function toast(text,ms=3550){
 clearTimeout(toasts.msg);id('tip').classList.remove('show');
 id('toast').textContent=text;id('toast').classList.add('show');
 toasts.msg=setTimeout(()=>id('toast').classList.remove('show'),ms);
}
function icon(button,href,label){
 button.setAttribute('aria-label',label);button.title=label;button.querySelector('use').setAttribute('href','#'+href);
}
function audioUI(){icon(id('audio'),sound?'sound':'mute',sound?'Выключить звук':'Включить звук')}
audioUI();
id('audio').onclick=()=>{sound=!sound;set('audio',sound?'1':'0');audioOn(sound,true);audioUI();if(sound)effect('lamp')};
if(!document.documentElement.requestFullscreen||!document.fullscreenEnabled)id('full').hidden=true;
id('full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{id('full').hidden=true}
};
document.addEventListener('fullscreenchange',()=>icon(id('full'),document.fullscreenElement?'collapse':'expand',document.fullscreenElement?'Свернуть':'Во весь экран'));
function preload(){
 if(loading)return loading;
 loading=makeWorld(view,k=>{progress=Math.round(k*100);if(started)$('#enter span').textContent='Загрузка · '+progress+'%'})
  .then(w=>{world=w;w.resize(id('quality').value);targets=w.targets})
  .catch(e=>{console.error(e);loading=null});
 return loading;
}
window.addEventListener('load',()=>setTimeout(preload,180),{once:true});
button.onclick=()=>start(false);
id('atMirror').onclick=()=>start(true);
async function start(mirrorStart){
 if(started)return;
 id('error').textContent='';
 started=true;id('atMirror').disabled=button.disabled=true;$('#enter span').textContent='Загрузка · '+progress+'%';
 audioOn(sound,true);
 if(!world)await preload();
 if(world){
  try{
   if(mirrorStart)await world.prepareResident();
   else await world.prepareStair();
  }
  catch{
   id('error').textContent=mirrorStart?'Не удалось загрузить персонажа. Попробуйте ещё раз.':'Не удалось загрузить парадную. Проверьте соединение и попробуйте ещё раз.';
   started=false;id('atMirror').disabled=button.disabled=false;$('#enter span').textContent=entryLabel();return;
  }
 }
 if(!world){
  id('error').textContent=view.getContext('webgl2')||view.getContext('webgl')?'Не удалось загрузить квартиру. Проверьте соединение и попробуйте ещё раз.':'Для игры нужен браузер с включённым WebGL.';
  started=false;id('atMirror').disabled=button.disabled=false;$('#enter span').textContent=entryLabel();return;
 }
 player=floorSpawn(0);
 if(mirrorStart)player=mirrorSpot(false);else if(direct()){unit=direct();player=landing()}
 setRadioScene(player);
 world.resetProps();id('carry').hidden=true;walk=0;foot=0;clock=0;interactAt=0;current='';states={};id('reticle').classList.remove('active');
 closeDialog();active=true;paused=false;dirty=true;
 syncTime();world.resize(id('quality').value);setZoom(mirrorStart?mirrorZoom(false):1);
 if(mirrorStart)states.hall=states.bath=true;
 world.draw(player,clock,states,false,actual,wallSecond);updateRoom();
 id('hud').hidden=false;id('front').classList.add('leaving');id('pauseBtn').hidden=false;
 id('resident').textContent='Квартира 47';
 id('toast').classList.remove('show');
 view.focus({preventScroll:true});begin();
 if(mirrorStart)world.prepareStair().catch(()=>{}); // Can retry at the door.
 else warmUpMirrors();
 last=performance.now();prevDraw=0;requestAnimationFrame(frame);
 if(mirrorStart){
  tip(touch?'Разведите пальцы для приближения. Оба зеркала есть на плане квартиры.':'Приближение колесом мыши · M открывает план с двумя зеркалами',3900);
 }else if(direct()){id('tip').classList.remove('show');if(unit===42)enter42();else openDialog('lock')}
 else tip(touch?'Дверь впереди ведёт во двор. Идите джойстиком, осматривайтесь пальцем. Нажмите на название места, чтобы открыть план.':'Дверь впереди ведёт во двор · WASD — идти · Мышь — обзор · E — действие · M — план',6300);
 setTimeout(()=>{if(active)id('front').hidden=true},570);
}
// A slow texture download must not delay a visit to the stairs or yard.
function warmUpMirrors(){
 world.prepareResident().then(()=>{dirty=true}).catch(()=>{}); // Retry on apartment entry.
}
const car=()=>player.yard?world?.yard?.auto:null;
function release(){
 car()?.release();
 keySet.clear();pinch.clear();lookId=null;look=null;dx=0;dz=0;stickId=null;$('#joy i').style.transform='';
 if(document.pointerLockElement)document.exitPointerLock();
}
function menu(){
 tv.power(false,tvMix());forgetNeighbor();world.releaseYard();
 closeDialog();active=started=false;quiet();release();setZoom(1);current='';focus=null;action.hidden=true;
 for(let h of Object.values(toasts))clearTimeout(h);toasts={};
 id('atMirror').disabled=button.disabled=false;$('#enter span').textContent=entryLabel();
 id('front').hidden=false;id('front').classList.remove('leaving');id('hud').hidden=id('pauseBtn').hidden=true;id('guide').focus({preventScroll:true});
}
const memories=[
 ['grandpa','Август 1989-го. Дедушка держит кабачок с нашей грядки. На следующий день бабушка кормила оладьями всю улицу.'],
 ['summer','Наша дача под Вырицей. Если присмотреться, за флоксами видно моё любимое окно.'],
 ['ginger','Рыжик нашёл на даче самое тёплое место. За всё лето никто так и не смог его оттуда сдвинуть.'],
 ['river','Ленинград, июль 1990-го. На таком же «Метеоре» мы в первый раз поехали в Петергоф.']
];
const notices=[
 ['entry/notice','Из ЖЭС № 17'],
 ['entry/video','За аркой открылся видеопрокат.'],
 ['entry/cat','Барсика часто видели на подоконнике между этажами.'],
 ['entry/repair','Мастер по ремонту телевизоров']
];
let pageIndex=0,pages=memories;
function showPhoto(){
 const [pic,story]=pages[pageIndex];
 id('photo').src='./assets/'+pic+'.webp';id('photo').alt=story;id('caption').textContent=story;
 id('pageNumber').textContent=(pageIndex+1)+' / '+pages.length;
}
function flip(direction){pageIndex=(pageIndex+direction+pages.length)%pages.length;showPhoto()}
id('previous').onclick=()=>flip(-1);id('next').onclick=()=>flip(1);id('photo').onclick=()=>flip(1);
let backToMenu=false;
// Parking bays on the floor plan follow the world layout, even after a drive.
const lane=id('yardLane'),spaces=id('yardParking');
const halfX=ring.cx+ring.radius,halfZ=ring.cz+ring.radius;
for(const [k,n] of Object.entries({x:-halfX,y:-halfZ,width:2*halfX,height:2*halfZ,rx:ring.radius,'stroke-width':2*ring.half}))lane.setAttribute(k,n);
for(const {x,z,w,d} of stalls){
 const space=document.createElementNS('http://www.w3.org/2000/svg','rect');
 for(const [k,n] of Object.entries({x:x-w/2,y:z-d/2,width:w,height:d}))space.setAttribute(k,n);
 spaces.appendChild(space);
}
function openDialog(kind,back=false){
 if(kind==='overview'&&player.stair)kind='levels';
 if(kind==='overview'&&player.yard)kind='yardMap';
 if(started&&!active)return;
 if(kind==='lock'||dialog==='lock')keypad.clear();
 id('modalTitle').parentElement.classList.toggle('locked',kind==='lock');
 id('modalTitle').parentElement.classList.toggle('outside',kind==='yardMap');
 dialog=kind;paused=true;backToMenu=back;release();if(active)audioOn(false);syncTv();
 id('showPlan').textContent=player.yard?'План двора':player.stair?'Этажи парадной':'План квартиры';
 id('modalTitle').textContent=({lock:'Квартира №'+unit,pauseMenu:'Пауза',overview:player.neighbor?'План квартиры №'+unit:'План квартиры',levels:'Этажи парадной',yardMap:'План двора',explain:'Управление',photos:pages===notices?'Доска объявлений':'Семейный альбом'})[kind];
 for(const item of ['pauseMenu','overview','explain','photos','levels','yardMap','lock'])id(item).hidden=item!==kind;
 if(kind==='pauseMenu'){
  id('showPlan').hidden=!!car()?.active;
  id('resident').textContent=player.yard?current:player.stair?stairName(player):'Квартира '+(player.neighbor?unit:47);
  updateWeatherNote();
 }
 if(kind==='yardMap'){
  stalls.forEach(({x,z,w,d},i)=>{
   const clear=[-1.4,0,1.4].every(t=>world.yard.free(x+(w>d?t:0),z+(d>w?t:0),.7));
   spaces.children[i].setAttribute('fill',clear?'#88e6f1':'#655f56');
  });
  for(const [marker,p] of [['yardHere',player],['yardCar',car().state]]){
   id(marker).setAttribute('transform','translate('+p.x+' '+p.z+') rotate('+(-p.yaw*180/Math.PI)+')');
  }
 }
 if(kind==='levels')id('onFloor').textContent=stairName(player);
 id('ok').textContent=kind==='lock'?'Отмена':kind==='photos'?(pages===notices?'Закрыть':'Закрыть альбом'):back?'Назад':active?'Продолжить':'Понятно';
 id('sheet').hidden=false;id('ok').focus({preventScroll:true});
 if(kind==='overview'){
  for(const g of document.querySelectorAll('[data-room]'))g.classList.toggle('current',g.dataset.room===current);
  id('mirrorLinks').hidden=!!player.neighbor;
  id('where').textContent='Вы здесь · '+current;
  id('here').setAttribute('transform','translate('+player.x+' '+player.z+') rotate('+(-player.yaw*180/Math.PI)+')');
 }
}
function closeDialog(){
 if(dialog&&backToMenu){openDialog('pauseMenu');return}
 if(dialog==='lock')keypad.clear();
 id('sheet').hidden=true;paused=false;dialog='';dirty=true;last=performance.now();
 if(active){audioOn(sound,true);view.focus({preventScroll:true})}syncTv();
}
id('guide').onclick=()=>openDialog('explain');id('showHelp').onclick=()=>openDialog('explain',true);
id('pauseBtn').onclick=()=>openDialog('pauseMenu');id('roomBtn').onclick=()=>openDialog('overview');id('showPlan').onclick=()=>openDialog('overview',true);
id('closeBtn').onclick=id('ok').onclick=closeDialog;id('sheet').onclick=e=>{if(e.target===id('sheet'))closeDialog()};
id('quit').onclick=menu;id('sense').oninput=e=>set('sense',e.target.value);
id('quality').onchange=e=>{set('quality',e.target.value);world.resize(e.target.value);dirty=true};
const roomNames=['Прихожая','Гостиная','Кухня','Санузел','Спальня'];
function room(x,z){return roomNames[roomIndex(x,z)]}
const places={
 'Кухня':[1.905,2.669,.416,-.288],
 'Гостиная':[3.916,3.512,-.31,-.207],
 'Спальня':[6.749,4.677,-.446,-.216],
 'Санузел':[1.228,4.247,1.851,-.354],
 'Прихожая':[4.29,5.705,-.018,-.116]
};
function toMirror(bath){
 if(!active||player.stair||player.neighbor||player.yard)return;
 if(world.held){backToMenu=false;closeDialog();toast('Сначала поставьте предмет.');return}
 warmUpMirrors();
 enterScene(mirrorSpot(bath));setZoom(mirrorZoom(bath));
 focus=null;action.hidden=true;id('reticle').classList.remove('active');
 updateRoom();backToMenu=false;closeDialog();id('tip').classList.remove('show');id('toast').classList.remove('show');
}
id('toHallMirror').onclick=()=>toMirror(false);
id('toBathMirror').onclick=()=>toMirror(true);
function visit(room){
 if(player.stair||player.yard)return;
 if(world?.held){closeDialog();toast('Поставьте предмет, прежде чем переходить через план.',2850);return}
 if(player.neighbor){
  const next=neighbor.jump(room);if(!next)return;
  enterScene(next);
 }else{
 const [x,z,yaw,pitch]=places[room];
 enterScene({x,z,y:1.55,yaw,pitch});
 }
 focus=null;action.hidden=true;id('reticle').classList.remove('active');
 updateRoom();backToMenu=false;closeDialog();id('tip').classList.remove('show');id('toast').classList.remove('show');
}
for(const g of document.querySelectorAll('[data-room]')){
 g.onclick=()=>visit(g.dataset.room);
 g.onkeydown=e=>{if(e.key==='Enter'||e.code==='Space'){e.preventDefault();visit(g.dataset.room)}};
}
function updateRoom(){
 const r=player.yard?yardName(player):player.stair?stairName(player):player.neighbor?neighbor.at(player.x,player.z):room(player.x,player.z);
 if(r!==current){current=r;id('room').textContent=r;id('roomBtn').setAttribute('aria-label',player.yard?'План двора':player.stair?r:'План квартиры');}
}
const items={
 drive:['За руль · ВАЗ-2106'],
 hopscotch:['Играть в классики'],
 phone:['Снять трубку','Гудки. На диске всё ещё наклеен наш старый номер.'],
 tv:['Включить телевизор','','Выключить телевизор'],
 lamp:['Включить торшер','Под этим абажуром бабушка по вечерам вязала носки.','Выключить торшер'],
 cat:['Погладить кота','Рыжик замурлыкал, даже не открыв глаз.'],
 album:['Открыть альбом','Август 1989-го. Мы на даче. Дедушка держит огромный кабачок, а я еле достаю ему до локтя.'],
 kettle:['Послушать чайник','Бабушка всегда заваривала чай с листом смородины.'],
 fridge:['Открыть холодильник','','Закрыть холодильник'],
 freezer:['Открыть морозилку','','Закрыть морозилку'],
 letter:['Прочитать записку','«Ушла на дачу. Суп в холодильнике. Бабушка».'],
 calendar:['Рассмотреть календарь','Воскресенье, 16 августа 1998 года. До школы ещё две недели.'],
 radio:['Включить радио','Приёмник тихонько заиграл.','Выключить радио'],
 tap:['Открыть кран','Из крана бежит прохладная вода.','Закрыть кран'],
 exit:['Выйти в парадную'],returnFlat:['Войти в квартиру №47'],knock:['Постучать в №'],bell:['Позвонить в №'],
 post:['Проверить ящик №47'],notices:['Читать объявления'],cellar:['Проверить дверь подвала'],street:['Выйти во двор'],enterStair:['Войти в парадную №3']
};
for(const k of circuits)items[k]=['Включить свет','','Выключить свет'];
items.kitchen=['Включить свет на кухне','','Выключить свет на кухне'];
for(const key of tulleIds)items[key]=['Раздвинуть тюль','','Задвинуть тюль'];
const placementItem={id:'place'};
function updateCarry(){
 const held=world.held,tag=id('carry');tag.hidden=!held;
 if(held)tag.textContent='В руках: '+held.label.toLowerCase();
}
const itemOn=k=>circuits.includes(k)?circuitOn(states,k,actual):!!states[k];
function aim(sx=0,sy=0,loose=false){
 if(!world)return null;
 if(player.neighbor)return neighbor.pick(world.camera,sx,sy);
 if(world.held)return placementItem;
 const f=Math.tan(world.camera.fov*Math.PI/360)/world.camera.zoom,a=player.yaw,p=player.pitch;
 if(car()?.near(player))return {id:'drive'};
 if(player.yard)return yardAim(player,sx*f*world.camera.aspect,sy*f,loose);
 if(player.stair){
  const hit=stairAim(player,sx*f*world.camera.aspect,sy*f);
  return hit?.id==='knock'&&hit.number===42?{...hit,label:'Войти в квартиру №42'}:hit;
 }
 const picked=world.pickPortable(sx,sy);
 if(picked)return {id:'portable',prop:picked};
 let best=null,score=100;
 if(current==='Кухня'){
  const hit=world.pickFridge(sx,sy);
  if(hit)return hit;
 }
 for(const t of targets){
  const [x,y,z]=t.p,X=x-player.x,Y=y-player.y,Z=z-player.z,d=Math.hypot(X,Y,Z);
  if(d>t.range||current!==room(x,z))continue;
  const forward=-Math.sin(a)*X-Math.cos(a)*Z;
  const depth=forward*Math.cos(p)+Y*Math.sin(p);if(depth<.05)continue;
  const u=(Math.cos(a)*X-Math.sin(a)*Z)/depth-sx*f*world.camera.aspect;
  const v=(Math.cos(p)*Y-Math.sin(p)*forward)/depth-sy*f;
  const dist=Math.hypot(u,v)*depth;
  const radius=t.r+(loose?.068:.14)*depth;
  if(dist<radius&&dist/radius<score){score=dist/radius;best=t}
 }
 return best;
}
function prompt(){
 const line=player.yard&&!car()?.active?world.yard.caption:'';
 const caption=id('benchLine');
 if(caption.textContent!==line)caption.textContent=line;
 if(car()?.active)return;
 const next=aim();
 if(focus?.id!==next?.id||focus?.prop!==next?.prop||focus?.number!==next?.number){
  action.classList.toggle('at-window',!!(player.neighbor&&unit===46&&(next?.id?.startsWith('tulle')||next?.id==='balcony')));
  focus=next;action.hidden=!next;id('reticle').classList.toggle('active',!!next);
 }
 if(next){
  const pair=items[next.id];
  const value=next.label?next.label:next.id==='knock'&&protectedDoor(next.number)?'Ввести код · №'+next.number:next.id==='portable'?'Взять: '+next.prop.label.toLowerCase():next.id==='place'?'Поставить':next.number===53?'Прочитать записку':next.id==='knock'||next.id==='bell'?pair[0]+next.number:itemOn(next.id)&&pair[2]?pair[2]:pair[0];
  const b=$('#action b');if(b.textContent!==value)b.textContent=value;
 }

}
let crossing=false;
async function crossTo(destination){
 if(crossing||!active||paused)return;
 if(world.held){toast('Поставьте предмет, прежде чем выходить.');return}
 if(destination.yard||destination.stair&&!player.stair){
  const place=destination.yard?'двора':'парадной';
  const source=player;
  crossing=true;
  const timer=setTimeout(()=>{if(player===source&&active&&!paused)toast('Загрузка '+place+'…',12000)},250);
  try{await (destination.yard?world.prepareYard():world.prepareStair())}
  catch(e){
   console.error(e);
   if(player===source&&active)toast('Не удалось загрузить '+(destination.yard?'двор':'парадную')+'. Попробуйте ещё раз.');
   return;
  }
  finally{clearTimeout(timer);crossing=false}
  if(!active)world.releaseYard();
  if(paused||!active||player!==source||world.held)return;
 }
 if(!!player.neighbor!==!!destination.neighbor||!!player.stair!==!!destination.stair)setZoom(1);
 if(player.neighbor&&!destination.neighbor)forgetNeighbor();
 if(!destination.stair&&!destination.yard){world.releaseYard();warmUpMirrors()}
 enterScene(destination);
 focus=null;action.hidden=true;id('reticle').classList.remove('active');
 id('tip').classList.remove('show');id('toast').classList.remove('show');
 const veil=id('crossfade');veil.classList.remove('crossing');void veil.offsetWidth;veil.classList.add('crossing');
 keySet.clear();dx=0;dz=0;stickId=null;$('#joy i').style.transform='';
 dirty=true;effect('doorway');updateRoom();
 id('benchLine').textContent='';
 if(player.yard)tip(car().state.travelled?'Красные «Жигули» отмечены на плане двора. Классики справа.':
  touch?'Слева у красных «Жигулей» можно сесть за руль. Классики справа.':'Красные «Жигули» слева · E — за руль · Классики справа · M — план двора',4800);
}
id('toYard').onclick=()=>{backToMenu=false;closeDialog();crossTo(yardSpawn(yardView().season))};
id('toStair').onclick=()=>{backToMenu=false;closeDialog();crossTo(fromYard())};
id('yardTime').onchange=()=>{
 // Respect the player's own camera once they start exploring.
 const p=yardSpawn(),w=yardSpawn('winter');
 if(player.x===p.x&&player.z===p.z&&[p,w].some(s=>s.yaw===player.yaw&&s.pitch===player.pitch)){
  const {yaw,pitch}=yardSpawn(yardView().season);
  Object.assign(player,{yaw,pitch});
 }
 dirty=true;
};
view.addEventListener('wheel',e=>{
 if(!active||paused||player.stair)return;
 e.preventDefault();setZoom(clamp(world.camera.zoom*Math.exp(-.0018*e.deltaY*(e.deltaMode?18:1)),1,3));
},{passive:false});
id('leaveFlat').onclick=()=>{backToMenu=false;closeDialog();crossTo(player.neighbor?landing():stairSpawn())};
for(let floor=5;floor>=0;--floor){
 const btn=document.createElement('button'),info=document.createElement('span');
 btn.className='option';btn.textContent=floor?floor+' этаж':'Вход';
 if(floor){
  const doors=doorPlan(floor-1);
  info.textContent='№ '+doors[0].number+'–'+doors[3].number+(floor===2?' · ваш этаж':'');
 }else info.textContent='Почтовые ящики';
 btn.appendChild(info);id('landings').appendChild(btn);
 btn.onclick=()=>{backToMenu=false;closeDialog();crossTo(floorSpawn(floor))};
}
let hops=null;
function playChalk(){
 if(!car().courtClear()){toast('На классиках стоят «Жигули». Сначала переставьте машину.');return}
 // Freeze walking, leave the original player and zoom untouched for the return.
 paused=true;release();
 id('hud').hidden=id('controls').hidden=true;
 id('tip').classList.remove('show');id('toast').classList.remove('show');
 const paint=pose=>{
  const zoom=world.camera.zoom;
  world.setZoom(1);
  world.draw(pose,clock,states,false,yardView(),wallSecond);
  world.setZoom(zoom);
 };
 hops=world.yard.playHopscotch({
  paint,view,fov:()=>world.camera.fov,reduced,effect,
  best:Number(get('hopBest',0))||0,save:score=>set('hopBest',score),
  onExit(){
   hops=null;paused=false;dirty=true;last=performance.now();
   id('hud').hidden=id('controls').hidden=false;
   view.focus({preventScroll:true});
  }
 });
}
function act(item=focus,sx=0,sy=0){
 if(!item||!active||paused||performance.now()<interactAt)return;
 interactAt=performance.now()+240;
 const k=item.id;
 if(player.neighbor){
  if(k==='out'){crossTo(landing());return}
  const msg=neighbor.act(k,player);
  if(k==='pet42'){dirty=true;return}
  if(msg)toast(msg,1800);else effect(k.startsWith('tulle')?'tulle':k==='cool'||k==='freeze'?'fridge':k==='sleep'||k==='wc'||k==='kitchen'||k==='balcony'?'doorway':'lamp');
  dirty=true;return
 }
 if(k==='knock'&&item.number===42){enter42();return}
 if(k==='knock'&&protectedDoor(item.number)){unit=item.number;openDialog('lock');return}
 if(k==='portable'){
  if(world.takeProp(item.prop)){
   updateCarry();effect('pickup');dirty=true;
   toast('Наведитесь на свободное место и нажмите «Поставить».',3200);
  }else toast('Подойдите ближе к предмету.',1600);
  return;
 }
 if(k==='place'){
  if(world.tryPlace(sx,sy)){
   updateCarry();effect('putdown');dirty=true;id('toast').classList.remove('show');
  }else toast('Поставьте на свободную ровную поверхность в пределах досягаемости.',2750);
  return;
 }
 if(k==='exit'||k==='returnFlat'){crossTo(k==='exit'?stairSpawn():{...spawn(),pitch:-.075});return}
 if(k==='knock'||k==='bell'){
  interactAt+=540;
  if(item.number===53){toast('На двери записка «Не звоните! Спит ребёнок».');return}
  effect(k==='bell'&&item.number%3===0?'buzzer':k);
  const neighbor=['Тихо. Только слышно, как тикают часы.','За дверью звякнула цепочка.','В коридоре послышались шаги.','В глубине квартиры играет радио.','Никто не отвечает.'];
  if(item.number!==47)effect('neighbor',item.number%5);
  toast(item.number===47?'Звонок слышно даже на лестнице.':('№'+item.number+' · '+neighbor[item.number%5]),2350);return;
 }
 if(k==='post'){effect(k);toast('В ящике №47 свежая газета и квитанция за телефон.');return}
 if(k==='cellar'){effect(k);toast('Подвал заперт. Ключ у дворника.');return}
 if(k==='drive'){
  if(!car().enter(player,()=>setZoom(1))){toast('Подойдите к водительской двери');return}
  release();dirty=true;focus=null;action.hidden=true;
  id('tip').classList.remove('show');id('toast').classList.remove('show');id('reticle').classList.remove('active');
  return;
 }
 if(k==='hopscotch'){playChalk();return}
 if(k==='street'){crossTo(yardSpawn(yardView().season));return}
 if(k==='enterStair'){crossTo(fromYard());return}
 const [label,message,switchOff]=items[k];
 if(k==='album'||k==='notices'){
  pages=k==='album'?memories:notices;id('photos').classList.toggle('board',pages===notices);
  pageIndex=0;showPhoto();openDialog('photos');return;
 }
 const on=switchOff?!itemOn(k):true;
 if(doors.includes(k)&&inSwing(player.x,player.z,playerRadius)){
  toast('Сделайте шаг назад, чтобы освободить место для дверцы.',2300);return;
 }
 if(switchOff||k==='kettle')states[k]=on;
 if(k==='tv'&&(!on||cassetteUrl||defaultCassette))tv.power(on,tvMix());
 effect(tulleIds.includes(k)?'tulle':k,on);dirty=true;
 if(k==='kettle'){clearTimeout(toasts.steam);toasts.steam=setTimeout(()=>{states.kettle=false;dirty=true},3100)}
 if(k==='tv'&&on&&!cassetteUrl&&!defaultCassette)toast('Видео для телевизора можно выбрать в меню паузы.',3500);
 else if(on&&message)toast(message,3500);
 else id('toast').classList.remove('show');
 if(k===focus?.id)$('#action b').textContent=states[k]&&switchOff?switchOff:label;
}
action.onclick=()=>act();
function turn(x,y){
 if(car()?.active){car().turn(x,y);dirty=true;return}
 player.yaw-=x;player.pitch=clamp(player.pitch-y,-1.47,1.42);dirty=true;
}
function drag(x,y,mouse){
 const k=+id('sense').value*(mouse?.0033:2.52/Math.max(330,Math.min(innerHeight,innerWidth)));
 turn(x*k/world.camera.zoom,y*k/world.camera.zoom);
}
function stickMove(e){
 const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,z=e.clientY-r.top-r.height/2;
 const d=Math.max(1,Math.hypot(x,z)),k=Math.min(d/(r.width*.312),1);
 dx=x/d*k;dz=z/d*k;$('#joy i').style.transform='translate('+dx*r.width*.288+'px,'+dz*r.width*.288+'px)';
}
stick.onpointerdown=e=>{
 if(stickId!==null)return;stickId=e.pointerId;stick.setPointerCapture(stickId);stickMove(e);e.preventDefault();
};
stick.onpointermove=e=>{if(stickId===e.pointerId)stickMove(e)};
stick.onpointercancel=stick.onlostpointercapture=stick.onpointerup=e=>{
 if(stickId!==e.pointerId)return;stickId=null;dx=0;dz=0;$('#joy i').style.transform='';
};
view.onpointerdown=e=>{
 if(!active||paused)return;
 if(document.pointerLockElement){if(e.pointerType==='mouse')act();return}
 if(e.pointerType==='touch'){
  view.setPointerCapture(e.pointerId);
  if(pinch.down(e.pointerId,e.clientX,e.clientY)){look=lookId=null;e.preventDefault();return}
 }
 if(lookId!==null)return;
 lookId=e.pointerId;view.setPointerCapture(lookId);look={x:e.clientX,y:e.clientY,moved:0,stamp:performance.now()};
 e.preventDefault();
};
view.onpointermove=e=>{
 if(!active||paused||document.pointerLockElement)return;
 if(e.pointerType==='touch'&&pinch.move(e.pointerId,e.clientX,e.clientY))return;
 if(lookId!==e.pointerId)return;
 const x=e.clientX-look.x,y=e.clientY-look.y;
 look.moved+=Math.hypot(x,y);look.x=e.clientX;look.y=e.clientY;
 if(look.moved>3)drag(x,y,e.pointerType==='mouse');
};
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===view&&active&&!paused)drag(e.movementX,e.movementY,true)});
view.onpointerup=e=>{
 if(e.pointerType==='touch'&&pinch.end(e.pointerId))return;
 if(lookId!==e.pointerId)return;
 if(look.moved<7&&performance.now()-look.stamp<550){
  const sx=2*e.clientX/innerWidth-1,sy=1-2*e.clientY/innerHeight;
  if(car()?.active){
   car().tap(world.camera,sx,sy);look=lookId=null;dirty=true;return;
  }
  const t=aim(sx,sy,true);
  if(t)act(t,sx,sy);
  else if(e.pointerType==='mouse'&&view.requestPointerLock&&!document.pointerLockElement){
   try{view.requestPointerLock()?.catch(()=>{})}catch{}
  }
 }
 look=lookId=null;
};
view.onpointercancel=view.onlostpointercapture=e=>{
 if(e.pointerType==='touch')pinch.end(e.pointerId);
 if(e.pointerId===lookId)look=lookId=null;
};
let wasLocked=false;
document.addEventListener('pointerlockchange',()=>{
 if(wasLocked&&!document.pointerLockElement&&active&&!paused&&!car()?.active)openDialog('pauseMenu');
 wasLocked=!!document.pointerLockElement;
});
document.addEventListener('keydown',e=>{
 if(hops){hops.key(e);return}
 if(active&&!paused&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&car()?.key(e)){e.preventDefault();return}
 if(e.code==='Escape'){
  if(!e.repeat){if(dialog)closeDialog();else if(active)openDialog('pauseMenu')}
  return;
 }
 if(!active||e.metaKey||e.ctrlKey||e.altKey)return;
 if(dialog==='lock'&&(/^[0-9]$/.test(e.key)||['Delete','Backspace'].includes(e.key))){
  e.preventDefault();if(!e.repeat)keypad.press(e.key);return
 }
 if(dialog){if(dialog==='photos'&&e.code.startsWith('Arrow'))flip(e.code==='ArrowLeft'?-1:1);if(e.code==='KeyM'&&(dialog==='overview'||dialog==='levels'||dialog==='yardMap'))closeDialog();return}
 if(e.code==='KeyM'){openDialog('overview');return}
 if(e.code==='KeyE'&&!e.repeat){act();return}
 if(e.code==='KeyP'&&!e.repeat){openDialog('pauseMenu');return}
 if(/^(Key[WASD]|Arrow.*|Shift.*)$/.test(e.code)){keySet.add(e.code);e.preventDefault()}
});
document.addEventListener('keyup',e=>keySet.delete(e.code));
window.addEventListener('blur',release);
document.addEventListener('visibilitychange',()=>{
 if(hops)audioOn(sound&&!document.hidden,!document.hidden);
 else if(document.hidden&&active&&!paused)openDialog('pauseMenu');
});
window.addEventListener('resize',()=>{if(world){world.resize(id('quality').value);hops?.resize();dirty=true}});
window.addEventListener('contextmenu',e=>{if(active)e.preventDefault()});
view.addEventListener('webglcontextlost',e=>{e.preventDefault();hops?.close();if(active){openDialog('pauseMenu');id('resident').textContent='Восстанавливаем графику…'}});
view.addEventListener('webglcontextrestored',()=>{id('resident').textContent='Квартира '+(player.neighbor?unit:47);dirty=true});
function canStand(x,z){
 const r=playerRadius;
 if(player.yard)return world.yard.free(x,z,r);
 if(player.neighbor)return neighbor.free(x,z,r);
 if(world.propBlocks(x,z,r))return false;
 if(blockedByDoor(x,z,r,states))return false;
 for(const b of world.blocks){
  const X=x-clamp(x,b[0],b[2]),Z=z-clamp(z,b[1],b[3]);
  if(X*X+Z*Z<r*r)return false;
 }
 return x>.1&&x<9&&z>.1&&z<6;
}
const key=k=>+keySet.has(k);
function move(dt){
 const a=key('ArrowRight')-key('ArrowLeft');
 if(a)turn(a*dt*1.86,0);
 const x=key('KeyD')-key('KeyA')+dx;
 const z=key('KeyS')-key('KeyW')-key('ArrowUp')+key('ArrowDown')+dz;
 const len=Math.hypot(x,z),pace=player.yard?(key('ShiftLeft')?4.2:2.16):key('ShiftLeft')?2.45:1.58;
 let distance=0;
 if(len>.075){
  const f=dt*pace/Math.max(1,len),sn=Math.sin(player.yaw),cs=Math.cos(player.yaw);
  const u=f*(cs*x+sn*z),v=f*(cs*z-sn*x);
  const px=player.x,pz=player.z;
  if(player.stair){
   const gx=stairGround(px+u,pz,player.ground);
   if(gx!==null){player.x+=u;player.ground=gx}
   const gz=stairGround(player.x,pz+v,player.ground);
   if(gz!==null){player.z+=v;player.ground=gz}
  }else{
   if(canStand(px+u,pz))player.x+=u;
   if(canStand(player.x,pz+v))player.z+=v;
  }
  distance=Math.hypot(player.x-px,player.z-pz);
  dirty=true;walk+=distance;foot+=distance;
  if(foot>.632){step(player.stair,player.yard);foot%=.632}
  updateRoom();
 }
 if(player.yard)player.ground=world.yard.height(player.x,player.z);
 const height=(player.ground??0)+EYE+((distance>0&&!reduced)?.017*Math.sin(walk*9.94):0);
 const y=(player.stair||player.yard)&&!reduced&&Math.abs(player.y-height)>.001?
   player.y+(height-player.y)*(1-Math.exp(-dt*17)):height;
 if(Math.abs(y-player.y)>.0005){player.y=y;dirty=true}
}
function frame(now){
 if(!active)return;
 requestAnimationFrame(frame);if(paused)return;
 const dt=clamp((now-last)*.001,0,.25);last=now;clock+=dt;
 const changed=wallSecond;syncTime();const wallTick=changed!==wallSecond;
 const auto=car();
 const outside=player.yard?yardView():actual;
 if(player.yard&&!auto?.active&&outside.season==='winter')world.yard.clearStand(player,playerRadius);
 const moving=player.yard&&(Math.abs(dx)+Math.abs(dz)>.075||keySet.size>0||auto?.active);
 if(auto?.active){
  for(let i=0,k=Math.ceil(dt/.025);i<k;i++)dirty=auto.step(player,dt/k,clock,keySet,reduced)||dirty;
  auto.sound();
  if(!auto.active){release();updateRoom();dirty=true}
 }else for(let i=0,k=Math.ceil(dt/.025);i<k;i++)move(dt/k);
 if(player.neighbor){
  if(unit===42?neighbor.tick(dt,player,reduced,id('quality').value==='low'):neighbor.tick(reduced?1:dt,player))dirty=true;
 }
 if(advanceDoors(states,reduced?1:dt))dirty=true;
 if(advanceTulle(states,dt,reduced))dirty=true;
 const maxRate=auto?.seated&&!auto.driving?30:id('quality').value==='low'?30:60;
 syncTv();
 const companion=player.neighbor&&unit===42&&now-prevDraw>=neighbor.motionInterval(player,reduced);
 const reflection=world.inMirror&&!reduced&&now-prevDraw>=(id('quality').value==='low'?82:48);
 const animated=reflection||companion||(states.tv&&tvHere()&&now-prevDraw>=1000/26)||states.kettle||(!reduced&&player.neighbor&&neighbor.precipitating(player)&&now-prevDraw>=1000/22);
 const people=player.yard&&world.yard?.visibleMotion;
 const idleAnimation=!player.neighbor&&!reduced&&(!player.yard||outside.season==='winter'||people);
 const interval=people?(id('quality').value==='low'?66:42):107;
 if((dirty||animated||(idleAnimation&&now-prevDraw>=interval-1))&&now-prevDraw>1000/maxRate-1.6){
  world.draw(player,clock,states,auto?.seated?auto.driving:moving||dirty&&!wallTick,outside,wallSecond);prompt();prevDraw=now;dirty=false;
 }
}

