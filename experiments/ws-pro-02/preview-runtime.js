import {installData} from './project-data.js';
// A disposable, opaque-origin preview. Not a hardened runtime or a full virtual web server.
import {usesPhaser,requirePhaserLicense,PHASER_PATH,verifiedPhaserText} from './managed-phaser.js';
import {validateImages} from './media-codec.js';
import {rewriteCssImages,rewriteSrcset} from './image-references.js';
import {normalizeLocation} from './debug-console.js';
import {collectElement,normalizeInspection,INSPECT_STYLES,BOX_SIDES} from './element-inspector.js';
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
// Resolve local references against the containing HTML file, not the project root.
export function resolveLocal(path,files,from='index.html'){
 if(typeof path!=='string'||!path||/[:\\?#%\u0000-\u001f\u007f]/.test(path)||path.startsWith('//'))return null;
 const parts=path.startsWith('/')?[]:from.split('/').slice(0,-1);
 for(const p of path.split('/')){if(p==='.'||p==='')continue;if(p==='..'){if(!parts.length)return null;parts.pop()}else parts.push(p)}
 const name=parts.join('/');return Object.hasOwn(files,name)?name:null;
}
export function resolveRoot(path,files){if(path?.startsWith('/'))return null;return resolveLocal(path,files)}
export function resolvePage(href,files,from='index.html'){
 if(typeof href!=='string'||href.length>1500||/[:\\?\u0000-\u001f\u007f]/.test(href.split('#')[0])||href.startsWith('//'))return null;
 const i=href.indexOf('#'),raw=i<0?href:href.slice(0,i);
 const name=raw?resolveLocal(raw.endsWith('/')?raw+'index.html':raw,files,from):from;
 if(!name||!Object.hasOwn(files,name)||!/\.html?$/i.test(name))return null;
 let fragment='';try{fragment=i<0?'':decodeURIComponent(href.slice(i+1))}catch{return null}
 if(fragment.length>240||/[\u0000-\u001f\u007f]/.test(fragment))return null;
 return {path:name,fragment};
}
function boot(files,token,resolve,page,fragment,assets,rewriteCss,rewriteSet,collect,styles,sides,installData){
 const nativeSend=parent.postMessage.bind(parent);let count=0;
 const sourcePaths=new Map();
 function findLocation(stack,filename,line,column){
  const match=typeof filename==='string'&&filename.match(/(?:^|\/)wspro-script-(\d+)\.js$/);
  if(match&&sourcePaths.has(match[1]))return {path:sourcePaths.get(match[1]),line,column};
  const m=String(stack||'').slice(0,8000).match(/wspro-script-(\d+)\.js:(\d+):(\d+)/);
  return m&&sourcePaths.has(m[1])?{path:sourcePaths.get(m[1]),line:Number(m[2]),column:Number(m[3])}:null;
 }
 function send(kind,message,location=null){if(count++>=100)return;try{nativeSend({wspro:token,kind,message:String(message).slice(0,1500),location},'*')}catch{}}
 let inspecting=false,selectedElement=null,inspectionCount=0,outline=null;
 function clearOutline(){outline?.remove();outline=null}
 function highlight(element){
  clearOutline();const r=element.getBoundingClientRect();outline=document.createElement('div');
  Object.assign(outline.style,{position:'fixed',left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',boxSizing:'border-box',border:'2px solid #2785e8',background:'rgba(39,133,232,.10)',pointerEvents:'none',zIndex:'2147483647'});
  outline.setAttribute('aria-hidden','true');document.body.append(outline);
 }
 function publishInspection(){
  if(!inspecting||!selectedElement?.isConnected||inspectionCount++>=120)return;
  try{const info=collect(selectedElement,styles,sides);highlight(selectedElement);nativeSend({wspro:token,kind:'inspection',info},'*')}catch{}
 }
 window.addEventListener('message',e=>{
  const d=e.data;if(e.source!==parent||!d||d.wspro!==token||d.kind!=='inspect-command'||!['enable','disable','refresh','parent','clear'].includes(d.action))return;
  if(d.action==='enable'){inspecting=true;selectedElement=null;clearOutline()}
  else if(d.action==='disable'||d.action==='clear'){if(d.action==='disable')inspecting=false;selectedElement=null;clearOutline()}
  else if(inspecting&&d.action==='parent'&&selectedElement?.parentElement){selectedElement=selectedElement.parentElement;publishInspection()}
  else if(inspecting&&d.action==='refresh')publishInspection();
 });
 // Use the capture phase so ordinary links and buttons do not activate during picking.
 window.addEventListener('click',e=>{if(!inspecting)return;e.preventDefault();e.stopImmediatePropagation();if(e.target instanceof Element&&e.target!==outline){selectedElement=e.target;publishInspection()}},true);
 window.addEventListener('keydown',e=>{if(inspecting&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();inspecting=false;selectedElement=null;clearOutline();nativeSend({wspro:token,kind:'inspection-exit'},'*')}},true);
 let refreshTimer;function scheduleInspection(){if(!inspecting||!selectedElement)return;clearTimeout(refreshTimer);refreshTimer=setTimeout(()=>{if(selectedElement?.isConnected)publishInspection();else clearOutline()},100)}
 window.addEventListener('resize',scheduleInspection);window.addEventListener('scroll',scheduleInspection,true);
 const objectUrls=new Map();
 window.projectData=installData(files);
 function mediaUrl(raw,from=page,kind='image'){
  if(typeof raw!=='string')return null;
  const path=resolve(raw,assets,from),asset=path&&assets[path];
  if(!asset||!asset.mime.startsWith(kind+'/')){send('warn','Missing or unsupported local '+kind+': '+raw.slice(0,250));return null}
  if(!objectUrls.has(path)){
   const bytes=Uint8Array.from(atob(asset.base64),c=>c.charCodeAt(0));objectUrls.set(path,URL.createObjectURL(new Blob([bytes],{type:asset.mime})));
  }
  return objectUrls.get(path);
 }
 const imageUrl=(raw,from=page)=>mediaUrl(raw,from,'image');
 if(Object.hasOwn(files,'studio-assets.js'))window.assetURL=path=>{
   const url=imageUrl(path);
   if(!url)throw Error('Project asset not found: '+path);
   return url;
 };
 const audioUrl=raw=>mediaUrl(raw,page,'audio');const videoUrl=raw=>mediaUrl(raw,page,'video');
 window.addEventListener('pagehide',()=>{for(const url of objectUrls.values())URL.revokeObjectURL(url);objectUrls.clear()},{once:true});
 const embedded=raw=>/^(?:data:image\/(?:png|jpeg|gif|webp);base64,|blob:)/i.test(raw);
 const mapSrc=raw=>embedded(raw)?raw:imageUrl(raw);
 function mapSet(raw){const mapped=rewriteSet(raw,v=>/^blob:/i.test(v)?v:imageUrl(v));if(!mapped)send('warn','Unsupported or missing local srcset: '+raw.slice(0,250));return mapped}
 // Preserve ordinary JavaScript image assignments within this disposable frame.
 function installImageAssignments(){
  const proto=HTMLImageElement.prototype,nativeSet=Element.prototype.setAttribute;
  for(const name of ['src','srcset']){
   const descriptor=Object.getOwnPropertyDescriptor(proto,name);
   const map=name==='src'?mapSrc:mapSet;
   if(descriptor?.set&&descriptor.configurable)Object.defineProperty(proto,name,{...descriptor,set(value){const raw=String(value);descriptor.set.call(this,raw?map(raw)||'data:,':'')}});
  }
  Object.defineProperty(proto,'setAttribute',{configurable:true,writable:true,value:function(name,value){
   const key=String(name).toLowerCase(),raw=String(value);
   return nativeSet.call(this,name,raw&&key==='src'?mapSrc(raw)||'data:,':raw&&key==='srcset'?mapSet(raw)||'':value);
  }});
 }
 function installAudioAssignments(){
  const proto=HTMLMediaElement.prototype,nativeSet=Element.prototype.setAttribute,descriptor=Object.getOwnPropertyDescriptor(proto,'src');
  const map=(value,kind='audio')=>{const raw=String(value);return !raw||/^blob:/i.test(raw)?raw:(kind==='video'?videoUrl(raw):audioUrl(raw))||'data:,'};
  if(descriptor?.set&&descriptor.configurable)Object.defineProperty(proto,'src',{...descriptor,set(value){descriptor.set.call(this,this instanceof HTMLAudioElement?map(value):this instanceof HTMLVideoElement?map(value,'video'):value)}});
  Object.defineProperty(HTMLAudioElement.prototype,'setAttribute',{configurable:true,writable:true,value:function(name,value){const key=String(name).toLowerCase();return nativeSet.call(this,name,key==='src'?map(value):value)}});
  Object.defineProperty(HTMLVideoElement.prototype,'setAttribute',{configurable:true,writable:true,value:function(name,value){const key=String(name).toLowerCase();return nativeSet.call(this,name,key==='src'?map(value,'video'):key==='poster'?(imageUrl(String(value))||'data:,'):value)}});
  const NativeAudio=window.Audio;
  function LocalAudio(src){const node=new NativeAudio();if(arguments.length)node.src=src;return node}
  LocalAudio.prototype=NativeAudio.prototype;Object.setPrototypeOf(LocalAudio,NativeAudio);window.Audio=LocalAudio;
 }
 function printable(x){try{return typeof x==='string'?x:JSON.stringify(x)??String(x)}catch{return String(x)}}
 for(const method of ['log','info','warn','error']){const original=console[method].bind(console);console[method]=(...args)=>{original(...args);send(method,args.map(printable).join(' '),findLocation(new Error().stack))}}
 window.addEventListener('error',e=>send('error',e.message||'Runtime error',findLocation(e.error?.stack,e.filename,e.lineno,e.colno)));
 window.addEventListener('unhandledrejection',e=>send('error','Unhandled rejection: '+(e.reason instanceof Error?e.reason.message:printable(e.reason)),findLocation(e.reason?.stack)));
 window.addEventListener('securitypolicyviolation',e=>send('network','Blocked '+e.violatedDirective+' ('+e.blockedURI+')'));
 // Restrict ordinary link/form interaction. JavaScript navigation is not fully constrained by CSP.
 document.addEventListener('click',e=>{const a=e.target instanceof Element?e.target.closest('a[href],area[href]'):null;if(a&&!e.defaultPrevented){e.preventDefault();send('navigate',a.getAttribute('href'))}});
 document.addEventListener('submit',e=>{e.preventDefault();send('warn','Form submission is disabled in preview.')},true);
 try{
  const parsed=new DOMParser().parseFromString(files[page],'text/html');
  document.title=parsed.title||'Website preview';
  if(parsed.documentElement.lang)document.documentElement.lang=parsed.documentElement.lang;
  const scripts=[];
  for(const node of parsed.querySelectorAll('script')){
   const type=(node.getAttribute('type')||'').trim().toLowerCase();
   if(type&& !['text/javascript','application/javascript'].includes(type)){send('warn','Unsupported script type: '+type);node.remove();continue}
   const src=node.getAttribute('src');
   if(src!==null){const name=resolve(src,files,page);if(name&&/\.(js)$/i.test(name))scripts.push({name,code:files[name],path:name});else send('warn','Missing or unsupported script: '+src)}
   else if(!node.hasAttribute('data-pro-files'))scripts.push({name:'inline script',code:node.textContent});
   node.remove();
  }
  // Inline styles resolve against the HTML page; linked CSS resolves against the stylesheet.
  const css=(code,from)=>rewriteCss(code,raw=>imageUrl(raw,from),message=>send('warn',message));
  for(const node of parsed.querySelectorAll('style'))node.textContent=css(node.textContent,page);
  for(const node of parsed.querySelectorAll('[style]'))node.setAttribute('style',css(node.getAttribute('style'),page));
  for(const node of parsed.querySelectorAll('link')){
   const href=node.getAttribute('href')||'',rel=(node.getAttribute('rel')||'').toLowerCase();
   if(rel==='stylesheet'){const name=resolve(href,files,page);if(name&&/\.css$/i.test(name)){const style=parsed.createElement('style');style.textContent=css(files[name],name);if(node.media)style.media=node.media;node.replaceWith(style);continue}send('warn','Missing or unsupported stylesheet: '+href)}
   node.remove();
  }
  for(const node of parsed.querySelectorAll('img')){
   const src=node.getAttribute('src');
   if(src!==null&&!embedded(src)){const mapped=imageUrl(src);if(mapped)node.setAttribute('src',mapped);else node.removeAttribute('src')}
  }
  for(const node of parsed.querySelectorAll('img[srcset],picture source[srcset]')){
   const mapped=mapSet(node.getAttribute('srcset'));if(mapped)node.setAttribute('srcset',mapped);else node.removeAttribute('srcset');
  }
  for(const node of parsed.querySelectorAll('audio[src],audio source[src]')){
   const mapped=audioUrl(node.getAttribute('src'));if(mapped)node.setAttribute('src',mapped);else node.removeAttribute('src');
  }
  for(const node of parsed.querySelectorAll('video[src],video source[src]')){const mapped=videoUrl(node.getAttribute('src'));if(mapped)node.setAttribute('src',mapped);else node.removeAttribute('src')}
  for(const node of parsed.querySelectorAll('video[poster]')){const mapped=imageUrl(node.getAttribute('poster'));if(mapped)node.setAttribute('poster',mapped);else node.removeAttribute('poster')}
  for(const node of parsed.querySelectorAll('audio,video')){node.removeAttribute('autoplay');node.setAttribute('preload','metadata');if(node.localName==='video')node.setAttribute('playsinline','')}
  for(const node of parsed.querySelectorAll('base,meta[http-equiv],iframe,frame,object,embed,portal'))node.remove();
  // Keep styles in document order; omit unrelated head elements and external resources.
  for(const style of parsed.head.querySelectorAll('style'))document.head.append(document.importNode(style,true));
  for(const a of parsed.body.attributes)if(['class','id','style','dir'].includes(a.name))document.body.setAttribute(a.name,a.value);
  document.body.replaceChildren(...Array.from(parsed.body.childNodes).map(n=>document.importNode(n,true)));
  installImageAssignments();installAudioAssignments();
  // All supported scripts run after the body has been installed. Async/defer/module parity is out of scope.
  for(const [index,{code,path}] of scripts.entries()){const script=document.createElement('script');if(path)sourcePaths.set(String(index),path);script.textContent=code+'\n//# sourceURL=wspro-script-'+index+'.js';document.body.append(script)}
  if(fragment)document.getElementById(fragment)?.scrollIntoView();
  send('ready','Preview initialized.');
 }catch(e){send('error',String(e))}
}
export function makePreview(files,token,page='index.html',fragment='',assets={}){
 return '<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+PREVIEW_CSP+'"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><script>('+boot.toString()+')('+encode(files)+','+encode(token)+','+resolveLocal.toString()+','+encode(page)+',' +encode(fragment)+',' +encode(assets)+','+rewriteCssImages.toString()+',' +rewriteSrcset.toString()+','+collectElement.toString()+','+encode(INSPECT_STYLES)+','+encode(BOX_SIDES)+','+installData.toString()+');<\/script></body></html>';
}
export function createPreview(host,onMessage,onLocation=()=>{},onInspection=()=>{}){
 let frame=null,token='',timer=null,received=0,data=null,images={},history=[],position=-1,inspectionReceived=0,inspectionEnabled=false;
 function removeFrame(){clearTimeout(timer);timer=null;const old=frame;frame=null;token='';if(old)old.remove();inspectionEnabled=false;onInspection(null,false);host.replaceChildren()}
 function notify(){onLocation({route:history[position]||null,canBack:position>0,canForward:position>=0&&position<history.length-1})}
 function stop(){removeFrame();data=null;images={};history=[];position=-1;notify()}
 function show(){
  const route=history[position];removeFrame();token=crypto.randomUUID();received=0;inspectionReceived=0;let loads=0;
  const current=document.createElement('iframe');frame=current;current.title='Website output';current.setAttribute('sandbox','allow-scripts');current.setAttribute('referrerpolicy','no-referrer');current.setAttribute('allow',"camera 'none'; microphone 'none'; geolocation 'none'; payment 'none'");
  current.addEventListener('load',()=>{if(frame===current&&++loads>1){stop();onMessage('error','Preview navigated away; stopped.')}});
  current.srcdoc=makePreview(data,token,route.path,route.fragment,images);const stage=document.createElement('div');stage.className='preview-stage';stage.append(current);host.append(stage);notify();timer=setTimeout(()=>{if(frame===current)onMessage('warn','No ready signal. Stop or reload the preview if needed.')},8000);
 }
 function navigate(route){history=history.slice(0,position+1);history.push(route);if(history.length>100)history.shift();position=history.length-1;show()}
 function receive(e){
  const d=e.data;if(!frame||e.source!==frame.contentWindow||e.origin!=='null'||!d||d.wspro!==token)return;
  if(d.kind==='inspection'||d.kind==='inspection-exit'){if(!inspectionEnabled||inspectionReceived++>=120)return;if(d.kind==='inspection-exit'){inspectionEnabled=false;onInspection(null,false)}else{const info=normalizeInspection(d.info);if(info)onInspection(info,true)}return}
  if(!['ready','log','info','warn','error','network','navigate'].includes(d.kind)||typeof d.message!=='string')return;
  if(received++>=120)return;
  if(d.kind==='navigate'){const route=resolvePage(d.message,data,history[position].path);if(!route){onMessage('warn','Missing or unsupported local page: '+d.message.slice(0,250));return}navigate(route);return}
  if(d.kind==='ready'){clearTimeout(timer);timer=null}onMessage(d.kind,d.message.slice(0,1500),normalizeLocation(d.location,data),history[position]?.path||null);
 }
 window.addEventListener('message',receive);
 return {run(files,page='index.html',assets={},runtime=null){
  const next=snapshot(files);if(usesPhaser(next)){requirePhaserLicense(next);next[PHASER_PATH]=verifiedPhaserText(runtime)}if(!Object.hasOwn(next,page)||!/\.html?$/i.test(page))throw Error('Choose an existing HTML page to preview.');
  validateImages(Object.entries(assets).map(([path,asset])=>({path,asset})));images=Object.fromEntries(Object.entries(assets).map(([path,asset])=>[path,{...asset}]));data=next;history=[{path:page,fragment:''}];position=0;show();
 },inspect(action){if(!frame||!['enable','disable','refresh','parent','clear'].includes(action))return false;if(action==='enable')inspectionEnabled=true;else if(action==='disable')inspectionEnabled=false;frame.contentWindow.postMessage({wspro:token,kind:'inspect-command',action},'*');return true},home(){if(data)navigate({path:'index.html',fragment:''})},back(){if(position>0){position--;show()}},forward(){if(position<history.length-1){position++;show()}},stop,dispose(){stop();window.removeEventListener('message',receive)}};
}
