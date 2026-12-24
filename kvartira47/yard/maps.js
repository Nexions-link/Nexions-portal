import * as T from '../vendor/three.js';
import {random} from './mesh.js';

function painted(w,h,paint){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d');paint(ctx);
 const tex=new T.CanvasTexture(canvas);
 tex.anisotropy=4;
 return tex;
}
function leaves(bare){
 const rand=random(464);
 return painted(384,384,g=>{
  function branch(x,y,len,angle,level){
   const x2=x+Math.cos(angle)*len,y2=y+Math.sin(angle)*len;
   g.lineWidth=level*.76+.6;g.strokeStyle=bare?'#857f75':'#554638';
   g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke();
   if(level){
    for(let j=-1;j<=1;j++)branch(x2,y2,len*(.53+rand()*.28),angle+j*(.48+.59*rand())+(rand()-.5)*.44,level-1);
   }else for(let i=0;i<8;i++){
    const a=rand()*6.28,d=rand()*28,k=3+rand()*6;
    const hue=67+rand()*20,light=25+rand()*41;
    if(bare&&i>0)continue;
    g.fillStyle=bare?'#e2e5e7':'hsl('+hue+',39%,'+light+'%)';
    g.beginPath();g.ellipse(x2+Math.cos(a)*d,y2+Math.sin(a)*d,bare?3:k,bare?1.6:k*.45,a,0,6.29);g.fill();
   }
  }
  for(let i=-1;i<=1;i++)branch(192,384,99,-1.57+i*.47,4);
 });
}
function plants(){
 const r=random(89);
 return painted(192,128,g=>{
  for(let i=0;i<59;i++){
   const x=96+136*(r()-.5),y=29+67*r()+Math.abs(x-96)*.43,dx=(x-96)*.33+(r()-.5)*46;
   g.fillStyle='hsl('+(57+30*r())+',39%,'+(27+43*r())+'%)';
   g.beginPath();g.moveTo(x,131);g.quadraticCurveTo(x+dx*.24,y,x+dx,y-20);
   g.quadraticCurveTo(x+dx*.24,y+9,x+2.3,131);g.fill();
  }
 });
}
function hopscotch(){
 const r=random(9811);
 return painted(256,768,g=>{
  g.strokeStyle='#eae3be';g.lineWidth=4;g.textAlign='center';g.font='italic 51px serif';
  let count=1;
  for(let row=0;row<7;row++){
   const cells=row%2+1;
   for(let j=0;j<cells;j++){
    const x=128+(j-(cells-1)*.5)*103,y=697-row*102;
    g.beginPath();
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]])
     g.lineTo(x+u*51+r()*5,y+v*51+r()*6);
    g.stroke();
    g.fillStyle=row===3?'#dcaa9f':'#eae3be';g.fillText(count++,x,y+18);
   }
  }
  for(let i=0;i<7200;i++)g.clearRect(r()*256,r()*768,r()*4,r()*3);
 });
}
function videoShop(){
 return painted(1024,512,g=>{
  g.fillStyle='#262732';g.fillRect(0,0,1024,512);
  g.textAlign='center';g.font='bold 116px Arial';g.fillStyle='#ffce52';
  g.fillText('ВИДЕОПРОКАТ',512,127,958);
  g.fillStyle='#fff4d0';g.fillRect(0,183,1024,329);
  g.fillStyle='#2d2934';g.font='bold 51px Arial';g.fillText('VHS   •   НОВИНКИ КИНО',512,271);
  g.font='45px Arial';g.fillText('Ежедневно с 11 до 22 часов',512,363);
  g.font='bold 42px Arial';g.fillStyle='#a73a26';g.fillText('Принимаем кассеты до 21:30',512,458);
 });
}
export const plates=['А 243 КМ','К 096 РЕ','Т 354 НУ','Х 837 ВО','Е 671 ВК','М 152 АН','Р 235 ОС'];
function signs(){
 return painted(1024,1024,g=>{
  g.textAlign='center';g.textBaseline='middle';
  function panel(i,bg,fg,text,font=48){
   const x=(i%2)*512,y=(i>>1)*128;
   g.fillStyle=bg;g.fillRect(x,y,512,128);g.fillStyle=fg;
   g.strokeStyle=fg;g.lineWidth=4;g.strokeRect(x+8,y+8,496,112);
   g.font='bold '+font+'px Arial';g.fillText(text,x+256,y+66,476);
  }
  for(let i=0;i<4;i++)panel(i,'#244767','#f6eddb','КВ.  '+(i*20+1)+' – '+((i+1)*20),67);
  for(let i=0;i<4;i++)panel(i+4,'#264574','#f4eeda','УЛ. САДОВАЯ    '+(10+2*i),46);
  for(let i=0;i<plates.length;i++){
   const x=(i%2)*512,y=512+(i>>1)*128;
   panel(8+i,'#dfded1','#241f19','');
   g.font='bold 74px Arial';g.fillText(plates[i],x+210,y+67,374);
   g.fillRect(x+410,y+8,4,112);
   g.font='bold 57px Arial';g.fillText('78',x+458,y+52);
   g.font='22px Arial';g.fillText('RUS',x+457,y+96);
  }
  panel(15,'#ebe0c1','#9c281d','МЯЧОМ НЕ ИГРАТЬ',44);
 });
}
export function sign(b,i,x,y,z,w,h){
 const u=i%2*.5,v=1-((i>>1)+1)*.125;
 b.rect(x,y,z,w,h,0xffffff,'signs',[u+.002,v+.003,u+.498,v+.122]);
}
export async function textures(loader,shared){
 const own=[],maps={};
 const files={asphalt:'asphalt_02',grass:'grass_ground',brick:'brick_wall_13',grain:'concrete_layers',
  bark:'bark_brown_01',sand:'playground_sand',dirt:'grass_path_2',snow:'snow_02',clouds:'sky'};
 const results=await Promise.allSettled(Object.entries(files).map(async ([key,file])=>{
  const t=await loader.loadAsync('./assets/yard/'+file+'.webp');
  t.wrapS=T.RepeatWrapping;
  if(key!=='clouds')t.wrapT=T.RepeatWrapping;
  t.anisotropy=key==='asphalt'||key==='brick'?4:2;
  maps[key]=t;
 }));
 const fail=results.find(r=>r.status==='rejected');
 if(fail){for(const t of Object.values(maps))t.dispose();throw fail.reason}
 let ao;
 maps.occlusion=painted(1536,704,g=>{
  ao=g;g.fillStyle='white';g.fillRect(0,0,1536,704);
  g.translate(512,352);g.scale(16,16);
 });
 function shade(x,z,w,d,opacity,yaw){
  ao.save();ao.translate(x,z);ao.rotate(yaw);ao.scale(w*.75,d*.75);
  const k=ao.createRadialGradient(0,0,0,0,0,1);
  k.addColorStop(0,'rgba(0,0,0,'+opacity+')');k.addColorStop(.48,'rgba(0,0,0,'+opacity*.7+')');k.addColorStop(1,'transparent');
  ao.fillStyle=k;ao.fillRect(-1,-1,2,2);ao.restore();
 }
 maps.chalk=hopscotch();maps.videoShop=videoShop();maps.signs=signs();maps.white=painted(2,2,g=>{g.fillStyle='#fff';g.fillRect(0,0,2,2)});
 maps.branch=leaves(false);maps.bare=leaves(true);maps.tuft=plants();
 own.push(...Object.values(maps));
 maps.birch=maps.bark;maps.concrete=maps.grain;
 for(const key of ['wood','wallpaper','rug','forest','lace','tile','check','rose','lilac','frost','calendar','print'])
  maps[key]=shared.get(key);
 return {maps,shade,dispose:()=>own.forEach(t=>t.dispose())};
}
