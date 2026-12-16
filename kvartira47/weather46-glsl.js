// Applied to the two exterior surfaces only. Interior weather comes from the
// existing baked diffuse daylight, not a screen overlay or indoor particles.
export const weatherGLSL=`
 uniform vec4 meteo;  // cloud, mist, rain, snow
 uniform vec4 climate; // daylight, twilight, cover, signed wind
 uniform float weatherTime;
 float softNoise(vec2 p){
  vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(noise(i),noise(i+vec2(1.,0.)),f.x),mix(noise(i+vec2(0.,1.)),noise(i+1.),f.x),f.y);
 }
 float precip(vec2 p,float amount,float snowy,float layer){
  float t=weatherTime;
  vec2 grid=mix(vec2(9.,2.8),vec2(4.4,4.7),snowy)*layer;
  p.x+=p.y*climate.w*mix(.24,.41,snowy);
  p*=grid;
  p.y+=t*mix(6.6,1.22,snowy)*layer;
  p.x-=t*climate.w*.15*layer;
  vec2 cell=floor(p),f=fract(p);
  float seed=noise(cell+layer*16.1);
  if(seed>amount*.72)return 0.;
  float x=.15+.70*noise(cell+5.23);
  float y=.15+.70*noise(cell+7.61);
  if(snowy>.5){
   x+=.10*sin(t*1.6+seed*17.);
   return 1.-smoothstep(.043,.142,length((f-vec2(x,y))*vec2(1.,.89)));
  }
  return (1.-smoothstep(.012,.065,abs(f.x-x)))*(1.-smoothstep(.09,.34,abs(f.y-y)));
 }
 vec3 falling(vec3 col,vec3 v);
 vec3 outside46(vec3 col,vec2 uv,vec3 p){
  float day=climate.x,cloud=meteo.x,mist=meteo.y;
  float skyMask=smoothstep(.57,.69,uv.y);
  float turf=1.-smoothstep(.432,.49,uv.y);
  float green=smoothstep(.003,.084,col.g-col.r*.89)*smoothstep(.008,.11,col.g-col.b);
  float snowMask=turf*green*climate.z;
  col=mix(col,vec3(.78,.848,.887)+.11*(col.g-.5),snowMask*.97);
  float luma=dot(col,vec3(.2126,.7152,.0722));
  float stratus=.67+softNoise(vec2(uv.x*13.+weatherTime*.007,uv.y*8.))*.17;
  col=mix(col,mix(vec3(luma*.88),vec3(stratus*.92,stratus*.969,stratus),skyMask),cloud*.83);
  col=mix(col,vec3(.72,.767,.817),mist*(.55+.29*(1.-turf)));
  vec3 late=vec3(.179,.239,.361);
  col*=mix(late,vec3(1.),.92*day+.073*climate.y);
  col+=vec3(.09,.044,.02)*climate.y*(1.-cloud*.71)*skyMask;
  return falling(col,normalize(p-cameraPosition));
 }
 vec3 falling(vec3 col,vec3 v){
  float day=climate.x;
  if(meteo.z+meteo.w>.008){
   vec2 worldView=vec2(atan(v.z,v.x)*9.,v.y*13.);
   float rain=0.,snow=0.;
   if(meteo.z>.008)rain=precip(worldView,meteo.z,0.,1.)+.46*precip(worldView+vec2(8.82,2.1),meteo.z,0.,.61);
   if(meteo.w>.008)snow=precip(worldView,meteo.w,1.,1.)+.60*precip(worldView+vec2(4.16,7.19),meteo.w,1.,.63);
   col=mix(col,vec3(.60,.72,.83)*mix(.60,1.,day),min(.68,.46*rain));
   col=mix(col,vec3(.87,.93,1.)*mix(.61,1.,day),min(.89,.68*snow));
  }
  return col;
 }`;
