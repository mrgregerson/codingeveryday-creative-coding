import './learn-completed.css';
import {buildCompletedLearnProject} from './learn-samples.js';
import {createPreview} from './preview-runtime.js';
import {verifyProjectImages} from './media-codec.js';
import {languageFor} from './project-tree.js';
import {monaco,sourceEditorOptions} from './monaco-source.js';
const $=id=>document.getElementById(id),host=$('reference-host');
let project=null,files={},assets={},selected='',route=null;
const models=new Map(),views=new Map();let font=14,theme='vs-dark',wordWrap='on';
// Read the learner's visual preference, but do not write any workspace state.
try{const p=JSON.parse(localStorage.getItem('ced.wspro.layout.v1')||'{}');if(p.theme==='light')theme='vs';if(Number.isInteger(p.font)&&p.font>=11&&p.font<=24)font=p.font;if(['on','off'].includes(p.wordWrap))wordWrap=p.wordWrap}catch{}
const editor=monaco.editor.create($('comparison-source'),{...sourceEditorOptions,model:null,readOnly:true,domReadOnly:true,fontSize:font,theme,ariaLabel:'Read-only example source',wordWrap,contextmenu:true});
const wrapButton=$('reference-wrap');function syncWrap(){wrapButton.textContent='Word wrap: '+(wordWrap==='on'?'On':'Off');wrapButton.setAttribute('aria-pressed',String(wordWrap==='on'))}wrapButton.onclick=()=>{wordWrap=wordWrap==='on'?'off':'on';editor.updateOptions({wordWrap});syncWrap()};syncWrap();
const preview=createPreview(host,(kind,message)=>{if(kind==='ready')$('reference-status').textContent='Preview running';else if(['error','warn','network'].includes(kind))$('reference-status').textContent=message},({route:next,canBack,canForward})=>{route=next;$('reference-path').textContent=next?.path||'No page running';$('reference-back').disabled=!canBack;$('reference-forward').disabled=!canForward;$('reference-home').disabled=!next});
function showFile(entry){
 if(editor.getModel()&&selected)views.set(selected,editor.saveViewState());selected=entry.path;$('comparison-path').textContent=entry.path;for(const b of $('comparison-files').querySelectorAll('button'))b.setAttribute('aria-current',String(b.dataset.path===selected));
 const source=$('comparison-source'),assetHost=$('comparison-asset');assetHost.replaceChildren();source.hidden=!!entry.asset;assetHost.hidden=!entry.asset;
 if(!entry.asset){let model=models.get(entry.path);if(!model){model=monaco.editor.createModel(entry.text,languageFor(entry.path),monaco.Uri.from({scheme:'file',path:'/completed-example/'+entry.path}));models.set(entry.path,model)}editor.setModel(model);if(views.has(entry.path))editor.restoreViewState(views.get(entry.path));$('comparison-language').textContent=languageFor(entry.path).toUpperCase()+' · Read-only';requestAnimationFrame(()=>editor.layout());return}
 editor.setModel(null);$('comparison-language').textContent=entry.asset.mime+' · Read-only';
 const a=entry.asset,media=document.createElement(a.mime.startsWith('image/')?'img':a.mime.startsWith('audio/')?'audio':'video');media.src='data:'+a.mime+';base64,'+a.base64;if(media instanceof HTMLImageElement)media.alt=entry.path;else{media.controls=true;media.preload='metadata'};assetHost.append(media);const details=document.createElement('p');details.textContent=a.mime+' · '+a.size+' bytes';assetHost.append(details);
}
function run(){if(project)preview.run(files,route?.path||'index.html',assets)}
$('reference-run').onclick=run;$('reference-stop').onclick=()=>{preview.stop();$('reference-status').textContent='Preview stopped'};$('reference-back').onclick=()=>preview.back();$('reference-forward').onclick=()=>preview.forward();$('reference-home').onclick=()=>preview.home();
(async()=>{try{const id=new URLSearchParams(location.search).get('lesson');const p=buildCompletedLearnProject(id);await verifyProjectImages(p);project=p;files=Object.fromEntries(p.entries.filter(n=>n.kind==='file'&&!n.asset).map(n=>[n.path,n.text]));assets=Object.fromEntries(p.entries.filter(n=>n.asset).map(n=>[n.path,n.asset]));$('comparison-title').textContent=p.name;document.title=p.name+' — CodingEveryday';for(const n of p.entries.filter(n=>n.kind==='file')){const b=document.createElement('button');b.type='button';b.className='reference-file';b.dataset.path=n.path;b.textContent=n.path;b.onclick=()=>showFile(n);$('comparison-files').append(b)}showFile(p.entries.find(n=>n.path==='index.html'));run();document.documentElement.dataset.ready='true'}catch(e){$('comparison-title').textContent='Completed example unavailable';$('reference-status').textContent=e.message;document.documentElement.dataset.ready='error'}})();
window.addEventListener('pagehide',()=>{preview.dispose();editor.dispose();for(const model of models.values())model.dispose();models.clear()},{once:true});
