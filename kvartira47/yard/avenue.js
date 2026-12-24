import {X,BAY} from './route.js?v=33';
import {avenue as road} from './road.js';
import {random} from './mesh.js';
import {lamp} from './street.js?v=33';

// The stairwell's VHS poster directs the player through this passage.
function passage(b){
 b.flat(X+5,3.214,0,10.03,BAY+.02,0xaca696,'concrete',[0,0,6,2]);
 for(const a of [-1,1]){
  b.box(X+5,1.605,1.51*a,10.032,3.22,.075,0xaaa089,'concrete');
  b.box(X+5,.574,1.48*a,10.036,1.153,.021,0x415e54,'paint');
  b.box(X+5,1.157,1.466*a,10.04,.031,.018,0x372f24);
  b.box(X+5,3.16,1.39*a,10.12,.112,.104,0x735842);
  b.at(X+5-a*2,1.457*a,a>0?Math.PI:0,()=>{
   b.rect(0,1.5,0,1.19,.421,0xa69889,'print',[313/670,309/720,450/670,358/720]);
   b.rect(1.437,.813,0,.542,.379,0xd2c9bd,'print',[3/670,310/720,77/670,358/720]);
  });
  b.box(X+5+a*2.34,3.115,0,.35,.158,.279,0x514837);
  b.box(X+5+a*2.34,3.015,0,.288,.073,.217,0xffd297,'lit');
 }
}
function shop(b,r){
 const blue=0x2c5364;
 b.block(0,0,4.201,2.415);b.contact(0,0,5.83,3.572,.62);
 b.box(0,1.353,-.17,4.09,2.706,1.969,blue,'paint');
 b.box(0,.48,.998,4.058,.965,.312,blue,'paint');
 for(let j=0;j<33;j++)b.rect(-1.941+j*.121,.472,1.159,.031,.827,0x183e4b);
 for(const x of [-1.991,-.8,.838,1.991])b.box(x,1.43,1.11,.106,2.867,.137,0x4c6d75,'paint');
 b.box(0,2.766,0,4.374,.23,2.468,0x173746,'paint');
 b.box(0,2.762,1.187,4.24,.661,.152,0x30282c);
 b.light(.864);
 b.rect(0,2.76,1.27,4.15,.611,0xffffdd,'videoShop',[.003,.652,.997,.997]);
 for(const x of [-1.394,1.414]){
  for(let i=0;i<4;i++){
   const y=1.072+i*.309;
   b.box(x,y,.946,1.073,.033,.198,0xbda88e);
   for(let j=0;j<14;j++){
    const col=[0x444459,0x982924,0x3d6388,0x95895e,0xeae1cc,0x202134,0x537466][Math.floor(r()*7)];
    const dx=x-.474+j*.073;
    b.rect(dx,y+.154,1.041,.07,.271,col);
    b.rect(dx,y+.099,1.045,.065,.088,0xe7c49b);
    b.rect(dx,y+.099,1.048,.038,.009,0x262121);
   }
  }
 }
 b.rect(0,1.708,.896,1.599,1.441,0xb8ab94,'curtain');
 b.rect(0,1.739,.941,1.285,.596,0xffffff,'videoShop',[.001,.003,.999,.634]);
 b.light(0);
 b.rect(0,1.658,1.15,3.961,1.433,0xffffff,'pane');
 b.box(0,1.056,1.208,1.818,.081,.321,0xddd5c9,'paint');
 for(let i=0;i<17;i++){
  const c=i%2?0xb45737:0xefdab6,x=-2+i*.25;
  b.face([x-.127,2.138,1.871],[x+.127,2.138,1.871],[x+.127,2.434,1.151],[x-.127,2.434,1.151],c);
  b.rect(x,2.076,1.87,.251,.125,c);
 }
}
export function avenue(b,glows){
 const r=random(121);
 passage(b);
 b.at(54.767,-2.412,-Math.PI/2,()=>shop(b,r));
 for(const a of [-1,1]){
  b.at(44.15,8*a,0,()=>lamp(b,glows));
  // The playable section ends at visible striped roadworks trestles.
  for(const side of [-1,1])b.at(road.x+1.87*side,a*road.end,0,()=>{
   for(const x of [-1.32,1.32]){
    b.box(x,.069,0,.16,.12,.68,0x504137,'paint');
    b.box(x,.496,0,.099,.948,.103,0x76533a,'paint');
   }
   for(let j=-4;j<=4;j++)b.box(j*.41,.811,0,.41,.265,.125,j%2?0xe7debf:0xb44028,'paint');
   b.block(0,0,3.71,.43);b.contact(0,0,4.07,.74,.46);
  });
  for(let i=-23;i<23;i++){
   const x=48.87+3.77*a;
   if(a<0&&Math.abs(i+.5)<2)continue;
   b.box(x,.071,2*i+1,.144,.138,1.99,0xb1afa8,'concrete');
  }
  // Distant blocks and garages close the end of the vista.
  b.at(48.72,41.5*a,a<0?0:Math.PI,()=>{
   b.rect(0,6.97,0,62,14,0xc6b790,'brick',[0,0,31,7]);
   b.box(0,14.038,0,62,.229,.89,0x564b43);
   for(let j=-9;j<=9;j++)for(let i=0;i<5;i++){
    const x=j*3.061,y=2.121+i*2.7;
    b.rect(x,y,.019,1.655,1.53,0xb9b6a0);
    b.light(r()*.39+.02);
    b.rect(x,y,.04,1.527,1.398,r()>.5?0x939389:0x63666a,'curtain');
    b.light(0);b.rect(x+.192,y,.074,.083,1.444,0xe1d6c1);
   }
  });
  for(const x of [37.04,60.64]){
   b.at(x,30*a,x<40?Math.PI/2:-Math.PI/2,()=>{
    b.box(0,1.435,0,24,2.87,4.2,0xaba9a1,'concrete');
    for(let i=-3;i<=3;i++){
     b.rect(i*3.173,1.31,2.155,2.99,2.541,i%2?0x526355:0x754837,'paint');
     b.rect(i*3.173,1.31,2.164,.029,2.561,0x27221f);
    }
   });
  }
  b.line([[44.151,5.526,a*8],[48.821,5.169,a*8],[57.12,5.93,a*8]],.017,0x39322c,4);
 }
 for(let i=-4;i<=4;i++)b.flat(48.873+i*.811,.012,-16.859+.01*(i%2),.459,2.691,0xc3beac,'paint');
 b.flush();
}
