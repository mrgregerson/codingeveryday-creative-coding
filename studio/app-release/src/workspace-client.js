import {PROTOCOL,PARENT_ORIGIN,LIVE_BROKER_ORIGIN,allowedKind,validBrokerOrigin,validEnvelope,validRequestId} from './workspace-protocol.js';
// Trusted editor only; never include in learner preview or export.
export function openSharedWorkspace({kind,capture,restore,brokerOrigin=LIVE_BROKER_ORIGIN}){
 if(location.origin!==PARENT_ORIGIN||!allowedKind(kind)||!validBrokerOrigin(brokerOrigin)||typeof capture!=='function'||typeof restore!=='function')throw Error('Shared workspace is unavailable here.');
 if(document.querySelector('[data-ced-workspace]'))return;
 const nonce=Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
 const modal=document.createElement('dialog'),frame=document.createElement('iframe'),status=document.createElement('p'),close=document.createElement('button');
 modal.dataset.cedWorkspace='';modal.setAttribute('aria-label','Online projects');status.setAttribute('role','status');
 status.textContent='Opening your workspace…';close.textContent='Close';close.type='button';
 Object.assign(modal.style,{width:'min(620px,96vw)',maxWidth:'96vw',padding:'.5rem',border:'1px solid #a8b7c8',borderRadius:'8px'});
 Object.assign(frame.style,{width:'100%',height:'min(86dvh,800px)',border:'0',display:'none'});
 frame.title='CodingEveryday online projects';frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-downloads allow-modals');frame.referrerPolicy='no-referrer';
 modal.append(status,close,frame);document.body.append(modal);
 let ready=false,closed=false,busy=false,lastId=0;
 const send=(type,extra={})=>frame.contentWindow?.postMessage({protocol:PROTOCOL,nonce,type,...extra},brokerOrigin);
 function cleanup(){if(closed)return;closed=true;clearTimeout(timer);window.removeEventListener('message',receive);modal.close();modal.remove()}
 function failed(){if(closed)return;ready=false;frame.style.display='none';status.hidden=false;close.hidden=false;status.textContent='Online storage could not be opened. Your local project is unchanged.'}
 async function receive(event){
   if(closed||!validEnvelope(event,frame.contentWindow,brokerOrigin,nonce))return;
   const d=event.data;
   if(d.type==='ready'&&!ready){ready=true;clearTimeout(timer);status.hidden=true;close.hidden=true;frame.style.display='block';return}
   if(d.type==='unavailable'){clearTimeout(timer);failed();return}
   if(d.type==='closed'&&!busy){cleanup();return}
   if(!ready||busy||!['capture','restore'].includes(d.type)||!validRequestId(d.id)||d.id<=lastId)return;
   lastId=d.id;busy=true;
   try{
     if(d.type==='capture'){const project=await capture();if(!project||typeof project!=='object')throw Error('No project');send('capture-result',{id:d.id,ok:true,project})}
     else {if(!d.project||typeof d.project!=='object')throw Error('Invalid project');const opened=await restore(d.project);send('restore-result',{id:d.id,ok:true,opened:opened===true})}
   }catch{send(d.type+'-result',{id:d.id,ok:false})}
   finally{busy=false}
 }
 window.addEventListener('message',receive);close.onclick=cleanup;
 modal.addEventListener('cancel',e=>{e.preventDefault();if(!ready&&!busy)cleanup()});
 frame.addEventListener('load',()=>{if(!ready&&!closed)send('init',{kind})},{once:true});
 const timer=setTimeout(failed,12000);frame.src=brokerOrigin+'/workspace.html';modal.showModal();
}
