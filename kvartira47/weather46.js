// Fixed city centre, never GPS or an address. Model data: Open-Meteo (CC BY 4.0).
export const weatherURL='https://api.open-meteo.com/v1/forecast?latitude=59.94&longitude=30.31&current=weather_code%2Ccloud_cover%2Crain%2Cshowers%2Csnowfall%2Csnow_depth%2Cwind_speed_10m%2Cwind_direction_10m%2Ctemperature_2m%2Cvisibility&wind_speed_unit=ms&timeformat=unixtime&timezone=UTC&forecast_days=1';
export const freshness=75*60e3;
const cadence=15*60e3,retry=3*60e3,key='k47.spbWeather46.v1';
const cap=(x,a,b)=>Math.min(b,Math.max(a,x));
const num=(x,otherwise=0)=>Number.isFinite(x)?x:otherwise;
const codes=new Set([0,1,2,3,45,48,51,53,55,56,57,61,63,65,66,67,71,73,75,77,80,81,82,85,86,95,96,99]);
export function parseWeather(value,now=Date.now()){
 if(!value||!Number.isFinite(value.time)||!codes.has(value.weather_code))return null;
 const age=now-value.time*1000;
 if(age>freshness||age< -20*60e3)return null;
 return value
}
export function weatherLook(sample,time){
 const cloud=sample?cap(num(sample.cloud_cover,50)/100,0,1):.45;
 const code=sample?.weather_code??0;
 const get=(...keys)=>keys.map(k=>Math.max(0,num(sample?.[k]))).reduce((a,b)=>a+b,0);
 const snowCode=[71,73,75,77,85,86].includes(code),rainCode=(code>=51&&code<=67)||(code>=80&&code<=82)||code>=95;
 const snow=cap(Math.sqrt(get('snowfall'))*.8+(snowCode?.26:0),0,1);
 const rain=cap(Math.sqrt(get('rain','showers'))*.25+(rainCode?.22:0),0,1);
 const mist=(code===45||code===48)?.79:cap(1-num(sample?.visibility,12000)/6200,0,.68);
 const cover=sample&&Number.isFinite(sample.snow_depth)?cap(Math.sqrt(get('snow_depth')/.075),0,1):time.season==='winter'?.77:0;
 const wind=cap(num(sample?.wind_speed_10m)/12,0,1)*Math.sin(num(sample?.wind_direction_10m)*Math.PI/180);
 const label=code>=95?'гроза':snow&&rain?'снег с дождём':snow?'снег':rain?(code>=51&&code<=57?'морось':'дождь'):mist>.42?'туман':cloud>=.76?'пасмурно':cloud>=.38?'облачно':cloud>=.16?'малооблачно':'ясно';
 return {cloud,snow,rain,mist,cover,wind,label}
}
export function makeWeatherFeed({fetcher=(...args)=>globalThis.fetch(...args),now=Date.now,
 storage,timeout=20000,onChange=()=>{}}={}){
 let next=0,pending=null,active=false,sample=null,source='idle';
 const state=()=>({sample:parseWeather(sample,now()),source});
 function publish(){try{onChange(state())}catch(error){console.warn('Weather UI:',error)}}
 function start(){
  if(active)return;active=true;
  try{
   const cached=JSON.parse(storage?.getItem(key)??'null');
   if(parseWeather(cached?.data,now())){
    sample=cached.data;source='cache';if(Number.isFinite(cached.fetched)&&cached.fetched<=now())next=cached.fetched+cadence;
   }
  }catch{}
  publish();return poll()
 }
 async function poll(){
  if(!active)return;
  if(sample&&!parseWeather(sample,now())){sample=null;source='unavailable';publish()}
  if(pending||now()<next)return;
  const controller=pending=new AbortController();
  const timer=setTimeout(()=>controller.abort(),timeout);
  try{
   if(!sample){source='loading';publish()}
   const response=await fetcher(weatherURL,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'});
   if(!active||controller.signal.aborted)throw Error('expired request');
   if(!response.ok)throw Error('weather HTTP '+response.status);
   const data=parseWeather((await response.json()).current,now());
   if(!active||controller.signal.aborted)throw Error('expired request');
   if(!data)throw Error('weather data');
   sample=data;source='live';next=now()+cadence;
   try{storage?.setItem(key,JSON.stringify({data,fetched:now()}))}catch{}
   publish()
  }catch(error){
   if(!active)return;
   console.warn('Weather request:',error?.message??'unavailable');
   sample=parseWeather(sample,now());source=sample?'cache':'unavailable';next=now()+retry;
   publish()
  }finally{clearTimeout(timer);if(pending===controller)pending=null}
 }
 return {start,poll,state,dispose(){active=false;pending?.abort()}}
}
