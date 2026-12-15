export const minZoom=1,maxZoom=3;
const bounded=n=>Math.min(maxZoom,Math.max(minZoom,n));
export function makePinch(read,change){
 const fingers=new Map();
 let suppress=false,pair=null;
 const distance=()=>{
  const a=fingers.get(pair[0]),b=fingers.get(pair[1]);
  return Math.hypot(a.x-b.x,a.y-b.y)
 };
 function rebase(){
  const [a,b]=fingers.keys();
  pair=[a,b,0,read()];pair[2]=distance();
 }
 return {
  down(id,x,y){
   fingers.set(id,{x,y});
   if(fingers.size>=2)suppress=true;
   if(fingers.size===2)rebase();
   return suppress
  },
  move(id,x,y){
   if(!fingers.has(id))return false;
   fingers.set(id,{x,y});
   if(pair&&pair.slice(0,2).includes(id)){
    const d=distance();
    if(pair[2]<12){if(d>=12){pair[2]=d;pair[3]=read()}}
    else {
     const next=pair[3]*d/pair[2];
     change(bounded(next));
     if(d>=12&&(next<minZoom||next>maxZoom)){
      pair[2]=d;pair[3]=read()
     }
    }
   }
   return suppress
  },
  end(id){
   if(!fingers.has(id))return false;
   const prevent=suppress;
   fingers.delete(id);
   if(pair?.slice(0,2).includes(id)){
    if(fingers.size>=2)rebase();else pair=null
   }
   if(!fingers.size)suppress=false;
   return prevent
  },
  clear(){fingers.clear();suppress=false;pair=null}
 }
}
