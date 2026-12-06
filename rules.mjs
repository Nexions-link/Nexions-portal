// Deep Drift: independent implementation of the physical base-game mechanics.
// This module is authoritative; never send it (or the full internal state) as a snapshot.
import {randomInt} from 'node:crypto';
const DIR=[[0,-1],[1,0],[0,1],[-1,0]], opposite=d=>(d+2)%4, key=(x,y)=>x+','+y;
const routes=[
 ['junction',[0,1,2,3],5],['flat-junction',[1,2,3],5],['upright-junction',[0,1,2],5],
 ['rail',[1,3],3],['shaft',[0,2],4],['bend-a',[2,3],5],['bend-b',[1,2],4]
];
const tools=['cutting','power','carrier'];
const actions=[
 ...tools.flatMap(t=>[[`fault-${t}`,'break',[t],3],[`service-${t}`,'repair',[t],2]]),
 ...tools.map((t,i)=>[`dual-${t}`,'repair',tools.filter((_,k)=>k!==i),1]),
 ['scanner','scan',[],6],['collapse','collapse',[],3]
];
export const CATALOG=Object.freeze(Object.fromEntries([
 ...routes.map(([id,ports,count])=>[id,{id,kind:'tunnel',ports,count,dead:false}]),
 ...routes.map(([id,ports])=>['sealed-'+id,{id:'sealed-'+id,kind:'tunnel',ports,count:1,dead:true}]),
 ...[['sealed-up',0],['sealed-west',3]].map(([id,d])=>[id,{id,kind:'tunnel',ports:[d],count:1,dead:true}]),
 ...actions.map(([id,kind,tools,count])=>[id,{id,kind,tools,count}])
].map(([id,c])=>[id,Object.freeze({...c,...(c.ports?{ports:Object.freeze(c.ports)}:{}),...(c.tools?{tools:Object.freeze(c.tools)}:{})})])));
const goldPool=()=>[...Array(16).fill(1),...Array(8).fill(2),...Array(4).fill(3)];
const combinations={3:[3,1],4:[4,1],5:[4,2],6:[5,2],7:[5,3],8:[6,3],9:[7,3],10:[7,4]};
const handCount=n=>n<=5?6:n<=7?5:4;
export const START=Object.freeze([0,0]);
export const GOALS=Object.freeze([-2,0,2].map(y=>Object.freeze([8,y])));
const goalContents={prize:[0,1,2,3],'rock-a':[2,3],'rock-b':[1,2]};
const positions=()=>Object.fromEntries([[key(...START),{type:'start',x:0,y:0,ports:[0,1,2,3],dead:false}],...GOALS.map(([x,y],i)=>[key(x,y),{type:'goal',x,y,i}])]);
export function shuffle(input,rng=randomInt){
 const xs=[...input];for(let i=xs.length-1;i>0;i--){const j=rng(i+1);if(!Number.isInteger(j)||j<0||j>i)throw new RangeError('shuffle rng');[xs[i],xs[j]]=[xs[j],xs[i]];}return xs;
}
function fail(code){throw Object.assign(new Error(code),{code});}
function mod(x,n){return (x%n+n)%n;}
function event(g,type,data={}){g.events.push({number:++g.sequence,type,...data});if(g.events.length>80)g.events.shift();}
function deck(){return Object.values(CATALOG).flatMap(c=>Array.from({length:c.count},(_,i)=>({uid:c.id+':'+i,ref:c.id})));}
const getSpec=c=>CATALOG[c.ref];
const facePorts=(c,rotation=0)=>c.map(x=>(x+rotation)%4).sort();
const validPoint=x=>Number.isSafeInteger(x)&&Math.abs(x)<=80;
export function beginGame(seats,{first=0,rng=randomInt}={}){
 if(!Array.isArray(seats)||!combinations[seats.length]||seats.some(x=>typeof x.id!=='string'||typeof x.name!=='string')||new Set(seats.map(x=>x.id)).size!==seats.length||!Number.isInteger(first)||first<0||first>=seats.length)fail('bad_seats');
 const g={seats:seats.map(({id,name})=>({id,name,loot:[]})),round:0,events:[],sequence:0,gold:shuffle(goldPool(),rng),phase:'turn',winners:[]};
 nextRound(g,first,rng);return g;
}
function nextRound(g,first,rng){
 const [workers,breakers]=combinations[g.seats.length];
 const roles=shuffle([...Array(workers).fill('driller'),...Array(breakers).fill('saboteur')],rng);
 g.goals=shuffle(['prize','rock-a','rock-b'],rng);g.board=positions();g.deck=shuffle(deck(),rng);g.discard=[];g.round++;
 g.seats.forEach((s,i)=>{s.role=roles[i];s.hand=g.deck.splice(0,handCount(g.seats.length));s.blocked=[];s.scans={};});
 g.phase='turn';g.turn=first;g.reward=null;g.last=null;g.outcome=null;
 event(g,'round',{round:g.round,player:g.seats[first].id});
}
function walked(board){
 const reached=new Set(),open=[];
 const add=(c,d)=>{const a=key(c.x,c.y)+':'+d;if(!reached.has(a)){reached.add(a);open.push([c,d]);}};
 const s=board[key(...START)];
 s.ports.forEach(d=>add(s,d));
 for(let k=0;k<open.length;k++){
  const [tile,d]=open[k];
  if(!tile.dead)for(const d2 of tile.ports)add(tile,d2);
  const [dx,dy]=DIR[d],other=board[key(tile.x+dx,tile.y+dy)];
  if(other?.ports?.includes(opposite(d)))add(other,opposite(d));
 }
 return reached;
}
function joins(board,x,y,ports,allowGoal=false,known=walked(board)){
 let connected=false;
 for(let d=0;d<4;d++){
  const [dx,dy]=DIR[d],other=board[key(x+dx,y+dy)];
  if(!other?.ports)continue;
  const there=other.ports.includes(opposite(d)),here=ports.includes(d);
  if(there!==here&&!allowGoal)return false;
  if(there&&here&&known.has(key(other.x,other.y)+':'+opposite(d)))connected=true;
 }
 return connected;
}
function checkPath(g,ref,x,y,rot,known){
 const card=CATALOG[ref];
 return !!(card?.kind==='tunnel'&&validPoint(x)&&validPoint(y)&&(rot===0||rot===2)
  &&!g.board[key(x,y)]&&joins(g.board,x,y,facePorts(card.ports,rot),false,known));
}
function reveal(g){
 let again=true;const revealed=[];
 while(again){
  again=false;
  for(const [x,y] of GOALS){
   const tile=g.board[key(x,y)];if(tile.ports)continue;
   const content=g.goals[tile.i],shape=goalContents[content];
   const options=[0,2].map(rotation=>({rotation,ports:facePorts(shape,rotation)}));
   // At least one approach must be connected to the shaft, regardless of concealed face.
   if(!joins(g.board,x,y,[0,1,2,3],true))continue;
   const best=options.find(o=>joins(g.board,x,y,o.ports))??options.find(o=>joins(g.board,x,y,o.ports,true))??options[0];
   Object.assign(tile,{content,...best,dead:false});revealed.push(content);
   event(g,'reveal',{goal:tile.i,content});
   again=true;
  }
 }
 return revealed.includes('prize');
}
function draft(g,cardCount){if(g.gold.length<cardCount)fail('reward_bank');return g.gold.splice(0,cardCount);}
// Exact payment from the physical bank. Prefer the shortest exact payment so
// the bank keeps its small change; the total remains private until the end.
export function takeFixed(pool,value){
 const sorted=pool.map((v,i)=>({v,i})).sort((a,b)=>b.v-a.v||a.i-b.i);
 function select(sum,start=0){
  if(sum===0)return [];
  let best=null,prior;
  for(let k=start;k<sorted.length;k++){
   const {v,i}=sorted[k];if(v>sum||v===prior)continue;prior=v;
   const other=select(sum-v,k+1);
   if(other&&(!best||other.length+1<best.length))best=[i,...other];
  }
  return best;
 }
 const list=select(value);
 if(!list)fail('reward_bank');
 return list.sort((a,b)=>b-a).map(i=>pool.splice(i,1)[0]);
}
function payFixed(g,s,value){s.loot.push(...takeFixed(g.gold,value).map(value=>({value})));}

