import {cost} from './card-costs.mjs';
import {raw,crafted} from './economy.mjs';
const stages=(...rows)=>Object.freeze(rows.map(([c,vp=0,more={}])=>Object.freeze({cost:cost(c),vp,...more})));
const records=[
 ['dunes','Ступени Янтарных дюн','stone',
  stages(['ww',3],['ccf',5],['ssss',7]),
  stages(['ww',3],['sss',5],['ccc',5],['ssssp',7])],
 ['terraces','Зелёные террасы','wood',
  stages(['cc',3],['oof',0,{science:'wild'}],['wwww',7]),
  stages(['ss',0,{power:'seventh'}],['cccg',0,{science:'wild'}])],
 ['colonnade','Солнечная колоннада','clay',
  stages(['ss',3],['ww',0,{power:'first-color'}],['ccc',7]),
  stages(['oo',2,{power:'first-turn'}],['ccc',3,{power:'sixth-turn'}],['gpf',5])],
 ['strait','Страж пролива','ore',
  stages(['ww',3],['ccc',0,{shields:2}],['oooo',7]),
  stages(['sss',3,{shields:1,coinsNow:3}],['oooo',4,{shields:1,coinsNow:4}])],
 ['sanctuary','Святилище рассвета','papyrus',
  stages(['cc',3],['ww',0,{coinsNow:9}],['oog',7]),
  stages(['ss',2,{coinsNow:4}],['ww',3,{coinsNow:4}],['oof',5,{coinsNow:4}])],
 ['coast','Башня Приливного мыса','glass',
  stages(['ss',3],['oo',0,{produce:[raw]}],['pf',7]),
  stages(['cc',0,{produce:[raw]}],['ooo',0,{produce:[crafted]}],['wwww',7])],
 ['archive','Хранилище багряных скал','cloth',
  stages(['oo',3],['gp',0,{power:'reclaim'}],['sss',7]),
  stages(['cc',2,{power:'reclaim'}],['gp',1,{power:'reclaim'}],['www',0,{power:'reclaim'}])]
];
export const wonders=Object.freeze(Object.fromEntries(records.map(([id,name,origin,day,night])=>[
 id,Object.freeze({id,name,origin,day,night})
])));
