// A disposable, opaque-origin preview. Not a hardened runtime or a full virtual web server.
export const PREVIEW_CSP="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; connect-src 'none'; frame-src 'none'; object-src 'none'; form-action 'none'; base-uri 'none'; worker-src 'none'";
const encode=v=>JSON.stringify(v).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
export function snapshot(files){
 if(!Object.hasOwn(files,'index.html')||typeof files['index.html']!=='string')throw Error('Create index.html at the project root before running.');
 let total=0;const out=Object.create(null);
 for(const [path,code] of Object.entries(files)){
  if(typeof code!=='string')throw Error('Invalid source file.');
  total+=code.length;if(total>1500000||code.length>250000)throw Error('Preview source exceeds the limit (250,000 characters per file; 1,500,000 total).');
  out[path]=code;
 }
 return out;
}
export function resolveRoot(path,files){
 // Only explicit project-relative root-document references; no URL scheme, query or fragments.
 if(typeof path!=='string'||!path||/[:\\?#%]/.test(path)||path.startsWith('/'))return null;
 const parts=[];for(const p of path.split('/')){if(p==='.'||p==='')continue;if(p==='..'){if(!parts.length)return null;parts.pop()}else parts.push(p)}
 const name=parts.join('/');return Object.hasOwn(files,name)?name:null;
}
function boot(files,token,resolve){
 const nativeSend=parent.postMessage.bind(parent);let count=0;
 function send(kind,message){if(count++>=100)return;try{nativeSend({wspro:token,kind,message:String(message).slice(0,1500)},'*')}catch{}}
 function printable(x){try{return typeof x==='string'?x:JSON.stringify(x)??String(x)}catch{return String(x)}}
 for(const method of ['log','info','warn','error']){const original=console[method].bind(console);console[method]=(...args)=>{original(...args);send(method,args.map(printable).join(' '))}}
 window.addEventListener('error',e=>send('error',e.message||'Runtime error'));
 window.addEventListener('unhandledrejection',e=>send('error',printable(e.reason)));
 window.addEventListener('securitypolicyviolation',e=>send('network','Blocked '+e.violatedDirective+' ('+e.blockedURI+')'));
 // Restrict ordinary link/form interaction. JavaScript navigation is not fully constrained by CSP.
 document.addEventListener('click',e=>{const a=e.target instanceof Element?e.target.closest('a[href],area[href]'):null;if(a&&!a.getAttribute('href').startsWith('#')){e.preventDefault();send('warn','Page navigation is not supported in this preview.')}},true);
 document.addEventListener('submit',e=>{e.preventDefault();send('warn','Form submission is disabled in preview.')},true);
 try{
  const parsed=new DOMParser().parseFromString(files['index.html'],'text/html');
  document.title=parsed.title||'Website preview';
  if(parsed.documentElement.lang)document.documentElement.lang=parsed.documentElement.lang;
  const scripts=[];
  for(const node of parsed.querySelectorAll('script')){
   const type=(node.getAttribute('type')||'').trim().toLowerCase();
   if(type&& !['text/javascript','application/javascript'].includes(type)){send('warn','Unsupported script type: '+type);node.remove();continue}
   const src=node.getAttribute('src');
   if(src!==null){const name=resolve(src,files);if(name&&/\.(js)$/i.test(name))scripts.push({name,code:files[name]});else send('warn','Missing or unsupported script: '+src)}
   else scripts.push({name:'inline script',code:node.textContent});
   node.remove();
  }
  for(const node of parsed.querySelectorAll('link')){
   const href=node.getAttribute('href')||'',rel=(node.getAttribute('rel')||'').toLowerCase();
   if(rel==='stylesheet'){const name=resolve(href,files);if(name&&/\.css$/i.test(name)){const style=parsed.createElement('style');style.textContent=files[name];if(node.media)style.media=node.media;node.replaceWith(style);continue}send('warn','Missing or unsupported stylesheet: '+href)}
   node.remove();
  }
  for(const node of parsed.querySelectorAll('base,meta[http-equiv],iframe,frame,object,embed,portal'))node.remove();
  // Keep styles in document order; omit unrelated head elements and external resources.
  for(const style of parsed.head.querySelectorAll('style'))document.head.append(document.importNode(style,true));
  for(const a of parsed.body.attributes)if(['class','id','style','dir'].includes(a.name))document.body.setAttribute(a.name,a.value);
  document.body.replaceChildren(...Array.from(parsed.body.childNodes).map(n=>document.importNode(n,true)));
  // All supported scripts run after the body has been installed. Async/defer/module parity is out of scope.
  for(const {name,code} of scripts){const script=document.createElement('script');script.textContent=code+'\n//# sourceURL=wspro-'+name.replace(/[^a-zA-Z0-9_.\/-]/g,'_');document.body.append(script)}
  send('ready','Preview initialized.');
 }catch(e){send('error',String(e))}
}
export function makePreview(files,token){
 return '<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+PREVIEW_CSP+'"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><script>('+boot.toString()+')('+encode(files)+','+encode(token)+','+resolveRoot.toString()+');<\/script></body></html>';
}
export function createPreview(host,onMessage){
 let frame=null,token='',timer=null,loads=0,received=0;
 function stop(){clearTimeout(timer);timer=null;if(frame)frame.remove();frame=null;token='';host.replaceChildren()}
 function receive(e){const d=e.data;if(!frame||e.source!==frame.contentWindow||e.origin!=='null'||!d||d.wspro!==token||!['ready','log','info','warn','error','network'].includes(d.kind)||typeof d.message!=='string')return;
  if(received++>=120)return;if(d.kind==='ready'){clearTimeout(timer);timer=null}onMessage(d.kind,d.message.slice(0,1500));
 }
 window.addEventListener('message',receive);
 return {run(files){const data=snapshot(files);stop();token=crypto.randomUUID();loads=0;received=0;frame=document.createElement('iframe');frame.title='Website output';frame.setAttribute('sandbox','allow-scripts');frame.setAttribute('referrerpolicy','no-referrer');frame.setAttribute('allow',"camera 'none'; microphone 'none'; geolocation 'none'; payment 'none'");frame.addEventListener('load',()=>{if(++loads>1){stop();onMessage('error','Preview navigated away; stopped.')}});frame.srcdoc=makePreview(data,token);host.append(frame);timer=setTimeout(()=>onMessage('warn','No ready signal. Stop or reload the preview if needed.'),8000)},stop,dispose(){stop();window.removeEventListener('message',receive)}};
}
