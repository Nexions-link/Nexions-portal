const timeZone='Europe/Moscow';
const read=new Intl.DateTimeFormat('en-GB',{timeZone,year:'numeric',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
const rad=Math.PI/180;
const smooth=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)};
export const circuits=['hall','living','kitchen','bath','bedroom'];
export function roomIndex(x,z){
 return x>6.27?4:x<2.72&&z<3?2:x<1.57?3:x>2.72&&z<3.95?1:0;
}
export function localTime(date=new Date()){
 const {year,month,day,hour,minute,second}=Object.fromEntries(read.formatToParts(date).filter(x=>x.type!=='literal').map(x=>[x.type,+x.value]));
 const fractional=hour+minute/60+second/3600;
 const ordinal=(Date.UTC(year,month-1,day)-Date.UTC(year,0,0))/86400000;
 // Approximate solar height for Saint Petersburg (no network or geolocation).
 const dec=23.44*rad*Math.sin(2*Math.PI*(ordinal-81)/365.2422);
 const ha=(15*(fractional-12)+30.31-45)*rad,lat=59.94*rad;
 const sun=Math.asin(Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(ha))/rad;
 const daylight=smooth(-7,10,sun),twilight=smooth(-11,-1,sun)*(1-smooth(1,12,sun));
 return {hour:fractional,hands:[fractional*Math.PI/6,(minute+second/60)*Math.PI/30,second*Math.PI/30],
  daylight,twilight,season:month===12||month<=2?'winter':month<=5?'spring':month<=8?'summer':'autumn',autoLights:hour>=18||hour<6||daylight<.29};
}
export function circuitOn(states,id,time){return states[id]??time.autoLights}
