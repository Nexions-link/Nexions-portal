// The clip is never uploaded. Keep it in this browser's origin storage.
const key='tape';
function open(){
 return new Promise((ok,fail)=>{
  const conn=indexedDB.open('kvartira47-cassette',1);
  conn.onupgradeneeded=()=>conn.result.createObjectStore('local');
  conn.onsuccess=()=>ok(conn.result);
  conn.onerror=()=>fail(conn.error);
 });
}
async function request(mode,operation){
 const db=await open();
 try{
  return await new Promise((ok,fail)=>{
   const tx=db.transaction('local',mode);
   const cmd=operation(tx.objectStore('local'));
   tx.oncomplete=()=>ok(cmd.result);
   tx.onabort=tx.onerror=()=>fail(tx.error||cmd.error);
  });
 }finally{db.close();}
}
export const loadCassette=()=>request('readonly',store=>store.get(key));
export const storeCassette=(blob)=>request('readwrite',store=>store.put(blob,key));
export const eraseCassette=()=>request('readwrite',store=>store.delete(key));
