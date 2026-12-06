// Seven Capitals: economy and final points for an original online interface.
// Names, visuals, UI and documentation are original. Currency is in-game only.
export const resources=Object.freeze(['wood','clay','stone','ore','glass','cloth','papyrus']);
export const raw=Object.freeze(resources.slice(0,4)),crafted=Object.freeze(resources.slice(4));
export const categories=Object.freeze(['basic','crafted','civic','trade','military','science','guild']);
export const research=Object.freeze(['gear','tablet','compass']);
const total=(xs)=>xs.reduce((a,b)=>a+b,0);
const asCount=(n,fallback=0)=>Number.isInteger(n)&&n>=0?n:fallback;
const has=(kind,resource)=>(kind==='raw'?raw:crafted).includes(resource);
const sides=['left','right'];
const budget=e=>e.bank+e.left+e.right;
function normalize(source){return source.map(arr=>[...new Set(typeof arr==='string'?[arr]:arr)].filter(x=>resources.includes(x)).sort()).filter(x=>x.length);}
export function neighborhood(n,i){return {left:(i+1)%n,right:(i+n-1)%n};}
export function draftsPassed(n,source,age){const neighbors=neighborhood(n,source);return age===2?neighbors.right:neighbors.left;}
// One entry per production unit, with alternatives (or a single fixed resource).
// An exported unit can be bought by both neighbours in the same round, once per
// buyer, and the producing city retains its own copy for its own build.
export function productions(city,{exported=false}={}){
 const packs=[city.origin,...city.cards.flatMap(c=>exported&&!['basic','crafted'].includes(c.category)?[]:c.produce||[])];
 if(!exported)for(const step of city.stages||[])packs.push(...(step.produce||[]));
 return normalize(packs.filter(Boolean));
}
function price(city,side,resource){
 return (city.cards??[]).some(c=>(c.discounts??[]).some(x=>(x.side===side||x.side==='both')&&has(x.kind,resource)))?1:2;
}
export function paymentOptions({city,left,right,target,canFree=false}){
 if(canFree)return [{bank:0,left:0,right:0,supply:[],free:true}];
 if(!city||!left||!right||!target)return [];
 const cost=target.cost??{},bank=asCount(cost.coins);
 const requirements=(cost.resources??[]).slice();
 if(requirements.some(x=>!resources.includes(x))||asCount(city.coins)<bank)return [];
 if(!requirements.length)return [{bank,left:0,right:0,supply:[]}];
 const groups=[];
 for(const [side,c,exported] of [['own',city,false],['left',left,true],['right',right,true]]){
  const packed=new Map();for(const options of productions(c,{exported})){const k=options.join(',');packed.set(k,1+(packed.get(k)??0));}
  for(const [code,count] of packed){const opts=code.split(',');groups.push({side,opts,left:count});}
 }
 requirements.sort((a,b)=>groups.filter(g=>g.opts.includes(a)).length-groups.filter(g=>g.opts.includes(b)).length);
 const found=new Map(),route=[],visited=new Set();
 function find(i,spentLeft,spentRight){
  if(bank+spentLeft+spentRight>city.coins)return;
  const memo=i+':'+spentLeft+','+spentRight+':'+groups.map(g=>g.left).join(',');
  if(visited.has(memo))return;
  visited.add(memo);
  if(i===requirements.length){
   const code=spentLeft+','+spentRight;
   const plan={bank,left:spentLeft,right:spentRight,supply:route.map(x=>({...x}))};
   if(!found.has(code))found.set(code,plan);return;
  }
  const resource=requirements[i];
  for(const g of groups){
   if(!g.left||!g.opts.includes(resource))continue;
   g.left--;const fee=g.side==='own'?0:price(city,g.side,resource);
   route.push({side:g.side,resource});
   find(i+1,spentLeft+(g.side==='left'?fee:0),spentRight+(g.side==='right'?fee:0));
   route.pop();g.left++;
  }
 }
 find(0,0,0);
 return [...found.values()].sort((a,b)=>budget(a)-budget(b)||a.left-b.left||a.right-b.right);
}
export function simulateTreasury(cities,commitments){
 if(cities.length!==commitments.length)throw Error('missing commitment');
 const balances=cities.map(c=>asCount(c.coins));
 for(const [i,pay] of commitments.entries()){
  if(![pay.bank,pay.left,pay.right].every(x=>Number.isSafeInteger(x)&&x>=0)||budget(pay)>cities[i].coins)throw Error('beginning coin balance too small');
  const {left,right}=neighborhood(cities.length,i);
  balances[i]-=budget(pay);balances[left]+=pay.left;balances[right]+=pay.right;
 }
 return balances;
}
export function sciencePoints(symbols,wild=0){
 const counts=research.map(k=>symbols.filter(s=>s===k).length);
 const v=Math.max(0,Math.min(10,asCount(wild)));
 let best=0;
 for(let a=0;a<=v;a++)for(let b=0;b<=v-a;b++){
  const x=counts[0]+a,y=counts[1]+b,z=counts[2]+v-a-b;
  best=Math.max(best,x*x+y*y+z*z+7*Math.min(x,y,z));
 }
 return best;
}
const count=(c,category)=>c.cards.filter(z=>category.includes(z.category)).length;
const boardsScope=(city,left,right,scope)=>scope==='all'?[city,left,right]:scope==='neighbors'?[left,right]:[city];
export function scaledEffect(effect,city,left,right){
 const target=boardsScope(city,left,right,effect.scope);
 const qty=effect.counter==='stages'?total(target.map(x=>x.stages.length)):total(target.map(x=>count(x,effect.categories)));
 return qty*effect.multiplier;
}
export function finishConflicts(cities,age){
 if(![1,2,3].includes(age))throw new RangeError('wrong age');
 const strength=cities.map(c=>total(c.cards.map(z=>z.shields||0))+total(c.stages.map(z=>z.shields||0)));
 return cities.map((c,i)=>{
  const {left,right}=neighborhood(cities.length,i),tokens=[];
  for(const j of [left,right])if(strength[i]!==strength[j])tokens.push(strength[i]>strength[j]?age*2-1:-1);
  return {...c,military:[...(c.military||[]),...tokens]};
 });
}
export function pointsFor(city,left,right){
 const cards=city.cards,steps=city.stages;
 const purple=cards.filter(x=>x.category==='guild');
 const symbols=[...cards,...steps].flatMap(x=>x.science?[x.science]:[]);
 const wildcard=symbols.filter(x=>x==='wild').length;
 const basic={
  wonder:total(steps.map(z=>z.vp||0))+total(steps.map(z=>z.allStagesBonus&&steps.length===city.stageCount?z.allStagesBonus:0)),
  coins:Math.floor(city.coins/3),military:total(city.military||[]),
  civic:total(cards.filter(c=>c.category==='civic').map(c=>c.vp||0)),
  trade:total(cards.filter(c=>c.category==='trade').flatMap(c=>(c.vpEffects||[]).map(x=>scaledEffect(x,city,left,right)))),
  science:sciencePoints(symbols,wildcard),
  guild:total(purple.flatMap(c=>(c.vpEffects||[]).map(x=>scaledEffect(x,city,left,right))))+total(purple.map(c=>c.allStagesBonus&&steps.length===city.stageCount?c.allStagesBonus:0))
 };
 return {...basic,total:total(Object.values(basic))};
}
export function ranking(cities){
 const rows=cities.map((c,i)=>{
  const {left,right}=neighborhood(cities.length,i);
  return {id:c.id,coins:c.coins,points:pointsFor(c,cities[left],cities[right])};
 }).sort((a,b)=>b.points.total-a.points.total||b.coins-a.coins);
 return {rows,winners:rows.filter(x=>x.points.total===rows[0].points.total&&x.coins===rows[0].coins).map(x=>x.id)};
}
