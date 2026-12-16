import {files} from './python-assets.js';
import workerSource from './python-worker.js?raw';

// Only the two approved runtime files are cached. Source and input stay per run.
let cached;
async function assets(signal){
 if(cached)return cached;
 const result=await Promise.all(Object.entries(files).map(async ([name,hash])=>{
  const response=await fetch(new URL('python/'+name,document.baseURI),{signal,redirect:'error',credentials:'omit'});
  if(!response.ok)throw Error('Runtime missing');
  const bytes=await response.arrayBuffer();
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  if(Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')!==hash)throw Error('Runtime mismatch');
  return bytes;
 }));
 signal.throwIfAborted();
 cached=result;
 return result;
}
// The parent handles downloads. The opaque-origin frame only accepts one job.
// Python source travels as data, never as markup or JavaScript.
const bridge=`<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval' blob:; worker-src blob:; connect-src blob:">
<script>
onmessage=e=>{
 if(e.source!==parent||!e.ports[0])return;
 onmessage=null;
 const port=e.ports[0];
 const {module,job}=e.data;
 const worker=new Worker(URL.createObjectURL(new Blob(module,{type:'text/javascript'})));
 const terminate=()=>worker.terminate();
 addEventListener('pagehide',terminate,{once:true});
 worker.onmessage=event=>{
  if(event.data?.state!=='running')terminate();
  port.postMessage(event.data);
 };
 worker.onerror=()=>{terminate();port.postMessage({state:'failed'})};
 port.onmessage=()=>{terminate();port.postMessage({state:'terminated'})};
 worker.postMessage(job);
};
</script>`;
let current;
export function stopPython(message='Stopped'){
 if(current)current.finish(message,'');
}
export function runPython(code,input,display){
 stopPython();
 const controller=new AbortController();
 const frame=document.createElement('iframe');
 frame.hidden=true;
 frame.setAttribute('sandbox','allow-scripts');
 frame.title='Python execution';
 const {port1,port2}=new MessageChannel();
 let timer,sent=false;
 function cleanup(){
  clearTimeout(timer);
  port1.close();port2.close();frame.remove();
 }
 const task={finish(status,text){
  if(current!==task)return;
  current=null;
  clearTimeout(timer);
  controller.abort();
  if(sent){
   // Keep the frame alive until it has explicitly terminated a busy worker.
   port1.onmessage=event=>{if(event.data?.state==='terminated')cleanup()};
   timer=setTimeout(cleanup,1000);
   port1.postMessage('stop');
  }else cleanup();
  display(status,text,false);
 }};
 current=task;
 display(cached?'Starting Python…':'Loading MicroPython…','',true);
 timer=setTimeout(()=>task.finish('Loading timed out','Check your connection and try again.'),30000);
 port1.onmessage=({data})=>{
  if(current!==task)return;
  const text=typeof data?.text==='string'?data.text.slice(0,16384):'';
  switch(data?.state){
   case 'running':
    clearTimeout(timer);
    timer=setTimeout(()=>task.finish('Time limit','Stopped after 5 seconds. Check your loop.'),5000);
    display('Running…','',true,data.memory);break;
   case 'done':task.finish('Finished',text||'No output. Try print("Hello").');break;
   case 'limit':task.finish('Output limit',text+'\nStopped at 16 KiB.');break;
   case 'error':{
    const detail=String(data.detail).slice(0,1500);
    const hint=/SyntaxError/.test(detail)?'Check punctuation and indentation.':/NameError/.test(detail)?'Check spelling and define the name before using it.':/ImportError/.test(detail)?'Only built-in MicroPython modules are available.':'';
    task.finish('Python error',[text,detail,hint].filter(Boolean).join('\n'));break;
   }
   default:task.finish('Python unavailable','This browser could not start MicroPython.');
  }
 };
 assets(controller.signal).then(([loader,wasm])=>{
  if(current!==task)return;
  // Opaque-origin Chromium frames support the classic blob worker here.
  // Adapt only the verified version's module declarations, in memory.
  const script=new TextDecoder().decode(loader)
   .replaceAll('import.meta.url','self.location.href')
   .replace('export default _createMicroPythonModule;export async','async');
  frame.onload=()=>{
   if(current!==task)return;
   sent=true;
   frame.contentWindow.postMessage({module:[script,'\n',workerSource],job:{wasm,code,input}},'*',[port2]);
  };
  frame.srcdoc=bridge;
  document.body.append(frame);
 }).catch(()=>task.finish('Python unavailable','Could not verify the runtime. Check the development build or reconnect and try again.'));
}
