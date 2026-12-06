import http from 'node:http';
import fs from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {randomBytes,randomInt} from 'node:crypto';
import {beginGame,move,view,CATALOG} from './rules.mjs';
const web=new URL('./public/',import.meta.url);
const assets=new Map([['/',['index.html','text/html']],['/index.html',['index.html','text/html']],['/ui.js',['ui.js','text/javascript']],['/game.css',['game.css','text/css']],['/mine.svg',['mine.svg','image/svg+xml']]]);
const HEX='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const code=()=>Array.from({length:6},()=>HEX[randomInt(HEX.length)]).join('');
const secret=()=>randomBytes(24).toString('base64url');
function err(status,code){throw Object.assign(new Error(code),{status,code});}
function text(input,min,max){
 if(typeof input!=='string')err(400,'bad_nick');
 const a=input.normalize('NFKC').trim().replace(/\s+/gu,' ');
 if([...a].length<min||[...a].length>max||/[\p{Cc}\p{Cf}]/u.test(a))err(400,'bad_nick');
 return a;
}
function json(res,status,body){
 res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(body));
}
async function body(req){
 if(!(req.headers['content-type']||'').toLowerCase().startsWith('application/json'))err(415,'json_required');
 let length=0;const chunks=[];
 for await(const b of req){length+=b.length;if(length>4096)err(413,'request_too_large');chunks.push(b);}
 let x;try{x=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{err(400,'invalid_json');}
 if(!x||typeof x!=='object'||Array.isArray(x))err(400,'invalid_json');return x;
}
function time(){return Date.now();}
export function makeServer({now=time}={}){
 const rooms=new Map(),sessions=new Map(),rates=new Map();
 function clean(){
  const t=now();
  for(const [k,r] of rooms)if(t-r.updated>4*60*60*1000){for(const p of r.members)sessions.delete(p.token);rooms.delete(k);}
  for(const [k,v] of rates)if(t-v.since>60_000)rates.delete(k);
 }
 function throttle(key,max){
  const t=now(),v=rates.get(key);
  if(!v&&rates.size>=6000)err(429,'busy');
  const row=(!v||t-v.since>60_000)?{since:t,hits:0}:v;rates.set(key,row);
  if(++row.hits>max)err(429,'slow_down');
 }
 function sameOrigin(req){
  const o=req.headers.origin;if(typeof o!=='string')return;
  try {const x=new URL(o);if(x.host!==req.headers.host)err(403,'origin_denied');}
  catch {err(403,'origin_denied');}
 }
 function getIdentity(req){
  const token=(req.headers.authorization||'').match(/^Bearer ([A-Za-z0-9_-]{32})$/)?.[1];
  const s=sessions.get(token);if(!s)err(401,'session_lost');
  const room=rooms.get(s.code),p=room?.members.find(m=>m.id===s.id);
  if(!p)err(401,'session_lost');
  throttle('member:'+p.id+(req.method==='GET'?':read':':write'),req.method==='GET'?120:90);p.seen=now();
  return {room,p};
 }
 function project(room,p){
  return {
   code:room.code,host:room.host,you:p.id,revision:room.revision,
   members:room.members.map(m=>({id:m.id,name:m.name,online:now()-m.seen<40_000})),
   game:room.game?view(room.game,p.id):null
  };
 }
 function join(room,nick){
  if(room.game)err(409,'already_started');
  if(room.members.length>=10)err(409,'room_full');
  if(room.members.some(p=>p.name.toLocaleLowerCase('ru')===nick.toLocaleLowerCase('ru')))err(409,'nick_taken');
  const p={id:randomBytes(10).toString('hex'),token:secret(),name:nick,seen:now()};
  room.members.push(p);if(!room.host)room.host=p.id;
  room.updated=now();room.revision++;sessions.set(p.token,{id:p.id,code:room.code});
  return {token:p.token,state:project(room,p)};
 }
 async function api(req,res,url){
  sameOrigin(req);clean();
  const method=req.method,route=url.pathname;
  if(route==='/health'&&method==='GET')return json(res,200,{ok:true,service:'nbg-deepline',version:'0.1.0'});
  if(route==='/api/catalog'&&method==='GET')return json(res,200,CATALOG);
  if(method==='POST'&&(route==='/api/create'||route==='/api/join')){
   throttle('entry:'+req.socket.remoteAddress,90);
   const request=await body(req),nick=text(request.nick,2,20);
   if(route==='/api/create'){
    if(rooms.size>=80)err(429,'room_limit');
    let c=code();while(rooms.has(c))c=code();
    const room={code:c,host:null,updated:now(),members:[],revision:0,game:null};
    const result=join(room,nick);rooms.set(c,room);
    return json(res,201,result);
   }
   const c=typeof request.code==='string'?request.code.toUpperCase().trim():'';
   const room=rooms.get(c);if(!room)err(404,'room_not_found');
   return json(res,200,join(room,nick));
  }
  const {room,p}=getIdentity(req);
  if(route==='/api/state'&&method==='GET')return json(res,200,project(room,p));
  if(method!=='POST')err(405,'method_denied');
  const request=await body(req);
  if(route==='/api/start'){
   if(p.id!==room.host)err(403,'host_only');
   if(room.game)err(409,'already_started');
   if(room.members.length<3)err(409,'not_enough_players');
   const i=request.first===undefined?0:room.members.findIndex(x=>x.id===request.first);
   if(i<0)err(400,'bad_first');
   room.game=beginGame(room.members,{first:i});
  }else if(route==='/api/move'){
   if(!room.game)err(409,'not_started');
   if(request.revision!==room.revision)err(409,'state_changed');
   room.game=move(room.game,p.id,request.command);
  }else if(route==='/api/leave'){
   if(room.game)err(409,'already_started'); // preserve active seats for reconnection
   room.members=room.members.filter(x=>x!==p);sessions.delete(p.token);
   if(!room.members.length)rooms.delete(room.code);else if(room.host===p.id)room.host=room.members[0].id;
   room.updated=now();room.revision++;return json(res,200,{left:true});
  }else err(404,'missing_route');
  room.updated=now();room.revision++;
  return json(res,200,project(room,p));
 }
 return http.createServer(async(req,res)=>{
  try{
   const url=new URL(req.url,'http://127.0.0.1');
   if(url.pathname==='/health'||url.pathname.startsWith('/api/'))return await api(req,res,url);
   const asset=assets.get(url.pathname);if(!asset||!['GET','HEAD'].includes(req.method))err(404,'not_found');
   const data=await fs.readFile(new URL(asset[0],web)).catch(()=>err(404,'not_found'));
   res.writeHead(200,{'Content-Type':asset[1]+'; charset=utf-8','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"});
   res.end(req.method==='HEAD'?undefined:data);
  }catch(e){if(!res.headersSent)json(res,e.status??(e.code?409:500),{error:e.code||'server_error'});else res.end();}
 });
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 makeServer().listen(Number(process.env.PORT)||10000,'0.0.0.0',()=>console.log('Глубинный штрек: server ready'));
}
