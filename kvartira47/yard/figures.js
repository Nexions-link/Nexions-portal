import * as T from '../vendor/three.js';
import {builder,scale} from './mesh.js?v=34';

// Low-poly tailoring in metres. Each row describes a horizontal section
// (height, half-width, half-depth, optional forward and lateral offsets).
function tailor(b){
 function shape(color,rows,n=10){
  const bottom=rows[0][0],height=rows.at(-1)[0]-bottom;
  const rings=rows.map(([y,w,d,z=0,x=0],i)=>{
   const lo=rows[Math.max(i-1,0)],hi=rows[Math.min(i+1,rows.length-1)];
   const dy=hi[0]-lo[0],dw=hi[1]-lo[1],dd=hi[2]-lo[2],dz=(hi[3]||0)-(lo[3]||0);
   return Array.from({length:n},(_,j)=>{
    const a=2*Math.PI*j/n,s=Math.sin(a),c=Math.cos(a);
    const normal=new T.Vector3(d*s*dy,-d*s*s*dw-w*c*(dd*c+dz),w*c*dy).normalize();
    return {p:[x+w*s,y,z+d*c],n:normal.toArray(),v:(y-bottom)/height};
   });
  });
  for(let i=1;i<rings.length;i++)for(let j=0;j<n;j++){
   const k=(j+1)%n,a=rings[i-1][j],c=rings[i-1][k],d=rings[i][k],e=rings[i][j];
   b.face(a.p,c.p,d.p,e.p,color,'plain',[j/n,a.v,(j+1)/n,e.v],[a.n,c.n,d.n,e.n]);
  }
  for(const [i,row] of [[0,rows[0]],[rings.length-1,rows.at(-1)]]){
   const center=[row[4]||0,row[0],row[3]||0];
   for(let j=0;j<n;j++)b.face(rings[i][j].p,rings[i][(j+1)%n].p,center,center,color);
  }
 }
 function oval(x,y,z,w,h,d,color,n=8){
  shape(color,[-1,-.67,0,.67,1].map(a=>{
   const k=Math.sqrt(Math.max(.018,1-a*a));
   return [y+h*a,w*k,d*k,z,x];
  }),n);
 }
 return {shape,oval};
}

const tops=[0x417988,0xa64736,0x45704c,0x8a4966,0x3e5280,0xd89032,0x947052,0x247c70,0xb65243,0x684d77];
const ivory=0xffe7bd,sole=0x26212a,brass=0xd6a165;
export function appearance(activity,seed,winter){
 const kid=['dig','run','swing'].includes(activity),elder=activity==='ladies';
 const woman=elder||activity==='swing'||(activity!=='friends'&&activity!=='dig'&&seed%2===1);
 const skin=[0xebad82,0xd69974,0xf2be96,0xc98565][seed%4];
 const hair=elder?(seed%2?0xc5b6a8:0x857365):[0x402925,0xa65c2e,0x281c1b,0x71422c,0xc99854][seed%5];
 const cap=kid||activity==='friends'&&seed%2===0;
 const scarf=elder&&seed%2===0;
 const top=tops[seed%tops.length],accent=[0xe9a436,0xf3d4ad,0x72c4b4,0xe16a4a][seed%4];
 const pants=[0x323f56,0x4a5b70,0x443438,0x2b4047][seed%4];
 return {kid,woman,elder,winter,scarf,cap,skin,hair,top,accent,pants,activity,seed};
}