function finishRound(g,win,last){
 g.last=last;
 const breakers=g.seats.filter(s=>s.role==='saboteur');
 g.outcome=win?'drillers':breakers.length?'saboteurs':'no-award';
 event(g,'roundEnd',{outcome:g.outcome,round:g.round});
 if(win){
  const order=Array.from({length:g.seats.length},(_,i)=>mod(last-i,g.seats.length)).filter(i=>g.seats[i].role==='driller');
  g.reward={order,offered:draft(g,order.length)};g.phase='reward';g.turn=order[0];
 }else{
  const value=breakers.length===1?4:breakers.length===4?2:3;
  breakers.forEach(s=>payFixed(g,s,value));settle(g);
 }
}
function settle(g){
 if(g.round<3){g.phase='intermission';g.turn=-1;return;}
 const scores=g.seats.map(s=>s.loot.reduce((acc,c)=>acc+c.value,0)),max=Math.max(...scores);
 g.winners=g.seats.filter((_,i)=>scores[i]===max).map(s=>s.id);
 g.phase='finished';g.turn=-1;
}
export function move(previous,actor,command,{rng=randomInt}={}){
 if(!command||typeof command!=='object'||Array.isArray(command))fail('bad_command');
 const g=structuredClone(previous),i=g.seats.findIndex(s=>s.id===actor);
 if(i<0)fail('not_seated');
 if(command.type==='next'){
  if(g.phase!=='intermission')fail('round_not_over');
  nextRound(g,(g.last+1)%g.seats.length,rng);return g;
 }
 if(g.turn!==i)fail('not_your_turn');
 const me=g.seats[i];
 if(g.phase==='reward'){
  if(command.type!=='reward'||!Number.isInteger(command.index)||command.index<0||command.index>=g.reward.offered.length)fail('bad_reward');
  me.loot.push({value:g.reward.offered.splice(command.index,1)[0]});g.reward.order.shift();
  if(g.reward.order.length)g.turn=g.reward.order[0];
  else {g.reward=null;settle(g);}
  return g;
 }
 if(g.phase!=='turn')fail('game_over');
 const ci=me.hand.findIndex(c=>c.uid===command.card),item=me.hand[ci];if(!item)fail('not_your_card');
 const spec=getSpec(item),target=g.seats.find(p=>p.id===command.target);
 let roundWin=false;
 switch(command.type){
  case 'pass':g.discard.push(item);event(g,'pass',{player:actor});break;
  case 'tunnel':{
   if(me.blocked.length)fail('tools_broken');
   const {x,y,rotation}=command;
   if(!checkPath(g,item.ref,x,y,rotation))fail('invalid_tunnel');
   g.board[key(x,y)]={type:'tunnel',x,y,ref:item.ref,ports:facePorts(spec.ports,rotation),rotation,dead:spec.dead};
   event(g,'tunnel',{player:actor,x,y,ref:item.ref});roundWin=reveal(g);break;
  }
  case 'break':
   if(spec.kind!=='break'||!target||target===me||target.blocked.includes(spec.tools[0]))fail('invalid_break');
   target.blocked.push(spec.tools[0]);g.discard.push(item);event(g,'break',{player:actor,target:target.id,tool:spec.tools[0]});break;
  case 'repair':{
   const t=command.tool;if(spec.kind!=='repair'||!target||!spec.tools.includes(t)||!target.blocked.includes(t))fail('invalid_repair');
   target.blocked.splice(target.blocked.indexOf(t),1);g.discard.push(item);event(g,'repair',{player:actor,target:target.id,tool:t});break;
  }
  case 'scan':{
   const point=GOALS[command.goal];if(spec.kind!=='scan'||!Number.isInteger(command.goal)||!point||g.board[key(...point)].ports)fail('invalid_scan');
   me.scans[command.goal]=g.goals[command.goal];g.discard.push(item);event(g,'scan',{player:actor,goal:command.goal});break;
  }
  case 'collapse':{
   const at=key(command.x,command.y),tile=g.board[at];
   if(spec.kind!=='collapse'||!validPoint(command.x)||!validPoint(command.y)||tile?.type!=='tunnel')fail('invalid_collapse');
   delete g.board[at];g.discard.push(item,{ref:tile.ref});event(g,'collapse',{player:actor,x:command.x,y:command.y});break;
  }
  default:fail('unknown_move');
 }
 me.hand.splice(ci,1);
 if(roundWin){finishRound(g,true,i);return g;}
 if(g.deck.length)me.hand.push(g.deck.shift());
 if(g.seats.every(s=>!s.hand.length)){finishRound(g,false,i);return g;}
 for(let n=1;n<=g.seats.length;n++){const next=(i+n)%g.seats.length;if(g.seats[next].hand.length){g.turn=next;break;}}
 return g;
}
function legalTunnels(g,j,s){
 if(g.phase!=='turn'||g.turn!==j||s.blocked.length)return [];
 const candidates=new Map(),known=walked(g.board);
 for(const t of Object.values(g.board))if(t.ports)for(const d of t.ports){
  const [dx,dy]=DIR[d],x=t.x+dx,y=t.y+dy,k=key(x,y);if(!g.board[k])candidates.set(k,[x,y]);
 }
 return [...new Set(s.hand.filter(c=>getSpec(c).kind==='tunnel').map(c=>c.ref))].flatMap(ref=>[...candidates.values()].flatMap(([x,y])=>[0,2].filter(r=>checkPath(g,ref,x,y,r,known)).map(rotation=>({ref,x,y,rotation}))));
}
export function view(g,actor){
 const i=g.seats.findIndex(s=>s.id===actor);if(i<0)fail('not_seated');const s=g.seats[i];
 return {
  round:g.round,phase:g.phase,turn:g.seats[g.turn]?.id??null,
  seats:g.seats.map(p=>({id:p.id,name:p.name,handCount:p.hand.length,blocked:[...p.blocked],...(g.phase!=='turn'?{role:p.role}:{}),...(g.phase==='finished'?{score:p.loot.reduce((n,c)=>n+c.value,0)}:{})})),
  you:{id:s.id,role:s.role,hand:s.hand.map(c=>({...c})),scans:{...s.scans},loot:s.loot.map(c=>c.value)},
  board:Object.values(g.board).map(t=>({...t,...(t.ports?{ports:[...t.ports]}:{})})),
  cardsRemaining:g.deck.length,discardCount:g.discard.length,events:g.events.map(e=>({...e})),
  available:legalTunnels(g,i,s),reward:g.phase==='reward'&&g.turn===i?[...g.reward.offered]:null,
  outcome:g.outcome,winners:[...g.winners]
 };
}
