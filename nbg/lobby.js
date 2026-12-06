"use strict";
const API='https://nexboardgame-lobby.onrender.com';
const by=id=>document.getElementById(id);
const make=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n};
const storage='nbg-friends-v1';
let credentials=null;
try{const value=JSON.parse(localStorage.getItem(storage)||'null');if(typeof value?.token==='string'&&value.player?.id)credentials=value}catch{}
let state={players:[],messages:[],rooms:[]}, action=null, busy=false, netGeneration=0, issued=0, applied=0;
const dialog=by('dialog'), chat=by('chat-form'), nickInput=()=>by('profile').querySelector('span');
const roomTemplate=by('join').closest('.room'), extraRooms=make('div','nbg-extra-rooms');
roomTemplate.after(extraRooms);
const feedback=make('p','panel-foot');feedback.hidden=true;chat.after(feedback);
const errors={nickname_taken:'Такой ник уже занят.',nick_taken:'Такой ник уже занят.',duplicate_nick:'Такой ник уже занят.',invalid_nickname:'Ник должен содержать от 2 до 20 символов.',invalid_name:'Проверь название стола.',room_full:'За этим столом нет свободных мест.',room_not_found:'Этот стол больше не существует.',rate_limited:'Слишком много запросов. Попробуй чуть позже.'};
function explain(e){return errors[e.code]||(e.status===403?'Открой лобби на Nexions.ru.':e.status===409?'Ник или место уже занято.':e.status===401?'Сессия истекла. Войди снова.':e.status===429?'Слишком много запросов. Попробуй позже.':'Не удалось связаться с клубом. Если сервер спал, дай ему немного времени.')}
function keep(){try{if(credentials)localStorage.setItem(storage,JSON.stringify(credentials));else localStorage.removeItem(storage)}catch{}}
function announce(t){by('notice').textContent=t}
function chatFeedback(t){feedback.hidden=!t;feedback.textContent=t||''}
function initials(n){return Array.from(n)[0]?.toLocaleUpperCase('ru')||'?'}
function avatar(n,i=0){return make('span','avatar '+['moss','rose','gold',''][i%4],initials(n))}
function forget(){++netGeneration;applied=issued;credentials=null;state={players:[],messages:[],rooms:[]};keep();render()}
async function request(path,data,{token=credentials?.token,login=false}={}){
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),login?65000:12000);
 try{
  const headers={Accept:'application/json'};if(data!==undefined)headers['Content-Type']='application/json';if(token)headers.Authorization='Bearer '+token;
  const r=await fetch(API+path,{method:data===undefined?'GET':'POST',headers,body:data===undefined?undefined:JSON.stringify(data),signal:controller.signal,credentials:'omit',cache:'no-store'});
  if(r.status===204)return null;
  let j;try{j=await r.json()}catch{j={}}
  if(!r.ok){const e=new Error('request');e.code=j.error;e.status=r.status;if(r.status===401&&token&&credentials?.token===token)forget();throw e}return j;
 }finally{clearTimeout(timeout)}
}
function apply(next,seq,generation){
 if(!next||!Array.isArray(next.players)||!Array.isArray(next.messages)||!Array.isArray(next.rooms)||generation!==netGeneration||seq<applied)return;
 applied=seq;state=next;render();
}
async function refresh(){if(!credentials||busy||document.hidden)return;const seq=++issued,generation=netGeneration;try{apply(await request('/api/state'),seq,generation)}catch{}}
async function change(path,data){const generation=netGeneration,seq=++issued;const result=await request(path,data);apply(result,seq,generation);if(!Array.isArray(result?.rooms))await refresh()}
function render(){
 const count=state.players.length;by('count').textContent=String(count);document.querySelector('.mobile-count').textContent=String(count);
 by('players').replaceChildren(...state.players.map((x,i)=>{const li=make('li','person');li.append(avatar(x.name,i),make('strong','',x.name),make('small','',(x.roomId?'За столом':'В лобби')+(x.id===credentials?.player.id?' · вы':'')));return li}));
 document.querySelector('.online .panel-foot').textContent=!credentials?'Список доступен участникам клуба':count?'Игроки клуба сейчас в лобби или за столом':'Сейчас никого нет';
 document.querySelector('.chat .sample').textContent='КЛУБ';
 nickInput().textContent=credentials?.player.name||'Войти';
 by('profile').title=credentials?'Профиль: '+credentials.player.name:'Вход по нику';
 const log=by('chat-log');
 const nearEnd=log.scrollHeight-log.scrollTop-log.clientHeight<70;
 if(!credentials||!state.messages.length){
  log.replaceChildren(make('p','panel-foot',credentials?'Пока нет сообщений.':'Войди, чтобы читать чат клуба.'));
 }else if(log.dataset.last!==String(state.messages.at(-1)?.id)||log.children.length!==state.messages.length){
  log.dataset.last=String(state.messages.at(-1)?.id);
  log.replaceChildren(...state.messages.map((m,i)=>{
   const row=make('div','message'),b=make('div'),date=new Date(m.at);
   const t=Number.isNaN(date.valueOf())?'':new Intl.DateTimeFormat('ru-RU',{hour:'2-digit',minute:'2-digit',hour12:false}).format(date);
   b.append(make('strong','',m.name),make('time','',t),make('p','',m.text));row.append(avatar(m.name,i),b);return row;
  }));
  if(nearEnd)log.scrollTop=log.scrollHeight;
 }
 const status=document.querySelector('.rooms .minor');status.textContent=credentials?'Столы клуба':'Вход по нику';
 function fill(row,room){
  row.querySelector('h3').textContent=room?.name||'Замки и дороги';
  row.querySelector('div:nth-child(2)>span').textContent=room?room.members.length+' из '+room.max+' мест':credentials?'Пока нет открытых столов':'Войди, чтобы увидеть столы';
  const b=row.querySelector('button');b.textContent=room?'Открыть':credentials?'Создать':'Войти';b.onclick=()=>begin(room?()=>roomPanel(room.id):create);
 }
 fill(roomTemplate,state.rooms[0]);extraRooms.replaceChildren(...state.rooms.slice(1).map(room=>{const el=roomTemplate.cloneNode(true);el.querySelector('button').removeAttribute('id');fill(el,room);return el}));
}
function view(id){
 document.querySelector('.layout').dataset.view=id;
 document.querySelectorAll('.mobile-nav [data-show]').forEach(n=>{const sel=n.dataset.show===id;n.classList.toggle('selected',sel);n.setAttribute('aria-pressed',String(sel))});
}
document.querySelectorAll('[data-show]').forEach(n=>n.addEventListener('click',()=>view(n.dataset.show)));
function field(text,el){const f=make('label','field');f.append(make('span','',text),el);return f}
function input(max,val,placeholder){const n=make('input');n.required=true;n.maxLength=max;n.value=val;n.placeholder=placeholder;return n}
let onDialogError=()=>{};
function modal(title,desc,label,fields,callback,logs=false){
 by('dialog-title').textContent=title;by('dialog-desc').textContent=desc;by('dialog-submit').textContent=label;
 const output=make('p','panel-foot');output.setAttribute('role','status');output.hidden=true;
 by('dialog-fields').replaceChildren(...fields,output);by('logout').hidden=!logs;action=callback;onDialogError=t=>{output.hidden=!t;output.textContent=t||''};
 if(!dialog.open)dialog.showModal();
 const f=by('dialog-fields').querySelector('input');(f||by('dialog-submit')).focus();
}
function nickForm(after){
 const nick=input(20,'','Например, Nexions');nick.autocomplete='nickname';nick.minLength=2;
 modal('Вход по нику','Придумай ник. Пароль не нужен.','Войти',[field('Ник',nick)],async()=>{
  const name=nick.value.trim();if(name.length<2){onDialogError('Введи не меньше двух символов.');return false}
  onDialogError('Подключаюсь к клубу…');
  const r=await request('/api/login',{nick:name},{token:null,login:true});
  if(!r.token||!r.player?.id)throw Error('invalid response');
  ++netGeneration;credentials={token:r.token,player:r.player};keep();apply(await request('/api/state'),++issued,netGeneration);announce('Вход по нику: '+r.player.name);return after||true;
 });
}
function begin(next){credentials?next?.():nickForm(next)}
function roomPanel(id){
 const game=state.rooms.find(x=>x.id===id);if(!game){announce('Стол уже закрыт');return}
 const joined=game.members.some(x=>x.id===credentials?.player.id),slots=make('ul','seats');
 for(let i=0;i<game.max;i++)slots.append(make('li',game.members[i]?'occupied':'',game.members[i]?.name||'Свободное место'));
 const gameUrl=new URL('https://zamki-i-dorogi-online.onrender.com/');
 if(/^[A-Z2-9]{6}$/.test(game.gameCode||''))gameUrl.searchParams.set('room',game.gameCode);
 const play=make('a','nbg-play',game.gameCode?'Открыть партию':'Открыть игру');play.href=gameUrl.href;play.target='_blank';play.rel='noopener';
 const details=[slots,play];
 if(joined){
  const n=input(6,game.gameCode||'','Шесть символов');n.required=false;n.autocomplete='off';n.autocapitalize='characters';n.spellcheck=false;
  const tip=make('p','panel-foot',game.gameCode?'Друзья за столом видят ссылку на эту партию.':'Создай комнату в игре, затем укажи её код здесь, чтобы остальные открыли ту же партию.');
  const link=make('button','text-btn','Привязать партию');link.type='button';
  link.addEventListener('click',async()=>{
   const code=n.value.trim().toUpperCase();
   if(!/^[A-Z2-9]{6}$/.test(code)){onDialogError('Введи шестизначный код комнаты из игры.');return}
   link.disabled=true;try{await change('/api/room-game',{roomId:id,code});roomPanel(id)}catch(e){onDialogError(explain(e))}finally{link.disabled=false}
  });
  details.push(tip,field('Код комнаты в игре',n),link);
 }
 modal(game.name,'За столом в лобби собираются друзья. Сама партия открывается отдельно.',joined?'Покинуть стол':'Занять место',details,async()=>{
  await change(joined?'/api/leave':'/api/join',joined?{}:{roomId:id});return joined?true:()=>roomPanel(id);
 });
}

