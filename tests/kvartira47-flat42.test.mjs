import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {floorSpawn,stairAim} from '../kvartira47/stair-route.js';
import {spaces,roomAt} from '../kvartira47/flat42/plan.js';
import {movements} from '../kvartira47/flat42/apartment.js';
import {model} from '../kvartira47/flat42/model.js';
import {atlasSize} from '../kvartira47/flat42/geometry.js';

const g=model(),walk=movements(g);
const entry=walk.jump('Прихожая');

test('42 opens on the first floor and the return position faces its door',()=>{
 const hit=stairAim({...floorSpawn(1),x:2.305,z:4.576,pitch:-.182},0,0);
 assert.equal(hit.number,42);
 assert.equal(hit.id,'knock');
 assert.equal(walk.label('out'),'Выйти в парадную');
 assert.ok(entry.neighbor && walk.free(entry.x,entry.z));
});

test('the hall, kitchen and all map destinations are connected on foot',()=>{
 for(const [id,from,at] of [
  ['balcony',{x:5.74,z:-1.42},[6.8,-1.28]],
  ['wc',{x:4.78,z:4.18},[5.474,4.84]]
 ]){
  assert.equal(walk.free(...at),false);
  assert.equal(walk.act(id,from),undefined);
  walk.tick(1,from);
  assert.ok(walk.free(...at),id);
  assert.match(walk.act(id,{x:at[0],z:at[1]}),/Отойдите/);
 }
 const stride=512,step=.044;
 const queue=[0],seen=new Set(queue);
 for(const point of queue){
  for(const p of [point-1,point+1,point-stride,point+stride]){
   if(seen.has(p))continue;
   const j=Math.round(p/stride),i=p-stride*j;
   if(!walk.free(entry.x+i*step,entry.z+j*step,.173))continue;
   queue.push(p);seen.add(p);
  }
 }
 assert.equal(spaces.length,9);
 for(const [name] of spaces){
  const {x,z}=walk.jump(name);
  assert.ok(walk.free(x,z),name);
  assert.equal(spaces[roomAt(x,z)][0],name);
  assert.ok(seen.has(Math.round((x-entry.x)/step)+stride*Math.round((z-entry.z)/step)),name);
 }
 assert.equal(walk.free(3.08,2.03),false);
 assert.equal(walk.free(4.55,-2.82),false);
 assert.equal(walk.free(8.383,4.488),false);
 for(const id of ['balcony','wc']){walk.act(id,entry);walk.tick(1,entry)}
});

test('separate office blinds, folding shower curtain and independent lights',()=>{
 assert.match(walk.label('tulleStudyL'),/Опустить/);
 assert.match(walk.label('tulleStudyR'),/Поднять/);
 assert.match(walk.label('tulleBath'),/Закрыть/);
 walk.act('tulleStudyR',entry);walk.act('tulleBath',entry);walk.tick(1,entry);
 assert.match(walk.label('tulleStudyR'),/Опустить/);
 assert.match(walk.label('tulleBath'),/Открыть/);
 for(const i of [0,1,2,4,5,6,7,8]){
  const k='light'+i;
  walk.power({autoLights:true});
  assert.match(walk.label(k),/Выключить/);
  walk.act(k,entry);
  assert.equal(walk.power({autoLights:true})[i],0);
  walk.act(k,entry);
  assert.equal(walk.power({autoLights:false})[i],1);
 }
});

test('finite batched geometry and matching baked WebP dimensions',()=>{
 const webp=readFileSync(new URL('../kvartira47/flat42/bounce.webp',import.meta.url));
 assert.equal(webp.toString('ascii',8,16),'WEBPVP8 ');
 assert.equal(webp.readUInt16LE(26)&16383,atlasSize);
 assert.equal(webp.readUInt16LE(28)&16383,atlasSize);
 for(const b of g.batches.values()){
  const n=b.pos.length/3;
  assert.ok(b.pos.every(Number.isFinite)&&b.norm.every(Number.isFinite));
  assert.equal(b.lm.length,2*n);
  assert.ok(b.lm.every(x=>x>=0&&x<=1));
  assert.ok(b.idx.every(i=>i>=0&&i<n));
 }
});
