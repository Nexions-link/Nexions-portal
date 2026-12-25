// Painted plywood figures and the continuous fascia share a single cutout
// texture. The paths are in the local coordinates of each hand-painted panel.
import * as T from '../vendor/three.js';

const ink='#4c2130',cream='#fff2ca',white='#fffcf0',gold='#ffd054',
 red='#e42c27',wine='#9d162c',blue='#1963a1',ice='#a5e3eb',navy='#1a3254';
const tau=2*Math.PI;
function flake(g,x,y,r,color){
 g.save();g.translate(x,y);g.scale(r,r);
 g.strokeStyle=color;g.lineWidth=.066;
 for(let i=0;i<6;i++){
  g.rotate(tau/6);
  g.stroke(new Path2D('M0 0V-1M-.2 -.84L0 -.67 .2 -.84M-.26 -.62L0 -.4 .26 -.62M0 -.27L.24 -.14'));
 }
 g.restore();
}
function panel(g,id){
 function path(fill,d,w=1.5,edge=ink){
  const p=new Path2D(d);
  if(fill){g.fillStyle=fill;g.fill(p)}
  if(w){g.lineWidth=w;g.strokeStyle=edge;g.stroke(p)}
 }
 function oval(x,y,r,h,fill,edge=ink,w=1.4){
  g.beginPath();g.ellipse(x,y,r,h,0,0,tau);
  g.fillStyle=fill;g.fill();
  if(edge){g.strokeStyle=edge;g.lineWidth=w;g.stroke()}
 }
 const bead=(x,y,r,c)=>oval(x,y,r,r,c,null);
 const eye=(x,y,r=3.1)=>{
  oval(x,y,r,r*1.35,ink,null);
  bead(x-.23*r,y-.5*r,r*.37,white);
 };
 const line=(d,w=1.6,c=ink)=>path(null,d,w,c);
 const boot=(x,y,c)=>{
  g.save();g.translate(x,y);
  path(c,'M-9 -8H6L10 -3Q22 -2 20 7H-11Z');
  line('M-10 4H19',2.2,cream);g.restore();
 };
 g.lineJoin=g.lineCap='round';
 if(id===0){ // Дед Мороз, brocade coat, crystal staff
  line('M21 22L17 181',6,ink);line('M21 22L17 181',3.5,gold);
  path(ice,'M21 5L25 16 36 20 25 24 21 35 17 24 6 20 17 16Z',1.2,blue);
  bead(21,20,4,white);
  boot(54,177,red);boot(87,177,red);
  path(wine,'M52 119L41 171H96L88 124Z');
  path(red,'M56 59Q45 57 33 76L22 68 13 83Q31 114 47 95L30 165Q65 179 110 164L95 99 104 118 121 110Q111 56 85 57Z');
  path(wine,'M50 83L51 103 34 162 47 166 57 118Z',0);
  path(white,'M32 157Q68 169 108 156L111 168Q63 181 28 168Z');
  path(white,'M63 101H74L83 171H65Z');
  path(gold,'M46 96L95 94 96 101 46 105Z');
  oval(69,99,7,5,blue);bead(69,98,2,white);
  for(const [x,y] of [[48,146],[55,122],[90,115],[95,141],[106,88]])flake(g,x,y,7,cream);
  line('M36 156Q47 141 60 158M86 155Q94 143 104 155',2,gold);
  path(red,'M24 78Q8 79 9 63Q12 54 19 61L22 66Q30 61 27 72Z');
  path(white,'M12 82L26 69 33 78 19 91Z');
  path(red,'M104 116Q97 125 105 130L109 129Q116 135 120 121L116 110Z');
  path(white,'M99 111L118 104 122 115 104 122Z');
  path(white,'M46 30Q31 55 44 66L41 74 50 72 49 84 60 82 66 98Q79 94 86 76L93 81 93 69 100 70Q90 50 93 32Z');
  oval(69,44,19,16,'#ffb582');
  path(red,'M46 29Q45 7 68 8Q90 8 93 30Z');
  line('M54 21Q59 14 67 14',2,gold);flake(g,78,18,6,cream);
  path(white,'M44 28Q66 19 94 28L96 36Q68 29 43 37Z');
  eye(62,42,1.9);eye(77,42,1.9);
  bead(56,48,3.8,'#f97560');bead(83,48,3.6,'#f97560');oval(70,56,5,7,wine);
  path(white,'M69 51Q77 46 89 58Q76 63 69 55Q63 64 49 59Q60 47 69 51Z');
  oval(69.7,49,5.4,4,'#ed6845');line('M56 66Q56 74 64 76M81 63Q80 78 67 87',1.7,'#77afc8');
 }
 if(id===1){ // Белка с орехом
  const orange='#f7791c',fur='#ffa422';
  path(orange,'M47 164C-12 141 7 69 39 71C78 79 40 122 55 136L73 160Z');
  path(cream,'M41 145Q13 118 31 97Q42 88 46 99Q62 78 39 75Q7 76 8 117L17 108 12 130 21 126 25 144Z',1.2);
  line('M31 127Q26 102 41 102M38 138L38 116',2,gold);
  path(fur,'M48 174Q35 157 55 132L60 100Q84 80 93 117Q104 154 79 176Z');
  oval(77,142,14,26,cream);
  path(orange,'M91 96L73 108 92 131 104 121Z');
  oval(83,178,21,6,orange);
  path(orange,'M49 172Q32 163 50 141Q72 125 73 152Q73 164 62 173Q84 174 78 184H42Z');
  line('M54 147Q65 141 66 151M53 176L56 181M61 176L64 181',2,gold);
  path(orange,'M47 62L34 16 45 26 44 8Q59 15 64 38L84 39Q92 20 90 9L101 22 107 12 102 54Q116 62 110 84Q102 105 76 106Q45 105 39 84L32 80 41 74 32 69Z');
  path(cream,'M48 55L42 28 59 44M88 46L98 26 97 51Z',1.2);
  path(cream,'M48 78Q51 56 65 67L77 80Q98 58 112 77Q116 101 80 104Q58 105 48 78Z');
  oval(67,63,8,13,white);oval(95,61,7,12,white);eye(70,66,4.7);eye(97,64,4.5);
  path(ink,'M77 76Q86 71 94 76Q86 93 77 76Z');bead(82,76,1.4,white);
  line('M72 85Q84 99 98 84M59 49L52 47M93 45L99 41',2);
  oval(100,111,14,17,'#a64322');oval(101,108,10,12,'#dc8836',null);
  path(gold,'M84 105Q88 91 103 94L105 88 109 88 107 95Q117 97 118 109Z');
  path(orange,'M57 115Q62 123 82 119Q93 111 100 120Q105 126 97 132Q58 143 53 130');
  line('M88 128L97 124M93 131L99 128');
 }
 if(id===2){ // Заяц на коньках
  path(white,'M38 79C9 30 18 2 28 7Q41 6 55 53C65 8 98 1 98 17Q99 32 76 64Z');
  path('#ff9375','M39 59Q20 21 29 17Q38 16 46 55M62 54Q77 15 90 18Q95 23 72 56',0);
  path(red,'M54 100Q24 108 13 91L16 104 7 108Q20 120 47 112Z');
  line('M18 105L14 111M25 108L21 114',2,gold);
  path(white,'M50 132Q29 133 20 145L25 155 52 149 76 174 89 168 73 131Z');
  oval(39,131,12,11,white);
  g.save();g.translate(20,150);g.rotate(-1.3);boot(0,0,wine);
  line('M-10 12H20L23 8M-5 8V12M13 8V12',2.3,navy);g.restore();
  boot(83,171,wine);line('M72 184H104Q113 183 111 177M79 178V184M96 178V184',2.5,navy);
  path(blue,'M43 95L77 90 100 108 114 99 120 110Q103 136 80 114L83 139Q56 146 33 136Z');
  path(gold,'M35 128Q53 136 81 131L82 137Q52 143 34 134Z');
  path(red,'M110 101Q106 90 114 92Q125 92 121 107L118 110Z');
  path(blue,'M45 99L24 118 30 129 58 114');
  path(red,'M26 117Q12 117 15 130Q23 138 33 126Z');
  line('M27 116L33 126M104 105L111 117',4,gold);
  flake(g,67,118,10,white);
  path(red,'M40 89L82 90 77 103 43 100Z');
  oval(59,73,30,26,white);oval(80,82,18,12,white);
  oval(54,70,6,10,ice);oval(74,68,5.7,9,ice);eye(56,71,3.6);eye(76,69,3.6);
  bead(45,83,4.6,'#ff9b83');oval(81,76,6,4.2,ink);bead(79,75,1.5,white);
  line('M61 85Q70 93 81 81M51 79L27 77M51 82L27 87M49 57L57 55M69 55L75 53');
  path(white,'M70 89V95L77 94 77 88Z');
 }
 if(id===3){ // Снеговик с метлой
  line('M97 177L109 44',5,ink);line('M97 177L109 44',3,gold);
  path('#d78331','M103 64Q104 41 95 19L106 31 111 9 115 29 123 16 114 61Z');
  line('M104 54L115 53M107 48L115 47',3,wine);
  oval(54,147,44,37,white);oval(54,105,34,32,white);oval(54,59,27,26,white);
  path(blue,'M31 44L35 11 67 9 76 39Z');line('M28 44L79 38',5,navy);
  line('M35 33L73 29',4,red);flake(g,53,21,7,white);
  eye(46,57);eye(66,55);
  path('#f37723','M53 59L17 68 55 67Z');
  line('M40 71Q53 82 65 66',2);bead(69,65,4,'#ffa283');
  path(red,'M30 74Q56 86 81 71L86 85 72 89 85 120 71 126 57 91 26 87Z');
  line('M70 114L81 110M73 119L84 115',3,gold);
  for(const y of [100,116,142,161])bead(46,y,3.6,navy);
  oval(22,108,13,13,ice);oval(93,92,16,14,ice);
  oval(103,88,10,11,red);
  line('M22 160Q41 184 75 171M53 127Q37 126 30 118',3,ice);
 }
}

