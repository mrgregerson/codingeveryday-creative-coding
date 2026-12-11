import {ProjectTree,validatePath} from './project-tree.js';
import {decodeImage,validateImages} from './media-codec.js';
import {validateLearning} from './learning-progress.js';
export const FORMAT='ced-web-pro',VERSION=2,MAX_BACKUP=8_000_000;
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&(Object.getPrototypeOf(x)===Object.prototype||Object.getPrototypeOf(x)===null);
export function projectName(name){if(typeof name!=='string'||!name.trim()||name.trim().length>80||/[\x00-\x1f\x7f]/.test(name))throw Error('Enter a project name (1–80 characters).');return name.trim()}
export function validateProject(raw){
 if(!plain(raw)||raw.format!==FORMAT||![1,2,3,4].includes(raw.version)||!Array.isArray(raw.entries)||raw.entries.length>200)throw Error('Unsupported or invalid Professional project backup.');
 const name=projectName(raw.name);let size=0;
 const entries=raw.entries.map(n=>{if(!plain(n)||!['file','folder'].includes(n.kind))throw Error('Invalid project entry.');validatePath(n.path);const base={id:n.id,path:n.path,kind:n.kind};if(n.kind==='folder'){if(Object.hasOwn(n,'text')||Object.hasOwn(n,'asset'))throw Error('Folder contains unexpected data.');return base}if(Object.hasOwn(n,'asset')){if(![3,4].includes(raw.version)||Object.hasOwn(n,'text'))throw Error('Invalid image entry.');decodeImage(n.path,n.asset);return {...base,asset:{mime:n.asset.mime,base64:n.asset.base64,size:n.asset.size}}}if(typeof n.text!=='string'||n.text.length>250000||(size+=n.text.length)>1500000)throw Error('Project exceeds text limits (250,000 characters/file, 1,500,000 total).');return {...base,text:n.text}});
 const images=entries.filter(n=>n.asset);validateImages(images);
 ProjectTree.restore(entries);
 const files=new Set(entries.filter(n=>n.kind==='file'&&!n.asset).map(n=>n.path)),assetPaths=new Set(images.map(n=>n.path)),folders=new Set(entries.filter(n=>n.kind==='folder').map(n=>n.path));
 const v=raw.version>=2?raw.workspace:null;
 if(v!=null&&!plain(v))throw Error('Invalid workspace state.');
 if(v&&(!Array.isArray(v.tabs)||v.tabs.length>200||!Array.isArray(v.expanded)||v.expanded.length>200))throw Error('Invalid workspace state.');
 const tabs=v?[...new Set(v.tabs.filter(x=>typeof x==='string'&&files.has(x)))]:files.has('index.html')?['index.html']:[...files].slice(0,1);
 const active=v?(tabs.includes(v.active)?v.active:tabs[0]||null):tabs[0]||null;
 const selected=v&&typeof v.selected==='string'&&(files.has(v.selected)||folders.has(v.selected)||assetPaths.has(v.selected))?v.selected:active||'';
 const expanded=v?[...new Set(v.expanded.filter(x=>typeof x==='string'&&folders.has(x)))]:[];
 const cursor=v&&plain(v.cursor)&&Number.isInteger(v.cursor.lineNumber)&&v.cursor.lineNumber>0&&Number.isInteger(v.cursor.column)&&v.cursor.column>0?{lineNumber:v.cursor.lineNumber,column:v.cursor.column}:null;
 const learning=raw.version===4?validateLearning(raw.learning,entries):null;
 if(raw.version!==4&&Object.hasOwn(raw,'learning'))throw Error('Learning metadata requires project version 4.');
 return {format:FORMAT,version:learning?4:images.length?3:VERSION,name,entries,workspace:{tabs,active,selected,expanded,cursor},...(learning?{learning}:{})};
}
export function fromSourceMap(files,name='Imported website'){
 if(!plain(files)||Object.keys(files).length>200||Object.values(files).some(x=>typeof x!=='string'))throw Error('Unsupported source map.');
 const tree=new ProjectTree(),paths=Object.keys(files);
 for(const p of paths){validatePath(p);const parts=p.split('/');for(let i=1;i<parts.length;i++){const dir=parts.slice(0,i).join('/');if(!tree.get(dir))tree.create(dir,'folder');else if(tree.get(dir).kind!=='folder')throw Error('File conflicts with folder.')}tree.create(p,'file')}
 return validateProject({format:FORMAT,version:1,name,entries:tree.entries().map(n=>n.kind==='file'?{...n,text:files[n.path]}:n)});
}
export function importProject(raw){
 if(!plain(raw))throw Error('Invalid project document.');
 if(Object.hasOwn(raw,'format'))return validateProject(raw);
 if(Object.hasOwn(raw,'projectId')||Object.hasOwn(raw,'version')){
  // Only the old free-creation profile can be migrated without discarding guided progress or assets.
  if(raw.version!==2||raw.projectId!=='web-blank'||!plain(raw.files)||Object.keys(raw.assets??{}).length||Object.keys(raw.notes??{}).length||Object.keys(raw.tested??{}).length||raw.lesson!==0)throw Error('This older Studio project contains unsupported data or guided progress. Keep the original backup and use regular Web Studio.');
  if(!['index.html','style.css','script.js'].every(p=>typeof raw.files[p]==='string'))throw Error('Incomplete legacy website.');
  return fromSourceMap(raw.files,raw.name);
 }
 return fromSourceMap(raw);
}
export function contentSignature(project){return JSON.stringify([project.name,[...project.entries].sort((a,b)=>a.path.localeCompare(b.path)),project.learning??null])}
export const HISTORY_LIMIT=8,HISTORY_CHARS=3_000_000;
export function nextHistory(old,project){
 if(!old)return [];
 const prior=Array.isArray(old.history)?old.history:[],next=[...prior];
 if(contentSignature(old.project)!==contentSignature(project))next.unshift({revision:old.revision,updated:old.updated,project:validateProject(old.project)});
 let chars=0;return next.slice(0,HISTORY_LIMIT).filter(h=>{const size=JSON.stringify(h).length;if(chars+size>HISTORY_CHARS)return false;chars+=size;return true});
}
export function openProjectStore(factory=globalThis.indexedDB){
 if(!factory)return Promise.reject(Error('Browser project storage is unavailable.'));
 return new Promise((resolve,reject)=>{const request=factory.open('ced-wspro-projects',1);request.onupgradeneeded=()=>request.result.createObjectStore('projects',{keyPath:'id'});request.onerror=()=>reject(request.error);request.onblocked=()=>reject(Error('Project storage is blocked by another tab. Close it and try again.'));request.onsuccess=()=>{const db=request.result;db.onversionchange=()=>db.close();resolve(db)}});
}
async function transaction(mode,operation){const db=await openProjectStore();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('projects',mode),store=tx.objectStore('projects');let result,reason;tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(reason||tx.error||Error('Project transaction aborted.'));tx.onerror=()=>{};const done=x=>{result=x};const fail=e=>{reason=e;try{tx.abort()}catch{reject(e)}};try{operation(store,done,fail)}catch(e){fail(e)}})}finally{db.close()}}
export const projectStore={
 list:()=>transaction('readonly',(s,done)=>{const r=s.getAll();r.onsuccess=()=>done(r.result.map(x=>({id:x.id,name:x.project?.name||'Unknown',revision:x.revision,updated:x.updated,lastOpened:x.lastOpened||x.updated,learning:x.project?.learning?{lesson:x.project.learning.lesson,checked:x.project.learning.checked?.length||0}:null})).sort((a,b)=>b.lastOpened-a.lastOpened))}),
 get:id=>transaction('readonly',(s,done)=>{const r=s.get(id);r.onsuccess=()=>done(r.result||null)}),
 touch:id=>transaction('readwrite',(s,done)=>{const r=s.get(id);r.onsuccess=()=>{if(!r.result){done(false);return}const w=s.put({...r.result,lastOpened:Date.now()});w.onsuccess=()=>done(true)}}),
 save:(id,expected,project)=>{const clean=validateProject(project);return transaction('readwrite',(s,done,fail)=>{const r=s.get(id);r.onsuccess=()=>{try{const old=r.result;if(expected===null?!!old:!old||old.revision!==expected)throw Error('Saved project changed in another tab or no longer exists. Use Save As to keep your copy.');const now=Date.now();const record={id,revision:(old?.revision||0)+1,updated:now,lastOpened:now,project:clean,history:nextHistory(old,clean)};const write=s.put(record);write.onsuccess=()=>done(record)}catch(e){fail(e)}}})},
 remove:(id,expected)=>transaction('readwrite',(s,done,fail)=>{const r=s.get(id);r.onsuccess=()=>{if(!r.result||r.result.revision!==expected){fail(Error('Saved project changed. Reopen the project list.'));return}const d=s.delete(id);d.onsuccess=()=>done(true)}})
};