function portrait(b,{oval,shape},p){
 const {skin,hair,woman,elder,kid,cap,scarf,winter,accent,seed}=p;
 const cheek=scale(skin,.9),brow=scale(hair,.72);
 b.joint(2);
 shape(skin,[[-.112,.033,.044,.042],[-.093,.062,.073,.019],[-.053,.082,.087,.008],
  [-.011,.091,.099,.001],[.049,.093,.102,-.004],[.095,.078,.083,-.005],[.122,.039,.043]],14);
 // Cheeks, a tapered nose, small ears, eyes and eyebrows.
 shape(cheek,[[-.043,.012,.011,.1],[-.034,.016,.021,.104],[-.021,.012,.02,.102],[.017,.008,.009,.092]],8);
 for(const a of [-1,1]){
  oval(.089*a,-.021,-.002,.015,.027,.017,cheek,6);
  oval(.036*a,-.005,.092,.015,.006,.005,0xf4d4b7,6);
  oval(.035*a,-.005,.096,.006,.006,.003,0x352529,6);
  b.line([[a*.019,.012,.099],[a*.041,.017,.091],[a*.057,.012,.08]],.0035,brow,5);
  if(woman&&!kid)oval(.092*a,-.05,.002,.006,.009,.007,brass,5);
  if(elder||p.activity==='paper'){
   const points=[];
   for(let j=0;j<=12;j++)points.push([.038*a+.029*Math.cos(j*Math.PI/6),-.012+.02*Math.sin(j*Math.PI/6),.11-.009*a*Math.cos(j*Math.PI/6)]);
   b.line(points,.0026,0x473531,4);
   b.line([[.068*a,-.01,.101],[.095*a,-.006,-.008]],.0026,0x473531,4);
   b.line([[0,-.011,.121],[.011*a,-.011,.119]],.0026,0x473531,4);
  }
 }
 b.joint(3);
 oval(0,-.063,.095,.023,.004,.003,woman?0xa0524c:0x844939);
 b.joint(2);
 if(!woman&&!kid&&seed%3!==0){
  for(const a of [-1,1])oval(.015*a,-.054,.096,.019,.008,.007,hair,6);
 }
 // Swept hairline, sideburns, bob, or a tied bun.
 shape(hair,[[-.075,.065,.046,-.056],[.014,.097,.089,-.022],[.07,.101,.108,-.009],
  [.116,.074,.079,-.013],[.139,.031,.028,-.01]],12);
 if(woman&&!scarf&&(!kid||!cap)){
  oval(0,-.048,-.073,.097,.117,.062,hair,10);
  if(!scarf&&!winter&&(elder||seed%3===1))oval(0,.036,-.131,.068,.072,.062,hair);
  for(const a of [-1,1])oval(.083*a,.013,.014,.019,.062,.049,hair);
 }else{
  for(const a of [-1,1])oval(.083*a,.038,.018,.014,.047,.038,hair,6);
 }
 if(scarf){
  b.light(.5);
  shape(accent,[[-.144,.118,.099,-.065],[-.043,.12,.082,-.04],[.055,.115,.111,-.018],[.12,.087,.108],[.159,.044,.049]],12);
  for(const a of [-1,1])b.tube([.091*a,.046,.06],[.024*a,-.128,.093],.024,accent,.022,8);
  b.light(0);
  oval(0,-.134,.1,.036,.029,.024,accent);
 }else if(winter||cap){
  const hat=winter||!kid?scale(p.top,.72):accent;
  shape(hat,[[.028,.106,.114,-.006],[.091,.11,.122,-.015],[.144,.079,.091,-.013],[.16,.027,.046,-.012]],12);
  if(winter){
   shape(accent,[[.019,.113,.119,-.007],[.061,.115,.125,-.009]],12);
   if(kid)oval(0,.173,-.015,.042,.043,.041,accent);
  }else oval(0,.036,.103,.103,.009,.09,hat,10);
 }else oval(.029,.082,.063,.067,.036,.048,hair);
}