function fascia(g){
 g.fillStyle='#192748';g.fillRect(0,0,2048,400);
 g.fillStyle='#fff3c9';g.fillRect(0,0,2048,141);
 g.fillStyle='#bf3027';g.fillRect(0,0,2048,9);g.fillRect(0,132,2048,10);
 g.fillStyle='#f8c064';g.fillRect(0,144,2048,5);g.fillRect(0,381,2048,7);
 g.font='900 119px Arial, sans-serif';g.textAlign='center';g.textBaseline='middle';
 const message='С НОВЫМ ГОДОМ!';
 for(let i=0;i<message.length;i++){
  const letter=message[i],x=1024+(i-(message.length-1)/2)*140;
  g.fillStyle=i%3===0?navy:i%3===1?'#bd4020':wine;
  g.fillText(letter,x,77,121);
  g.strokeStyle=g.fillStyle;g.lineWidth=3;g.strokeText(letter,x,77,121);
 }
 for(let i=0;i<8;i++){
  const x=128+256*i;
  flake(g,x,265,i%2?75:94,i%2?'#b9e5ed':white);
  flake(g,x-128,265,24,gold);
  for(const j of [-1,1]){
   g.fillStyle=white;g.beginPath();g.arc(x+105*j,204,5,0,tau);g.fill();
   g.beginPath();g.arc(x+105*j,322,5,0,tau);g.fill();
  }
 }
}