function create(){
 const n=input(28,'','Например, Партия в пятницу');
 const size=make('select');for(const count of [2,3,4,5]){const opt=make('option','',String(count));opt.value=count;size.append(opt)}size.value='5';
 modal('Создать стол','Замки и дороги. Участники клуба увидят новый стол.', 'Создать',[field('Название стола',n),field('Число игроков',size)],async()=>{
  const name=n.value.trim();if(!name){onDialogError('Введи название стола.');return false}
  await change('/api/rooms',{name,max:Number(size.value)});
  const id=state.players.find(v=>v.id===credentials?.player.id)?.roomId;
  return id?()=>roomPanel(id):true;
 });
}
by('profile').addEventListener('click',()=>{if(!credentials){nickForm();return}modal(credentials.player.name,'Ты в клубе. Чтобы зайти под другим ником, выйди из текущей сессии.','Закрыть',[],()=>true,true)});
by('logout').textContent='Выйти из клуба';
by('logout').addEventListener('click',async()=>{if(busy)return;busy=true;by('logout').disabled=true;try{await request('/api/logout',{})}catch{}finally{busy=false;by('logout').disabled=false;forget();dialog.close();announce('Вы вышли из клуба')}});
by('close').addEventListener('click',()=>{if(!busy)dialog.close()});
dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault()});
by('dialog-form').addEventListener('submit',async e=>{e.preventDefault();if(busy)return;busy=true;by('dialog-submit').disabled=true;try{const result=await action?.();if(result===false)return;dialog.close();if(typeof result==='function')result()}catch(err){onDialogError(explain(err))}finally{busy=false;by('dialog-submit').disabled=false}});
by('create').addEventListener('click',()=>begin(create));
by('tables').addEventListener('click',()=>{by('rooms-title').scrollIntoView({block:'start'});by('join').focus({preventScroll:true})});
chat.addEventListener('submit',e=>{
 e.preventDefault();const i=by('chat-input'),t=i.value.trim();if(!t||chat.dataset.sending)return;
 begin(async()=>{chat.dataset.sending='1';chatFeedback('');try{await change('/api/chat',{text:t});if(i.value.trim()===t)i.value='';i.focus();announce('Сообщение отправлено')}catch(err){chatFeedback(explain(err))}finally{delete chat.dataset.sending}});
});
document.querySelector('footer span:last-child').textContent='Клуб для друзей · чат и столы доступны после входа';
render();refresh();setInterval(refresh,3500);document.addEventListener('visibilitychange',refresh);
