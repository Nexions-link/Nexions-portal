import {randomInt} from 'node:crypto';
import {catalog} from './catalog.mjs';
import {wonders} from './wonders.mjs';
import {deal,randomize} from './matrix.mjs';
import {neighborhood,draftsPassed,paymentOptions,simulateTreasury,scaledEffect,ranking,finishConflicts} from './economy.mjs';
const zero=Object.freeze({bank:0,left:0,right:0,supply:[]});
const cardOf=card=>catalog[card.id];
const oneOf=(v,allowed)=>allowed.includes(v);
const can=(board,power)=>board.stages.some(x=>x.power===power);
const duplicate=(board,card)=>board.cards.some(x=>x.identity===catalog[card.id].identity);
const stepOf=board=>wonders[board.wonder][board.side][board.stages.length];
const legal=(condition,code)=>{if(!condition)throw Object.assign(Error(code),{code,status:409});};
function withNeighbors(boards,i){const {left,right}=neighborhood(boards.length,i);return {city:boards[i],left:boards[left],right:boards[right]};}
function hasFree(state,board,target){
 return board.cards.some(x=>x.chainTo.includes(target.id))||
  (can(board,'first-color')&&!board.cards.some(x=>x.category===target.category))||
  (can(board,'first-turn')&&state.turn===1)||(can(board,'sixth-turn')&&state.turn===6);
}
function options(state,i,turn=state.turn){
 const snapshot=withNeighbors(state.boards,i),board=snapshot.city;
 const stage=stepOf(board);
 const wonder=stage?paymentOptions({...snapshot,target:stage}):[];
 return state.hands[i].map(card=>{
  const target=cardOf(card);
  return {uid:card.uid,id:card.id,wonder,
   build:duplicate(board,target)?[]:paymentOptions({...snapshot,target,canFree:hasFree({...state,turn},board,target)})};
 });
}
const reclaimables=(s,i)=>s.discard.filter(c=>!duplicate(s.boards[i],c));
function advance(s,phase){s.phase=phase;s.window++;return s;}
function newAge(s,age,rng){
 s.age=age;s.turn=1;s.hands=deal(age,s.boards.length,rng);s.orders=s.boards.map(()=>null);
 return advance(s,'draft');
}
export function beginGame(members,{rng=randomInt}={}){
 legal(Array.isArray(members)&&members.length>=3&&members.length<=7,'bad_table');
 legal(new Set(members.map(m=>m.id)).size===members.length,'bad_table');
 const assigned=randomize(Object.keys(wonders),rng);
 const boards=members.map(({id,name},i)=>({
  id,name,wonder:assigned[i],origin:wonders[assigned[i]].origin,side:null,cards:[],stages:[],stageCount:0,coins:3,military:[]
 }));
 return {phase:'side',window:1,age:0,turn:0,boards,hands:[],orders:[],discard:[],recover:[],extra:null,events:[],conflicts:[],result:null};
}
function log(s,entries){
 s.events.push({age:s.age,turn:s.turn,entries});if(s.events.length>26)s.events.shift();
}
function payAndReveal(s,actions){
 // Costs and selection have already been validated against the same snapshot.
 const balances=simulateTreasury(s.boards,actions.map(a=>a?.pay??zero));
 const income=s.boards.map(()=>0),reveal=[],newEffects=[];
 for(const [i,a] of actions.entries()){
  const b=s.boards[i];b.coins=balances[i];if(!a)continue;
  const pos=s.hands[i].findIndex(x=>x.uid===a.uid);
  if(pos<0)throw Error('Committed card missing');
  const [picked]=s.hands[i].splice(pos,1);
  if(a.kind==='sell'){s.discard.push(picked);income[i]+=3;}
  else if(a.kind==='build'){b.cards.push(cardOf(picked));newEffects.push([i,cardOf(picked)]);}
  else{
   const stage=stepOf(b);
   b.stages.push({...stage,builtAge:s.age});
   newEffects.push([i,stage]);if(stage.power==='reclaim')s.recover.push(i);
  }
  reveal.push({player:b.id,kind:a.kind,pay:{bank:a.pay.bank,left:a.pay.left,right:a.pay.right},
   ...(a.kind==='build'?{card:picked.id}:a.kind==='wonder'?{stage:b.stages.length}:{})});
 }
 // Instant income reads all new cards/stages when the reveal is complete.
 for(const [i,x] of newEffects){
  const n=withNeighbors(s.boards,i);
  income[i]+=(x.coinsNow??0)+(x.coinEffects??[]).reduce((a,e)=>a+scaledEffect(e,n.city,n.left,n.right),0);
 }
 s.boards.forEach((b,i)=>{b.coins+=income[i];});
 if(reveal.length)log(s,reveal);
}
function completeAge(s,rng){
 s.boards=finishConflicts(s.boards,s.age);
 s.conflicts.push({age:s.age,tokens:s.boards.map(b=>({id:b.id,tokens:[...b.military]}))});
 if(s.age<3)return newAge(s,s.age+1,rng);
 s.result=ranking(s.boards);s.hands=s.boards.map(()=>[]);return advance(s,'finished');
}
function afterChoices(s,rng){
 while(s.recover.length){
  const i=s.recover[0];if(reclaimables(s,i).length)return advance(s,'reclaim');
  s.recover.shift(); // no permissible card: no payout or replacement action
 }
 if(s.turn===7)return completeAge(s,rng);
 if(s.turn===6){
  if(s.extra!==null){s.turn=7;return advance(s,'seventh');}
  return completeAge(s,rng);
 }
 const rotated=Array(s.boards.length);
 s.hands.forEach((h,i)=>{rotated[draftsPassed(s.boards.length,i,s.age)]=h;});
 s.hands=rotated;s.turn++;s.orders=s.boards.map(()=>null);
 return advance(s,'draft');
}
function settle(s,rng){
 payAndReveal(s,s.orders);
 s.orders=s.boards.map(()=>null);
 if(s.turn===6){
  s.extra=s.boards.findIndex(b=>can(b,'seventh'));if(s.extra===-1)s.extra=null;
  for(let i=0;i<s.boards.length;i++)if(i!==s.extra)s.discard.push(...s.hands[i].splice(0));
 }
 return afterChoices(s,rng);
}
function validateOrder(s,i,command){
 legal(oneOf(command.kind,['build','wonder','sell']),'bad_action');
 const c=options(s,i).find(x=>x.uid===command.uid);legal(c,'not_your_card');
 if(command.kind==='sell')return {kind:'sell',uid:c.uid,pay:zero};
 const list=c[command.kind];legal(list.length>0,command.kind==='wonder'?'wonder_unavailable':'build_unavailable');
 const index=command.plan??0;legal(Number.isInteger(index)&&index>=0&&index<list.length,'bad_payment');
 return {kind:command.kind,uid:c.uid,pay:list[index]};
}
export function move(state,id,command,{rng=randomInt}={}){
 legal(command&&typeof command==='object'&&!Array.isArray(command),'bad_action');
 const i=state.boards.findIndex(b=>b.id===id);legal(i>=0,'not_at_table');
 const s=structuredClone(state),b=s.boards[i];
 if(s.phase==='side'){
  legal(command.kind==='side'&&oneOf(command.side,['day','night'])&&!b.side,'bad_side');
  b.side=command.side;b.stageCount=wonders[b.wonder][b.side].length;
  return s.boards.every(x=>x.side)?newAge(s,1,rng):s;
 }
 if(s.phase==='draft'){
  legal(!s.orders[i],'already_committed');
  s.orders[i]=validateOrder(s,i,command);
  return s.orders.every(Boolean)?settle(s,rng):s;
 }
 if(s.phase==='reclaim'){
  legal(i===s.recover[0]&&command.kind==='reclaim','not_your_choice');
  const valid=reclaimables(s,i);const selected=valid.find(x=>x.uid===command.uid);
  legal(selected,'not_reclaimable');
  s.discard.splice(s.discard.findIndex(x=>x.uid===selected.uid),1);
  const x=cardOf(selected);b.cards.push(x);
  const n=withNeighbors(s.boards,i);
  b.coins+=(x.coinsNow??0)+(x.coinEffects??[]).reduce((a,e)=>a+scaledEffect(e,n.city,n.left,n.right),0);
  log(s,[{player:b.id,kind:'reclaim',card:x.id}]);s.recover.shift();
  return afterChoices(s,rng);
 }
 if(s.phase==='seventh'){
  legal(i===s.extra,'not_your_choice');
  const actions=s.boards.map(()=>null);actions[i]=validateOrder(s,i,command);
  payAndReveal(s,actions);s.extra=null;return afterChoices(s,rng);
 }
 legal(false,'match_finished');
}
export function view(s,id){
 const i=s.boards.findIndex(b=>b.id===id);legal(i>=0,'not_at_table');
 const own=s.boards[i];
 return {
  phase:s.phase,window:s.window,age:s.age,turn:s.turn,you:id,
  boards:s.boards.map((p,j)=>({id:p.id,name:p.name,wonder:s.phase==='side'&&i!==j?null:p.wonder,
   side:s.phase==='side'&&i!==j?null:p.side,sideChosen:!!p.side,coins:p.coins,
   build:p.cards.map(c=>c.id),stages:p.stages.map(x=>({builtAge:x.builtAge})),
   military:p.military,committed:!!s.orders[j],handCount:s.hands[j]?.length??0})),
  wonder:own.wonder,
  neighbors:Object.fromEntries(Object.entries(neighborhood(s.boards.length,i)).map(([side,j])=>[side,s.boards[j].id])),
  choices:(s.phase==='draft'&&!s.orders[i])||(s.phase==='seventh'&&i===s.extra)?options(s,i):[],
  committed:s.phase==='draft'&&s.orders[i]?{kind:s.orders[i].kind,uid:s.orders[i].uid}:null,
  reclaim:s.phase==='reclaim'&&s.recover[0]===i?reclaimables(s,i).map(c=>({id:c.id,uid:c.uid})):[],
  pending:s.phase==='reclaim'?s.boards[s.recover[0]]?.id:s.phase==='seventh'?s.boards[s.extra]?.id:null,
  discardCount:s.discard.length,events:s.events,conflicts:s.conflicts,result:s.result
 };
}
export const publicCatalog={cards:catalog,wonders};
