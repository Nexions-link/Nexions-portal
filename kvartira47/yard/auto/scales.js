import * as T from '../../vendor/three.js';

// Eight square dials and a strip of radio, switch and identification artwork.
export const dialUV=i=>[i%4/4,1-(1+(i>>2))/3,(1+i%4)/4,1-(i>>2)/3];
export const strip=(x,y,w,h)=>[x/1536,1-(768+y+h)/1152,(x+w)/1536,1-(768+y)/1152];
export const switchUV=i=>strip(i*100,256,100,100);
export function instrumentAtlas(){
 const c=document.createElement('canvas');c.width=1536;c.height=1152;
 const g=c.getContext('2d'),ivory='#f8f1d5',dark='#181b1b',red='#db5639';
 function text(t,x,y,size,color=ivory,font='Arial'){
  g.font='bold '+size+'px '+font;g.fillStyle=color;g.fillText(t,x,y);
 }
 g.textAlign='center';g.textBaseline='middle';
 function stroke(x,y,x1,y1,w,col){
  g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(x1,y1);g.stroke();
 }
 function dot(x,y,r,col){g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
 for(let i=0;i<8;i++){
  g.save();g.translate(192+i%4*384,192+(i>>2)*384);
  g.fillStyle=dark;g.fillRect(-192,-192,384,384);
  const bg=g.createRadialGradient(0,45,20,0,0,187);
  bg.addColorStop(0,'#282b2b');bg.addColorStop(.78,'#202323');bg.addColorStop(1,'#080b0b');
  dot(0,0,191,bg);
  if(i<=5){
   const small=i<3,clock=i===5;
   const labels=[['0','½','1'],['50','90','130'],['0','4','8'],['0','10','20','30','40','50','60','70','80'],['0','20','40','60','80','100','120','140','160','180'],['12','1','2','3','4','5','6','7','8','9','10','11']][i];
   const ticks=clock?60:(labels.length-1)*(small?4:i===4?4:5);
   const arc=clock?360:small?144:264;
   for(let j=0;j<ticks+(clock?0:1);j++){
    const a=(j/ticks*arc-(clock?0:arc/2))*Math.PI/180,k=j/(clock?5:ticks/(labels.length-1));
    const heavy=Number.isInteger(k),warn=i===3&&k>=6||i===1&&k>=1.72||i===0&&k<.2||i===2&&k<.25;
    g.save();g.rotate(a);
    stroke(0,-171,0,heavy?-144:-157,heavy?5:2,warn?red:ivory);
    if(warn)stroke(0,-181,0,-169,small?42:21,red);
    g.restore();
    if(heavy)text(labels[k],Math.sin(a)*117,-Math.cos(a)*117,clock?31:small?34:23);
   }
   if(!clock)text(['БЕНЗИН','°C','кгс/см²','×100 об/мин','км/ч'][i],0,small?60:48,small?27:16);
   if(i===4){
    for(let j=0;j<6;j++){
     const x=-56+j*22;g.fillStyle='#030505';g.fillRect(x-10,-72,20,30);text('084617'[j],x,-55,22);
    }
    g.fillStyle='#080909';g.fillRect(-44,68,88,24);text('0 4 7 3',0,81,18);
   }
   if(i===3){
    for(let j=-1;j<=1;j++){dot(64*j,103+18*(1-Math.abs(j)),14,'#0a0b0b');dot(64*j,103+18*(1-Math.abs(j)),10,j?'#5b2015':'#64351c')}
    text('СДЕЛАНО В СССР',0,150,10,'#a7a083');
   }
   if(i===0||i===2)dot(0,110,18,i?'#5d241d':'#743519');
   if(clock)text('АЧК',0,49,18,'#c3b69b');
  }else if(i===6){
   g.fillStyle='#701b14';g.fillRect(-120,-148,240,296);
   g.strokeStyle=ivory;g.lineWidth=13;g.beginPath();g.moveTo(-65,-15);g.lineTo(38,-99);g.lineTo(21,-8);g.lineTo(-55,-9);g.lineTo(-8,-47);g.lineTo(-13,38);g.stroke();
   stroke(-80,18,72,18,12,ivory);stroke(-71,26,-42,59,10,ivory);stroke(-43,59,33,59,10,ivory);stroke(34,59,76,17,10,ivory);
  }else{
   dot(0,0,177,'#9b561f');dot(0,0,152,'#e19b46');
   for(let j=0;j<8;j++){
    g.rotate(.79);dot(0,58,40,j%2?'#b43223':'#841b14');
   }
   dot(0,0,39,'#f8c462');dot(-59,-102,27,'#ffeec8');
  }
  g.restore();
 }
 g.translate(0,768);g.fillStyle='#161818';g.fillRect(0,0,1536,384);
 g.fillStyle='#423921';g.fillRect(4,6,900,142);
 text('А В Т О М О Б И Л Ь Н Ы Й     П Р И Ё М Н И К',444,25,17,'#e2c186');
 for(let j=0;j<81;j++){
  const x=j*10+52;
  stroke(x,45,x,j%5?58:72,2,'#e1cf9e');
  if(j%5===0)text(65+j/10,x,96,23);
 }
 text('УКВ            СВ               ДВ                  А-373',448,128,20,'#e6b368');stroke(573,12,573,144,5,red);
 g.fillStyle='#dfd6bd';g.fillRect(930,0,598,150);text('А 243 КМ',1228,83,117,'#171715');
 text('Ж и г у л и',1168,203,57,'#efe3c8','serif');
 ['☼','↯','≋','✳','△','I','II','0','R','1','2','3','4','Р','+'].forEach((v,i)=>text(v,i*100+50,309,59,i===4?'#ff643b':ivory));
 const tex=new T.CanvasTexture(c);tex.anisotropy=4;return tex;
}
