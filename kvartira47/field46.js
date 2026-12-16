import * as T from './vendor/three.js';
import {weatherGLSL} from './weather46-glsl.js?v=27';

// The three layers are seen through the same world-space rays in every room.
// The cylinder radius is independent of the height of the camera over the field.
const vertexShader=`
 varying vec3 world;
 void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  world=p.xyz;
  gl_Position=projectionMatrix*viewMatrix*p;
 }`;
const fragmentShader=`
 varying vec3 world;
 uniform sampler2D meadow,district,atmosphere;
 uniform float foliage;
 float noise(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
 ${weatherGLSL}
 vec3 band(float u,float v,float strip){
  return texture2D(atmosphere,vec2(clamp(u,.002,.998),.25*(strip+clamp(v,.005,.995)))).rgb;
 }
 void main(){
  vec3 ray=normalize(world-cameraPosition);
  float heading=atan(ray.z,ray.x);
  float pitch=asin(clamp(ray.y,-1.,1.));
  float day=climate.x,dusk=climate.y*(1.-smoothstep(.51,.845,climate.x));
  float cloud=meteo.x,wet=meteo.z,cover=climate.z;
  float over=smoothstep(.28,1.,cloud);
  float bloom=dusk*smoothstep(.045,.42,day)*(1.-over*.97);
  float u=.5+heading/2.4,v=(pitch+.03)/.668;
  float zen=smoothstep(.02,1.36,pitch);
  float drift=weatherTime*climate.w*.00008;
  vec3 low=band(u+drift,v,3.);
  vec3 orange=band(u,v,2.);
  vec3 after=band(u,v,1.);
  vec3 deep=band(u,v,0.);
  float veil=softNoise(vec2(heading*3.+drift*4.,pitch*11.))-.5;
  float haze=(low.r+low.g+low.b)/3.;
  vec3 night=mix(deep*vec3(.69,.75,.86),low*vec3(.80,.775,.758),over);
  night*=1.-.65*zen;
  vec3 evening=mix(after,orange,smoothstep(.03,.38,day));
  evening=mix(evening,low*vec3(.86,.87,.934),over);
  vec3 blue=mix(vec3(.882,.922,.963),vec3(.235,.511,.842),smoothstep(-.075,.87,pitch));
  vec3 grey=mix(vec3(.885,.902,.935),vec3(.577,.662,.765),smoothstep(.0,1.05,pitch));
  grey+=.44*(haze-.676)+.077*veil;
  float cloudMap=clamp(.65+(haze-.68)*1.84+veil*.17,0.,1.);
  vec3 clear=mix(blue,grey,mix(cloudMap*cloud,1.,over));
  vec3 sky=mix(night,clear,day);
  sky=mix(sky,evening,dusk*(1.-.38*over));
  sky+=vec3(.16,.098,.05)*bloom*exp(-5.*length(vec2(heading-.058,pitch-.01)));
  // Ground plane at a high-floor viewpoint, with real parallax as we walk.
  vec2 origin=cameraPosition.xz-vec2(6.78,3.38);
  vec2 ground=origin+ray.xz*(39.+cameraPosition.y)/max(.001,-ray.y);
  float h=atan(ground.y,ground.x),dip=atan(40.55,length(ground));
  vec3 soil=texture2D(meadow,vec2(h/3.76+.5,clamp(dip/1.14,0.,1.))).rgb;
  float frost=soil.g;
  float fieldDetail=(soil.r-.437)*1.125;
  vec3 grass=mix(vec3(.448,.397,.278),vec3(.309,.446,.223),foliage);
  grass+=fieldDetail*vec3(.98,.996,.82)+.046*(frost-.3);
  grass=mix(grass,vec3(.206,.168,.111),.735*(1.-smoothstep(.097,.406,soil.b)));
  grass=mix(grass,vec3(.761,.715,.637),.846*smoothstep(.538,.85,soil.b));
  vec3 snow=mix(vec3(.284,.303,.319),vec3(.884,.907,.943),smoothstep(.067,.81,frost));
  snow=mix(snow,vec3(.773,.809,.855)+.123*frost,smoothstep(.55,1.,cover)*.82);
  vec3 terrain=mix(grass,snow,smoothstep(.015,.94,cover))*(1.-.178*wet);
  float far=1.-smoothstep(.01,.25,dip);
  terrain=mix(terrain,vec3(.756,.797,.843),far*(.22+.15*cloud));
  vec3 unlit=terrain*mix(vec3(.079,.094,.163),vec3(.284,.273,.245),over)*(.853+.37*cover);
  vec3 field=mix(unlit,terrain,day);
  field*=1.-.145*smoothstep(.16,.78,dip);
  field+=dusk*terrain*vec3(.209,.169,.174);
  field+=vec3(.252,.102,.016)*bloom*exp(-3.86*length(vec2(heading-.058,pitch*.884)));
  // Cylindrical skyline, with correctly ordered terrain and roofs.
  vec2 horizon=origin+ray.xz*952.;
  float az=atan(horizon.y,horizon.x);
  float elevation=atan(952.*ray.y+cameraPosition.y-1.55,length(horizon));
  vec4 blocks=texture2D(district,vec2(az/3.76+.5,(.057-elevation)/.196));
  float luminance=dot(blocks.rgb,vec3(.25,.65,.1));
  float lamps=smoothstep(.57,.98,luminance);
  vec3 lit=blocks.rgb*(.938+.23*lamps)+night*.069;
  // Daylight washes out window lights and reveals the cool concrete façades.
  vec3 facades=vec3(.384,.421,.467)+blocks.rgb*.471-vec3(.268)*lamps;
  facades=mix(facades,vec3(.793,.818,.85),(.127+.127*cloud)*(.945+elevation*2.));
  vec3 city=mix(lit,facades,smoothstep(.09,.735,day));
  city=mix(city,city*vec3(.949,.752,.697)+vec3(.107,.064,.125),bloom*.81);
  city+=vec3(.253,.087,.019)*bloom*exp(-abs(az-.058)*6.);
  float edge=smoothstep(-.0175,-.0095,elevation);
  vec3 col=mix(field,sky,edge);
  col=mix(col,city,blocks.a);
  vec3 fog=mix(vec3(.28,.296,.345),vec3(.86,.884,.899),day);
  col=mix(col,fog,meteo.y*(.46+.47*smoothstep(-.47,-.02,pitch)));
  col=falling(col,ray)+.008*(noise(gl_FragCoord.xy)-.5);
  gl_FragColor=vec4(col,1.);
 }`;

export function landscape(scene,maps,windows,weather){
 const foliage={value:1};
 const uniforms={...weather,foliage};
 for(const key of ['meadow','district','atmosphere'])uniforms[key]={value:maps.get(key)};
 const material=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,side:T.BackSide,depthWrite:false});
 const dome=new T.Mesh(new T.SphereGeometry(21,32,20),material);
 dome.position.set(5,1.55,3);
 dome.renderOrder=1;scene.add(dome);
 return {
  update(frustum,actual){
   dome.visible=windows.some(box=>frustum.intersectsBox(box));
   foliage.value={summer:1,spring:.68,autumn:.36,winter:.045}[actual.season]??.69
  },
  dispose(){dome.geometry.dispose();material.dispose()}
 }
}

