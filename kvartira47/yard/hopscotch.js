import {courtView,cells,rows} from './court.js';
import {newRound,jump} from './hops.js';

// A transparent SVG sits exactly on top of the original chalk. Keeping the
// street still while the shoes move avoids a WebGL redraw on every jump.
const fieldArt=`
 <defs>
  <g id="plimsoll" stroke-linejoin="round" stroke-width="1.7">
   <path fill="#f3e5c7" stroke="#432e22" d="M-15 17C-16 5-21-19-11-29Q0-38 11-29C21-19 16 5 15 17Q15 33 0 34Q-15 33-15 17Z"/>
   <path fill="#28607c" stroke="#193648" d="M-14-13Q0-18 14-13L12 21Q10 30 0 30T-12 21Z"/>
   <path stroke="#b65a3e" stroke-width="2.3" d="M-15-16Q0-21 15-16M-14 17L-13 22Q-10 33 0 32T13 22L14 17"/>
   <path fill="#112735" stroke="#a9c5be" d="M-10 16Q0 5 10 16C12 31-12 31-10 16Z"/>
   <path stroke="#fffce9" stroke-width="3" d="M-8-10L8-10M-8-5L8-1M-8 0L8-6M-8 5L8 9M-8 10L8 4"/>
   <path stroke="#fff" d="M-12-22Q-8-29 1-29"/>
  </g>
  <g id="bottleTop">
   <circle r="29" stroke="#6b301f" stroke-width="6" fill="#932319"/>
   <circle r="28" stroke="#ffd798" stroke-width="7" stroke-dasharray="4.3 4.5" fill="#dc4932"/>
   <circle r="22" stroke="#fff1bc" stroke-width="2"/>
   <path fill="#ffe89c" stroke="none" d="M0-17L4-5 17-5 7 3 10 14 0 7-10 14-7 3-17-5-4-5Z"/>
  </g>
  <g id="chalkStick" stroke="#25180a" stroke-opacity=".4">
   <rect x="-9" y="-35" width="18" height="70" rx="4" fill="currentColor"/>
   <path fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="4" d="M-4-30V27"/>
   <ellipse cy="31" rx="9" ry="5" fill="currentColor"/>
  </g>
 </defs>
 <g fill="none" stroke-linecap="round" class="hopDoodles">
  <g transform="translate(-66 128) rotate(-12)" stroke="#ffda79" stroke-width="5">
   <path d="M-4-43C55-48 54 40 7 44S-58-34 2-43M-35-21Q-26-43 7-44"/>
   <path d="M-16-9v5M14-10v5M-20 11Q-2 37 21 9"/>
   ${Array.from({length:11},(_,i)=>'<path d="M0-56L-3-'+(72+i%4*6)+'" transform="rotate('+i*32.72+')"/>').join('')}
  </g>
  <path stroke="#ffa4a6" stroke-width="5" d="M278 412Q211 335 273 335L294 353C346 301 366 375 276 414L259 388"/>
  <path stroke="#adcfe9" stroke-width="4" d="M-59 517l11 30 35 2-29 19 5 35-26-23-32 19 12-36-24-20 35 4 13-27"/>
 </g>
 <g class="hopChalk">
  <use href="#chalkStick" transform="translate(296 643) rotate(35)" color="#f0be65"/>
  <use href="#chalkStick" transform="translate(321 669) rotate(53) scale(1 .72)" color="#e99488"/>
  <use href="#chalkStick" transform="translate(266 645) rotate(13) scale(.96 .55)" color="#9ad7d5"/>
 </g>
 ${cells.map(({x,y,number})=>`<g transform="translate(${x+2} ${y+2})" data-cell="${number}">
  <path d="M-48-47L48-48 49 48-47 49Z"/>
  <text y="16">${number}</text></g>`).join('')}
 <g id="hopCap"><use href="#bottleTop"/></g>
 <g id="hopFeet"><use href="#plimsoll"/><use href="#plimsoll"/></g>
 <g id="hopPop"><text></text></g>
`;
const heart='<svg viewBox="0 0 26 24" aria-hidden="true"><path d="M13 22C-11 5 6-4 13 6 22-4 36 6 13 22Z"/></svg>';
const id=s=>document.getElementById(s);
const point=n=>cells[n-1];
const put=(el,x,y,angle=0,k=1)=>el.setAttribute('transform',`translate(${x} ${y}) rotate(${angle}) scale(${k})`);
const lerp=(a,b,t)=>a+(b-a)*t;
const start={x:128,y:790,gap:20,angle:0};

