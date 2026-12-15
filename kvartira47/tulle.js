export const windows=Object.freeze({
 1:{id:'tulleLiving',center:4.62,width:1.82},
 3:{id:'tulleKitchen',center:1.36,width:1.42},
 5:{id:'tulleBedroom',center:7.68,width:1.67},
});
export const tulleIds=Object.values(windows).map(w=>w.id);
export const tulleKey=id=>id+'Slide';
export const TULLE_INNER=.046;
export const TULLE_OUTER=.441;
export const TULLE_OPEN_EDGE=.337;

export function advanceTulle(state,dt,reduceMotion=false){
 let moved=false;
 for(const id of tulleIds){
  const key=tulleKey(id),from=state[key]||0,to=state[id]?1:0;
  if(from===to)continue;
  const step=Math.max(0,dt)*1.95;
  const next=reduceMotion?to:from<to?Math.min(to,from+step):Math.max(to,from-step);
  if(next!==from){state[key]=next;moved=true;}
 }
 return moved;
}
