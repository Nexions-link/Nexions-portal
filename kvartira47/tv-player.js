import {VideoTexture,LinearFilter} from './vendor/three.js';

export function tvLevel(x,z,room){
 if(room!=='Гостиная'&&room!=='Прихожая')return 0;
 const d=Math.hypot(x-3.35,z-.96);
 const gain=Math.max(0,1-Math.max(0,d-.5)/4.3);
 return .78*gain*gain*(room==='Прихожая'?.31:1);
}

// Created only by the power button, so entering the game requests no media.
export function makeTvPlayer({connect,update,onError,src}){
 let video,texture,track,wanted=false,playing=false,failed=false,revision=0;
 function initialize(){
  video=document.createElement('video');
  video.playsInline=true;video.setAttribute('playsinline','');
  video.loop=true;video.preload='none';
  video.disablePictureInPicture=true;
  // Keep the source inline in the document (including on WebKit).
  video.setAttribute('aria-hidden','true');video.tabIndex=-1;
  video.style.cssText='position:fixed;left:0;top:0;width:1px;height:1px;opacity:.001;pointer-events:none';
  document.body.appendChild(video);
  texture=new VideoTexture(video);
  texture.minFilter=texture.magFilter=LinearFilter;
  track=connect(video);
  video.src=typeof src==='function'?src():src;
  video.addEventListener('loadeddata',update);
  video.addEventListener('playing',update);
  video.addEventListener('error',()=>{
   if(!wanted)return;
   failed=true;playing=false;update();onError();
  });
 }
 function sync(enabled,near,level,audible){
  if(!video)return;
  const gain=enabled&&near&&audible?level:0;
  if(track)track(gain);
  else {
   video.muted=gain<.01;
   video.volume=Math.min(1,gain);
  }
  const go=enabled&&near&&wanted&&!failed;
  if(go===playing)return;
  playing=go;const turn=++revision;
  if(go)video.play().catch(error=>{
   if(revision!==turn)return;
   if(error.name==='AbortError'){playing=false;return;}
   failed=true;playing=false;update();onError();
  });else video.pause();
 }
 function power(on,{near,level,audible}){
  wanted=on;
  if(on){
   if(!video)initialize();
   else {
    const next=typeof src==='function'?src():src;
    if(next&&next!==video.getAttribute('src'))video.src=next;
    else if(failed)video.load();
   }
   failed=false;
  }
  sync(on,near,level,audible);
  if(!on&&video&&video.readyState>0)video.currentTime=0;
  update();
 }
 function unload(){
  wanted=false;failed=false;
  if(video){
   sync(false,false,0,false);
   video.removeAttribute('src');video.load();
  }
  update();
 }
 return {power,sync,unload,get texture(){return texture},get ready(){return !!(wanted&&!failed&&video?.readyState>=2)}};
}
