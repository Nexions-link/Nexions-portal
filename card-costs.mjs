import {sets} from './matrix.mjs';
const types={w:'wood',s:'stone',c:'clay',o:'ore',g:'glass',f:'cloth',p:'papyrus'};
export function cost(code=''){
 const coins=Number(code.match(/^\d+/)?.[0]??0);
 const resources=[...code.replace(/^\d+/,'')].map(x=>{
  if(!Object.hasOwn(types,x))throw RangeError('На карте неизвестный ресурс.');
  return types[x];
 });
 return Object.freeze({coins,resources:Object.freeze(resources)});
}
// Resource requirements for the second physical edition, transcribed as facts.
const codes=[
 [
  '', '', '', '', '1','1','1','1','1','1','','','',
  '', 's', '', '', '', '', '', '', 'w','o','c','f','g','p'
 ],
 [
  '1','1','1','1','','','',
  'oow','sss','wcg','ccf','ww','cc','','',
  'woc','wwo','sss','oow','oog','ccp','ssf','wp'
 ],
 [
  'ccogpf','ccw','ssog','wsocgpf','wwso','sg','wof','ccp','so','sso',
  'ccwp','oooc','ssso','wwof','cccw',
  'ccpf','sssg','oogf','wpf','wwgp'
 ],
 [
  'oowsc','ssoo','wwwsf','gpf','sssccg','ccg','cccpf','oosf','wwoop','wwwgp'
 ]
];
export const cardCosts=Object.freeze(Object.fromEntries(
 [1,2,3,'guild'].flatMap((set,i)=>{
  if(codes[i].length!==sets[set].length)throw Error('Missing card costs');
  return sets[set].map(([id],j)=>[id,cost(codes[i][j])]);
 })
));
