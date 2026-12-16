'use strict';
(()=>{
const $=id=>document.getElementById(id),api='https://codingeveryday-interactive-studio.pages.dev/api/play';
const profiles={'web-blank':'script.js','endless-runner-canvas':'main.ts','endless-runner-phaser':'main.ts'};
let payload=null,frame=null,channel='',timer=null;
const status=text=>$('status').textContent=text;
const pack=v=>JSON.stringify(v).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
function validate(p){
 if(!p||typeof p.name!=='string'||p.name.length>70||!Object.hasOwn(profiles,p.projectId))throw Error('Invalid shared website.');
 const entry=profiles[p.projectId],keys=['index.html','style.css',entry];
 if(!p.files||Object.keys(p.files).length!==3||!keys.every(k=>Object.hasOwn(p.files,k)&&typeof p.files[k]==='string'&&p.files[k].length<=250000))throw Error('Invalid shared files.');
 return {name:p.name,profile:p.projectId,entry,files:p.files};
}
async function compile(p){
 let js=p.files[p.entry],library='';
 if(p.entry==='main.ts'){
  if(window.ts?.version!=='5.8.3')throw Error('Approved TypeScript compiler unavailable.');
  const source=ts.createSourceFile(p.entry,js,ts.ScriptTarget.ES2020,true);
  if(ts.isExternalModule(source))throw Error('This player supports a single TypeScript script, not import/export modules.');
  const result=ts.transpileModule(js,{fileName:p.entry,compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.None},reportDiagnostics:true});
  if((result.diagnostics||[]).some(d=>d.category===ts.DiagnosticCategory.Error))throw Error('The saved website has TypeScript syntax errors. Ask its creator to fix and share it again.');
  js=result.outputText;
 }
 if(p.profile==='endless-runner-phaser'){
  const res=await fetch('../libs/phaser.min.js',{credentials:'omit',redirect:'error'});
  if(!res.ok)throw Error('Approved Phaser runtime unavailable.');
  const bytes=await res.arrayBuffer();
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
  if(hash!=='e92ddef111ba42e92d316979c732311757093688ea1810591cb7aa2858eba7a7')throw Error('Phaser runtime checksum mismatch.');
  library=new TextDecoder().decode(bytes);
 }
 return {html:p.files['index.html'],css:p.files['style.css'],js,library};
}
function makePage(p,token){
 // Only encoded data is placed in the bootstrap; learner source is never inserted in the parent.
 const csp="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; connect-src 'none'; frame-src 'none'; worker-src 'none'; object-src 'none'; form-action 'none'; base-uri 'none'";
 return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="'+csp+'"><title>Shared website</title></head><body><script>'+
 '(()=>{const p='+pack(p)+',token='+pack(token)+';'+
 'const send=(kind,message)=>parent.postMessage({channel:token,kind,message:String(message).slice(0,500)},"*");'+
 'window.addEventListener("error",e=>send("error",e.message||"Runtime error"));window.addEventListener("unhandledrejection",()=>send("error","Unhandled runtime error"));'+
 'try{const doc=new DOMParser().parseFromString(p.html,"text/html");for(const node of doc.querySelectorAll("script,base,meta[http-equiv]"))node.remove();document.body.replaceChildren(...Array.from(doc.body.childNodes));'+
 'const style=document.createElement("style");style.textContent=p.css;document.head.append(style);'+
 'if(p.library){const fit=document.createElement("style");fit.textContent="#app{max-width:min(100%,720px,max(100px,calc(100vh - 100px)));}";document.head.append(fit);const lib=document.createElement("script");lib.textContent=p.library;document.body.append(lib);if(window.Phaser?.VERSION!=="3.90.0")throw Error("Phaser did not initialize.");}'+
 'const script=document.createElement("script");script.textContent=p.js;document.body.append(script);send("ready","");}catch(e){send("error",e.message||"Website unavailable.");}})();'+
 '<\/script></body></html>';
}
function stop(){clearTimeout(timer);if(frame)frame.remove();frame=null;channel='';status('Stopped. Restart to open the saved website again.')}
function start(){if(!payload)return;stop();channel=crypto.getRandomValues(new Uint32Array(4)).join('-');frame=document.createElement('iframe');frame.title='Shared website preview';frame.setAttribute('sandbox','allow-scripts');frame.referrerPolicy='no-referrer';frame.srcdoc=makePage(payload,channel);$('framehost').append(frame);status('Starting shared website…');timer=setTimeout(()=>status('Startup not confirmed. Try Restart or ask the creator to check the saved project.'),12000)}
window.addEventListener('message',e=>{if(!frame||e.source!==frame.contentWindow||e.origin!=='null'||e.data?.channel!==channel||!['ready','error'].includes(e.data.kind)||typeof e.data.message!=='string')return;clearTimeout(timer);status(e.data.kind==='error'?e.data.message.slice(0,500):'')});
$('restart').onclick=start;$('stop').onclick=stop;
async function load(){
 const id=location.hash.slice(1);if(!/^[0-9a-f]{64}$/.test(id)){status('This website link is missing or invalid. Ask the creator for a current link.');return}
 try{
 const res=await fetch(api,{method:'POST',credentials:'omit',cache:'no-store',redirect:'error',headers:{'X-Play-Link':id,'X-Play-Kind':'web'}});
 const data=await res.json();if(!res.ok)throw Error(data.message||'Shared website unavailable.');
 const project=validate(data.project);payload=await compile(project);$('title').textContent=project.name;document.title=project.name+' — Shared Website';$('actions').hidden=false;start();
 }catch(e){status(e.message||'The website could not be loaded.')}
}
load();
})();
