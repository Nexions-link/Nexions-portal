import * as T from '../vendor/three.js';

// Repeatable, scale-matched finishes. None of the video frames are shipped.
export function finishes(){
 const cache=new Map();
 function make(key){
  if(!key||key==='touch'||key==='glass')key='plain';
  if(cache.has(key))return cache.get(key);
  const canvas=document.createElement('canvas');
  const n=key==='plain'?2:key==='floor'||key==='shag'?1024:key.startsWith('flag')||key==='orb'||key==='house'?128:512;
  canvas.width=canvas.height=n;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.scale(n/512,n/512);
  let seed=124;
  const rand=()=>((seed=(seed*16807)%2147483647)/2147483647);
  const fill=(c,x=0,y=0,w=512,h=512)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
  const circle=(x,y,r,c)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()};
  const line=(c,w,...a)=>{
   ctx.beginPath();ctx.strokeStyle=c;ctx.lineWidth=w;ctx.moveTo(a[0],a[1]);
   for(let i=2;i<a.length;i+=2)ctx.lineTo(a[i],a[i+1]);ctx.stroke();
  };
  const word=(text,x,y,size,c)=>{
   ctx.font='bold '+size+'px Arial,sans-serif';ctx.fillStyle=c;ctx.textAlign='center';ctx.fillText(text,x,y);
  };
  const rgb=t=>'rgb('+t+','+t+','+t+')';
  function grain(strength){
   const pixels=ctx.getImageData(0,0,n,n),data=pixels.data;
   for(let i=0;i<data.length;i+=4){
    const f=(rand()-.5)*strength;
    for(let k=0;k<3;k++)data[i+k]+=f;
   }
   ctx.putImageData(pixels,0,0);
  }
  fill('#fff');
  if(key==='floor'||key==='oak'){
   const plank=key==='floor',rows=plank?14:5,h=512/rows;
   for(let j=0;j<rows;j++){
    const y=j*h,t=rand()*5;
    fill(plank?'rgb('+(231+t)+','+(220+t)+','+(204+t)+')':rgb(239+t),0,y,512,h+.1);
    for(let i=0;i<106;i++){
     const a=rand()*570-85,b=y+h*rand(),amp=rand()*.76;
     const color=rand()>.52?'rgba(108,74,49,.068)':'rgba(255,255,250,.26)';
     line(color,rand()*.64+.087,a,b,a+31,b+amp,a+59,b+amp*.84,a+94,b+amp*.38,a+123,b);
    }
    if(plank){
     fill('#a498866e',0,y,512,.44);fill('#fffef28c',0,y+.46,512,.356);
     const shift=(j%3)*84+rand()*33;
     for(let k=0;k<2;k++)fill('#a0917c80',shift+256*k,y,.454,h);
    }
   }
   grain(plank?7:13);
  }else if(key==='shag'||key==='pile'||key==='fur'){
   const f=key==='fur';
   fill(f?'#d8c5ac':key==='shag'?'#dbd7d2':'#c8c7c5');
   for(let i=0;i<1860;i++){
    const x=rand()*512,y=rand()*512,r=6+rand()*24;
    const color=rand()>.5?'255,252,241':'49,44,47';
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'rgba('+color+',.21)');g.addColorStop(1,'rgba('+color+',0)');fill(g,x-r,y-r,r*2,r*2);
   }
   for(let j=0;j<42000;j++){
    const x=rand()*512,y=rand()*512,d=f?7:3.3,a=4*Math.cos(.061*x+.013*y)+rand()*2.6;
    line(rand()>.47?'#fff9ea62':'#332b3024',.38+rand()*.49,x,y,x+d*Math.sin(a),y+d*Math.cos(a));
   }
   grain(44);
  }else if(key==='linen'||key==='quilt'||key==='waffle'||key==='stripe'||key==='plaid'){
   for(let j=0;j<512;j+=key==='waffle'?4:3){
    fill('#60453126',j,0,1,512);fill('#23181922',0,j,512,1);
    if(key==='waffle')fill('#443d3548',j+1,0,1.5,512);
   }
   if(key==='quilt')for(let j=-512;j<1024;j+=73){
    for(const t of [-1,1]){
     line('#624d364b',4,0,j,512,j+512*t);
     line('#fffcf8ba',2,0,j+2,512,j+512*t+2);
    }
   }
   if(key==='plaid'||key==='stripe')for(let j=0;j<512;j+=64){
    fill('#4f23156c',j,0,22,512);fill('#522e19bd',j+34,0,3,512);
    if(key==='plaid'){fill('#4b2b2566',0,j,512,22);fill('#48302a9a',0,j+34,512,4)}
   }
   grain(26);
  }else if(key==='plaster'){
   fill('#fefdfc');grain(12);
  }else if(key==='sprig'||key==='rose'||key==='wrap'){
   const leaf=key==='sprig',wrap=key==='wrap';
   fill('#fffdf9');
   for(let i=0;i<(leaf?11:23);i++){
    ctx.save();ctx.translate(29+rand()*454,33+rand()*448);ctx.rotate(rand()*5);
    const c=wrap?'#bb3f3c':leaf?'#797666':'#9c804f';
    line(c,1.7,-9,31,4,-8,3,-21);
    for(let j=0;j<6;j++){
     const s=j%2?1:-1;
     ctx.save();ctx.translate(-6+j*2,21-j*8);ctx.rotate(s*.97);
     ctx.beginPath();ctx.ellipse(0,-7,2+rand()*2,8+rand()*3,0,0,Math.PI*2);ctx.fillStyle=j%3?c:'#b9b7a2';ctx.fill();ctx.restore();
    }
    for(let j=0;j<5;j++)circle(4+Math.cos(1.26*j)*6,-22+Math.sin(1.26*j)*6,leaf?3:8,wrap?'#d9513d':leaf?'#a59480':'#d7a945');
    circle(4,-22,3,'#61533f');ctx.restore();
   }
   grain(13);
  }else if(key==='blind'){
   fill('#f4f2ef',0,0,512,293);fill('#e1ded8',0,293,512,219);
   for(let j=294;j<512;j+=12)fill('#67656435',0,j,512,3);
   fill('#b2aca4',0,290,512,5);fill('#fff',0,0,512,8);
   grain(7);
  }else if(key==='tile'||key==='curtain'||key==='hex'){
   if(key==='hex'){
    for(let j=-1;j<7;j++)for(let i=-1;i<8;i++){
     const x=i*85.33+(j%2)*42.666,y=j*73.14;
     const pts=[];
     for(let k=0;k<7;k++)pts.push(x+49.27*Math.sin(k*Math.PI/3),y+48.76*Math.cos(k*Math.PI/3));
     line('#bcbab7',2.3,...pts);
    }
   }else if(key==='curtain'){
    ctx.strokeStyle='#37312b';ctx.lineWidth=19;ctx.beginPath();
    ctx.roundRect(9,9,494,494,48);ctx.stroke();
   }else{
    for(let i=0;i<512;i+=128)fill('#cdcac5',0,i,512,1);
    for(let i=0;i<512;i+=256)fill('#cfcac3',i,0,.92,512);
    grain(5);
   }
  }else if(key==='marble'||key==='stone'){
   fill('#faf9f6');
   for(let j=0;j<55;j++){
    let x=rand()*832-213,y=0;
    for(let k=0;k<38;k++){
     const a=x+rand()*19-4,b=y+rand()*22;
     line('#72696824',.6+rand()*3,x,y,a,b);x=a;y=b;
    }
   }
   if(key==='stone'){
    for(let i=-8;i<9;i++)for(let j=-2;j<10;j++){
     const x=i*128,y=j*128+Math.abs(i%2)*64;
     for(const k of [-1,1])line('#736e6938',26,x,y,x+64*k,y+64);
    }
    ctx.strokeStyle='#89847f7e';ctx.lineWidth=1;ctx.strokeRect(0,0,512,512);
   }
   grain(11);
  }else if(key.startsWith('flag')){
   fill('#2c2929');word(key.slice(4),256,323,337,'#fbfaf4');
  }else if(key==='house'){
   fill('#fffaf3');ctx.beginPath();ctx.moveTo(0,173);ctx.lineTo(256,0);ctx.lineTo(512,173);ctx.lineTo(512,512);ctx.lineTo(0,512);ctx.fillStyle='#a18461';ctx.fill();
   fill('#e3d1a8',94,232,94,95);fill('#786346',287,297,132,215);
   line('#ede1c9',16,6,176,256,14,503,176);
  }else if(key==='orb'){
   for(let i=0;i<6;i++)line('#fff5caac',27,0,i*94,512,i*94-104);
  }else if(key==='runner'){
   ctx.strokeStyle='#c2b39b';ctx.lineWidth=3;
   for(const k of [12,23,53])ctx.strokeRect(k,k,512-k*2,512-k*2);
   for(let i=0;i<12;i++)for(const j of [38,474])circle(i*44,j,8,'#c2b39b');
   for(let i=0;i<3;i++)line('#c2b39b',4,94+i*166,165,148+i*166,255,94+i*166,350,40+i*166,255,94+i*166,165);
   grain(48);
  }else if(key==='paws'){
   for(let i=0;i<9;i++){
    const x=i%3*174+74,y=Math.floor(i/3)*164+108;
    circle(x,y,32,'#51463b');
    for(let j=0;j<4;j++)circle(x-46+j*31,y-53+(j%3?0:23),13,'#51463b');
   }
  }else if(key==='keys'){
   fill('#363436');for(let i=0;i<15;i++)for(let j=0;j<6;j++)fill('#121213',i*34+4,j*54+5,29,48);
   fill('#17181a',151,341,211,149);
  }else if(key==='clock'){
   fill('#241e24');word('21 08',256,327,181,'#fc4638');
  }else if(key==='washer'){
   word('LG',129,235,153,'#363338');fill('#9e9b91',91,333,353,33);
  }else if(key==='poster'){
   fill('#e9cd98');line('#9c8059',3,91,463,197,348,147,348,235,246,175,246,263,106,368,238,323,238,405,347,348,347,459,463,91,463);
   for(let j=0;j<29;j++)circle(27+rand()*455,49+rand()*402,5+rand()*6,['#9c6553','#817a59','#d2b358'][j%3]);
   grain(21);
  }else if(key==='cards'){
   for(let i=0;i<7;i++)for(let j=0;j<4;j++){
    const x=i*73,y=j*128;
    ctx.strokeStyle='#9e805b';ctx.strokeRect(x,y,73,128);
    circle(x+36,y+48,25,['#b19051','#bcc475','#ca764b','#69969c'][(i*j+i+j)%4]);
    fill('#896f55',x+14,y+96,48,5);fill('#b58462',x+22,y+105,31,5);
   }
  }else if(key==='bag'||key==='print'){
   fill('#eee8d8');
   if(key==='bag'){word('ЖИВАЯ СИЛА',253,59,48,'#35383c');fill('#54778e',0,82,512,24)}
   for(let j=0;j<14;j++)fill(j%5?'#999890':'#686a67',53,116+j*24,205+rand()*195,j%5?5:13);
  }else if(key==='cover'||key==='tv'||key==='display'){
   const gradient=ctx.createLinearGradient(0,0,0,512);
   gradient.addColorStop(0,'#305180');gradient.addColorStop(.49,'#f7c999');gradient.addColorStop(1,'#252a52');fill(gradient);
   circle(349,197,41,'#fff0a8');
   for(let j=0;j<4;j++)for(let i=0;i<512;i++){
    const y=264+45*j+39*Math.sin(.025*i+j*2)+rand()*5;
    fill(['#64698e','#374965','#304258','#1b2d45'][j],i,y,1,512-y);
   }
   if(key==='cover'){ctx.lineWidth=18;ctx.strokeStyle='#efdfa4';ctx.strokeRect(13,13,486,486)}
  }
  const tex=new T.CanvasTexture(canvas);tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.anisotropy=key==='floor'?4:2;
  cache.set(key,tex);return tex;
 }
 return {make,dispose(){cache.forEach(t=>t.dispose());cache.clear()}};
}
