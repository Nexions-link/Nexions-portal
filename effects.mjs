import {sets} from './matrix.mjs';
import {raw,crafted} from './economy.mjs';
const effects={};
const set=(id,data)=>(effects[id]={...data});
function production(id,...produce){set(id,{produce});}
for(const [id,res] of Object.entries({
 woodlot:'wood','slate-cut':'stone','clay-bed':'clay','red-ore':'ore',
 'clear-lens':'glass','reed-mill':'papyrus','dye-loft':'cloth',
 'glass-hall':'glass','paper-yard':'papyrus','weave-house':'cloth'
}))production(id,res);
for(const [id,kind] of Object.entries({'plank-mill':'wood','stone-mill':'stone','brick-kiln':'clay','ore-furnace':'ore'}))production(id,kind,kind);
for(const [id,pair] of Object.entries({
 'tree-terrace':['wood','clay'],cutaway:['stone','clay'],'clay-deep':['ore','clay'],
 'timber-wharf':['wood','stone'],'wood-hollow':['wood','ore'],'mine-road':['stone','ore'],
 'cargo-yard':raw,'trade-hall':crafted
}))production(id,[...pair]);
for(const id of ['spring','washhouse','obelisk','amphitheater'])set(id,{vp:3});
for(const [id,vp] of Object.entries({memorial:4,waterway:5,'civic-shrine':4,tribunal:4,'celestial-hall':7,park:5,assembly:6,residence:8,council:6}))set(id,{vp});
for(const age of [1,2,3])for(const [id,,category] of sets[age])if(category==='military')set(id,{shields:age});
for(const [id,type] of Object.entries({
 'herbal-room':'compass','model-shop':'gear','map-room':'tablet',clinic:'compass',lab:'gear',archive:'tablet',lectern:'tablet',
 'physic-college':'compass','atlas-house':'compass',observatory:'gear',study:'gear',university:'tablet','lenses-guild':'wild'
}))set(id,{science:type});
const cardCount=(scope,categories,multiplier)=>({scope,categories,multiplier,counter:'cards'});
const stepCount=(scope,multiplier)=>({scope,multiplier,counter:'stages'});
set('inn',{coinsNow:5});
for(const [id,side,kind] of [['west-cart','left','raw'],['east-cart','right','raw'],['cloth-bazaar','both','crafted']])set(id,{discounts:[{side,kind}]});
set('grape-valley',{coinEffects:[cardCount('all',['basic'],1)]});
set('market-arcade',{coinEffects:[cardCount('all',['crafted'],2)]});
for(const [id,category,coins,vp] of [
 ['beacon','trade',1,1],['amber-port','basic',1,1],['artisans-market','crafted',2,2],['cavalry-fair','military',3,1]
])set(id,{coinEffects:[cardCount('self',[category],coins)],vpEffects:[cardCount('self',[category],vp)]});
set('arena',{coinEffects:[stepCount('self',3)],vpEffects:[stepCount('self',1)]});
for(const [id,category,vp] of [
 ['crew-guild','basic',1],['finework-guild','crafted',2],['arbiters-guild','civic',1],['exchange-guild','trade',1],['scouts-guild','military',1],['seekers-guild','science',1]
])set(id,{vpEffects:[cardCount('neighbors',[category],vp)]});
set('builders-guild',{vpEffects:[stepCount('all',1)]});
set('silk-guild',{allStagesBonus:7});
set('sea-guild',{vpEffects:[cardCount('self',['basic','crafted','guild'],1)]});
export const cardEffects=Object.freeze(effects);
