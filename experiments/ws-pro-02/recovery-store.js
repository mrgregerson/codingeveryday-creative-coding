import {validateProject} from './project-store.js';
export const DRAFT_LIMIT=12,DRAFT_DELAY=800;
function database(){return new Promise((resolve,reject)=>{if(!globalThis.indexedDB){reject(Error('Recovery storage unavailable.'));return}const r=indexedDB.open('ced-wspro-recovery',1);r.onupgradeneeded=()=>r.result.createObjectStore('drafts',{keyPath:'id'});r.onblocked=()=>reject(Error('Recovery database blocked.'));r.onerror=()=>reject(r.error);r.onsuccess=()=>{r.result.onversionchange=()=>r.result.close();resolve(r.result)}})}
async function tx(mode,operation){const db=await database();try{return await new Promise((resolve,reject)=>{const t=db.transaction('drafts',mode),s=t.objectStore('drafts');let result,reason;t.oncomplete=()=>resolve(result);t.onabort=()=>reject(reason||t.error||Error('Recovery transaction failed.'));const done=x=>{result=x};const fail=e=>{reason=e;try{t.abort()}catch{reject(e)}};try{operation(s,done,fail)}catch(e){fail(e)}})}finally{db.close()}}
export const recoveryStore={
 list:()=>tx('readonly',(s,done)=>{const r=s.getAll();r.onsuccess=()=>done(r.result.sort((a,b)=>b.updated-a.updated))}),
 get:id=>tx('readonly',(s,done)=>{const r=s.get(id);r.onsuccess=()=>done(r.result||null)}),
 save:(id,project,baseId,baseRevision)=>{const clean=validateProject(project);return tx('readwrite',(s,done,fail)=>{const r=s.getAllKeys();r.onsuccess=()=>{try{if(r.result.length>=DRAFT_LIMIT&&!r.result.includes(id))throw Error('Recovery limit reached. Export or remove an older recovery draft.');const w=s.put({id,project:clean,baseId,baseRevision,updated:Date.now()});w.onsuccess=()=>done(true)}catch(e){fail(e)}}})},
 remove:id=>tx('readwrite',(s,done)=>{const r=s.delete(id);r.onsuccess=()=>done(true)})
};
// Serialize writes and removals; never overwrite the explicit project store.
export function createDraftQueue(store=recoveryStore){let tail=Promise.resolve();return (operation,...args)=>{const next=tail.then(()=>store[operation](...args));tail=next.catch(()=>{});return next}}
