'use strict';
const q=s=>document.querySelector(s), form=q('#entry'), room=q('#room'), out=q('#room-content');
const params=new URLSearchParams(location.search);
const invite=(params.get('room')??'').trim().toUpperCase();
const KEY='nexboardgame-capitals-v1';
const saved=()=>{try{return JSON.parse(localStorage.getItem(KEY))||null}catch{return null}};
const save=x=>{try{x?localStorage.setItem(KEY,JSON.stringify(x)):localStorage.removeItem(KEY)}catch{}};
let session=saved(), state=null, catalog=null, selected=null, action=null, plan=0, busy=false, loading=false, signature='';
if(invite)form.elements.code.value=invite;
if(session?.nick)form.elements.nick.value=session.nick;
if(invite&&session?.code!==invite)session=null;
const categories={basic:'Сырьё',crafted:'Ремесло',civic:'Город',trade:'Торговля',military:'Оборона',science:'Наука',guild:'Гильдия'};
const categoryMark={basic:'◆',crafted:'◈',civic:'▦',trade:'◉',military:'▲',science:'✦',guild:'⬟'};
const res={wood:'Дерево',clay:'Глина',stone:'Камень',ore:'Руда',glass:'Стекло',cloth:'Ткань',papyrus:'Папирус'};
const sym={gear:'механика',tablet:'письменность',compass:'геометрия',wild:'любой знак науки'};
const power={'seventh':'Разыграйте ещё и седьмую карту эпохи','first-color':'Первое здание каждого цвета бесплатно','first-turn':'Первое здание каждой эпохи бесплатно','sixth-turn':'Здание на шестом ходу бесплатно','reclaim':'Возведите одно здание из сброса бесплатно'};
const roman=['','I','II','III'];
const actions={build:'Построить здание',wonder:'Возвести этап',sell:'Продать за 3'};
const errors={bad_nick:'Введите ник длиной 2–20 символов.',nick_taken:'Этот ник уже занят за столом.',room_not_found:'Стол с таким кодом не найден.',room_full:'За столом уже семь игроков.',already_started:'Партия уже началась.',not_enough_players:'Нужно хотя бы три игрока.',state_changed:'Ход уже сменился. Загружаю стол.',already_committed:'Ваш ход уже принят.',bad_payment:'Этот способ оплаты недоступен.',bad_side:'Вариант уже выбран.',not_reclaimable:'Эту карту нельзя вернуть.',slow_down:'Слишком много запросов. Попробуйте чуть позже.',session_lost:'Сессия истекла. Войдите заново.',network:'Нет связи со столом. Переподключаюсь…'};
function node(tag,cls='',str=null){
 const n=document.createElement(tag);if(cls)n.className=cls;if(str!==null)n.textContent=str;return n;
}
function add(parent,...items){for(const x of items)if(x)parent.append(x);return parent;}
function button(str,cls,fn){const b=node('button',cls,str);b.type='button';b.disabled=busy;b.addEventListener('click',fn);return b;}
function text(str,cls='muted'){return node('p',cls,str);}
function say(message='',ok=false){const n=q('#alert');n.hidden=!message;n.textContent=message;n.className=ok?'ok':'';}
function nickname(id){return state?.members.find(p=>p.id===id)?.name??'Игрок';}
function cost(c){const list=Object.entries((c?.resources??[]).reduce((a,r)=>(a[r]=(a[r]??0)+1,a),{})).map(([r,n])=>res[r]+(n>1?' ×'+n:''));
 return [...(c?.coins?[c.coins+' мон.']:[]),...list].join(' · ')||'Без затрат';}