function outfit(b,{oval,shape},p){
 const {top,pants,skin,kid,elder,winter,accent,scarf,woman}=p;
 const coat=winter?1.09:1,band=scale(top,.71),sleeve=winter||elder||!kid&&p.seed%3!==2;
 const shoeLeather=0x3a2925;
 const stripe=kid||p.activity==='friends',soleColor=kid?ivory:sole;
 b.joint(0);
 oval(0,.003,0,.186,.109,.127,pants,12);
 if(elder){
  // The skirt falls over the lap and covers the knees while seated.
  const skirt=scale(top,.55);
  shape(skirt,[[-.32,.245,.17,.398],[-.174,.252,.209,.347],[-.104,.254,.351,.194],
   [-.051,.257,.348,.18],[.026,.228,.281,.132],[.066,.178,.172,.039]],16);
  shape(scale(skirt,1.25),[[-.31,.248,.175,.396],[-.288,.249,.178,.391]],16);
 }
 b.joint(1);
 shape(skin,[[.47,.074,.07],[.6,.062,.069,.019]]);
 if(elder&&!winter)b.light(.5);
 shape(top,[[-.038,.188,.135],[.056,.195,.14,.01],[.16,.172,.119,.012],[.29,.184,.129,.012],
  [.391,.207,.133,.006],[.457,.209,.107],[.485,.164,.095],[.52,.083,.081]].map(([y,x,d,z])=>[y,x*coat,d*coat,z]),14);
 b.light(0);
 shape(band,[[-.034,.192*coat,.139*coat],[.008,.198*coat,.144*coat,.004]]);
 shape(winter?accent:band,[[.493,.146,.104],[winter?.567:.525,.082,.085,.009]]);
 if(stripe){
  shape(accent,[[.336,.206*coat,.14*coat,.009],[.392,.218*coat,.139*coat,.007]]);
  shape(ivory,[[.307,.2*coat,.137*coat,.011],[.322,.202*coat,.139*coat,.011]]);
 }
 if(winter||!kid&&!woman){
  b.line([[0,-.011,.143*coat],[0,.06,.156*coat],[0,.163,.136*coat],[0,.36,.152*coat],[0,.492,.106]],.006,band,6);
  for(let j=0;j<4;j++)oval(.008,.134+.084*j,.15*coat,.008,.008,.005,brass,5);
 }
 if(winter||scarf){
  oval(0,.516,0,.151,.062,.13,accent,12);
  b.box(.073,.406,.139,.068,.206,.032,accent);
 }
 for(const side of [-1,1]){
  const leg=side<0?4:7,arm=side<0?10:13;
  b.joint(leg);
  if(!elder)shape(pants,[[-.461,.061,.063],[-.386,.075,.078],[-.24,.085,.081],[-.083,.098,.103],[.028,.091,.083]]);
  b.joint(leg+1);
  if(elder){
   shape(winter?pants:scale(skin,.77),[[-.397,.047,.047],[-.322,.043,.05],[-.156,.063,.068,-.008],[-.094,.059,.061]]);
   if(winter)shape(shoeLeather,[[-.404,.064,.067],[-.268,.068,.07],[-.254,.074,.076]]);
  }else{
   shape(pants,[[-.393,.067,.074],[-.357,.07,.071],[-.193,.066,.077,-.009],[-.078,.072,.082],[0,.074,.074]]);
   oval(0,0,0,.077,.077,.08,pants);
  }
  b.joint(leg+2);
  const shoe=kid?scale(top,.65):shoeLeather;
  shape(shoe,[[-.068,.069,.143,.054],[-.017,.07,.144,.049],[.026,.063,.087,.008],[.072,.062,.07]],10);
  shape(soleColor,[[-.086,.069,.143,.054],[-.062,.073,.146,.054]],10);
  if(kid)b.box(0,.008,.115,.084,.014,.04,ivory);
  b.joint(arm);
  const cuff=sleeve?-.32:-.189;
  shape(top,[[cuff,.066*coat,.066*coat],[-.104,.076*coat,.078*coat],[.001,.078*coat,.081*coat],[.055,.056,.053],[.072,.02,.021]]);
  if(stripe)shape(accent,[[-.159,.08*coat,.079*coat],[-.109,.081*coat,.08*coat]]);
  if(!sleeve)shape(skin,[[-.322,.052,.048],[-.172,.061,.057]]);
  b.joint(arm+1);
  shape(sleeve?top:skin,[[-.254,.047*coat,.042*coat],[-.18,.049*coat,.052*coat],[-.061,.069*coat,.063*coat],[.031,.059*coat,.058*coat]]);
  if(sleeve)shape(band,[[-.267,.047*coat,.044*coat],[-.221,.052*coat,.05*coat]]);
  oval(0,0,0,.068*coat,.068*coat,.068*coat,sleeve?top:skin);
  b.joint(arm+2);
  const hand=winter?accent:skin;
  if(!winter&&['friends','ladies','neighbours'].includes(p.activity)){
   oval(0,.01,0,.045,.054,.025,hand);
   for(let i=0;i<4;i++){
    const x=(i-1.5)*.019;
    b.tube([x,-.022,0],[x*1.28,-.089+.012*Math.abs(i-1),.014],.011,hand,.009,6);
   }
   oval(-side*.041,-.008,.009,.018,.039,.015,hand,6);
  }else{
   oval(0,0,0,.042,.065,.035,hand);
   oval(-side*.032,-.004,.015,.018,.038,.019,hand,6);
  }
 }
}

