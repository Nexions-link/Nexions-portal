// Neither the entered code nor the decrypted scene is persisted in browser storage.
const read=async(name,signal,number)=>{
 const r=await fetch('./assets/'+number+'/'+name+'.bin?v='+(number===41?'25-cabinet1':'46-windows1'),{signal});
 if(!r.ok)throw Error('download');
 return new Uint8Array(await r.arrayBuffer())
};
export async function unlock(digits,signal,onLoad,number=46){
 const door=await read('door',signal,number);
 if(door.length!==45)throw Error('damaged');
 const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(digits),'PBKDF2',false,['deriveKey']);
 const key=await crypto.subtle.deriveKey({name:'PBKDF2',iterations:600000,hash:'SHA-256',salt:door.slice(0,16)},k,{name:'AES-GCM',length:256},false,['decrypt']);
 const open=data=>crypto.subtle.decrypt({name:'AES-GCM',iv:data.subarray(0,12)},key,data.subarray(12));
 let length;
 try{length=new Uint8Array(await open(door.subarray(16)))[0]}
 catch(e){if(e.name==='OperationError')return null;throw e}
 if(signal.aborted)return null;
 onLoad();
 const pieces=await Promise.all(Array.from({length},(_,i)=>read(i,signal,number)));
 return open(new Uint8Array(await new Blob(pieces).arrayBuffer()))
}

export function pad(panel,enter,selected=()=>46){
 const message=panel.querySelector('[role=status]'),keys=panel.querySelector('.numbers');
 const dots=panel.querySelectorAll('i'),hint='Введите код доступа';
 let code='',pending;
 function paint(msg=hint){
  dots.forEach((v,i)=>v.classList.toggle('filled',i<code.length));
  message.textContent=msg;
  keys.setAttribute('aria-busy',String(!!pending))
 }
 function clear(){
  pending?.abort();pending=null;code='';paint()
 }
 async function press(char){
  if(panel.hidden||pending)return;
  if(char==='Backspace')code=code.slice(0,-1);
  else if(char==='Delete')code='';
  else if(/^\d$/.test(char))code+=char;
  else return;
  paint();if(code.length<dots.length)return;
  if(!globalThis.crypto?.subtle){code='';paint('Откройте игру по HTTPS');return}
  pending=new AbortController();
  const {signal}=pending;
  const digits=code;code='';paint('Проверяем код…');
  try{
   const payload=await unlock(digits,signal,()=>paint('Открываем квартиру…'),selected());
   if(signal.aborted)return;
   if(!payload){pending=null;paint('Код не подошёл. Попробуйте ещё раз.');return}
   const {makeNeighbor}=await import('./neighbor.js?v=46-windows1');
   if(signal.aborted)return;
   const scene=await makeNeighbor(payload);
   if(signal.aborted){scene.dispose();return}
   pending=null;enter(scene)
  }catch(e){
   if(signal.aborted)return;
   console.error(e);clear();paint('Сбой загрузки. Введите код ещё раз.')
  }
 }
 for(const k of ['1','2','3','4','5','6','7','8','9','Delete','0','Backspace']){
  const b=document.createElement('button');
  b.type='button';b.textContent=k==='Backspace'?'⌫':k==='Delete'?'Сброс':k;
  if(k==='Backspace')b.setAttribute('aria-label','Стереть цифру');
  if(k.length>1)b.className='aux';
  b.onclick=()=>press(k);keys.append(b)
 }
 return {clear,press}
}
