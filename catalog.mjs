import {sets,chains} from './matrix.mjs';
import {cardCosts} from './card-costs.mjs';
import {cardEffects} from './effects.mjs';
// The grey buildings repeat unchanged in I and II and share their limit.
const identity={'glass-hall':'clear-lens','paper-yard':'reed-mill','weave-house':'dye-loft'};
export const catalog=Object.freeze(Object.fromEntries(
 [1,2,3,'guild'].flatMap(group=>sets[group].map(([id,name,category,counts])=>{
  if(!Object.hasOwn(cardEffects,id)||!Object.hasOwn(cardCosts,id))throw Error('Unknown card '+id);
  return [id,Object.freeze({id,name,identity:identity[id]??id,category,age:group==='guild'?3:group,counts,chainTo:chains[id]??[],cost:cardCosts[id],...cardEffects[id]})];
 }))
));