function what(e){return e.counter==='stages'?'за каждый этап памятника':'за каждую карту: '+e.categories.map(x=>categories[x].toLowerCase()).join(', ');}
function where(e){return e.scope==='all'?' у вас и соседей':e.scope==='neighbors'?' у соседей':'';}
function effects(c){
 const xs=[];
 if(c.produce?.length)xs.push('Производство: '+c.produce.map(a=>[a].flat().map(x=>res[x]).join(' / ')).join(' + '));
 if(c.discount)xs.push('Скидка');
 for(const d of c.discounts??[])xs.push((d.kind==='raw'?'Сырьё':'Ремесленные товары')+' по 1 мон. '+({left:'слева',right:'справа',both:'с обеих сторон'}[d.side]));
 if(c.vp)xs.push('+'+c.vp+' очк.');
 if(c.shields)xs.push('Оборона +'+c.shields);
 if(c.science)xs.push('Наука: '+sym[c.science]);
 if(c.coinsNow)xs.push('+'+c.coinsNow+' мон. сразу');
 for(const e of c.coinEffects??[])xs.push('Сразу '+e.multiplier+' мон. '+what(e)+where(e));
 for(const e of c.vpEffects??[])xs.push('В финале '+e.multiplier+' очк. '+what(e)+where(e));
 if(c.allStagesBonus)xs.push('7 очков за завершённый памятник');
 if(c.power)xs.push(power[c.power]);
 return xs.join(' · ');
}
function findings(from){
 const to=from.chainTo??[];
 const sources=Object.values(catalog.cards).filter(x=>x.chainTo?.includes(from.id));
 return [sources.length?'Свободная постройка после: '+sources.map(x=>x.name).join(' / '):'',to.length?'Открывает: '+to.map(x=>catalog.cards[x].name).join(' / '):''].filter(Boolean).join(' · ');
}
async function request(path,data,auth=true){
 const headers={Accept:'application/json'};
 if(auth&&session)headers.Authorization='Bearer '+session.token;
 if(data!==undefined)headers['Content-Type']='application/json';
 let r;try{r=await fetch(path,{headers,method:data===undefined?'GET':'POST',body:data===undefined?undefined:JSON.stringify(data),signal:AbortSignal.timeout(path==='/api/create'||path==='/api/join'||path==='/api/catalog'?65000:12000)});}catch{throw Error('network');}
 let x;try{x=await r.json()}catch{throw Error('network')}
 if(!r.ok)throw Error(x.error??'network');return x;
}
function replaceUrl(code){const url=new URL(location.href);if(code)url.searchParams.set('room',code);else url.searchParams.delete('room');history.replaceState(null,'',url);}
function apply(s,force=false){
 if(state?.code===s.code&&s.revision<state.revision)return;
 const step=state?.game?.window!==s.game?.window||state?.game?.phase!==s.game?.phase;
 if(step){selected=null;action=null;plan=0;}
 state=s;
 const next=JSON.stringify(s);
 if(next!==signature||force){signature=next;render();}
}
function noSession(clear=true){state=null;if(clear)save(null);session=null;signature='';render();}
function onError(e){
 if(e.message==='session_lost'){noSession();say(errors.session_lost);}
 else say(errors[e.message]??'Действие не выполнено. Попробуйте ещё раз.');
}
async function run(fn){
 if(busy)return;busy=true;say();
 try{await fn();}catch(e){onError(e);}
 finally{busy=false;render();}
}
form.addEventListener('submit',e=>{
 e.preventDefault();
 const nick=form.elements.nick.value.trim(),code=form.elements.code.value.trim().toUpperCase();
 const mode=e.submitter?.dataset.mode??(code?'join':'create');
 if(mode==='join'&&!/^[A-Z2-9]{6}$/.test(code)){say('Введите шестизначный код стола.');form.elements.code.focus();return;}
 run(async()=>{
  say('Открываю стол. Первый вход может занять чуть больше времени.',true);
  const x=await request('/api/'+mode,mode==='join'?{nick,code}:{nick},false);
  say();
  session={token:x.token,code:x.state.code,nick};save(session);replaceUrl(session.code);apply(x.state);
 });
});
q('#open-rules').addEventListener('click',()=>q('#rules-dialog').showModal());
q('#close-rules').addEventListener('click',()=>q('#rules-dialog').close());
q('#copy').addEventListener('click',async()=>{
 if(!state)return;
 const u=new URL(location.origin);u.searchParams.set('room',state.code);
 try{await navigator.clipboard.writeText(u.href);say('Ссылка скопирована.',true);}
 catch{say('Ссылка для друзей: '+u.href,true);}
});
q('#leave').addEventListener('click',()=>run(async()=>{
 if(state.game?.phase!=='finished')await request('/api/leave',{});
 noSession();form.elements.code.value='';replaceUrl(null);
}));
async function move(kind,extras={}){
 return run(async()=>apply(await request('/api/move',{window:state.game.window,command:{kind,...extras}})));
}
function renderLobby(){
 const box=node('article','panel lobby-body');
 add(box,node('h3','','Участники · '+state.members.length+'/7'),text('Отправьте ссылку друзьям. Для старта нужны минимум трое.'));
 const members=node('ol');
 for(const m of state.members){
  const suffix=[m.id===state.you?'вы':'',m.id===state.host?'хозяин':''].filter(Boolean).join(', ');
  add(members,node('li',m.online?'online':'offline',m.name+(suffix?' · '+suffix:'')));
 }
 add(box,members);
 if(state.host===state.you){
  const start=button('Начать партию','primary',()=>run(async()=>apply(await request('/api/start',{}))));
  start.id='start';start.disabled||=state.members.length<3;add(box,start);
 }else add(box,text('Стартует хозяин стола.'));
 return box;
}
function stages(w,side,built=0){
 const list=node('ol','stages');
 w[side].forEach((s,i)=>add(list,add(node('li','stage '+(i<built?'done':i===built?'current':'')),
  node('strong','',(i<built?'✓ ':'')+'Этап '+(i+1)+' · '+cost(s.cost)),node('span','muted',effects(s)))));
 return list;
}
function sidePick(g){
 const own=g.boards.find(b=>b.id===g.you),w=catalog.wonders[g.wonder];
 const box=add(node('section','panel side-box'),node('span','overline','Ваш памятник'),node('h3','',w.name),text('Стартовый ресурс: '+res[w.origin]));
 if(own.side)return add(box,text('Выбор принят. Ждём остальных.'));
 const options=node('div','side-options');
 for(const [side,label] of [['day','День'],['night','Ночь']]){
  const choose=button('Выбрать: '+label,'primary',()=>move('side',{side}));choose.dataset.side=side;
  add(options,add(node('article','daynight '+side),node('h4','',label),stages(w,side),choose));
 }
 return add(box,options);
}
function cardButton(row,reclaim=false){
 const c=catalog.cards[row.id];
 const note=reclaim?'Достать из сброса':row.build?.some(p=>p.free)?'Доступно бесплатно':row.build?.length?'Можно построить':'Здание недоступно';
 const b=button('','card c-'+c.category,()=>{selected=row.uid;action=reclaim?'reclaim':null;plan=0;render();q('#selection')?.scrollIntoView({block:'nearest'});});
 b.setAttribute('aria-pressed',String(selected===row.uid));b.dataset.card=c.id;
 return add(b,node('span','card-kind',categoryMark[c.category]+' '+categories[c.category]),node('span','card-name',c.name),node('span','cost-label',cost(c.cost)),node('span','card-sub',note));
}
function paymentDesc(p,g){
 if(p.free)return 'Бесплатно: цепочка или способность';
 const bits=[];
 if(p.bank)bits.push('В казну: '+p.bank);
 if(p.left)bits.push(nickname(g.neighbors.left)+' (слева): '+p.left);
 if(p.right)bits.push(nickname(g.neighbors.right)+' (справа): '+p.right);
 return bits.join(' · ')||'Все ресурсы есть у вас';
}
function picking(g,reclaim){
 const box=node('section','panel turn-box');
 const choices=reclaim?g.reclaim:g.choices;
 add(box,add(node('div','section-title'),node('h3','',reclaim?'Карты из сброса':'Ваша рука'),node('span','muted',choices.length+(choices.length===1?' карта':choices.length>=2&&choices.length<=4?' карты':' карт'))));
 if(!choices.length)return add(box,text(g.committed?'Ход принят. Остальные не видят ваш выбор.':'Сейчас выбирает '+nickname(g.pending)+'.'));
 const hand=node('div','hand');for(const c of choices)add(hand,cardButton(c,reclaim));add(box,hand);
 const row=choices.find(c=>c.uid===selected);if(!row)return add(box,text('Нажмите на карту, чтобы увидеть эффекты и выбрать действие.'));
 const c=catalog.cards[row.id], selectedBox=node('section','selected');selectedBox.id='selection';
 add(selectedBox,node('h4','',c.name),text(effects(c),'context'),findings(c)?text(findings(c),'context'):null);
 if(reclaim){const t=button('Возвести из сброса','primary',()=>move('reclaim',{uid:row.uid}));t.id='confirm';return add(box,add(selectedBox,t));}
 const buttons=node('div','row');
 for(const [key,label] of Object.entries(actions)){
  const a=button(label,'action',()=>{action=key;plan=0;render();q('#confirm')?.focus();});
  a.dataset.action=key;a.disabled||=key!=='sell'&&!row[key].length;a.setAttribute('aria-pressed',String(action===key));add(buttons,a);
 }
 add(selectedBox,buttons);
 if(action){
  const plans=row[action]??[];
  if(plans.length>1){
   const el=node('select');el.setAttribute('aria-label','Способ оплаты');
   plans.forEach((p,i)=>{const o=node('option','',paymentDesc(p,g));o.value=String(i);o.selected=plan===i;add(el,o);});
   el.addEventListener('change',()=>{plan=Number(el.value);});add(selectedBox,el);
  }else if(plans.length===1){
   const p=plans[0];add(selectedBox,text(paymentDesc(p,g),'spend'));
   if(p.supply.length)add(selectedBox,text(p.supply.map(x=>res[x.resource]+' ('+({own:'свой',left:'слева',right:'справа'}[x.side])+')').join(' · '),'spend'));
  }
  if(action==='wonder'){
   const v=g.boards.find(b=>b.id===g.you),step=catalog.wonders[v.wonder][v.side][v.stages.length];
   if(step)add(selectedBox,text('Этап '+(v.stages.length+1)+' · '+cost(step.cost)+' · '+effects(step),'context'));
  }
  const done=button('Подтвердить ход','primary',()=>move(action,{uid:row.uid,plan}));done.id='confirm';add(selectedBox,done);
 }
 return add(box,selectedBox);
}
function cityOverview(g){
 const box=add(node('section','panel boards'),node('h3','','Города за столом'));
 for(const b of g.boards){
  const w=catalog.wonders[b.wonder],mine=b.id===g.you;
  const near=b.id===g.neighbors.left?'слева':b.id===g.neighbors.right?'справа':'';
  const p=add(node('article','score-board'),node('h4','',b.name+(mine?' · вы':'')));
  add(p,text(w?w.name+(b.side?' · '+(b.side==='day'?'день':'ночь'):''):'Выбирает памятник'));
  const chips=add(node('div','stats'),
   near&&node('span','chip neighbor',near),node('span','chip',b.coins+' мон.'),
   b.committed&&node('span','chip ready','ход принят'),g.phase==='side'&&b.sideChosen&&node('span','chip ready','сторона выбрана'),
   w&&node('span','chip','Старт: '+res[w.origin]),b.side&&node('span','chip','Этапы '+b.stages.length+'/'+w[b.side].length));
  const strength=b.build.reduce((s,x)=>s+(catalog.cards[x].shields??0),0)+(w&&b.side?w[b.side].slice(0,b.stages.length).reduce((s,x)=>s+(x.shields??0),0):0);
  if(g.age)add(chips,node('span','chip','Оборона '+strength));
  add(p,chips);
  if(b.build.length||b.stages.length){
   const more=add(node('details'),node('summary','','Постройки · '+b.build.length));
   if(b.build.length){const cards=node('div','city-cards');for(const id of b.build){const c=catalog.cards[id],tip=node('span','city-card c-'+c.category,c.name);tip.title=effects(c);add(cards,tip);}add(more,cards);}
   if(b.stages.length)add(more,stages(w,b.side,b.stages.length));add(p,more);
  }add(box,p);
 }
 return box;
}
const pointLabel={wonder:'Памятник',coins:'Казна',military:'Конфликты',civic:'Город',trade:'Торговля',science:'Наука',guild:'Гильдии'};
function score(g){
 const names=g.result.winners.map(nickname).join(', ');
 const box=add(node('section','panel result'),node('span','overline','ИТОГ ТРЁХ ЭПОХ'),node('h3','',g.result.winners.length>1?'Победа разделена: '+names:'Победитель: '+names));
 const list=node('div','score-rows');for(const row of g.result.rows){
  const who=add(node('article','score-row '+(g.result.winners.includes(row.id)?'win':'')),
   add(node('div','row spread'),node('strong','',nickname(row.id)),node('span','score-num',row.points.total+' очк.')),
   text('В казне '+row.coins+' мон.'));
  const stat=node('div','stats');for(const [k,l] of Object.entries(pointLabel))add(stat,node('span','chip',l+' '+row.points[k]));add(who,stat);add(list,who);
 }return add(box,list);
}
function feed(g){
 const box=add(node('section','panel'),node('h3','','Летопись'));
 if(!g.events.length)return add(box,text('Здесь появятся сыгранные ходы.'));
 for(const e of g.events.slice(-4).reverse()){
  const items=node('ul','reveal');
  for(const a of e.entries){
   const fees=a.pay?[a.pay.bank?'казна '+a.pay.bank:'',a.pay.left?'слева '+a.pay.left:'',a.pay.right?'справа '+a.pay.right:''].filter(Boolean).join(', '):'';
   const label=a.kind==='sell'?'продал карту за 3 мон.':a.kind==='wonder'?'возвёл этап '+a.stage:a.kind==='reclaim'?'вернул из сброса «'+catalog.cards[a.card].name+'»':'построил «'+catalog.cards[a.card].name+'»';
   add(items,node('li','',nickname(a.player)+': '+label+(fees?' ('+fees+')':'')));
  }
  add(box,node('span','overline','Эпоха '+roman[e.age]+' · ход '+e.turn),items);
 }return box;
}
function render(){
 q('#landing').hidden=!!state;room.hidden=!state;
 for(const b of form.querySelectorAll('button'))b.disabled=busy;
 if(!state){out.replaceChildren();return;}
 q('#room-code').textContent=state.code;
 q('#leave').hidden=!!state.game&&state.game.phase!=='finished';
 q('#leave').textContent=state.game?.phase==='finished'?'Новая партия':'Выйти';
 const g=state.game;
 if(!g){out.replaceChildren(renderLobby());return;}
 if(!catalog){out.replaceChildren(text('Загружаем карты…'));return;}
 const title={side:'Выбор стороны памятника',draft:'Решение совета',reclaim:'Возврат из сброса',seventh:'Седьмой ход',finished:'Партия окончена'}[g.phase];
 const turnLabel=g.phase==='finished'?'Три эпохи завершены':g.age?'Эпоха '+roman[g.age]+' · ход '+g.turn:'Подготовка';
 const direction=g.phase==='draft'?(g.turn===6?'Последний общий ход. Остаток уходит в сброс.':'Остаток руки → '+nickname(g.age===2?g.neighbors.right:g.neighbors.left)+(g.age===2?' справа':' слева')+'.'):'';
 const header=add(node('section','panel phase'),node('span','overline',turnLabel),node('h2','',title),direction&&text(direction));
 const own=g.boards.find(b=>b.id===g.you),w=catalog.wonders[g.wonder];
 const body=g.phase==='side'?sidePick(g):g.phase==='finished'?score(g):picking(g,g.phase==='reclaim');
 const ownBoard=own.side?add(node('section','panel'),node('span','overline','Ваш памятник · '+res[w.origin]),node('h3','',w.name),stages(w,own.side,own.stages.length)):null;
 const main=add(node('div','stack'),body,g.phase!=='side'&&ownBoard, g.phase!=='side'&&feed(g));
 const grid=add(node('div','game-grid'),main,cityOverview(g));
 out.replaceChildren(add(node('div','game-layout'),header,grid));
}
async function refresh(){
 if(loading||busy||!session)return;
 loading=true;const original=session;
 try{
  const x=await request('/api/state');if(original!==session)return;
  if(q('#alert').textContent===errors.network)say();
  apply(x);
 }catch(e){if(original===session)onError(e);}finally{loading=false;}
}
let fetchingCatalog=false;
async function loadCatalog(){
 if(catalog||fetchingCatalog)return;
 fetchingCatalog=true;
 try{catalog=await request('/api/catalog',undefined,false);render();}
 catch{/* Sleeping free services can wake slowly. Retry without dropping a seat. */}
 finally{fetchingCatalog=false;}
}
loadCatalog();refresh();setInterval(()=>{loadCatalog();refresh();},1900);
