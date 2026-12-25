// Residents follow the clock, including during St Petersburg's white nights.
export const views={
 morning:{hour:9,daylight:.72,twilight:.32},
 day:{hour:14,daylight:1,twilight:0},
 evening:{hour:20.5,daylight:.14,twilight:.67},
 night:{hour:23.5,daylight:0,twilight:0}
};
for(const v of Object.values(views)){
 v.season='summer';
 v.autoLights=v.hour>=18;
}

views.snow={season:'winter',hour:13,daylight:.82,twilight:.12,autoLights:false};
views.holiday={season:'winter',hour:22,daylight:0,twilight:0,autoLights:true};

export function atHome(id,bay,floor,type,balcony){
 const seed=(id*197+bay*73+floor*113+2)%331;
 // Leave some rooms empty and keep the staircase, arch and balconies clear.
 if(balcony||(!floor&&seed%5===4)||(floor&&seed%5!==0))return;
 const activity=floor?'tea':type===0?'tv':type===1?'meal':seed%3===2?'book':'paper';
 return {seed,activity};
}

export function awake({activity,seed},hour){
 switch(activity){
  case 'run':case 'swing':case 'dig':return hour>=8&&hour<19;
  case 'friends':return hour>=19||hour<6;
  case 'ladies':return hour>=9||hour<.5;
  case 'neighbours':return hour>=17&&hour<23;
 }
 const late=seed%4===0;
 if(hour>=1&&hour<6)return late&&activity!=='meal';
 if(hour>=23||hour<1)return late||seed%3===0;
 if(hour<7)return seed%2===0;
 return true;
}

// A loop between the swings, slide and roundabout. Distance along the path
// controls the stride as well as position, so the children keep pace in turns.
const radius=1.38,straight=5.04,arc=Math.PI*radius;
export const lap=2*(straight+arc);
export function playgroundPath(distance){
 const d=distance%lap,side=d<lap/2?1:-1,k=d%(lap/2);
 const angle=Math.max(0,k-straight)/radius;
 return {x:-.53+side*radius*Math.cos(angle),
  z:2.1+side*(Math.min(k,straight)-straight*.5+radius*Math.sin(angle)),
  yaw:(side===1?0:Math.PI)-angle};
}

// Short exchanges overheard only when the player is looking at a nearby bench.
const dialogue={
 ladies:[
  'Нин, видала? Нашёлся наш путешественник!',
  'Рыжий-то? А я ещё утром ему блюдце выставила.',
  'Сидел в окошке видеопроката. Прямо на кассетах.',
  'Так вот кто у них за перемотку отвечает!',
  'Завтра на рынок за яблоками собираюсь. Составишь компанию?',
  'Давай после девяти. Я сначала внука к себе заберу.',
  'Эти двое опять на стене сердечко нарисовали.',
  'Ой, да пусть. Мы с Колькой на той же стене писали.'
 ],
 friends:[
  'Слышь, у тебя ключ на тринадцать найдётся?',
  'В багажнике. Только верни, у меня он последний.',
  'Кстати, а чья это красная «шестёрка»?',
  'Из третьей парадной. Вчера весь двор её заводил.',
  'Ты вчера матч досмотрел?',
  'Ещё бы! У нас, когда забили, аж люстра качнулась.',
  'А у меня на самом интересном месте антенна съехала.',
  'Заходи в субботу. У меня теперь цветной.'
 ],
 neighbours:[
  'На Садовой новые кассеты привезли.',
  'Пойдём глянем? Через арку две минуты.',
  'Я бы комедию взяла. И попкорн.',
  'А ты прошлую кассету перемотала?',
  'В субботу у школы ярмарка. Пойдём?',
  'Давай. Встретимся здесь же, у качелей.'
 ]
};
const winterTalk={
 ladies:[
  'Нин, глянь, на ёлке часы. Опять без пяти двенадцать!',
  'А у меня такие же дома, ещё мамины. В вате храню.',
  'Помнишь, мы из фольги орехи делали?',
  'Ещё как! Мой Вовка их все до праздника развернул.',
  ...dialogue.ladies
 ],
 friends:[
  'Видал ракету на ёлке? У меня в детстве такая была.',
  'А мы с отцом гирлянду паяли. Одна сгорит — ищи потом!',
  'С Петровичем вчера до темноты звезду ставили.',
  'Зато теперь с Садовой через арку огни видно.',
  ...dialogue.friends
 ],
 neighbours:[
  'Давай у ёлки сфотографируемся, пока снег идёт.',
  'Погоди, на плёнке два кадра осталось. Позову наших!',
  ...dialogue.neighbours
 ]
};
export function conversation(){
 let bench,start;
 return (nearby,t)=>{
  if(nearby!==bench){bench=nearby;start=t}
  if(!bench)return '';
  const lines=(bench.winter?winterTalk:dialogue)[bench.activity],elapsed=t-start;
  // Wait for this pair's next gesture before changing the speaker.
  const beat=(t+bench.offset)/5.5;
  const first=Math.floor((start+bench.offset)/5.5);
  const index=Math.floor(beat)-first;
  const opening=bench.winter?0:2*(Math.floor(start/11)%(lines.length/2));
  if(elapsed<.24||beat%1>.91)return '';
  return '— '+lines[(opening+index)%lines.length];
 };
}
