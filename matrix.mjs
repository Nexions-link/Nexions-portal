import {randomInt} from "node:crypto";
// Original identifiers and names are deliberately independent of the reference.
// Each threshold entry is one physical copy available from that player count.
const age1=[
 ['woodlot','Лесная делянка','basic',[3,4]],['slate-cut','Сланцевый разрез','basic',[3,5]],
 ['clay-bed','Глиняная отмель','basic',[3,5]],['red-ore','Ржавая жила','basic',[3,4]],
 ['tree-terrace','Верхняя вырубка','basic',[6]],['cutaway','Земляной уступ','basic',[4]],
 ['clay-deep','Красный откос','basic',[3]],['timber-wharf','Плотницкая пристань','basic',[3]],
 ['wood-hollow','Долина стволов','basic',[5]],['mine-road','Рудная тропа','basic',[6]],
 ['clear-lens','Линзовая','crafted',[3,6]],['reed-mill','Тростниковый цех','crafted',[3,6]],
 ['dye-loft','Красильня','crafted',[3,6]],
 ['spring','Ключевой источник','civic',[4,7]],['washhouse','Паровые купальни','civic',[3,7]],
 ['obelisk','Каменный знак','civic',[3,5]],['amphitheater','Круг рассказчиков','civic',[3,6]],
 ['inn','Двор караванов','trade',[4,5,7]],['cloth-bazaar','Шёлковые ряды','trade',[3,6]],
 ['west-cart','Западный обоз','trade',[3,7]],['east-cart','Восточный обоз','trade',[3,7]],
 ['palisade','Бревенчатая застава','military',[3,7]],['guard-yard','Двор часовых','military',[3,5]],
 ['ridge-tower','Бастион над ущельем','military',[3,4]],
 ['herbal-room','Сад лекарей','science',[3,5]],['model-shop','Модельная','science',[3,7]],
 ['map-room','Картографическая','science',[3,4]]
];
const age2=[
 ['plank-mill','Дощатый завод','basic',[3,4]],['stone-mill','Каменный каньон','basic',[3,4]],
 ['brick-kiln','Печи терракоты','basic',[3,4]],['ore-furnace','Плавильня','basic',[3,4]],
 ['glass-hall','Линзовая','crafted',[3,5]],['paper-yard','Тростниковый цех','crafted',[3,5]],
 ['weave-house','Красильня','crafted',[3,5]],
 ['memorial','Высокий монумент','civic',[3,7]],['waterway','Надземный водовод','civic',[3,7]],
 ['civic-shrine','Зал приношений','civic',[3,6]],['tribunal','Палата судей','civic',[3,5]],
 ['cargo-yard','Перекрёсток обозов','trade',[3,5,6]],['trade-hall','Хрустальная биржа','trade',[3,6,7]],
 ['grape-valley','Долина лозы','trade',[3,6]],['market-arcade','Ярмарочная галерея','trade',[4,7]],
 ['mounted-yard','Корпус всадников','military',[3,5]],['target-yard','Двор стрелков','military',[3,6]],
 ['ring-wall','Кольцо бастионов','military',[3,7]],['cadet-school','Полигон стражи','military',[4,6,7]],
 ['clinic','Палата травников','science',[3,4]],['lab','Мастерская сплавов','science',[3,5]],
 ['archive','Архив звёздных карт','science',[3,6]],['lectern','Притвор наставников','science',[3,7]]
];
const age3=[
 ['celestial-hall','Зал семи светил','civic',[3,6]],['park','Парковые террасы','civic',[3,4]],
 ['assembly','Площадь общего совета','civic',[3,6]],['residence','Резиденция над проливом','civic',[3,7]],
 ['council','Совет городов','civic',[3,5]],
 ['beacon','Маяк на рифе','trade',[3,6]],['amber-port','Янтарная гавань','trade',[3,4]],
 ['artisans-market','Биржа ремесленников','trade',[4,6]],['cavalry-fair','Рынок конных мастеров','trade',[5,7]],
 ['arena','Летняя арена','trade',[3,5]],
 ['frontier-post','Пограничная цитадель','military',[4,7]],['citadel','Крепость на плато','military',[3,7]],
 ['ring-race','Кольцевой ипподром','military',[4,6]],['foundry-armory','Большой арсенал','military',[3,5]],
 ['siege-workshop','Двор осадных машин','military',[3,5]],
 ['physic-college','Коллегия лекарей','science',[3,6]],['atlas-house','Палата меридианов','science',[3,7]],
 ['observatory','Башня наблюдений','science',[3,7]],['study','Зал опытов','science',[3,5]],
 ['university','Свободная академия','science',[3,4]]
];
const guild=[
 ['crew-guild','Союз землекопов'],['finework-guild','Союз стекольщиков'],
 ['arbiters-guild','Совет арбитров'],['exchange-guild','Торговый круг'],
 ['builders-guild','Братство зодчих'],['scouts-guild','Круг дозорных'],
 ['seekers-guild','Круг мыслителей'],['silk-guild','Союз декораторов'],
 ['lenses-guild','Круг исследователей'],['sea-guild','Союз мореходов']
].map(([id,name])=>[id,name,'guild',[]]);
export const sets=Object.freeze({
 1:Object.freeze(age1),2:Object.freeze(age2),3:Object.freeze(age3),guild:Object.freeze(guild)
});
export const chains=Object.freeze(Object.fromEntries([
 ['spring',['memorial']],['washhouse',['waterway']],['obelisk',['celestial-hall']],
 ['amphitheater',['park']],['cloth-bazaar',['cargo-yard']],['cargo-yard',['beacon']],
 ['east-cart',['trade-hall']],['west-cart',['trade-hall']],['trade-hall',['amber-port']],
 ['herbal-room',['clinic','mounted-yard']],['clinic',['physic-college','arena']],
 ['model-shop',['lab','target-yard']],['lab',['observatory','siege-workshop']],
 ['map-room',['archive','tribunal']],['archive',['university','council']],
 ['lectern',['atlas-house','study']],['ring-wall',['citadel']],['cadet-school',['ring-race']]
]));
export function copies(age,playerCount){
 if(![1,2,3].includes(age)||!Number.isInteger(playerCount)||playerCount<3||playerCount>7)throw RangeError('ages and player count');
 return sets[age].flatMap(([id,name,category,counts])=>counts.filter(x=>x<=playerCount).map((count,i)=>({id,name,category,uid:age+':'+id+':'+i,count})));
}

export function randomize(source,rng=randomInt){
 const xs=[...source];for(let i=xs.length-1;i>0;i--){
  const j=rng(i+1);if(!Number.isInteger(j)||j<0||j>i)throw RangeError('rng outside deck');[xs[i],xs[j]]=[xs[j],xs[i]];
 }return xs;
}
export function deal(age,playerCount,rng=randomInt){
 const deck=copies(age,playerCount);
 if(age===3){
  deck.push(...randomize(sets.guild,rng).slice(0,playerCount+2).map(([id,name,category])=>({id,name,category,uid:'3:'+id+':0'})));
 }
 const shuffled=randomize(deck,rng);
 if(shuffled.length!==playerCount*7)throw Error('Incorrect deck length');
 return Array.from({length:playerCount},(_,i)=>shuffled.slice(i*7,(i+1)*7));
}
