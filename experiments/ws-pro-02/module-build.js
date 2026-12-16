import {resolveLocal} from './preview-runtime.js';
import {validateProject} from './project-store.js';

export const entries=source=>Object.keys(source).filter(path=>/\.(ts|m?js)$/.test(path)&&!path.endsWith('.d.ts')).sort();
const moduleTag=tag=>tag.type.trim().toLowerCase()==='module'||/\.(ts|mjs)$/i.test(tag.getAttribute('src')||'');
function readIndex(source){
 const doc=document.implementation.createHTMLDocument('');
 doc.documentElement.innerHTML=source['index.html']||'';
 return doc;
}
export function linkedEntry(source){
 const html=source['index.html']||'';
 if(!/<script\b[^>]*(?:module|\.(?:mjs|ts)\b)/i.test(html))return null;
 const tag=[...readIndex(source).scripts].find(moduleTag);
 return tag?resolveLocal(tag.getAttribute('src'),source)||'':null;
}
export function makeSite(project,source,entry,result){
 const doc=readIndex(source);
 if(!source['index.html'])throw Error('Add index.html at the root before building.');
 if(result.bundle.length>250000)throw Error('Built JavaScript exceeds 250,000 characters. Use a smaller entry or split the project.');
 const paths=new Set(result.paths);
 const tags=[...doc.scripts].filter(tag=>moduleTag(tag)||paths.has(resolveLocal(tag.getAttribute('src'),source)));
 if(tags.length>1)throw Error('Use one entry script in index.html. Import the other modules from that file.');
 const occupied=new Set(project.entries.map(n=>n.path.toLowerCase()));
 let script='studio-build.js';
 for(let i=1;occupied.has(script);i++)script='studio-build-'+i+'.js';
 for(const tag of tags)tag.remove();
 const tag=doc.createElement('script');
 tag.setAttribute('src',script);
 doc.body.append(tag);
 const html='<!doctype html>\n'+doc.documentElement.outerHTML;
 const files={...source,'index.html':html,[script]:result.bundle};
 for(const path of Object.keys(files))if(paths.has(path)||path.endsWith('.ts'))delete files[path];
 // Keep media, supporting pages and classic scripts. Reuse the entry's identity in this export only.
 const output=project.entries.flatMap(n=>{
   if(n.path===entry)return [{...n,path:script,text:result.bundle}];
   if(n.asset||n.kind==='folder')return [n];
   return Object.hasOwn(files,n.path)?[{...n,text:files[n.path]}]:[];
 });
 const site=validateProject({format:project.format,version:3,name:project.name,entries:output});
 return {files,site};
}

export function compilerJob(files,entry){
 let cancel;
 const promise=new Promise((resolve,reject)=>{
   const worker=new Worker('./compiler/build-worker.js');
   const finish=(data,error)=>{
     worker.terminate();
     clearTimeout(timer);
     if(error)reject(Error(error));else resolve(data);
   };
   const timer=setTimeout(()=>finish(null,'Build timed out. Retry or simplify the project.'),60000);
   cancel=()=>finish(null,'Build cancelled.');
   worker.onerror=()=>finish(null,'Compiler unavailable. Reconnect and choose Build and Run.');
   worker.onmessage=({data})=>finish(data,data.error);
   worker.postMessage({files:Object.fromEntries(entries(files).map(k=>[k,files[k]])),entry});
 });
 return {promise,cancel:()=>cancel?.()};
}