export function playHopscotch({paint,view,fov,reduced,effect,best,save,onExit}){
 const root=id('hop'),board=id('hopBoard'),end=id('hopEnd'),toss=id('hopThrow'),one=id('hopOne'),two=id('hopTwo');
 const lives=id('hopLives'),way=id('hopWay'),hint=id('hopHint'),replay=id('hopReplay');
 root.hidden=false;
 board.innerHTML=fieldArt;
 lives.innerHTML=heart.repeat(3);
 const tiles=[...board.querySelectorAll('[data-cell]')],feet=id('hopFeet'),cap=id('hopCap'),pop=id('hopPop');
 let phase,round,pose,aim,cycle,raf,delay;
 function resize(){paint(courtView(board.getBoundingClientRect(),view.clientHeight,fov()))}
 function close(){
  if(phase==='closed')return;
  clearInterval(cycle);clearTimeout(delay);cancelAnimationFrame(raf);
  phase='closed';root.hidden=true;
  for(const el of [one,two,toss,replay,id('hopLeave'),id('hopExit'),board])el.onclick=null;
  board.replaceChildren();
  onExit();
 }
 function mode(next){
  phase=root.dataset.phase=next;
  end.hidden=next!=='end';
  toss.hidden=next!=='aim'&&next!=='toss';
  one.hidden=two.hidden=!toss.hidden||!end.hidden;
 }
 function stats(){
  const count=round?.lives??3;
  id('hopScore').textContent=round?.score??0;
  id('hopBest').textContent=best;
  lives.setAttribute('aria-label','Осталось попыток — '+count);
  [...lives.children].forEach((el,i)=>el.classList.toggle('spent',i>=count));
 }
 function light(numbers=[]){
  tiles.forEach((g,i)=>g.setAttribute('class',numbers.includes(i+1)?(numbers.length===2?'pair':'single'):''));
 }
 function showFeet(p,lift=0){
  put(feet,p.x,p.y,p.angle,1+.24*lift);
  const [left,right]=feet.children;
  put(left,-p.gap,0,-6);
  put(right,p.gap,0,6,Math.min(1,p.gap/15));
 }
 function animate(ms,draw,done){
  const begin=performance.now();
  function frame(now){
   const t=Math.max(0,Math.min(1,(now-begin)/ms));
   draw(t);
   if(t<1)raf=requestAnimationFrame(frame);else done();
  }
  if(reduced){draw(1);delay=setTimeout(done,90)}
  else raf=requestAnimationFrame(frame);
 }
 function prepare(){
  mode('aim');round=null;pose=start;stats();showFeet(pose);
  cap.style.opacity=1;
  pop.style.display='none';
  way.textContent='Куда бросим?';
  hint.textContent='Жми на цифру от 2 до 9 или лови момент для броска.';
  aim=2+Math.floor(Math.random()*8);
  put(cap,215,781,-12);light([aim]);
  if(!reduced)cycle=setInterval(()=>{aim=aim===9?2:aim+1;light([aim])},570);
  toss.focus({preventScroll:true});
 }
 function ready(){
  mode('play');
  const step=round.steps[round.index];
  light(step.free);
  way.textContent=step.back?'Назад к старту ↓':'До десятки ↑';
  hint.textContent=round.cap&&rows[step.row].includes(round.cap)?'Клетку с биткой пропускай.':
   !round.index?'Одна клетка — на одной ноге. Две — на двух.':
   step.weight===2?'Перепрыгни через битку!':'Прыгай в ритм, чтобы набрать больше очков.';
 }
 function throwCap(n){
  if(phase!=='aim')return;
  clearInterval(cycle);mode('toss');light([n]);
  round=newRound(n);
  const to=point(n);
  animate(465,t=>{
   const high=Math.sin(t*Math.PI);
   put(cap,lerp(215,to.x,t)+46*high,lerp(781,to.y,t),360*t,1+high*.6);
  },()=>{effect('cap');ready()});
 }
 function finish(){
  const win=!!round.lives,record=win&&round.score>best;
  if(record){best=round.score;save(best)}
  mode('end');stats();
  if(win)effect('finish');
  id('hopResult').textContent=!win?'Заступ!':round.lives===3?'Чемпион двора!':'Круг пройден!';
  id('hopSummary').textContent=record?'Новый рекорд — '+best+' очков!':'Очки — '+round.score+' · Рекорд — '+best;
  replay.focus({preventScroll:true});
 }
 function popup(value,x,y){
  put(pop,x,y);pop.style.display='';
  const text=pop.firstElementChild;
  text.textContent=value;
  if(!reduced)text.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-42px)'}],
    {duration:660,fill:'forwards',easing:'ease-out'});
 }
 function hop(count){
  if(phase!=='play')return;
  const result=jump(round,count,performance.now());
  mode('jump');
  if(result.miss){
   stats();effect('slip');
   way.textContent='Ой, заступ!';
   hint.textContent=count===1?'Две клетки — прыгай на двух.':'Сейчас прыгай на одной.';
   if(!reduced)feet.animate([{translate:'0'},{translate:'-9px'},{translate:'7px'},{translate:'0'}],{duration:270});
   delay=setTimeout(result.over?finish:()=>mode('play'),result.over?510:410);
   return;
  }
  const {step,gain,over,pickup}=result;
  const target=point(step.free[0]);
  const dest={x:count===1?target.x:128,y:target.y,gap:count===1?0:51,angle:step.back||target.number===10?180:0};
  light();
  animate(step.weight===2?310:225,t=>{
   const pos={};
   for(const k of ['x','y','gap','angle'])pos[k]=lerp(pose[k],dest[k],t);
   const lift=Math.sin(t*Math.PI);
   showFeet(pos,lift);
   if(pickup)cap.style.opacity=1-t;
  },()=>{
   pose=dest;stats();effect('hop',step.row);
   if(pickup)effect('cap');
   popup('+'+gain,step.back?-34:290,dest.y+12);
   if(over){delay=setTimeout(finish,360);return}
   ready();
   if(pickup)way.textContent='Битка у тебя!';
   else if(round.combo>1&&target.number!==10)way.textContent=(step.back?'↓ ':'↑ ')+'Серия ×'+round.combo;
  });
 }
 function key(e){
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.code==='Escape'){e.preventDefault();if(!e.repeat)close();return}
  if(e.code==='Space'&&phase==='aim'&&document.activeElement!==id('hopExit')){
   e.preventDefault();if(!e.repeat)throwCap(aim);return;
  }
  if(e.repeat){if(e.code==='Enter'||e.code==='Space')e.preventDefault();return}
  if(['Digit1','Numpad1','KeyA'].includes(e.code))hop(1);
  if(['Digit2','Numpad2','KeyD'].includes(e.code))hop(2);
 }
 toss.onclick=()=>throwCap(aim);
 board.onclick=e=>{
  const n=Number(e.target.closest('[data-cell]')?.dataset.cell);
  if(n>=2&&n<=9)throwCap(n);
 };
 one.onclick=()=>hop(1);two.onclick=()=>hop(2);
 id('hopExit').onclick=id('hopLeave').onclick=close;
 replay.onclick=prepare;
 resize();prepare();
 return {key,resize,close};
}
