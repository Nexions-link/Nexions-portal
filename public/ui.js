const $=id=>document.getElementById(id);
const svgNS='http://www.w3.org/2000/svg';
function n(tag,cls,text){const out=document.createElement(tag);if(cls)out.className=cls;if(text!==undefined)out.textContent=text;return out;}
function s(parent,tag,attrs){const el=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);parent.append(el);return el;}
function button(label,handler,cls='soft'){const out=n('button',cls,label);out.type='button';out.onclick=handler;return out;}
const toolName={cutting:'бур',power:'фонарь',carrier:'вагонетка'};
const toolAcc={cutting:'бур',power:'фонарь',carrier:'вагонетку'};
const roleName={driller:'Шахтёр',saboteur:'Диверсант'};
const outcome={drillers:'Шахтёры нашли золото',saboteurs:'Диверсанты сорвали добычу','no-award':'Золото не найдено. Наград нет'};
const geo=[[32,0],[64,39],[32,78],[0,39]];
const errors={bad_nick:'Ник должен содержать от 2 до 20 символов.',room_not_found:'Комната не найдена. Проверь код.',already_started:'Партия уже началась. Новые игроки не могут занять места.',room_full:'В комнате уже десять игроков.',nick_taken:'Этот ник уже занят в комнате.',not_enough_players:'Нужно не меньше трёх игроков.',state_changed:'Состояние уже изменилось. Попробуй ещё раз.',game_over:'Партия закончилась.',tools_broken:'Сначала нужен ремонт инструмента.',not_your_turn:'Сейчас ход другого игрока.',invalid_tunnel:'Этот туннель сюда не подходит.',invalid_break:'Этот инструмент нельзя сломать.',invalid_repair:'Этот инструмент нельзя починить выбранной картой.',invalid_scan:'Эта цель уже открыта.',invalid_collapse:'Эту карту нельзя убрать.',slow_down:'Слишком много запросов. Подожди немного.',busy:'Сервер занят. Попробуй чуть позже.'};
const requested=new URL(location.href).searchParams;
const initialCode=(requested.get('room')||'').trim().toUpperCase();
const initialNick=(requested.get('nick')||'').trim().slice(0,20);
function loadLocal(key){try{return localStorage.getItem('nbg-mine-'+key)||''}catch{return ''}}
function storeLocal(key,value){try{if(value)localStorage.setItem('nbg-mine-'+key,value);else localStorage.removeItem('nbg-mine-'+key)}catch{}}
$('room-code').value=/^[A-Z2-9]{6}$/.test(initialCode)?initialCode:'';
$('nick').value=initialNick||loadLocal('nick');
let auth=null,state=null,selected=null,rotation=0,cell=62,bounds=null,catalog=null,isBusy=false,lastDraw='',timer;
let manualGeneration=0,toastTimer,firstBoard=true,needHighlight=false;
function notice(message){
 clearTimeout(toastTimer);$('toast').hidden=false;$('toast').textContent=message;
 toastTimer=setTimeout(()=>$('toast').hidden=true,4200);
}
function conn(text,ok=true){$('connection').textContent=text;$('connection').classList.toggle('bad',!ok);}
function show(group){
 for(const g of ['landing','lobby','match'])$(g).hidden=g!==group;
}
async function call(path,body,using=auth?.token){
 const headers={Accept:'application/json'};if(body!==undefined)headers['Content-Type']='application/json';if(using)headers.Authorization='Bearer '+using;
 const r=await fetch(path,{method:body===undefined?'GET':'POST',headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(14000)});
 const p=await r.json();if(!r.ok)throw Object.assign(new Error(p.error),{status:r.status,code:p.error});return p;
}
function reset(){
 if(auth)storeLocal(auth.code,'');
 ++manualGeneration;auth=null;state=null;selected=null;lastDraw='';firstBoard=true;show('landing');
 const u=new URL(location.href);u.searchParams.delete('room');u.searchParams.delete('nick');history.replaceState(null,'',u);
}
function adopt(stateNext){
 if(!stateNext)return;
 if(state&&stateNext.revision<state.revision)return;
 state=stateNext;
 const marker=state.revision+':'+state.members.map(x=>+x.online).join('');
 if(marker===lastDraw)return;
 lastDraw=marker;
 if(!state.game){drawLobby();return;}
 if(!state.game.you.hand.some(c=>c.uid===selected)){selected=null;rotation=0;}
 drawGame();
}
async function poll(){
 if(!auth||isBusy||document.hidden)return;
 const generation=manualGeneration;
 try{const x=await call('/api/state');if(generation===manualGeneration){adopt(x);conn('На связи');}}catch(e){
  if(generation!==manualGeneration)return;
  if(e.code==='session_lost'){reset();notice('Сессия комнаты закончилась. Войди снова.');}
  else conn('Переподключение',false);
 }
}
async function doRequest(path,body,onSuccess,withoutAuth=false){
 if(isBusy)return;isBusy=true;const g=manualGeneration;
 try{const x=await call(path,body,withoutAuth?'':auth?.token);if(g===manualGeneration){conn('На связи');onSuccess(x);}}
 catch(e){
  if(e.code==='session_lost')reset();
  if(e.code==='state_changed')lastDraw='';
  if(e.status===undefined)conn('Переподключение',false);
  notice(errors[e.code]||(e.code==='session_lost'?'Комната закрылась. Войди снова.':'Связь прервалась. Попробуй ещё раз.'));
 }finally{isBusy=false;if(path==='/api/move'&&lastDraw==='')void poll();}
}
async function enter(type){
 const name=$('nick').value.trim(),code=$('room-code').value.trim().toUpperCase();
 if([...name].length<2){notice(errors.bad_nick);$('nick').focus();return;}
 if(type==='join'&&!/^[A-Z2-9]{6}$/.test(code)){notice('Введи шестизначный код комнаты.');$('room-code').focus();return;}
 const data=type==='create'?{nick:name}:{nick:name,code};
 for(const id of ['create-button','join-button'])$(id).disabled=true;
 await doRequest('/api/'+type,data,({token,state:x})=>{
  auth={token,code:x.code};storeLocal(x.code,token);storeLocal('nick',name);
  const u=new URL(location.href);u.searchParams.set('room',x.code);u.searchParams.delete('nick');history.replaceState(null,'',u);
  adopt(x);
 },true);
 for(const id of ['create-button','join-button'])$(id).disabled=false;
}
$('enter').onsubmit=e=>{e.preventDefault();void enter(e.submitter?.value||'create');};
$('start-button').onclick=()=>doRequest('/api/start',{first:$('starter').value},adopt);
$('leave-button').onclick=()=>doRequest('/api/leave',{},reset);
$('new-game').onclick=reset;
$('invite').onclick=async()=>{
 const url=$('invite-url').value;
 if(navigator.share){try{await navigator.share({title:'Глубинный штрек',url});return;}catch(e){if(e.name==='AbortError')return;}}
 try{await navigator.clipboard.writeText(url);notice('Ссылка скопирована');}
 catch{$('invite-url').focus();$('invite-url').select();notice('Выделил ссылку для копирования.');}
};
$('rules-button').onclick=()=>$('rules').showModal();$('rules-close').onclick=()=>$('rules').close();
$('rotate').onclick=()=>{rotation=2-rotation;needHighlight=true;drawGame();};
$('pass').onclick=()=>sendMove({type:'pass'});
$('jump-board').onclick=()=>$('board').scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
$('zoom-in').onclick=()=>zoom(10);$('zoom-out').onclick=()=>zoom(-10);$('center').onclick=()=>{const cols=bounds?bounds.maxX-bounds.minX+1:11;cell=Math.max(29,Math.min(70,Math.floor(($('board').clientWidth-20-(cols-1)*3)/cols)));drawBoard();anchor(true);};
function zoom(step){
 const b=$('board'),scale=cell,l=b.scrollLeft,t=b.scrollTop;cell=Math.max(32,Math.min(96,cell+step));drawBoard();
 const k=cell/scale;b.scrollLeft=(l+b.clientWidth/2)*k-b.clientWidth/2;b.scrollTop=(t+b.clientHeight/2)*k-b.clientHeight/2;
}
function sendMove(cmd){
 const card=selected;
 return doRequest('/api/move',{revision:state.revision,command:{...cmd,...(card&&!('card'in cmd)?{card}:{})}},x=>{
  selected=null;rotation=0;adopt(x);
 });
}
function roomLink(code){const link=new URL(location.origin+'/');link.searchParams.set('room',code);return link.href;}
function drawLobby(){
 show('lobby');$('lobby-code').textContent=state.code;$('invite-url').value=roomLink(state.code);
 $('lobby-players').replaceChildren(...state.members.map(m=>roster(m)));
 const host=state.host===state.you,previous=$('starter').value;
 $('host-box').hidden=!host;$('waiting-host').hidden=host;
 $('starter').replaceChildren(...state.members.map(m=>{const el=n('option','',m.name);el.value=m.id;return el;}));
 if(state.members.some(m=>m.id===previous))$('starter').value=previous;
 $('start-button').disabled=state.members.length<3;
}
function roster(m,seat,turn,wins){
 const li=n('li',turn===m.id?'active':'');
 const dot=n('span','dot'+(m.online?' on':''));dot.title=m.online?'В комнате':'Не в сети';
 li.append(dot,n('span','player-name',m.name+(m.id===state.you?' · вы':'')));
 let summary=seat?seat.handCount+' карт':'';
 if(seat?.blocked?.length)summary+=(summary?' · ':'')+'⚒ '+seat.blocked.map(t=>toolName[t]).join(', ');
 if(seat?.role)summary+=(summary?' · ':'')+roleName[seat.role];
 if(seat?.score!==undefined)summary=seat.score+' золота'+(wins?.includes(m.id)?' · победа':'');
 li.append(n('small','',summary));return li;
}
function cardName(ref){
 const d=catalog?.[ref];if(!d)return '';
 if(d.kind==='tunnel')return d.dead?'Тупик':'Туннель';
 if(d.kind==='break')return 'Сломать '+toolAcc[d.tools[0]];
 if(d.kind==='repair')return d.tools.length===1?'Починить '+toolAcc[d.tools[0]]:'Двойной ремонт';
 return d.kind==='scan'?'Сканер':'Обвал';
}
function tileArt(t){
 const svg=document.createElementNS(svgNS,'svg');svg.setAttribute('viewBox','0 0 64 78');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');
 const color=t.type==='goal'&&!t.content?'#4c4032':t.type==='start'?'#34554d':'#2b4140';
 s(svg,'rect',{x:0,y:0,width:64,height:78,fill:color});
 s(svg,'path',{d:'M0 13 14 9 23 0m18 0 9 11 14-1M0 61l18 3 8 14m12 0 11-13 15-5M4 35l12-5m33 21 15-7',fill:'none',stroke:'#6f8579','stroke-opacity':'.65','stroke-width':'.9'});
 const type=t.type,ports=t.ports||[];
 if(ports.length){
  const center=geo.map(([x,y])=>t.dead?[32+(x-32)*.40,39+(y-39)*.40]:[32,39]);
  const d=ports.map(i=>'M'+geo[i].join(' ')+'L'+center[i].join(' ')).join(' ');
  for(const [color,width] of [['#172c2d',19],['#947b56',14],['#493d2d',10],['#dec08d',1.8]])
   s(svg,'path',{d,fill:'none',stroke:color,'stroke-width':width,'stroke-linecap':t.dead?'round':'butt','stroke-linejoin':'round'});
 }
 if(type==='start'){
  s(svg,'path',{d:'M26 23h12l8 13-9 12H27l-9-12Z',fill:'#204a3d',stroke:'#a4e2bb','stroke-width':2});
  s(svg,'path',{d:'M28 42V29m8 13V29m-8 3h8m-8 5h8',fill:'none',stroke:'#e6ffd5','stroke-width':1.4});
 }else if(type==='goal'){
  if(t.content==='prize'){
   s(svg,'path',{d:'M18 45 26 24l12-4 10 18-9 18H24Z',fill:'#db8f45',stroke:'#ffe4a0','stroke-width':2});
   s(svg,'path',{d:'m25 42 5-12 8-3 5 11-6 10-13 1Z',fill:'#ecb86a',stroke:'#ffdf9a','stroke-width':1.2});
  }else if(t.content){
   s(svg,'path',{d:'m19 39 5-14 16-2 8 12-4 15-18 6Z',fill:'#586561',stroke:'#b2c3ad','stroke-width':1.6});
  }else{
   s(svg,'path',{d:'m31 21 14 17-13 18-14-17Z',fill:'#60452d',stroke:'#f9c48e','stroke-width':2});
   s(svg,'path',{d:'M28 33a4 4 0 0 1 8 0c0 3-4 4-4 7m0 4h.1',stroke:'#ffdfa7','stroke-width':2,'stroke-linecap':'round',fill:'none'});
  }
 }else if(t.dead){
  for(const i of ports){const [x,y]=geo[i];s(svg,'circle',{cx:32+(x-32)*.42,cy:39+(y-39)*.42,r:3.5,fill:'#ccb28b',stroke:'#563f29','stroke-width':1});}
 }
 return svg;
}
function actionArt(d){
 const svg=document.createElementNS(svgNS,'svg');svg.setAttribute('viewBox','0 0 64 55');svg.setAttribute('aria-hidden','true');
 const colors={break:'#ffad96',repair:'#a0e3c2',collapse:'#ffc17a',scan:'#abd4dc'};
 const c=colors[d.kind]||'#faf1c8';
 s(svg,'rect',{x:7,y:6,width:50,height:42,rx:9,fill:'#233538',stroke:c,'stroke-opacity':'.62'});
 const pict={break:'M20 20h8l6 7-5 5 5 6h11M21 37l27-19',repair:'M21 29h22m-11-9v18',collapse:'m17 37 10-14 8 9 7-16 7 21Z',scan:'M16 28q16-14 32 0-16 14-32 0Z M36 28a4 4 0 1 1-8 0 4 4 0 1 1 8 0'};
 s(svg,'path',{d:pict[d.kind],fill:'none',stroke:c,'stroke-width':2.5,'stroke-linecap':'round','stroke-linejoin':'round'});
 return svg;
}
function drawHand(g){
 const before=document.activeElement?.dataset?.card;
 const list=[];
 for(const a of g.you.hand){
  const d=catalog[a.ref];if(!d)continue;
  const item=button(cardName(a.ref),()=>{selected===a.uid?(selected=null):(selected=a.uid);rotation=0;needHighlight=!!selected;drawGame();},'hand-card');
  item.dataset.card=a.uid;item.setAttribute('aria-pressed',String(selected===a.uid));item.classList.toggle('selected',selected===a.uid);
  const graphic=d.kind==='tunnel'?tileArt({type:'tunnel',ports:d.ports.map(e=>(e+(selected===a.uid?rotation:0))%4),dead:d.dead}):actionArt(d);
  (graphic.querySelector('rect')||graphic).setAttribute('rx','4');
  const label=n('span','',cardName(a.ref));item.replaceChildren(graphic,label);list.push(item);
 }
 $('hand').replaceChildren(...list);
 if(before){const wanted=list.find(x=>x.dataset.card===before);try{wanted?.focus({preventScroll:true});}catch{}}
}
function anchor(overview=false){
 const b=$('board'),g=$('grid');if(!bounds)return;
 b.scrollLeft=overview?Math.max(0,Math.floor((g.getBoundingClientRect().width-b.clientWidth)/2)):0;
 const t=g.querySelector('[data-cell="0,0"]');if(t){const base=b.getBoundingClientRect(),at=t.getBoundingClientRect();b.scrollTop+=(at.top+at.height/2)-(base.top+b.clientHeight/2);}
}
function drawBoard(){
 const g=state?.game;if(!g||!catalog)return;
 const chosen=g.you.hand.find(x=>x.uid===selected),d=catalog[chosen?.ref];
 const my=g.phase==='turn'&&g.turn===state.you;
 const legal=my&&d?.kind==='tunnel'?g.available.filter(a=>a.ref===chosen.ref&&a.rotation===rotation):[];
 const old=$('board'),sc={x:old.scrollLeft,y:old.scrollTop},valid=new Map(legal.map(t=>[t.x+','+t.y,t]));
 const boundsOld=bounds;
 const xs=g.board.map(t=>t.x).concat(legal.map(x=>x.x),[-1,9]),ys=g.board.map(t=>t.y).concat(legal.map(x=>x.y),[-3,3]);
 bounds={minX:Math.min(...xs),minY:Math.min(...ys),maxX:Math.max(...xs),maxY:Math.max(...ys)};
 const cells=new Map(g.board.map(t=>[t.x+','+t.y,t]));
 const panel=$('grid');panel.style.setProperty('--cell',cell+'px');panel.style.gridTemplateColumns='repeat('+(bounds.maxX-bounds.minX+1)+',var(--cell))';panel.replaceChildren();
 const chunk=document.createDocumentFragment();
 for(let y=bounds.minY;y<=bounds.maxY;y++)for(let x=bounds.minX;x<=bounds.maxX;x++){
  const k=x+','+y,t=cells.get(k),can=valid.get(k);
  let tap=null,label='';
  if(can){label='Положить туннель: '+k;tap=()=>sendMove({type:'tunnel',x,y,rotation});}
  else if(my&&d?.kind==='collapse'&&t?.type==='tunnel'){label='Обрушить туннель: '+k;tap=()=>sendMove({type:'collapse',x,y});}
  else if(my&&d?.kind==='scan'&&t?.type==='goal'&&!t.content){label='Проверить цель '+(t.i+1);tap=()=>sendMove({type:'scan',goal:t.i});}
  const a=tap?button(label,tap,'map-cell is-target'):n('div','map-cell present');
  a.dataset.cell=k;if(tap)a.setAttribute('aria-label',label);
  if(t){a.classList.add('real');const v=tileArt(t);a.replaceChildren(v);
   if(t.type==='start')a.append(n('span','card-name-small','Вход'));
   if(t.type==='goal'){a.classList.toggle('closed',!t.content);a.append(n('span','card-name-small',t.content==='prize'?'Золото':t.content?'Порода':'Цель '+(t.i+1)));}
  }else if(can){a.classList.add('candidate');a.textContent='+';}
  else a.setAttribute('aria-hidden','true');
  chunk.append(a);
 }
 panel.append(chunk);
 if(firstBoard){firstBoard=false;anchor();}
 else if(boundsOld){old.scrollLeft=sc.x+(boundsOld.minX-bounds.minX)*(cell+3);old.scrollTop=sc.y+(boundsOld.minY-bounds.minY)*(cell*1.13+3);}
 if(needHighlight){needHighlight=false;const target=panel.querySelector('.is-target');if(target){
   const b=old.getBoundingClientRect(),t=target.getBoundingClientRect();
   if(t.left<b.left||t.right>b.right)old.scrollLeft+=(t.left+t.width/2)-(b.left+b.width/2);
   if(t.top<b.top||t.bottom>b.bottom)old.scrollTop+=(t.top+t.height/2)-(b.top+b.height/2);
 }}
}
function eventText(e,m){
 const name=m(e.player);const tool=toolAcc[e.tool];
 if(e.type==='round')return 'Раунд '+e.round+'. Начинает '+name+'.';
 if(e.type==='roundEnd')return outcome[e.outcome]+'.';
 if(e.type==='pass')return name+' сбросил карту.';
 if(e.type==='tunnel')return name+' проложил туннель.';
 if(e.type==='break')return name+' повредил '+tool+' игроку '+m(e.target)+'.';
 if(e.type==='repair')return name+' починил '+tool+' игроку '+m(e.target)+'.';
 if(e.type==='collapse')return name+' обрушил туннель.';
 if(e.type==='scan')return name+' проверил цель '+(e.goal+1)+'.';
 if(e.type==='reveal')return 'Цель '+(e.goal+1)+': '+(e.content==='prize'?'золото':'порода')+'.';
 return '';
}
function drawGame(){
 const g=state.game;if(!catalog)return;
 show('match');$('round').textContent='РАУНД '+g.round+' ИЗ 3';$('match-code').textContent=state.code;
 const findName=id=>state.members.find(p=>p.id===id)?.name||'Игрок';
 $('role').textContent=roleName[g.you.role];
 $('role-goal').textContent=g.you.role==='driller'?'Соедини вход с золотой жилой.':'Не дай бригаде добраться до жилы.';
 $('gold').textContent=g.you.loot.reduce((acc,x)=>acc+x,0);$('deck').textContent=g.cardsRemaining;
 const intel=Object.entries(g.you.scans);$('intel').textContent=intel.map(([i,x])=>'Цель '+(+i+1)+': '+(x==='prize'?'золото':'порода')).join(' · ');$('intel').hidden=!intel.length;
 $('done').hidden=g.phase!=='finished';
 const active=g.turn===state.you,my=g.phase==='turn'&&active;
 const chosen=g.you.hand.find(c=>c.uid===selected),d=catalog[chosen?.ref];
 $('pass').hidden=!my||!chosen;$('rotate').hidden=!my||d?.kind!=='tunnel';
 $('jump-board').hidden=!my||!['tunnel','collapse','scan'].includes(d?.kind);
 const tips=[],result=[];let title='',hint='';
 if(g.phase==='turn'){
  title=active?'Твой ход':'Ходит: '+findName(g.turn);
  hint=active?'Выбери карту в руке.':'Твои карты доступны для просмотра.';
  if(my&&d){
   if(d.kind==='tunnel')hint=(g.seats.find(x=>x.id===state.you)?.blocked?.length||0)?'Туннель заблокирован: сначала почини инструмент.':g.available.some(x=>x.ref===d.id&&x.rotation===rotation)?'Нажми подсвеченную клетку на карте.':'Нет подходящих клеток при этом повороте. Поверни или сбрось карту.';
   if(d.kind==='collapse')hint='Нажми на туннель, который хочешь убрать.';
   if(d.kind==='scan')hint='Нажми на закрытую цель. Ответ увидишь только ты.';
   if(d.kind==='break'||d.kind==='repair'){
    for(const seat of g.seats)if(d.kind==='break'){
     if(seat.id!==state.you&&!seat.blocked.includes(d.tools[0]))tips.push(button('Сломать у '+seat.name,()=>sendMove({type:'break',target:seat.id})));
    }else for(const t of d.tools)if(seat.blocked.includes(t))tips.push(button(seat.name+': '+toolName[t],()=>sendMove({type:'repair',target:seat.id,tool:t})));
    hint=tips.length?'Выбери инструмент и игрока.':'Подходящего инструмента сейчас нет. Можно сбросить карту.';
   }
  }
 }else if(g.phase==='reward'){
  title=outcome[g.outcome];hint=active?'Выбери одну карту золота. Остальные перейдут следующему шахтёру.':findName(g.turn)+' выбирает награду.';
  if(active)result.push(...g.reward.map((value,index)=>button(value+' золота',()=>sendMove({type:'reward',index}),'accent')));
 }else if(g.phase==='intermission'){
  title=outcome[g.outcome];hint='Роли раскрыты. Можно начать следующий раунд.';
  result.push(button('Следующий раунд',()=>sendMove({type:'next'}),'accent'));
 }else{
  title='Партия закончена';hint='Результаты всех трёх раундов.';
  const ul=n('ul','');for(const p of [...g.seats].sort((a,b)=>b.score-a.score)){const li=n('li','',p.name+': '+p.score+' золота');if(g.winners.includes(p.id))li.append(n('b','',' · победа'));ul.append(li);}result.push(ul);
 }
 $('turn-title').textContent=title;$('turn-note').textContent=hint;$('target').replaceChildren(...tips);$('result').replaceChildren(...result);
 $('game-players').replaceChildren(...state.members.map(m=>roster(m,g.seats.find(x=>x.id===m.id),g.turn,g.winners)));
 $('events').replaceChildren(...g.events.slice(-20).reverse().map(e=>n('li','',eventText(e,findName))).filter(li=>li.textContent));
 drawBoard();drawHand(g);
}
async function ready(){
 try{
  catalog=await call('/api/catalog',undefined,'');if(state?.game)drawGame();
  if(initialCode){
   const token=loadLocal(initialCode);
   if(token){
    auth={code:initialCode,token};
    try{adopt(await call('/api/state'));}
    catch(e){if(e.status===401){storeLocal(initialCode,'');auth=null;}else conn('Переподключение',false);}
   }
  }
 }catch{conn('Нет связи',false);notice('Не удалось загрузить карты. Обнови страницу.');}
 timer=setInterval(poll,2300);document.addEventListener('visibilitychange',poll);
}
if(innerWidth<770)cell=48;
void ready();
