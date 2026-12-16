// One session per lesson. Replay the session on a clean copy before each read.
export function pollSession(frame,workerPath,feedback=()=>{}){
 let sql='',votes=[],busy=false,cancel=null;
 function query(next){
   cancel?.();
   return new Promise((resolve,reject)=>{
     const worker=new Worker(workerPath);
     const finish=(error,rows)=>{
       clearTimeout(timer);
       worker.terminate();
       cancel=null;
       if(error)reject(Error(error));else resolve(rows);
     };
     const timer=setTimeout(()=>finish('Query timed out. Try a simpler query.'),12000);
     cancel=()=>finish('Stopped');
     worker.onmessage=({data})=>finish(data.error,data.rows);
     worker.onerror=()=>finish('SQLite could not start. Reload and try again.');
     worker.postMessage({sql,votes:next});
   });
 }
 let version=0;
 function stop(){version++;cancel?.();busy=false;sql=''}
 window.addEventListener('message',async e=>{
   const target=frame()?.contentWindow;
   if(!target||target!==e.source||!sql||busy||e.data?.kind!=='museum-vote')return;
   const id=e.data.id;
   if(![1,2,3].includes(id))return;
   const current=version;
   busy=true;
   try{
     if(votes.length>=500)throw Error('Sample full. Reset to continue.');
     const next=[...votes,id],rows=await query(next);
     if(current!==version)return;
     votes=next;
     target.postMessage({kind:'museum-result',rows},'*');
     feedback(rows,id,votes.length);
   }catch(error){
     if(current===version)target.postMessage({kind:'museum-result',error:error.message},'*');
   }finally{if(current===version)busy=false}
 });
 return {stop,snapshot(){return {format:'museum-picks-v1',votes:[...votes]}},restore(raw){
     if(raw?.format!=='museum-picks-v1'||!Array.isArray(raw.votes)||raw.votes.length>500||!raw.votes.every(v=>[1,2,3].includes(v)))throw Error('Choose a valid Museum Picks vote file.');
     stop();votes=[...raw.votes];
   },clear(){stop();votes=[]},get count(){return votes.length},
   async run(source){stop();sql=source;const current=version;busy=true;
     try{return await query(votes)}finally{if(version===current)busy=false}
   }};
}