import * as T from '../vendor/three.js';

// Each resident (clothes, hands, head and props included) takes one draw.
// Positions are local to the corresponding joint. The yard's material
// uniforms supply the same sunlight, fog, lamps and headlights as the street.
const vertexShader=`
 attribute float joint,energy;
 attribute vec3 tint;
 uniform mat4 joints[18];
 varying vec3 pos,N,paint;
 varying vec2 st;
 varying float watts;
 void main(){
  mat4 world=modelMatrix*joints[int(joint)];
  pos=(world*vec4(position,1.)).xyz;
  N=normalize(mat3(world)*normal);
  paint=tint;watts=energy;st=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
 }`;
const surface=`
 uniform float room,screen;
 uniform sampler2D paper;
 void main(){
  vec3 n=normalize(N),v=normalize(cameraPosition-pos);
  if(dot(n,v)<0.)n=-n;
  vec3 base=paint;
  if(watts>.99)base*=texture2D(paper,st).rgb;
  else if(watts>.46){
   // Small scattered flowers on cotton, using the garment's own UVs.
   vec2 p=st*vec2(16.,9.);
   p.x+=.5*mod(floor(p.y),2.);
   vec2 f=fract(p)-.5;
   float d=length(f)+.051*cos(5.*atan(f.y,f.x));
   base=mix(base,vec3(.99,.83,.62),.63*(1.-smoothstep(.116,.21,d)));
  }
  vec3 col;
  if(room>0.){
   float bulb=smoothstep(.58,.79,room+night*.48);
   vec3 skyFill=vec3(.77,.84,.94)*(.18+.82*day);
   vec3 lamp=vec3(1.12,.82,.54)*bulb*(1.-.79*day);
   float key=max(0.,dot(n,normalize(vec3(.28,.84,.46))));
   col=base*(skyFill*(.76+.24*n.y)+lamp*(.48+.6*key));
   col+=base*screen*vec3(.31,.57,1.)*(.63+.37*n.y);
   col+=vec3(.16,.116,.075)*bulb*pow(1.-max(0.,dot(n,v)),3.);
  }else{
   col=light(base,n,.67+.33*smoothstep(.0,.58,pos.y),0.);
   // Diffuse spill from the lit windows on faces in the centre of the yard.
   col+=base*night*vec3(.34,.207,.119)*(.65+.35*n.y)*smoothstep(.01,.91,pos.y);
  }
  gl_FragColor=vec4(air(col,pos),1.);
 }`;
export function actorMaterial(glsl,shared,paper,joints,room){
 return new T.ShaderMaterial({
  uniforms:{...shared,paper:{value:paper},joints:{value:joints},room:{value:room},screen:{value:0}},
  vertexShader,fragmentShader:glsl+surface,side:T.DoubleSide
 });
}
