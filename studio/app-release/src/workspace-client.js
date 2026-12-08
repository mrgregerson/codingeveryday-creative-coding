import {PROTOCOL,PARENT_ORIGIN,LIVE_BROKER_ORIGIN,allowedKind,validBrokerOrigin,validEnvelope,validRequestId} from './workspace-protocol.js';
// Trusted editor only; never include in learner preview or export.
export function openSharedWorkspace({kind,capture,restore,sharing=false,brokerOrigin=LIVE_BROKER_ORIGIN}){
 if(location.origin!==PARENT_ORIGIN||!allowedKind(kind)||!validBrokerOrigin(brokerOrigin)||typeof capture!=='function'||typeof restore!=='function')throw Error('Shared workspace is unavailable here.');
 if(document.querySelector('[data-ced-workspace]'))return;
 const nonce=Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
 const modal=document.createElement('dialog'),frame=document.createElement('iframe'),status=document.createElement('p'),close=document.createElement('button');
 modal.dataset.cedWorkspace='';modal.setAttribute('aria-label','Online projects');status.setAttribute('role','status');
 status.textContent='Opening your workspace…';close.textContent='Close';close.type='button';
 Object.assign(modal.style,{boxSizing:'border-box',width:'min(570px,calc(100vw - 16px))',maxWidth:'calc(100vw - 16px)',maxHeight:'calc(100dvh - 16px)',minWidth:'0',padding:'4px',border:'1px solid #a8b7c8',borderRadius:'8px',background:'#f2f6fa',overflow:'hidden'});
 Object.assign(frame.style,{width:'100%',height:'min(620px,calc(100dvh - 26px))',border:'0',borderRadius:'5px',display:'none'});
 frame.title='CodingEveryday online projects';frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-downloads allow-modals'+(sharing?' allow-popups allow-popups-to-escape-sandbox':''));if(sharing)frame.setAttribute('allow','clipboard-write '+brokerOrigin);frame.referrerPolicy='no-referrer';
 modal.append(status,close,frame);
 let ready=false,closed=false,busy=false,lastId=0,failedState=false,timer=null,retry=null;
 const send=(type,extra={})=>frame.contentWindow?.postMessage({protocol:PROTOCOL,nonce,type,...extra},brokerOrigin);
 function stopHandshake(){clearTimeout(timer);clearInterval(retry)}
 function cleanup(){if(closed)return;closed=true;stopHandshake();window.removeEventListener('message',receive);modal.close();modal.remove()}
 function failed(reason='handshake-timeout'){if(closed)return;stopHandshake();failedState=true;ready=false;frame.style.display='none';status.hidden=false;close.hidden=false;const safe=typeof reason==='string'&&/^(?:handshake-timeout|disabled|api-network|dialog-init|api-http-[0-9]{3})$/.test(reason)?reason:'unknown';status.textContent='Online storage could not be opened ('+safe+'). Your local project is unchanged.'}
 async function receive(event){
   if(closed||failedState||event.source!==frame.contentWindow||event.origin!==brokerOrigin)return;
   const d=event.data;
   if(d?.protocol===PROTOCOL&&d.type==='broker-loaded'&&!ready){send('init',{kind,sharing:sharing===true});return}
   if(!validEnvelope(event,frame.contentWindow,brokerOrigin,nonce))return;
   if(d.type==='ready'&&!ready){ready=true;stopHandshake();status.hidden=true;close.hidden=true;frame.style.display='block';return}
   // Accept bounded layout-only messages from the already verified broker.
   if(d.type==='size'&&ready){if(Number.isSafeInteger(d.height)&&d.height>=100&&d.height<=20000)frame.style.height='min('+d.height+'px,calc(100dvh - 26px))';return}
   if(d.type==='unavailable'){failed(d.reason);return}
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
 frame.addEventListener('load',()=>{if(!ready&&!closed&&!failedState)send('init',{kind,sharing:sharing===true})});
 frame.src=brokerOrigin+'/workspace.html';document.body.append(modal);modal.showModal();
 retry=setInterval(()=>{if(!ready&&!closed&&!failedState)send('init',{kind,sharing:sharing===true})},750);
 timer=setTimeout(()=>failed(),15000);
}