export function paintFair(){
 const c=document.createElement('canvas');
 c.width=2048;c.height=1200;
 const g=c.getContext('2d');
 for(let i=0;i<4;i++){
  const card=document.createElement('canvas');card.width=512;card.height=768;
  const k=card.getContext('2d');k.scale(4,4);panel(k,i);
  // A warm white enamel outline, including around the smaller cutouts
  // (the staff, skate blades and broom).
  const x=i*512;
  for(let n=0;n<12;n++){
   const a=tau*n/12;
   g.drawImage(card,x+Math.cos(a)*12,Math.sin(a)*12);
  }
  g.globalCompositeOperation='source-atop';g.fillStyle='#fff4c8';g.fillRect(x,0,512,768);
  g.globalCompositeOperation='source-over';g.drawImage(card,x,0);
 }
 g.translate(0,784);fascia(g);
 const tex=new T.CanvasTexture(c);tex.anisotropy=4;
 return tex;
}

// The cylindrical base reads from three approaches. The eight cutouts are
// separate from the fascia, standing on the rim on wooden battens.
export function fairStand(b,tree){
 const r=tree.radius,step=tau/36,front=.077;
 const edge=(angle,y,d)=>[d*Math.sin(angle),y,d*Math.cos(angle)];
 for(let i=0;i<36;i++){
  const a=front+(i-6)*step,u=(i%12)/12;
  b.face(edge(a,.043,r),edge(a+step,.043,r),edge(a+step,1.013,r),edge(a,1.013,r),
   0xffffff,'fair',[u,.015,u+1/12,.345]);
  for(const y of [.05,1.025])b.tube(edge(a,y,r),edge(a+step,y,r),.031,y>1?whitePaint:0x863729,.031,5,'cord',false);
 }
 b.tube([0,.98,0],[0,1.022,0],r-.014,0xd5dfe6,r,36,'cord');
 for(const [id,a,h] of [[0,-.8,2.1],[1,.18,1.48],[2,.75,1.76],[3,1.57,1.73],
  [0,2.36,2.04],[2,3.12,1.72],[1,3.85,1.54],[3,4.59,1.65]]){
  b.at(0,0,a+front,()=>{
   b.box(0,1.016+h*.31,r-.163,.079,h*.65,.05,0x76513b,'cord');
   b.rect(0,.972+h*.5,r-.128,h*2/3,h,0xffffff,'fair',[id/4+.001,.362,(id+1)/4-.001,.998]);
  });
 }
}
const whitePaint=0xffeed6;
