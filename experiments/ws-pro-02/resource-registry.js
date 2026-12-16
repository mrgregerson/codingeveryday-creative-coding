import {loadManagedPhaser} from './managed-phaser.js';
// Only application code can register loaders. Project files cannot supply URLs.
// Session modules are shared. Monaco owns worker termination and idle restarts.
const modules=new Map([
 ['phaser',{label:'Phaser 3.90.0',load:()=>loadManagedPhaser((n,total)=>{
  const percent=Math.floor(100*n/total);
  update('phaser','Phaser 3.90.0 '+(percent===100?'· verifying':percent+'%'),'loading');
 })}],
 ['editor',{label:'Code editor',load:()=>import('./monaco-source.js')}],
 ['lessons',{label:'Lesson materials',load:()=>Promise.all([
  import('./learn-samples.js'),import('./learn-instructions.js')
 ])}]
]);
const states=new Map();
let report=()=>{};
export function observeResources(listener){report=listener}
function update(id,label,state){
 states.set(id,{label,state});
 report([...states.values()]);
}
export function loadResource(id){
 const item=modules.get(id);
 if(!item)throw Error('Unknown resource');
 if(!item.pending){
  item.pending=Promise.resolve().then(item.load).then(value=>{
   update(id,item.label,'ready');
   return value;
  },error=>{
   item.pending=null;
   update(id,item.label,'unavailable');
   if(id==='phaser')throw error;
   throw Error(item.label+' unavailable. Reconnect and reload this page before opening a project.');
  });
  update(id,item.label,'loading');
 }
 return item.pending;
}

// Record first response, not a claim that every file has finished validation.
const latest=new Map();
export function startWorker(label,WorkerClass){
 const token=Symbol();
 latest.set(label,token);
 const signal=state=>{
  if(latest.get(label)===token)update('worker:'+label,label+' worker',state);
 };
 signal('loading');
 try{
  const worker=new WorkerClass();
  const failed=()=>{worker.removeEventListener('message',ready);signal('unavailable')};
  const ready=()=>signal('responded');
  worker.addEventListener('error',failed,{once:true});
  worker.addEventListener('message',ready,{once:true});
  return worker;
 }catch(error){signal('unavailable');throw error}
}
