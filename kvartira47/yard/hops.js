import {rows} from './court.js';

// Count each row on the way out and back, even when jumping over a full row.
// This keeps the maximum score the same for all throws.
export const finish=2*rows.length-1;
export const rhythmMs=1200;
export function course(cap){
 const steps=[],target=rows.findIndex(row=>row.includes(cap));
 let weight=0;
 for(let i=0;i<finish;i++){
  const back=i>=rows.length,row=back?finish-i-1:i;
  const free=rows[row].filter(n=>n!==cap);
  weight++;
  if(!free.length)continue;
  steps.push({row,free,back,weight,pickup:back&&row<=target&&steps.at(-1)?.row>target});
  weight=0;
 }
 return steps;
}
export function newRound(cap){
 return {steps:course(cap),cap,index:0,lives:3,score:0,combo:0,last:null};
}
export function jump(round,feet,now){
 const step=round.steps[round.index];
 if(!step||!round.lives)return null;
 if(step.free.length!==feet){
  round.combo=0;
  round.last=null;
  round.lives--;
  return {miss:true,over:!round.lives};
 }
 const quick=round.last!==null&&now-round.last<=rhythmMs;
 round.combo=quick?round.combo+1:1;
 round.last=now;
 const gain=step.weight*(quick?15:10);
 round.score+=gain;
 round.index++;
 const pickup=!!round.cap&&step.pickup;
 if(pickup)round.cap=null;
 return {step,gain,pickup,over:round.index===round.steps.length};
}