function props(b,{oval},p){
 const {activity,seed}=p;
 b.joint(16);
 if(activity==='meal'){
  b.tube([-.017,.007,0],[.126,0,0],.008,0xb7b9b1,.006,6);
  oval(.139,0,0,.033,.009,.021,0xe6dfce);
  oval(.139,.008,0,.021,.005,.015,0xcb5833);
 }else if(activity==='tea'){
  const glaze=seed%2?0xefd49e:0x6ab3b2;
  b.tube([0,-.052,0],[0,.058,0],.043,glaze,.049,12);
  b.tube([0,.059,0],[0,.061,0],.043,0x653b25,.043,12);
  b.line([[-.041,.034,0],[-.079,.03,0],[-.077,-.026,0],[-.041,-.031,0]],.008,glaze);
 }else if(activity==='tv'){
  b.box(0,0,.036,.056,.024,.189,0x282729);
  for(let i=0;i<4;i++)b.box(0,.014,.058+i*.018,.037,.007,.009,i===3?0xbc3831:0x929599);
 }else if(activity==='paper'||activity==='book'){
  const paper=activity==='paper',w=paper?.278:.154,h=paper?.336:.225;
  const cloth=seed%2?0x8d3026:0x26534e;
  for(const a of [-1,1])b.at(0,0,a*.282,()=>{
   if(paper){
    b.light(1);
    // Evening Petersburg, from the same print atlas as the notices downstairs.
    b.rect(a*w/2,0,0,w,h,0xf6e7ca,'plain',a<0?[.003,.614,.193,.748]:[.003,.613,.194,.708]);
    b.light(0);
   }else{
    b.box(a*w/2,0,0,w,h,.024,0xf5dfb5);
    b.box(a*w/2,0,.015,w+.005,h+.009,.009,cloth);
    for(const y of [-.084,.084])b.rect(a*w/2,y,.021,w-.038,.004,brass);
    b.rect(a*w/2,.029,.022,.077,.018,brass);
   }
  });
  if(!paper){
   b.joint(17);b.rect(.075,0,-.016,.15,.214,0xffedc4);
  }
 }else if(activity==='dig'){
  b.tube([0,.02,0],[0,-.316,.072],.018,0xe1a535,.019);
  b.box(0,-.352,.08,.135,.144,.034,0xb92d1e);
 }else if(activity==='ladies'&&seed%2===0){
  b.joint(0);
  b.box(-.378,.026,-.144,.231,.245,.109,0x693b2c);
  b.box(-.378,.105,-.085,.235,.078,.013,0x865342);
  b.box(-.378,.074,-.074,.036,.025,.009,brass);
  for(const z of [-.11,-.176])b.line([[-.454,.119,z],[-.434,.246,z],[-.322,.246,z],[-.299,.119,z]],.012,0x482c21);
 }
}

export function figure(profile){
 const root=new T.Group(),b=builder(root,()=>null),tools=tailor(b);
 outfit(b,tools,profile);
 portrait(b,tools,profile);
 props(b,tools,profile);
 b.flush();
 const geo=root.children[0].geometry;
 // The CPU sees joint-local vertices, so include the full range of motion.
 geo.boundingSphere=new T.Sphere(new T.Vector3(),1.21);
 return geo;
}
