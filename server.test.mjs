import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {makeServer} from './server.mjs';
test('public assets, real HTTP multiplayer, same-window simultaneous commands, privacy and resume',async t=>{
 const server=makeServer().listen(0,'127.0.0.1');await once(server,'listening');
 t.after(()=>server.close());
 const root='http://127.0.0.1:'+server.address().port;
 async function call(path,body,token,origin){
  const headers={};if(body!==undefined)headers['Content-Type']='application/json';
  if(token)headers.Authorization='Bearer '+token;
  if(origin)headers.Origin=origin;
  const r=await fetch(root+path,{method:body===undefined?'GET':'POST',headers,body:body===undefined?undefined:JSON.stringify(body)});
  return {status:r.status,x:r.headers.get('content-type').includes('json')?await r.json():await r.text()};
 }
 assert.match((await call('/')).x,/Семь/);
 assert.equal((await call('/api/state')).status,401);
 assert.equal((await call('/api/create',{nick:'Друг'},null,'https://other.invalid')).status,403);
 assert.equal(Object.keys((await call('/api/catalog')).x.cards).length,80);
 const a=await call('/api/create',{nick:'Лиса'});assert.equal(a.status,201);
 const code=a.x.state.code;
 const b=await call('/api/join',{nick:'Лось',code}),c=await call('/api/join',{nick:'Ёж',code});
 const group=[a,b,c].map(x=>x.x);
 assert.equal((await call('/api/start',{},b.x.token)).status,403);
 const r=await call('/api/start',{},a.x.token);assert.equal(r.status,200);assert.equal(r.x.game.phase,'side');
 const window=r.x.game.window;
 const sides=await Promise.all(group.map(({token},i)=>call('/api/move',{window,command:{kind:'side',side:i?'night':'day'}},token)));
 assert.ok(sides.every(x=>x.status===200));
 const views=await Promise.all(group.map(({token})=>call('/api/state',undefined,token).then(r=>r.x.game)));
 assert.ok(views.every(v=>v.choices.length===7));
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)if(i!==j){
  for(const z of views[j].choices)assert.ok(!JSON.stringify(views[i]).includes(z.uid));
 }
 assert.equal((await call('/api/move',{window,command:{kind:'sell',uid:views[0].choices[0].uid}},a.x.token)).status,409);
 const submit=(i,uid=views[i].choices[0].uid)=>call('/api/move',{window:views[i].window,command:{kind:'sell',uid}},group[i].token);
 assert.equal((await submit(0,views[1].choices[0].uid)).status,409);
 assert.equal((await submit(0)).status,200);
 const reader=(await call('/api/state',undefined,b.x.token)).x.game;
 assert.equal(reader.boards[0].committed,true);assert.ok(!JSON.stringify(reader).includes(views[0].choices[0].uid));
 assert.ok((await Promise.all([submit(1),submit(2)])).every(x=>x.status===200));
 const reconnect=(await call('/api/state',undefined,a.x.token)).x.game;
 assert.equal(reconnect.turn,2);assert.equal(reconnect.choices.length,6);
 assert.ok(reconnect.boards.every(b=>b.coins===6));
});
