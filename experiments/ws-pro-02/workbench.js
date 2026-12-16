import './workbench.css';
import {runPython,stopPython} from './python-runner.js';
const pythonEnabled=import.meta.env.MODE==='python';
import {loadResource,observeResources} from './resource-registry.js';
import {mediaMime,encodeImage,validateImages,verifyDecodedImage,verifyProjectImages,relativeImagePath,MEDIA_FILE_LIMIT} from './media-codec.js';
import {exportZip,importZip,ZIP_LIMIT} from './project-zip.js';
import {createPreview} from './preview-runtime.js';
import {previewGeometry} from './preview-fit.js';
import {diagnoseProject} from './project-diagnostics.js';
import {catalog} from './welcome-catalog.js';
import {learningSteps,startLearning,LEARNING_VERSION} from './learning-progress.js';

import {constructionCheckpoint} from './construction-checkpoints.js';
import {BLANK_PROJECT_NAME,BLANK_SOURCE} from './blank-project.js';
import {LOG_LIMIT,filterLogs,explainDiagnostic} from './debug-console.js';
import {ProjectTree,languageFor} from './project-tree.js';
import {HELP_TOPICS,findHelp,renderHelpTopic} from './task-help.js';
import {importPhaserArtifact,PHASER_HTML_LIMIT} from './phaser-import.js';
import {usesPhaser,PHASER_PATH,PHASER_LICENSE_PATH} from './managed-phaser.js';
import {importHtmlArtifact,HTML_IMPORT_BYTES} from './html-import.js';
import {FORMAT,VERSION,MAX_BACKUP,projectName,validateProject,fromSourceMap,importProject,contentSignature,projectStore} from './project-store.js';
import {DRAFT_DELAY,DRAFT_LIMIT,recoveryStore,createDraftQueue} from './recovery-store.js';

const $=id=>document.getElementById(id),wb=$('workbench');
const sample=Object.freeze({'index.html':'<!doctype html>\n<html lang="en">\n<head>\n  <title>School Club</title>\n  <link rel="stylesheet" href="style.css">\n</head>\n<body>\n  <h1>Maker Club</h1>\n  <button id="join">Join</button>\n  <script src="script.js"></script>\n</body>\n</html>','style.css':'body { font-family: system-ui; }\nh1 { color: steelblue; }','script.js':'const button = document.querySelector("#join");\nbutton.addEventListener("click", () => { button.textContent = "Welcome!"; });'});
const models=new Map(),views=new Map(),assets=new Map();let tree=new ProjectTree(Object.keys(BLANK_SOURCE)),selected='',expanded=new Set();
let projectId=null,revision=null,name=BLANK_PROJECT_NAME,baseline='',savedText=new Map(Object.entries(BLANK_SOURCE)),busy=false,projectOperation='',learnId=null,learnSolution=false,learnStep=0,learnCompleted=new Set(),learnTargets={};
const draftQueue=createDraftQueue();let draftId=crypto.randomUUID(),draftTimer=null,draftTouched=false,draftSeq=0,draftRemovedSeq=-1,draftEnabled=true,historyRows=[],historySnapshot=null;
let tabs=[],active=null,epoch=0,activity='explorer',sidebar=true,bottom=true,panel='problems',theme='dark',dirty=false,query='',view='split',font=14,wordWrap='on',showWelcomeOnStartup=true,welcomeActive=false,welcomeGeneration=0;
try{const p=JSON.parse(localStorage.getItem('ced.wspro.layout.v1')||'{}');if(['dark','light'].includes(p.theme))theme=p.theme;if(['split','code','preview'].includes(p.view))view=p.view;if(typeof p.sidebar==='boolean')sidebar=p.sidebar;if(typeof p.bottom==='boolean')bottom=p.bottom;if(Number.isInteger(p.font)&&p.font>=11&&p.font<=24)font=p.font;if(typeof p.draftEnabled==='boolean')draftEnabled=p.draftEnabled;if(['on','off'].includes(p.wordWrap))wordWrap=p.wordWrap;if(typeof p.showWelcome==='boolean')showWelcomeOnStartup=p.showWelcome;}catch{}
// Welcome owns navigation and storage. Loading a file never executes student code.
let monaco, editor, editorLoad, lessons, activityInstruction;
let resourceStates=[],progressTimer,wasPending=false;
observeResources(states=>{
 resourceStates=states;
 const status=$('resource-status'),announcement=$('resource-announcement');
 // Keep the live region mounted. Announce phases once, not every byte update.
 function announce(message){
  if(announcement.textContent!==message)announcement.textContent=message;
 }
 const pending=states.filter(r=>r.state==='loading').map(r=>r.label);
 const failed=states.filter(r=>r.state==='unavailable').map(r=>r.label);
 const show=message=>{status.textContent=message;status.hidden=false};
 if(pending.length){
  const message='Loading '+pending.join(', ')+'…';
  announce(message.replace(/ [0-9]+%/g,''));
  if(!wasPending){clearTimeout(progressTimer);progressTimer=null}
  if(status.hidden&&!progressTimer)progressTimer=setTimeout(()=>{
   progressTimer=null;status.hidden=false;
  },200);
  status.textContent=message;
 }else{
  clearTimeout(progressTimer);progressTimer=null;
  status.hidden=true;
  if(wasPending&&!failed.length)announce('Resources ready.');
 }
 wasPending=!!pending.length;
 if(!pending.length&&failed.length){
  show('Unavailable · '+failed.join(', ')+'. Save your work, reconnect and reload.');
  announce(status.textContent);
  progressTimer=setTimeout(()=>{status.hidden=true;progressTimer=null},6500);
 }
 if(panel==='output')renderPanel();
});
function renderResources(host){
 const languages=new Set([...models.values()].map(m=>m.getLanguageId()).filter(id=>id!=='plaintext'));
 host.append(text('strong','Project languages activated · '+([...languages].join(', ')||'none')));
 host.append(text('p','Session resources · '+resourceStates.map(r=>r.label+' '+r.state).join(' · ')));
}
async function ensureLessons(){
 if(lessons)return;
 const [samples,instructions]=await loadResource('lessons');
 lessons=samples;
 activityInstruction=instructions.activityInstruction;
}
async function ensureEditor(){
 if(editor)return;
 if(!editorLoad){
  $('welcome-message').textContent='Opening editor…';
  editorLoad=loadResource('editor').then(module=>{
   monaco=module.monaco;
   const {sourceEditorOptions}=module;
   editor=monaco.editor.create($('editor'),{...sourceEditorOptions,model:null,fontSize:font,wordWrap,ariaLabel:'Source code editor',theme:theme==='dark'?'vs-dark':'vs'});
   monaco.editor.onDidChangeMarkers(renderPanel);
   editor.onDidChangeCursorPosition(updateCursor);
   document.documentElement.dataset.editorReady='true';
   $('welcome-message').textContent='';
  }).catch(()=>{
   editorLoad=null;
   throw Error('Editor unavailable. Reconnect and reload this page before opening a project.');
  });
 }
 return editorLoad;
}
async function enterWorkspace(action){
 if(busy)return;
 if(!editor){
  busy=true;
  try{
   await ensureEditor();
   initModels();
   showFile('index.html');
   baseline=contentSignature(captureProject());
   renderSidebar();updateDirty();renderPanel();applyLayout();
  }catch(e){
   busy=false;
   showWelcome(true);
   projectError(e);
   return;
  }finally{busy=false}
 }
 return action();
}
// Keep unopened sources available for search, backups and preview without
// allocating Monaco listeners. Opening or checking a language promotes in place.
function sourceEntry(path,code,generation){
 const uri=monaco.Uri.from({scheme:'file',path:'/workbench-'+generation+'/'+path});
 return {uri,deferred:true,getValue:()=>code,getLanguageId:()=>'plaintext',dispose(){}};
}
function editableModel(entry){
 const model=monaco.editor.createModel(entry.getValue(),'plaintext',entry.uri);
 model.onDidChangeContent(()=>{if(pythonEnabled&&model===pythonFile)stopPython("Stopped after edit");updateDirty();renderTabs();if(activity==='search')renderSearchResults()});
 return model;
}
function activateLanguage(path,model,opening=false){
 const language=languageFor(path);
 if(model.deferred){
  if(!opening&&language==='plaintext')return;
  model=editableModel(model);
  models.set(path,model);
 }
 if(model.getLanguageId()!==language)monaco.editor.setModelLanguage(model,language);
}
function sourceLines(model){return model.getValue().split(/\r\n|\r|\n/)}

const output=['Workbench initialized. Save projects locally or download a backup. Run starts a restricted preview.'];
let runtimeLogs=[],previewState='idle',runtimeError=false,previewRoute=null,runSource={},consoleLevel='all',consoleQuery='',consoleHints=true,inspection=null,inspectEnabled=false,inspectReady=false;
const deviceWidths={desktop:1280,tablet:768,mobile:390};let deviceMode='fit',customWidth=390,previewZoom='fit';try{const p=JSON.parse(localStorage.getItem('ced.wspro.layout.v1')||'{}');if(['fit','desktop','tablet','mobile','custom'].includes(p.deviceMode))deviceMode=p.deviceMode;if(Number.isInteger(p.customWidth)&&p.customWidth>=240&&p.customWidth<=1920)customWidth=p.customWidth;if(['fit','actual'].includes(p.previewZoom))previewZoom=p.previewZoom}catch{}
function applyDevice(){
 const host=$('preview-host');host.dataset.deviceFixed=String(deviceMode!=='fit');
 $('preview-device').value=deviceMode;$('preview-width').hidden=deviceMode!=='custom';$('preview-width-label').hidden=deviceMode!=='custom';$('preview-width').value=customWidth;$('preview-zoom').value=previewZoom;$('preview-zoom').disabled=deviceMode==='fit';updateDimensions();
}
function updateDimensions(){
 const host=$('preview-host'),frame=host.querySelector('iframe'),stage=host.querySelector('.preview-stage'),w=host.clientWidth,h=host.clientHeight;
 if(!w||!h)return;
 const g=previewGeometry(w,h,deviceMode==='fit'?null:deviceMode==='custom'?customWidth:deviceWidths[deviceMode],previewZoom==='fit'||deviceMode==='fit');
 host.dataset.zoomFit=String(previewZoom==='fit'||deviceMode==='fit');
 if(stage&&frame){stage.style.width=g.displayWidth+'px';stage.style.height=g.displayHeight+'px';frame.style.width=g.width+'px';frame.style.height=g.height+'px';frame.style.transform='scale('+g.scale+')'}
 $('preview-dimensions').textContent=g.width+' × '+g.height+' CSS px · '+Math.round(g.scale*100)+'%'+(g.scale===1&&g.width>w?' · scroll horizontally':'');
}
$('preview-device').onchange=()=>{deviceMode=$('preview-device').value;applyDevice();persistLayout()};
$('preview-width').onchange=()=>{const n=Number($('preview-width').value);if(Number.isFinite(n)&&n>=240&&n<=1920)customWidth=Math.round(n);applyDevice();persistLayout()};
$('preview-zoom').onchange=()=>{previewZoom=$('preview-zoom').value;applyDevice();persistLayout()};
const deviceObserver=new ResizeObserver(updateDimensions);deviceObserver.observe($('preview-host'));applyDevice();
let expandedPreview=null;
function syncExpandPreview(){const b=$('preview-expand');b.textContent=expandedPreview?'Restore workspace':'Expand preview';b.setAttribute('aria-pressed',String(!!expandedPreview))}
$('preview-expand').onclick=()=>{if(expandedPreview){const old=expandedPreview;expandedPreview=null;({view,sidebar,bottom}=old)}else{expandedPreview={view,sidebar,bottom};view='preview';sidebar=false;bottom=false}syncExpandPreview();applyLayout()};
const preview=createPreview($('preview-host'),(kind,message,location=null,page=null)=>{if(runtimeLogs.length<LOG_LIMIT)runtimeLogs.push({kind,message,location,page});if(kind==='error'){runtimeError=true;previewState='error';$('preview-status').textContent='Runtime error — see Console';panel='console';bottom=true;applyLayout()}else if(kind==='ready'){inspectReady=true;syncInspector()}if(kind==='ready'&&!runtimeError){previewState='ready';$('preview-status').textContent='Preview running · press Run to refresh'}else if(kind==='warn'&&(message.startsWith('No ready signal')||message.startsWith('Missing or unsupported local page')))$('preview-status').textContent=message;if(panel==='console'||panel==='inspector'&&kind==='ready')renderPanel()},({route,canBack,canForward})=>{previewRoute=route;applyDevice();$('preview-path').textContent=route?route.path+(route.fragment?'#'+route.fragment:''):'No page running';$('preview-path').title=$('preview-path').textContent;$('preview-back').disabled=!canBack;$('preview-forward').disabled=!canForward;$('preview-home').disabled=!route;inspectReady=false;syncInspector();if(route){runtimeError=false;previewState='starting';$('preview-status').textContent='Starting '+route.path+'…'}},(info,enabled)=>{inspection=info;inspectEnabled=enabled;syncInspector();if(panel==='inspector')renderPanel()});
let runGeneration=0;
async function runPreview(page=previewRoute?.path||'index.html'){const generation=++runGeneration;runtimeLogs=[];runtimeError=false;previewState='starting';if(view==='code')setView('split');$('preview-status').textContent='Starting preview…';try{const source=allSource();runSource=source;if(!Object.hasOwn(source,page))page='index.html';const media=Object.fromEntries(assets),runtime=usesPhaser(source)?await loadResource('phaser'):null;if(generation!==runGeneration)return;preview.run(source,page,media,runtime);note('Started '+page+' preview.')}catch(e){if(generation!==runGeneration)return;preview.stop();runtimeError=true;previewState='error';runtimeLogs.push({kind:'error',message:e.message});$('preview-status').textContent=e.message;panel='console';bottom=true;applyLayout()}renderPanel()}
function stopPreview(){if(pythonEnabled)stopPython();runGeneration++;preview.stop();previewState='stopped';$('preview-status').textContent='Preview stopped. Press Run to restart.';$('preview-host').append(text('p','Preview stopped.'));note('Stopped website preview.');if(panel==='console')renderPanel()}

function persistLayout(){try{localStorage.setItem('ced.wspro.layout.v1',JSON.stringify({theme,view:expandedPreview?.view??view,sidebar:expandedPreview?.sidebar??sidebar,bottom:expandedPreview?.bottom??bottom,font,draftEnabled,deviceMode,customWidth,previewZoom,wordWrap,showWelcome:showWelcomeOnStartup}))}catch{}}
function button(label,handler,cls=''){const b=document.createElement('button');b.type='button';b.textContent=label;b.className=cls;b.addEventListener('click',handler);return b}
function text(tag,value){const e=document.createElement(tag);e.textContent=value;return e}
function projectLabel(){return name}
function allSource(){return Object.fromEntries([...models].map(([k,m])=>[k,m.getValue()]))}
function captureLearning(){if(!learnId)return null;const keys=learningSteps(learnId,learnSolution);return {version:LEARNING_VERSION,lesson:learnId,solution:learnSolution,step:keys[learnStep],checked:keys.filter((k,i)=>learnCompleted.has(i)),targets:{...learnTargets}}}
function captureProject(){const learning=captureLearning();return {format:FORMAT,version:learning?4:assets.size?3:VERSION,name,entries:tree.entries().map(n=>n.kind==='file'?(assets.has(n.path)?{...n,asset:assets.get(n.path)}:{...n,text:models.get(n.path).getValue()}):n),workspace:{tabs:[...tabs],active,selected,expanded:[...expanded],cursor:editor.getPosition()},...(learning?{learning}:{})}}
let projectChecks={issues:[],truncated:false,htmlFiles:0},diagnosticTimer=null,diagnosticLevel='all',diagnosticQuery='';
function checkProject(){clearTimeout(diagnosticTimer);diagnosticTimer=null;projectChecks=diagnoseProject(allSource(),Object.fromEntries(assets));
 if(pythonEnabled&&!projectChecks.htmlFiles&&[...models.keys()].some(path=>/\.py$/i.test(path))){
  projectChecks.issues=projectChecks.issues.filter(issue=>issue.code!=='missing-entry');
 }
 renderPanel()}
function scheduleProjectCheck(){clearTimeout(diagnosticTimer);$('diagnostics-summary').textContent='Checking project…';diagnosticTimer=setTimeout(checkProject,350)}
function updateDirty(){dirty=contentSignature(captureProject())!==baseline;$('project-status').textContent=dirty?'Unsaved edits · '+name:projectId?'Saved locally · '+name:'Not saved · '+name;document.querySelector('.project-title').textContent=name;document.title=name+' — Web Studio Professional';$('breadcrumb').textContent=name+(active?' / '+active:'');scheduleDraft();scheduleProjectCheck()}
const isPython=()=>pythonEnabled&&active&&/\.py$/i.test(active);
let pythonFile=null;
function pythonDisplay(status,output,running,memory){
 if(Number.isSafeInteger(memory))$('python-state').dataset.wasmBytes=memory;
 $('python-state').textContent=status;
 $('python-output').textContent=output;
 $('python-run').disabled=running;
 $('python-stop').disabled=!running;
}
function syncPython(){
 const next=isPython()?models.get(active):null;
 if(next===pythonFile)return;
 document.querySelector('.menubar [data-command="run"]').textContent=next?'Run Python':'Run website';
 document.querySelector('.menubar [data-command="stop"]').textContent=next?'Stop Python':'Stop preview';
 stopPython();
 pythonFile=next;
 if(activity==='run')renderSidebar();
 $('python-tools').hidden=$('python-output').hidden=!next;
 $('python-input').value='';
 pythonDisplay('Ready','Python output will appear here.',false);
}
function executePython(){
 if(!isPython()||busy)return;
 hideWelcome();
 if(view==='preview')setView('code');
 runPython(models.get(active).getValue(),$('python-input').value,pythonDisplay);
}
if(pythonEnabled){
 $('python-run').onclick=executePython;
 $('python-stop').onclick=()=>stopPython();
 $('python-new').hidden=false;
 $('python-new').onclick=async()=>{
  if(busy||!canDiscard())return;
  busy=true;
  try{
   const source='# Change the price or try a different number of tickets.\ncount = int(input("How many tickets? ") or "3")\nprice = 4\nprint("Total cost:", count * price)\n';
   await loadProject(fromSourceMap({'main.py':source},'Python practice'),null,null);
   activity='explorer';sidebar=true;bottom=false;setView('code');renderSidebar();
   baseline='';updateDirty();editor.focus();
  }catch(error){projectError(error)}finally{busy=false}
 };
}
function updateCursor(){if(pythonEnabled)syncPython();const p=editor.getPosition();$('cursor-status').textContent=p?'Ln '+p.lineNumber+', Col '+p.column:'Ln —, Col —';$('language-status').textContent=active?languageFor(active).toUpperCase():'No file'}
function createModel(name,code){models.set(name,sourceEntry(name,code,epoch))}
function initModels(){for(const [name,code] of Object.entries(BLANK_SOURCE))createModel(name,code)}
function showFile(name,line,column){hideWelcome(true);if(assets.has(name)){selected=name;renderSidebar();openAsset(name);return}if(!models.has(name))return;selected=name;let p=name;while(p.includes('/')){p=p.slice(0,p.lastIndexOf('/'));expanded.add(p)}if(active&&active!==name)views.set(active,editor.saveViewState());if(!tabs.includes(name))tabs.push(name);if(active!==name||editor.getModel()!==models.get(name)){activateLanguage(name,models.get(name),true);active=name;editor.setModel(models.get(name));editor.updateOptions({readOnly:usesPhaser(allSource())&&[PHASER_PATH,PHASER_LICENSE_PATH].includes(name)});if(views.has(name))editor.restoreViewState(views.get(name))}$('editor').hidden=false;$('empty-editor').hidden=true;renderTabs();if(activity==='explorer')renderSidebar();$('breadcrumb').textContent=projectLabel()+' / '+name;updateCursor();if(panel==='output'||panel==='problems')renderPanel();if(line){if(view==='preview')setView('split');editor.setPosition({lineNumber:line,column:column||1});editor.revealLineInCenter(line);editor.focus()}}
function closeTab(name){if(!tabs.includes(name))return;const i=tabs.indexOf(name);tabs.splice(i,1);if(active===name){views.set(name,editor.saveViewState());const next=tabs[Math.min(i,tabs.length-1)];if(next)showFile(next);else{editor.setModel(null);active=null;$('editor').hidden=true;$('empty-editor').hidden=false;$('breadcrumb').textContent=projectLabel();updateCursor()}}renderTabs();if(activity==='explorer')renderSidebar()}
function focusReplacement(selector,key,value,index=0){const matches=[...document.querySelectorAll(selector)].filter(e=>e.dataset[key]===value);(matches[Math.min(index,matches.length-1)]||document.querySelector('[data-activity=explorer]'))?.focus()}
function renderTabs(){const bar=$('tabs');bar.replaceChildren(...tabs.map(name=>{const wrap=document.createElement('div');wrap.className='tab'+(active===name?' active':'');const b=button(name+(models.get(name).getValue()!==savedText.get(name)?' •':''),e=>{showFile(name);if(e.detail===0)focusReplacement('#tabs [data-tab]','tab',name)},'tab-open');b.dataset.tab=name;b.setAttribute('aria-current',String(active===name));const x=button('×',e=>{closeTab(name);if(e.detail===0){if(active)focusReplacement('#tabs [data-tab]','tab',active);else document.querySelector('[data-activity=explorer]')?.focus()}},'tab-close');x.setAttribute('aria-label','Close '+name);wrap.append(b,x);return wrap}))}
function fileRow(name){const b=button('',e=>{const siblings=[...document.querySelectorAll('#sidebar-content [data-file]')].filter(x=>x.dataset.file===name),index=siblings.indexOf(e.currentTarget);showFile(name);if(e.detail===0&&!assets.has(name))focusReplacement('#sidebar-content [data-file]','file',name,Math.max(0,index))},'file-row');b.dataset.file=name;b.setAttribute('aria-current',String(active===name));const icon=text('span',assets.has(name)?(assets.get(name).mime.startsWith('audio/')?'♫':assets.get(name).mime.startsWith('video/')?'▶':'▧'):name.endsWith('.html')?'‹›':name.endsWith('.css')?'#':name.endsWith('.js')?'JS':'·');icon.className='file-icon '+languageFor(name).replace('javascript','js');icon.setAttribute('aria-hidden','true');b.append(icon,text('span',name));if(assets.has(name)&&assets.get(name).mime.startsWith('image/')){const a=assets.get(name),thumb=document.createElement('img');thumb.className='asset-thumb';thumb.alt='';thumb.src='data:'+a.mime+';base64,'+a.base64;b.prepend(thumb)}b.title=name;return b}
function treeRows(folder='',depth=0){const rows=[];for(const node of tree.children(folder)){const name=node.path,base=name.split('/').at(-1);let b;if(node.kind==='folder'){b=button((expanded.has(name)?'▾ ':'▸ ')+base,e=>{selected=name;if(expanded.has(name))expanded.delete(name);else expanded.add(name);renderSidebar();if(e.detail===0)focusReplacement('#sidebar-content [data-folder]','folder',name)},'file-row folder-row');b.dataset.folder=name;b.setAttribute('aria-expanded',String(expanded.has(name)))}else{b=fileRow(name);b.lastChild.textContent=base}b.style.paddingInlineStart=(10+depth*15)+'px';b.dataset.selected=String(selected===name);rows.push(b);if(node.kind==='folder'&&expanded.has(name))rows.push(...treeRows(name,depth+1))}return rows}
function renderSearchResults(){const results=$('search-results');if(!results)return;results.replaceChildren();if(!query.trim()){results.append(text('p','Enter a search term.'));return}let n=0;for(const [name,m] of models){const lines=sourceLines(m);for(let i=1;i<=lines.length;i++){const line=lines[i-1],col=line.toLowerCase().indexOf(query.toLowerCase());if(col<0)continue;if(n++>=100)break;results.append(button(name+':'+i+' · '+line.trim().slice(0,90),()=>showFile(name,i,col+1),'search-result'))}if(n>=100)break}if(!n)results.append(text('p','No matches.'))}
function renderSidebar(){const host=$('sidebar-content');$('sidebar-title').textContent=activity.toUpperCase();host.replaceChildren();if(activity==='explorer'){const tools=document.createElement('div');tools.className='file-tools';for(const [label,cmd] of [['New file','newfile'],['New folder','newfolder'],['Import image','importImage'],['Import audio','importAudio'],['Import video','importVideo'],['Rename / move','rename'],['Delete','delete']]){const b=button(label,()=>commands[cmd]());if(['rename','delete'].includes(cmd)&&!tree.get(selected))b.disabled=true;tools.append(b)}host.append(text('h3','OPEN EDITORS'),...tabs.map(fileRow),text('h3',projectLabel().toUpperCase()),tools,button('Project root',e=>{selected='';renderSidebar();if(e.detail===0)document.querySelector('#sidebar-content .root-row')?.focus()},'file-row root-row'),...treeRows());host.append(text('p',selected?'Selected: '+selected:'Selected: project root'));}else if(activity==='search'){const input=document.createElement('input');input.id='project-search';input.setAttribute('aria-label','Search project');input.placeholder='Search all source files';input.value=query;input.oninput=()=>{query=input.value;renderSearchResults()};const results=document.createElement('div');results.id='search-results';host.append(input,results);renderSearchResults()}else if(activity==='run'&&isPython()){host.append(text('p','Run the active Python file. Only use trusted scripts.'),button('Run Python',executePython),button('Stop Python',()=>stopPython()))}else if(activity==='run'){host.append(text('p','Run the current preview or choose Preview file for the active HTML file. Local page links, relative CSS and classic scripts use a snapshot of the project. Use trusted code only; full isolation remains pending.'),button('Run website',()=>runPreview()),button('Stop preview',stopPreview),button('Show preview panel',()=>setView('split')))}else if(activity==='learn'){renderLearn(host)}else{const label=text('label','Editor font size ');label.className='setting';const input=document.createElement('input');input.type='number';input.min='11';input.max='24';input.value=font;input.setAttribute('aria-label','Editor font size');input.onchange=()=>{const n=Math.max(11,Math.min(24,Math.round(Number(input.value)||14)));font=n;input.value=n;editor.updateOptions({fontSize:n});persistLayout()};label.append(input);const recoveryLabel=text('label',' Automatic recovery drafts');recoveryLabel.className='setting';const checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.checked=draftEnabled;checkbox.setAttribute('aria-label','Automatic recovery drafts');checkbox.onchange=()=>{draftEnabled=checkbox.checked;persistLayout();scheduleDraft()};recoveryLabel.prepend(checkbox);const startup=text('label',' Show welcome page on startup');startup.className='setting';const welcomeCheck=document.createElement('input');welcomeCheck.type='checkbox';welcomeCheck.checked=showWelcomeOnStartup;welcomeCheck.setAttribute('aria-label','Show welcome page on startup');welcomeCheck.onchange=()=>setWelcomePreference(welcomeCheck.checked);startup.prepend(welcomeCheck);host.append(button('Toggle light / dark',()=>commands.theme()),label,recoveryLabel,startup,button('Open Welcome',showWelcome))}}

async function openLearnSample(id,solution=false){
 if(busy)return;busy=true;
 try{await ensureLessons();const project=lessons.buildLearnProject(id,solution);await verifyProjectImages(project);if(!canDiscard())return;clearProjectMessage();const lesson=lessons.LEARN_SAMPLES.find(s=>s.id===id);const learning=startLearning(id,solution,solution?lesson.solutionSteps:lesson.steps,project.entries);await loadProject({...project,version:4,learning},null,null);baseline='';updateDirty();activity='learn';if(expandedPreview){expandedPreview=null;syncExpandPreview()}sidebar=true;view='split';renderSidebar();applyLayout();scrollToActiveLearn();$('project-message').textContent='Sample opened as an editable unsaved copy. Run when ready; Save As to keep your work.';note('Opened Learn sample: '+name)}
 catch(e){projectError(e)}finally{busy=false}
}
function scrollToActiveLearn(){requestAnimationFrame(()=>{if(activity!=='learn'||!sidebar)return;const host=$('sidebar-content'),guide=host.querySelector('.learn-guide');if(guide){$('sidebar').scrollTop=0;host.scrollTop=0}})}
// Keep keyboard/assistive-technology activation in the guide after DOM replacement.
function refreshLearnAfterAction(event,kind){
 const keyboard=event.detail===0;
 renderSidebar();
 if(!keyboard){scrollToActiveLearn();return}
 const host=$('sidebar-content'),guide=host.querySelector('.learn-guide');
 if(kind==='navigate'){
  $('sidebar').scrollTop=0;host.scrollTop=0;
  const heading=guide?.querySelector(':scope > h4');heading?.focus({preventScroll:true});heading?.scrollIntoView({block:'nearest'});
 }else{
  const control=guide?.querySelector('[data-learn-control="mark"]');
  control?.focus({preventScroll:true});control?.scrollIntoView({block:'nearest'});
 }
}
function renderLearn(host){
 host.append(text('h3','SAMPLE PROJECTS'),text('p','Explore a working website, follow the guided activities and make it your own. Each sample opens as a new editable copy. Save your current work before switching.'));
 const lesson=lessons?.LEARN_SAMPLES.find(s=>s.id===learnId);
 if(lesson){
 const guide=document.createElement('section');guide.className='learn-guide';const steps=learnSolution&&lesson.solutionSteps?lesson.solutionSteps:lesson.steps;
 const header=document.createElement('header');header.className='learn-active-header';header.append(text('span','ACTIVE PROJECT'),text('h3',lesson.title+(learnSolution?' — Repaired':'')),text('p','Guided activities · '+learnCompleted.size+' of '+steps.length+' checked'));
 const progress=document.createElement('progress');progress.max=steps.length;progress.value=learnCompleted.size;progress.setAttribute('aria-label','Guided activities checked');header.append(progress);guide.append(header);if(learnSolution)guide.append(text('p','Compare the repaired code with your saved workshop copy.'));
 const step=steps[learnStep],stepKey=learningSteps(learnId,learnSolution)[learnStep],instruction=activityInstruction(learnId,learnSolution,stepKey);const activityHeading=text('h4',(learnStep+1)+'. '+step.title);activityHeading.tabIndex=-1;guide.append(activityHeading);const section=(label,value,key)=>{const group=document.createElement('div');group.className='learn-instruction';group.dataset.instruction=key;group.append(text('h5',label),text('p',value));guide.append(group)};section('Learning objective',instruction.objective,'objective');section('Predict',instruction.predict,'predict');section('Locate and do',instruction.task,'task');
 const checkpoint=constructionCheckpoint(learnId,learnSolution,stepKey);
 if(checkpoint){
  const block=document.createElement('section');block.className='learn-code-checkpoint';block.dataset.checkpoint=stepKey;
  block.append(text('h5',checkpoint.kind==='observe'?'Locate this code':'Code change'),text('p',checkpoint.note));
  const snippet=(label,value,kind)=>{const part=document.createElement('div');part.dataset.snippet=kind;part.append(text('h6',label));const pre=document.createElement('pre');pre.append(text('code',value));part.append(pre);return part};
  block.append(snippet(checkpoint.kind==='observe'?'Find':'Before',checkpoint.before,'before'));
  if(checkpoint.after)block.append(snippet(checkpoint.kind==='choice'?'Example choice':'After',checkpoint.after,'after'));
  block.append(text('small','Reference only. Make your own edits in the source editor, then Run.'));
  guide.append(block);
 }
 section('Expected result',instruction.expect,'expect');
 const actions=document.createElement('div');actions.className='learn-actions';
 const target=tree.entries().find(n=>n.id===learnTargets[stepKey]&&models.has(n.path));const path=target?.path;const open=button('Open '+(path||step.file),()=>{if(path&&models.has(path)){showFile(path);if(view==='preview')setView('split')}});open.disabled=!path;if(!path)guide.append(text('small','The original activity file was removed. Use Explorer to locate or recreate your work.'));
 const prev=button('Previous',event=>{if(busy)return;learnStep--;updateDirty();refreshLearnAfterAction(event,'navigate')});prev.disabled=learnStep===0;
 const next=button('Next',event=>{if(busy)return;learnStep++;updateDirty();refreshLearnAfterAction(event,'navigate')});next.disabled=learnStep>=steps.length-1;
 const mark=button(learnCompleted.has(learnStep)?'Uncheck step':'Mark step checked',event=>{if(busy)return;if(learnCompleted.has(learnStep))learnCompleted.delete(learnStep);else learnCompleted.add(learnStep);updateDirty();refreshLearnAfterAction(event,'mark')});mark.dataset.learnControl='mark';
 actions.append(open,button('Run website',()=>runPreview()));guide.append(actions);section('Reflect',instruction.reflect,'reflect');if(instruction.extend)section('Extend your learning',instruction.extend,'extend');const navigation=document.createElement('div');navigation.className='learn-actions learn-navigation';navigation.append(prev,next,mark);guide.append(navigation,text('small','Step checks are self-reported, not grades. Save to preserve your place and checked activities. JSON project backups and recovery include learning progress; website ZIP files contain source only.'));
 if(learnStep===steps.length-1||learnCompleted.size===steps.length){const compare=document.createElement('div');compare.className='learn-comparison';const link=document.createElement('a');link.className='learn-comparison-link';link.href='./learn-completed.html?lesson='+encodeURIComponent(lesson.id);link.target='_blank';link.rel='noopener noreferrer';link.textContent='View completed example ↗';compare.append(text('h4','Compare your work'),text('p','See one possible finished result, with its source and running preview. Opens in a new read-only tab; your project stays unchanged.'),link);guide.append(compare)}

 host.prepend(guide);
 }
 for(const item of catalog){const card=document.createElement('section');card.className='learn-card';if(item.id===learnId){card.classList.add('learn-current');card.append(text('span',learnSolution?'ACTIVE — REPAIRED VERSION':'ACTIVE PROJECT'))}card.append(text('h3',item.title),text('small',item.level),text('p',item.description),text('p',item.focus.join(' · ')),button('Open '+item.title.slice(5),()=>openLearnSample(item.id),'learn-open'));if(item.hasSolution)card.append(button('Open repaired Debugging Workshop',()=>openLearnSample(item.id,true),'learn-open'));host.append(card)}
 host.append(button('Keyboard help',()=>commands.help()));
}

function setActivity(name){hideWelcome();if(activity===name&&sidebar){sidebar=false}else{activity=name;sidebar=true;renderSidebar()}applyLayout()}
function setView(v){hideWelcome();if(expandedPreview){({sidebar,bottom}=expandedPreview);expandedPreview=null;syncExpandPreview()}view=v;applyLayout()}
function syncWordWrap(){const b=$('word-wrap-toggle');b.textContent='Word wrap: '+(wordWrap==='on'?'On':'Off');b.setAttribute('aria-pressed',String(wordWrap==='on'))}
function applyLayout(){syncWordWrap();wb.dataset.view=view;wb.classList.toggle('sidebar-hidden',!sidebar);wb.classList.toggle('bottom-hidden',!bottom);document.documentElement.dataset.theme=theme;monaco?.editor.setTheme(theme==='dark'?'vs-dark':'vs');for(const b of document.querySelectorAll('[data-activity]'))b.setAttribute('aria-pressed',String(sidebar&&b.dataset.activity===activity));for(const b of document.querySelectorAll('.view-buttons button'))b.setAttribute('aria-pressed',String(b.dataset.command===view));requestAnimationFrame(()=>{editor?.layout();updateDimensions()});persistLayout()}
function renderPanel(){if(!editor)return;const markers=monaco.editor.getModelMarkers({}).filter(m=>[...models.values()].some(x=>x.uri.toString()===m.resource.toString()));const count=markers.length+projectChecks.issues.length;$('problem-count').textContent=count;$('diagnostic-status').textContent='Problems: '+count;for(const b of document.querySelectorAll('[data-panel]'))b.setAttribute('aria-pressed',String(b.dataset.panel===panel));const host=$('panel-content');host.replaceChildren();if(panel==='problems'){renderProblems(host,markers)}else if(panel==='output'){renderResources(host);for(const line of output.slice(-30))host.append(text('p',line))}else if(panel==='inspector'){renderInspector(host)}else{renderConsole(host)}$('console-tools').hidden=panel!=='console';$('diagnostics-tools').hidden=panel!=='problems'}


function renderProblems(host,markers){
 if(isPython())host.append(text('small','Run Python to see script errors beneath the editor.'));
 const rows=projectChecks.issues.map(i=>({...i,origin:'Project check'}));
 for(const m of markers){const path=[...models].find(([,x])=>x.uri.toString()===m.resource.toString())?.[0];if(path)rows.push({path,line:m.startLineNumber,column:m.startColumn,level:m.severity===monaco.MarkerSeverity.Error?'error':m.severity===monaco.MarkerSeverity.Warning?'warning':'info',message:m.message,origin:'Editor'})}
 const q=diagnosticQuery.trim().toLowerCase(),visible=rows.filter(r=>(diagnosticLevel==='all'||r.level===diagnosticLevel)&&(!q||[r.path,r.message,r.origin,r.code||''].some(v=>v.toLowerCase().includes(q))));
 $('diagnostics-summary').textContent=diagnosticTimer?'Checking project…':projectChecks.htmlFiles+' HTML page(s) · '+visible.length+' / '+rows.length+' messages'+(projectChecks.truncated?' · check limit reached':'');
 if([...models].some(([path,m])=>m.getLanguageId()!==languageFor(path)))host.append(text('small','Editor diagnostics cover opened files. Choose Check project to load all project languages.'));
 if(!visible.length)host.append(text('p',rows.length?'No diagnostics match these filters.':'No diagnostics reported by the supported checks.'));
 for(const row of visible){const group=document.createElement('div');group.className='diagnostic-entry diagnostic-'+row.level;group.append(text('small',row.level.toUpperCase()+' · '+row.origin));const label=(row.path?row.path+':'+row.line+':'+row.column+' — ':'Project — ')+row.message;
 if(row.path&&models.has(row.path)){const b=button(label,()=>{if(diagnosticTimer&&row.origin==='Project check'){checkProject();return}const m=models.get(row.path);if(!m||row.line>sourceLines(m).length)return;showFile(row.path,row.line,row.column)},'problem-row');group.append(b)}else group.append(text('p',label));host.append(group)}
 host.append(text('small','Static checks do not execute code or verify external websites. JavaScript-generated links and IDs may differ from source.'));
}
$('diagnostics-level').onchange=e=>{diagnosticLevel=e.target.value;renderPanel()};
$('diagnostics-query').oninput=e=>{diagnosticQuery=e.target.value;renderPanel()};
$('diagnostics-refresh').onclick=()=>{
 for(const [path,model] of models)activateLanguage(path,model);
 checkProject();
};

function syncInspector(){const b=$('inspect-toggle');b.disabled=!inspectReady;b.setAttribute('aria-pressed',String(inspectEnabled));b.textContent=inspectEnabled?'Exit inspect':'Inspect element'}
function toggleInspector(force=!inspectEnabled){
 if(force&&!inspectReady)return;
 if(!preview.inspect(force?'enable':'disable'))return;
 inspectEnabled=force;inspection=null;syncInspector();
 if(force){panel='inspector';bottom=true;if(view==='code')view='split';applyLayout()}
 renderPanel();
}
$('inspect-toggle').onclick=()=>toggleInspector();
function renderInspector(host){
 const tools=document.createElement('div');tools.className='inspector-toolbar';
 const pick=button(inspectEnabled?'Exit inspect':'Pick element',()=>toggleInspector());pick.disabled=!inspectReady;
 const parent=button('Select parent',()=>preview.inspect('parent'));parent.disabled=!inspectEnabled||!inspection;
 const refresh=button('Refresh selection',()=>preview.inspect('refresh'));refresh.disabled=!inspectEnabled||!inspection;
 const clear=button('Clear selection',()=>{preview.inspect('clear');inspection=null;renderPanel()});clear.disabled=!inspection;
 tools.append(pick,parent,refresh,clear);host.append(tools);
 if(!inspection){host.append(text('p',!inspectReady?'Run the website before inspecting elements.':inspectEnabled?'Click an element in the preview to examine it. Press Escape in the preview or Exit inspect to resume normal interaction.':'Choose Pick element to inspect the running website.'));return}
 const i=inspection,label=i.tag+(i.attrs.id?'#'+i.attrs.id:'')+(i.attrs.class?'.'+i.attrs.class.trim().split(/\s+/).join('.'):'');
 const layout=document.createElement('div');layout.className='inspector-layout';
 const details=document.createElement('section');details.append(text('h3',label),text('p',i.parents.concat(i.tag).join(' › ')),text('p',i.children+' child element(s) · Rendered bounds '+i.rect.width.toFixed(1)+' × '+i.rect.height.toFixed(1)+' CSS px'));
 const attr=document.createElement('dl');attr.className='inspector-values';for(const [k,v] of Object.entries(i.attrs)){attr.append(text('dt',k),text('dd',v))}details.append(attr);
 const model=document.createElement('div');model.className='inspector-box-model';
 let inside=text('div',i.content.width.toFixed(1)+' × '+i.content.height.toFixed(1)+' px');inside.className='box-content';for(const group of ['padding','border','margin']){const layer=document.createElement('div');layer.className='box-layer box-'+group;layer.append(text('span',group+' · '+i.box[group].join(' / ')),inside);inside=layer}model.append(inside);details.append(text('h3','Box model'),model,text('small','Top / right / bottom / left. Content size is approximate; rendered bounds may include transforms.'));
 const computed=document.createElement('section');computed.append(text('h3','Computed CSS'));const values=document.createElement('dl');values.className='inspector-values';for(const [k,v] of Object.entries(i.styles)){values.append(text('dt',k),text('dd',v||'—'))}computed.append(values);layout.append(details,computed);host.append(layout,text('p','Read-only view of the running document. Edit your HTML or CSS in the editor, then Run again.'));
}

function renderConsole(host){const rows=filterLogs(runtimeLogs,consoleLevel,consoleQuery);$('console-count').textContent=rows.length+' / '+runtimeLogs.length;$('console-clear').disabled=!runtimeLogs.length;if(!rows.length)host.append(text('p',runtimeLogs.length?'No messages match these filters.':'No console messages. Run the website to see output.'));for(const row of rows){const group=document.createElement('div');group.className='console-entry';const p=text('p',row.kind+': '+row.message);p.className='runtime-line runtime-'+row.kind;group.append(p);if(row.location){const {path,line,column}=row.location;const current=models.get(path);if(current&&current.getValue()===runSource[path]){const b=button(path+':'+line+':'+column,()=>{const m=models.get(path);if(!m||m.getValue()!==runSource[path]){renderPanel();return}showFile(path,line,column)} ,'console-location');b.title='Open linked script at reported location';group.append(b)}else group.append(text('small',path+':'+line+' — source changed; Run again.'))}else if(row.page)group.append(text('small','Preview: '+row.page));const hint=consoleHints?explainDiagnostic(row.kind,row.message):'';if(hint){const h=text('p',hint);h.className='console-hint';group.append(h)}host.append(group)}}
$('console-level').onchange=e=>{consoleLevel=e.target.value;renderPanel()};$('console-query').oninput=e=>{consoleQuery=e.target.value;renderPanel()};$('console-hints').onchange=e=>{consoleHints=e.target.checked;renderPanel()};$('console-clear').onclick=()=>{runtimeLogs=[];renderPanel()};
function note(s){output.push(s);if(panel==='output')renderPanel()}
function download(){if(assets.size){projectError(Error('Source JSON is text-only. Use project backup or website ZIP to retain images.'));return}const url=URL.createObjectURL(new Blob([JSON.stringify(allSource(),null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=safeFilename()+'-source.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);note('Downloaded source JSON.')}
async function reset(){if(busy||!canDiscard())return;await loadProject(fromSourceMap(sample,'School Club'),null,null);note('Sample reset.')}
function downloadBackup(){try{const data=validateProject(captureProject());const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=safeFilename()+'.cedwebpro.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);note('Project backup download requested: '+a.download+'. Check Downloads and keep it in an approved location.');$('project-message').textContent='JSON backup requested. Check Downloads for '+a.download+'.'}catch(e){projectError(e)}}
function safeFilename(){return name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')||'website'}
function canDiscard(){return !dirty||confirm('Leave unsaved changes? Save or download a backup first. A completed recovery draft may remain.')}
function projectError(e){const msg=e?.message||String(e);if(welcomeActive)$('welcome-message').textContent=msg;$('project-message').textContent=msg;$('project-dialog-error').textContent=msg;note('Project error: '+msg)}
function clearProjectMessage(){$('project-message').textContent='';$('project-dialog-error').textContent=''}
async function loadProject(raw,id,rev){
 const data=validateProject(raw),nextTree=ProjectTree.restore(data.entries),newModels=new Map(),nextEpoch=epoch+1;
 if(data.learning)await ensureLessons();
 await ensureEditor();
 // Prepare the active editor before touching the current workspace.
 for(const n of data.entries){
  if(n.kind==='file'&&!n.asset)newModels.set(n.path,sourceEntry(n.path,n.text,nextEpoch));
 }
 const initial=data.workspace.active;
 if(initial)newModels.set(initial,editableModel(newModels.get(initial)));
 const l=data.learning;learnId=l?.lesson??null;learnSolution=l?.solution??false;const keys=l?learningSteps(l.lesson,l.solution):[];learnStep=l?keys.indexOf(l.step):0;learnCompleted=new Set(l?l.checked.map(k=>keys.indexOf(k)):[]);learnTargets=l?{...l.targets}:{};rotateDraft();stopPreview();runtimeLogs=[];runSource={};
 // Discard the prior project's checks before rendering the replacement.
 clearTimeout(diagnosticTimer);diagnosticTimer=null;
 projectChecks={issues:[],truncated:false,htmlFiles:0};
 editor.setModel(null);for(const m of models.values())m.dispose();models.clear();assets.clear();for(const n of data.entries)if(n.asset)assets.set(n.path,n.asset);views.clear();epoch=nextEpoch;tree=nextTree;name=data.name;projectId=id;revision=rev;savedText=new Map(data.entries.filter(n=>n.kind==='file').map(n=>[n.path,n.text]));baseline=contentSignature(data);
 for(const [path,m] of newModels)models.set(path,m);
 tabs=[...data.workspace.tabs];active=null;expanded=new Set(data.workspace.expanded);selected=data.workspace.selected;
 if(data.workspace.active){showFile(data.workspace.active);if(data.workspace.cursor)editor.setPosition(editor.getModel().validatePosition(data.workspace.cursor));selected=data.workspace.selected}else setNoActive();
 refreshProject();clearProjectMessage();if(l){activity='learn';sidebar=true;if(expandedPreview){expandedPreview=null;syncExpandPreview()}view='split';renderSidebar();applyLayout();scrollToActiveLearn()}else if(activity==='learn')renderSidebar();hideWelcome();
}
function nameDialog(kind){if(busy)return;projectOperation=kind;clearProjectMessage();$('project-dialog-title').textContent=kind==='new'?'New website project':'Save project as';$('project-name').value=kind==='new'?BLANK_PROJECT_NAME:name;$('project-dialog').showModal();$('project-name').select()}
async function saveProject(asName=null){
 if(busy)return;if(!projectId&&asName===null){nameDialog('saveas');return}
 busy=true;clearProjectMessage();
 try{const data=validateProject({...captureProject(),name:asName===null?name:projectName(asName)});const id=asName===null?projectId:crypto.randomUUID(),expected=asName===null?revision:null;const result=await projectStore.save(id,expected,data);
  projectId=result.id;revision=result.revision;name=data.name;baseline=contentSignature(data);savedText=new Map(data.entries.filter(n=>n.kind==='file').map(n=>[n.path,n.text]));refreshProject();note('Saved '+name+' in this browser.');$('project-message').textContent='Saved in this browser profile only. Download a JSON backup for another device.';if($('project-dialog').open)$('project-dialog').close()
 }catch(e){projectError(e);$('project-message').textContent=e.message+' — Keep the editor open; download a JSON backup.';$('project-dialog-error').textContent=e.message+' — Keep the editor open; download a JSON backup.'}finally{busy=false}
}
$('project-form').addEventListener('submit',async e=>{e.preventDefault();if(busy)return;try{const value=projectName($('project-name').value);if(projectOperation==='new'){if(!canDiscard())return;busy=true;try{await loadProject(fromSourceMap(BLANK_SOURCE,value),null,null)}finally{busy=false}baseline='';updateDirty();$('project-dialog').close();note('Created new website project.')}else await saveProject(value)}catch(error){projectError(error)}});
$('project-cancel').onclick=()=>{if(!busy)$('project-dialog').close()};for(const id of ['project-dialog','saved-dialog'])$(id).addEventListener('cancel',e=>{if(busy)e.preventDefault()});
let savedReturnFocus=null;
async function openProjects(trigger=null){if(busy)return;savedReturnFocus=trigger;busy=true;clearProjectMessage();const list=$('saved-project-list');$('saved-error').textContent='';list.replaceChildren();$('saved-dialog').showModal();$('saved-dialog-title').focus({preventScroll:true});try{const records=await projectStore.list();if(!records.length)list.append(text('p','No saved projects in this browser.'));for(const record of records){const row=document.createElement('div');row.className='saved-row';const label=text('span',record.name+' · last opened/saved '+new Date(record.lastOpened||record.updated).toLocaleString()+' · '+String(record.id).slice(0,8));const open=button('Open',()=>openSaved(record.id));open.setAttribute('aria-label','Open '+record.name);const del=button('Delete saved copy',()=>deleteSaved(record));del.setAttribute('aria-label','Delete saved '+record.name);row.append(label,open,del);list.append(row)}}catch(e){$('saved-error').textContent=e.message;projectError(e);if(welcomeActive)$('welcome-message').textContent=e.message}finally{busy=false}}
async function openSaved(id){if(busy)return;busy=true;try{const record=await projectStore.get(id);if(!record)throw Error('Saved project no longer exists.');const valid=validateProject(record.project);if(!canDiscard())return;await loadProject(valid,record.id,record.revision);if($('saved-dialog').open)$('saved-dialog').close();note('Opened '+name);projectStore.touch(record.id).catch(e=>note('Recent access not recorded: '+e.message))}catch(e){$('saved-error').textContent=e.message;projectError(e)}finally{busy=false}}
async function deleteSaved(record){if(busy||!confirm('Delete the saved copy of '+record.name+'? Download a backup first.'))return;busy=true;try{await projectStore.remove(record.id,record.revision);if(projectId===record.id){projectId=null;revision=null;baseline='';updateDirty()}$('saved-dialog').close();note('Deleted saved copy. Current editor contents were not removed.')}catch(e){$('saved-error').textContent=e.message;projectError(e)}finally{busy=false}}
$('saved-close').onclick=()=>{if(!busy)$('saved-dialog').close()};
$('saved-dialog').addEventListener('keydown',e=>cycleDialog(e,$('saved-dialog'),$('saved-dialog-title')));
$('saved-dialog').addEventListener('close',()=>{const target=savedReturnFocus;savedReturnFocus=null;if(target?.isConnected&&target.getClientRects().length)target.focus({preventScroll:true});else document.querySelector('.menubar details:first-child summary')?.focus({preventScroll:true})});
async function importFile(file){if(busy||!file)return;busy=true;clearProjectMessage();try{if(file.size>MAX_BACKUP)throw Error('Project backup exceeds 8 MB.');const raw=JSON.parse(await file.text()),legacyImages=raw?.projectId==='web-blank'&&raw?.assets&&Object.keys(raw.assets).length>0;const data=await verifyProjectImages(importProject(raw));if(!canDiscard())return;await loadProject(data,null,null);baseline='';updateDirty();note('Imported project as unsaved copy. Run only trusted source.');$('project-message').textContent='Imported as unsaved copy. Save As or download a backup. No imported code has run.'+(legacyImages?' Library PNGs and a credit note were preserved. Use relative image paths; replace regular Studio assetURL(path) calls with ordinary relative paths when needed. Link CSS and JS in HTML.':'')}catch(e){projectError(e)}finally{busy=false;$('import-file').value=''}}
$('import-file').onchange=e=>importFile(e.target.files[0]);
async function downloadWebsiteZip(){try{const project=captureProject(),source=Object.fromEntries(project.entries.filter(n=>n.kind==='file'&&!n.asset).map(n=>[n.path,n.text])),filename=safeFilename(),runtime=usesPhaser(source)?await loadResource('phaser'):null;const bytes=exportZip(project,runtime),url=URL.createObjectURL(new Blob([bytes],{type:'application/zip'})),a=document.createElement('a');a.href=url;a.download=filename+'.zip';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);note('Downloaded standard website ZIP.');$('project-message').textContent='Website ZIP download requested. Check Downloads. ZIP is for website files; JSON backup retains workspace and learning progress.'}catch(e){projectError(e)}}
async function importWebsiteZip(file){if(busy||!file)return;busy=true;clearProjectMessage();try{if(file.size>ZIP_LIMIT)throw Error('ZIP archive exceeds 8 MB.');const data=await verifyProjectImages(await importZip(await file.arrayBuffer(),file.name.replace(/\.zip$/i,'').slice(0,80)||'Imported website'));if(!canDiscard())return;await loadProject(data,null,null);baseline='';updateDirty();note('Imported website ZIP as unsaved copy. No code has run.');$('project-message').textContent='ZIP imported as unsaved copy. Save As to keep it. No code has run.'}catch(e){projectError(e)}finally{busy=false;$('zip-file').value=''}}
$('zip-file').onchange=e=>importWebsiteZip(e.target.files[0]);
async function importHtmlFile(file){if(busy||!file)return;busy=true;clearProjectMessage();try{if(file.size>HTML_IMPORT_BYTES)throw Error('HTML file exceeds 1 MB. Keep the original standalone file.');const project=importHtmlArtifact(file.name,new Uint8Array(await file.arrayBuffer()));if(!canDiscard())return;await loadProject(project,null,null);baseline='';updateDirty();note('Imported standalone HTML as unsaved copy. Run only trusted source.');$('project-message').textContent='HTML imported as unsaved copy. Original HTML preserved as index.html; no code has run. Keep your original source backup. Separate files and external dependencies are not imported.'}catch(e){projectError(e)}finally{busy=false;$('html-file').value=''}}
$('html-file').onchange=e=>importHtmlFile(e.target.files[0]);
async function importPhaserFile(file){if(busy||!file)return;busy=true;clearProjectMessage();try{if(file.size>PHASER_HTML_LIMIT)throw Error('Phaser export exceeds 2 MB.');const project=await importPhaserArtifact(file.name,new Uint8Array(await file.arrayBuffer()));if(!canDiscard())return;await loadProject(project,null,null);baseline='';updateDirty();note('Imported compiled Phaser game with pinned managed engine.');$('project-message').textContent='Phaser game imported as unsaved copy. Engine verified; game.js is editable. No code has run. Keep your original TypeScript project.'}catch(e){projectError(e)}finally{busy=false;$('phaser-file').value=''}}
$('phaser-file').onchange=e=>importPhaserFile(e.target.files[0]);
function draftStatus(message){$('draft-status').textContent=message;$('draft-status').title=message}
function rotateDraft(){clearTimeout(draftTimer);draftTimer=null;draftSeq++;draftId=crypto.randomUUID();draftTouched=false;draftStatus(draftEnabled?'Recovery ready':'Recovery off')}
function scheduleDraft(){
 clearTimeout(draftTimer);draftTimer=null;const id=draftId,seq=++draftSeq;
 if(!draftEnabled){draftStatus('Recovery off');return}
 if(!dirty){if(draftTouched){draftTouched=false;draftQueue('remove',id).catch(e=>{if(id===draftId&&seq===draftSeq)draftStatus('Recovery cleanup failed: '+e.message)})}draftStatus('Recovery ready');return}
 draftStatus('Recovery pending');draftTimer=setTimeout(()=>{draftTimer=null;writeDraft(id,seq)},DRAFT_DELAY)
}
function writeDraft(id,seq){if(!dirty||!draftEnabled||id!==draftId||seq!==draftSeq||seq===draftRemovedSeq)return;let data;try{data=validateProject(captureProject())}catch(e){draftStatus('Recovery unavailable: '+e.message);return}draftTouched=true;draftQueue('save',id,data,projectId,revision).then(()=>{if(id===draftId&&seq===draftSeq)draftStatus('Recovery draft saved')}).catch(e=>{if(id===draftId&&seq===draftSeq)draftStatus('Recovery failed: '+e.message)})}
// Best effort when a page is hidden; a sudden browser termination can still lose pending edits.
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&dirty&&draftEnabled){clearTimeout(draftTimer);draftTimer=null;writeDraft(draftId,draftSeq)}});
let recoveryReturnFocus=null;
async function refreshRecoveryList(){const host=$('recovery-list');host.replaceChildren();$('recovery-error').textContent='';$('recovery-capacity').textContent='Checking recovery storage…';$('recovery-retry').disabled=true;try{const drafts=await draftQueue('list');const full=drafts.length>=DRAFT_LIMIT;$('recovery-capacity').textContent=drafts.length+' of '+DRAFT_LIMIT+' recovery drafts used.'+(full?' Storage is at the draft limit. Back up and remove an unwanted draft to make room. No older drafts are automatically replaced.':' '+(DRAFT_LIMIT-drafts.length)+' slots available.');$('recovery-retry').disabled=!dirty||!draftEnabled;if(!drafts.length)host.append(text('p','No recovery drafts in this browser.'));for(const d of drafts){const row=document.createElement('div');row.className='saved-row recovery-row';row.dataset.draftId=d.id;const details=document.createElement('div');details.className='recovery-details';details.append(text('strong',d.project.name),text('small','Last recovery: '+new Date(d.updated).toLocaleString()+(d.id===draftId?' · current workspace':'')),text('small',d.baseId?'Started from a named save':'Independent draft · not a named save'));const actions=document.createElement('div');actions.className='recovery-actions';const recover=button('Recover as copy',()=>recoverDraft(d.id));recover.setAttribute('aria-label','Recover '+d.project.name);const backup=button('Download backup',()=>downloadDraft(d.id));backup.setAttribute('aria-label','Download backup of '+d.project.name);const remove=button('Remove draft',()=>removeDraft(d.id));remove.setAttribute('aria-label','Remove draft '+d.project.name);actions.append(recover,backup,remove);row.append(details,actions);host.append(row)}}catch(e){$('recovery-capacity').textContent='Recovery storage unavailable.';$('recovery-error').textContent=e.message}}
async function openRecovery(trigger=null){if(busy)return;recoveryReturnFocus=trigger;busy=true;$('recovery-feedback').textContent='';$('recovery-dialog').showModal();$('recovery-title').focus({preventScroll:true});try{await refreshRecoveryList()}finally{busy=false}}
async function downloadDraft(id){if(busy)return;busy=true;$('recovery-error').textContent='';$('recovery-feedback').textContent='';try{const record=await draftQueue('get',id);if(!record)throw Error('Recovery draft no longer exists.');const data=validateProject(record.project),filename=data.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')||'website';const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=filename+'-recovery.cedwebpro.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$('recovery-feedback').textContent='Backup download requested for '+data.name+'. Check your Downloads before removing the draft.';note('Requested recovery backup of '+data.name+'.')}catch(e){$('recovery-error').textContent=e.message}finally{busy=false}}
async function recoverDraft(id){if(busy)return;busy=true;try{const record=await draftQueue('get',id);if(!record)throw Error('Recovery draft no longer exists.');const data=validateProject(record.project);if(!canDiscard())return;await loadProject(data,null,null);baseline='';updateDirty();$('recovery-dialog').close();$('project-message').textContent='Recovered as unsaved copy. Save As to keep it. No code has run.';note('Recovered draft of '+name+' as independent copy.')}catch(e){$('recovery-error').textContent=e.message}finally{busy=false}}
async function removeDraft(id){if(busy||!confirm('Remove this recovery draft? This does not remove a named saved project. Download its backup first if you want to keep it.'))return;busy=true;const rows=[...$('recovery-list').querySelectorAll('.recovery-row')],index=rows.findIndex(row=>row.dataset.draftId===id);$('recovery-error').textContent='';$('recovery-feedback').textContent='';try{const current=id===draftId;if(current){clearTimeout(draftTimer);draftTimer=null;draftSeq++;draftRemovedSeq=draftSeq;}await draftQueue('remove',id);if(current){draftTouched=false;draftStatus('Recovery draft removed');}$('recovery-title').focus({preventScroll:true});await refreshRecoveryList();$('recovery-feedback').textContent='Recovery draft removed. Named saves and current editor contents are unchanged.';const remaining=[...$('recovery-list').querySelectorAll('.recovery-row')],next=remaining[Math.min(Math.max(index,0),remaining.length-1)];(next?.querySelector('.recovery-actions button:last-child')||$('recovery-close')).focus()}catch(e){if(id===draftId)draftRemovedSeq=-1;$('recovery-error').textContent=e.message}finally{busy=false}}
$('recovery-close').onclick=()=>{if(!busy)$('recovery-dialog').close()};
// Focus the stable heading before asynchronously inserting draft controls. Keep
// keyboard traversal inside this modal, including at either end of the list.
$('recovery-dialog').addEventListener('keydown',e=>{
 if(e.key!=='Tab'||e.altKey||e.ctrlKey||e.metaKey)return;
 const dialog=$('recovery-dialog'),buttons=[...dialog.querySelectorAll('button:not(:disabled)')].filter(b=>b.getClientRects().length);
 if(!buttons.length)return;const first=buttons[0],last=buttons.at(-1),active=document.activeElement;
 if(e.shiftKey&&(active===first||active===$('recovery-title'))){e.preventDefault();last.focus()}
 else if(!e.shiftKey&&active===last){e.preventDefault();first.focus()}
});
$('recovery-dialog').addEventListener('close',()=>{
 if($('recovery-dialog').open||document.querySelector('dialog[open]'))return;
 const target=recoveryReturnFocus;recoveryReturnFocus=null;
 if(target?.isConnected&&target.getClientRects().length)target.focus({preventScroll:true});
 else document.querySelector('.menubar details:first-child summary')?.focus({preventScroll:true});
});
$('recovery-retry').onclick=()=>{if(busy||!dirty||!draftEnabled)return;$('recovery-dialog').close();scheduleDraft()};
async function openHistory(){if(busy)return;busy=true;historyRows=[];historySnapshot=null;$('history-error').textContent='';$('history-version').replaceChildren();$('history-file').replaceChildren();$('history-old').textContent='';$('history-current').textContent='';$('history-summary').textContent='';$('history-dialog').showModal();try{if(!projectId)throw Error('Save this project first to build local history.');const record=await projectStore.get(projectId);if(!record)throw Error('No saved project found.');historyRows=[{revision:record.revision,updated:record.updated,project:record.project},...(record.history||[])].map(h=>({...h,project:validateProject(h.project)}));for(let i=0;i<historyRows.length;i++){const h=historyRows[i],o=text('option','Revision '+h.revision+' · '+new Date(h.updated).toLocaleString()+(i===0?' · latest saved':''));o.value=String(i);$('history-version').append(o)}showHistoryVersion()}catch(e){$('history-error').textContent=e.message;$('history-restore-copy').disabled=true;$('history-restore-file').disabled=true}finally{busy=false}}
function showHistoryVersion(){historySnapshot=historyRows[Number($('history-version').value)]?.project||null;const select=$('history-file');select.replaceChildren();if(!historySnapshot)return;const current=tree.entries();for(const n of historySnapshot.entries.filter(n=>n.kind==='file')){const now=current.find(x=>x.id===n.id&&x.kind==='file');const o=text('option',n.path+(now&&now.path!==n.path?' → '+now.path:!now?' (deleted)':''));o.value=n.id;select.append(o)}const oldIds=new Set(historySnapshot.entries.map(n=>n.id));const added=current.filter(n=>!oldIds.has(n.id)).length;const currentIds=new Set(current.map(n=>n.id));const removed=historySnapshot.entries.filter(n=>!currentIds.has(n.id)).length;$('history-summary').textContent=added+' current-only entries; '+removed+' entries missing from current workspace. Earlier names and empty folders are retained in project snapshots.';$('history-restore-copy').disabled=false;showHistoryFile()}
function showHistoryFile(){const old=historySnapshot?.entries.find(n=>n.id===$('history-file').value&&n.kind==='file');const now=old&&tree.entries().find(n=>n.id===old.id&&n.kind==='file');const current=now&&assets.get(now.path);$('history-old').textContent=old?.asset?'Image · '+old.asset.size+' bytes (restore entire project as copy)':old?.text??'';$('history-current').textContent=current?'Image · '+current.size+' bytes':now?models.get(now.path)?.getValue()??'':'(No matching current file)';$('history-restore-file').disabled=!now||!old||!!old.asset||!!current||models.get(now.path)?.getValue()===old.text}
$('history-version').onchange=showHistoryVersion;$('history-file').onchange=showHistoryFile;
$('history-restore-copy').onclick=async()=>{if(busy||!historySnapshot||!canDiscard())return;try{await loadProject(historySnapshot,null,null);baseline='';updateDirty();$('history-dialog').close();$('project-message').textContent='Restored history as unsaved copy. Use Save As.'}catch(e){$('history-error').textContent=e.message}};
$('history-restore-file').onclick=()=>{if(busy||!historySnapshot)return;const old=historySnapshot.entries.find(n=>n.id===$('history-file').value&&n.kind==='file'),now=old&&tree.entries().find(n=>n.id===old.id&&n.kind==='file');if(!now||old.asset||assets.has(now.path)||!confirm('Restore this file text into the current workspace? Undo is available until model disposal. Save explicitly to commit.'))return;showFile(now.path);editor.pushUndoStop();editor.executeEdits('restore-history',[{range:editor.getModel().getFullModelRange(),text:old.text}]);editor.pushUndoStop();$('history-dialog').close();$('project-message').textContent='Previous file text restored as unsaved edit.'};
$('history-close').onclick=()=>{if(!busy)$('history-dialog').close()};
for(const id of ['history-dialog','recovery-dialog'])$(id).addEventListener('cancel',e=>{if(busy)e.preventDefault()});
async function recoveryHint(){try{const drafts=await draftQueue('list');if(drafts.length&&!dirty)$('project-message').textContent=drafts.length+' of '+DRAFT_LIMIT+' recovery drafts used. File > Recover drafts to manage.'}catch(e){draftStatus('Recovery unavailable: '+e.message)}}
let operation='';
function fileDialog(kind){if(busy)return;if(kind==='rename'&&!tree.get(selected))return;operation=kind;const parent=tree.get(selected)?.kind==='folder'?selected:selected.includes('/')?selected.slice(0,selected.lastIndexOf('/')):'';$('file-dialog-title').textContent=kind==='rename'?'Rename or move entry':kind==='folder'?'New folder':'New file';$('file-path').value=kind==='rename'?selected:parent?parent+'/':'';$('file-dialog-error').textContent='';$('file-dialog').showModal();$('file-path').focus();if(kind==='rename')$('file-path').select()}
function setNoActive(){editor.setModel(null);active=null;$('editor').hidden=true;$('empty-editor').hidden=false;$('breadcrumb').textContent=projectLabel();updateCursor()}
function refreshProject(){updateDirty();renderTabs();if(activity==='explorer')renderSidebar();if(activity==='search')renderSearchResults();renderPanel()}
function moveSelected(dest){const old=selected;for(const [path,a] of assets){if(path===old||path.startsWith(old+'/')){const next=dest+path.slice(old.length);if(mediaMime(next)!==a.mime)throw Error('Media extension must match its existing format.')}}const moves=tree.rename(old,dest);if(!moves.length)return;const map=new Map(moves.map(m=>[m.from,m.to])),oldActive=active;const changed=moves.filter(m=>m.kind==='file');if(oldActive&&map.has(oldActive)){views.set(oldActive,editor.saveViewState());editor.setModel(null);active=null}
 const snapshots=changed.map(m=>({...m,asset:assets.get(m.from),code:models.get(m.from)?.getValue(),view:views.get(m.from)}));for(const m of snapshots){models.get(m.from)?.dispose();models.delete(m.from);assets.delete(m.from);views.delete(m.from)}
 for(const m of snapshots){if(m.asset)assets.set(m.to,m.asset);else{createModel(m.to,m.code);if(m.view)views.set(m.to,m.view)}}
 tabs=tabs.map(p=>map.get(p)||p);expanded=new Set([...expanded].map(p=>map.get(p)||p));selected=dest;let p=dest;while(p.includes('/')){p=p.slice(0,p.lastIndexOf('/'));expanded.add(p)}if(oldActive&&map.has(oldActive))showFile(map.get(oldActive));selected=dest;note('Renamed '+old+' to '+dest+'. References are not rewritten; undo history resets for renamed files.');refreshProject()}
function deleteSelected(){if(busy)return;const node=tree.get(selected);if(!node)return;if(!confirm('Delete '+node.path+(node.kind==='folder'?' and all its contents':'')+'? This cannot be undone.'))return;const removed=tree.remove(node.path),paths=new Set(removed.map(n=>n.path)),oldActive=active;const removedIds=new Set(removed.map(n=>n.id));for(const k of Object.keys(learnTargets))if(removedIds.has(learnTargets[k]))learnTargets[k]=null;if(paths.has(active))setNoActive();for(const p of paths){models.get(p)?.dispose();models.delete(p);assets.delete(p);views.delete(p);expanded.delete(p)}tabs=tabs.filter(p=>!paths.has(p));selected=node.path.includes('/')?node.path.slice(0,node.path.lastIndexOf('/')):'';if(oldActive&&paths.has(oldActive)&&tabs.length)showFile(tabs.at(-1));note('Deleted '+node.path);refreshProject()}
$('file-form').addEventListener('submit',e=>{e.preventDefault();const path=$('file-path').value;if(busy)return;try{if(operation==='rename'){moveSelected(path)}else{if(operation==='file'&&mediaMime(path))throw Error('Use the matching image, audio or video import tool.');tree.create(path,operation);selected=path;let p=path;while(p.includes('/')){p=p.slice(0,p.lastIndexOf('/'));expanded.add(p)}if(operation==='file'){createModel(path,'');showFile(path)}else expanded.add(path);note('Created '+path);refreshProject()}$('file-dialog').close()}catch(error){$('file-dialog-error').textContent=error.message}});
$('file-cancel').onclick=()=>$('file-dialog').close();
async function action(id){if(!active)return;editor.focus();const a=editor.getAction(id);if(a?.isSupported())await a.run()}

// Asset preview is read-only and keeps the active source editor intact.
let assetPreviewToken=0;
async function openAsset(path){
 const a=assets.get(path);if(!a)return;const token=++assetPreviewToken;
 $('asset-title').textContent=path;const isAudio=a.mime.startsWith('audio/'),isVideo=a.mime.startsWith('video/'),audio=$('asset-audio'),video=$('asset-video'),img=$('asset-image');for(const m of [audio,video]){m.pause();m.removeAttribute('src');m.load()}img.removeAttribute('src');audio.hidden=!isAudio;video.hidden=!isVideo;img.hidden=isAudio||isVideo;(isAudio?audio:isVideo?video:img).src='data:'+a.mime+';base64,'+a.base64;$('asset-info').textContent=a.mime+' · '+a.size+' bytes';
 $('asset-path').value=relativeImagePath(active&&/\.html?$/i.test(active)?active:'index.html',path);
 $('asset-path-label').textContent='Relative path from '+(active&&/\.html?$/i.test(active)?active:'index.html');
 if(!$('asset-dialog').open)$('asset-dialog').showModal();
 try{const d=await verifyDecodedImage(path,a);if(token===assetPreviewToken)$('asset-info').textContent=(isAudio?d.duration.toFixed(2)+' s · '+d.sampleRate+' Hz · '+d.channels+' channel(s)':(isVideo?d.duration.toFixed(2)+' s · ':'')+d.width+' × '+d.height+' px')+' · '+a.size+' bytes · '+a.mime}catch(e){if(token===assetPreviewToken)$('asset-info').textContent='Media cannot be decoded: '+e.message}
}
function clearAssetPreview(){assetPreviewToken++;$('asset-image').removeAttribute('src');for(const media of [$('asset-audio'),$('asset-video')]){media.pause();media.removeAttribute('src');media.load()}}
$('asset-close').onclick=()=>{clearAssetPreview();$('asset-dialog').close()};
$('asset-dialog').addEventListener('cancel',clearAssetPreview);$('asset-dialog').addEventListener('close',()=>{if(!$('asset-dialog').open)clearAssetPreview()});
$('asset-copy').onclick=async()=>{try{await navigator.clipboard.writeText($('asset-path').value);$('asset-copy-status').textContent='Copied path.'}catch{$('asset-path').select();$('asset-copy-status').textContent='Select and copy the path manually.'}};
async function importImage(file,inputId='image-file'){
 if(!file||busy)return;busy=true;clearProjectMessage();
 try{
  if(file.size>MEDIA_FILE_LIMIT)throw Error('Media exceeds the 1 MB file limit.');
  const parent=tree.get(selected)?.kind==='folder'?selected:selected.includes('/')?selected.slice(0,selected.lastIndexOf('/')):'';
  const path=(parent?parent+'/':'')+file.name;
  const a=encodeImage(path,new Uint8Array(await file.arrayBuffer()));if(!a.mime.startsWith(inputId.split('-')[0]+'/'))throw Error('Select the matching media import tool.');await verifyDecodedImage(path,a);
  validateImages([...assets].map(([path,asset])=>({path,asset})).concat([{path,asset:a}]));
  tree.create(path,'file');assets.set(path,a);selected=path;let folder=parent;while(folder){expanded.add(folder);folder=folder.includes('/')?folder.slice(0,folder.lastIndexOf('/')):''}
  refreshProject();$('project-message').textContent=(a.mime.startsWith('audio/')?'Audio':a.mime.startsWith('video/')?'Video':'Image')+' imported. Use its relative path in HTML. Save or download a backup.';note('Imported media '+path);openAsset(path);
 }catch(e){projectError(e)}finally{busy=false;$(inputId).value=''}
}
$('image-file').onchange=e=>importImage(e.target.files[0]);$('audio-file').onchange=e=>importImage(e.target.files[0],'audio-file');$('video-file').onchange=e=>importImage(e.target.files[0],'video-file');

let savingHelpReturn=null;
function openSavingHelp(trigger){if(busy)return;savingHelpReturn=trigger;$('saving-help-dialog').showModal();$('saving-help-title').focus({preventScroll:true})}
$('saving-help-close').onclick=()=>$('saving-help-dialog').close();
$('saving-help-dialog').addEventListener('keydown',e=>{if(e.key==='Tab'&&!e.altKey&&!e.ctrlKey&&!e.metaKey){e.preventDefault();$('saving-help-close').focus()}});
$('saving-help-dialog').addEventListener('close',()=>{if(savingHelpReturn?.isConnected)savingHelpReturn.focus({preventScroll:true});savingHelpReturn=null});
const messageObserver=new MutationObserver(()=>{$('project-message').title=$('project-message').textContent});messageObserver.observe($('project-message'),{childList:true,characterData:true,subtree:true});
let privacyHelpReturn=null;
function openPrivacyHelp(trigger){if(busy)return;privacyHelpReturn=trigger;$('privacy-help-dialog').showModal();$('privacy-help-title').focus({preventScroll:true})}
$('privacy-help-close').onclick=()=>$('privacy-help-dialog').close();
$('privacy-help-dialog').addEventListener('keydown',e=>{if(e.key==='Tab'&&!e.altKey&&!e.ctrlKey&&!e.metaKey){e.preventDefault();$('privacy-help-close').focus()}});
$('privacy-help-dialog').addEventListener('close',()=>{if(privacyHelpReturn?.isConnected)privacyHelpReturn.focus({preventScroll:true});privacyHelpReturn=null});
let scopeHelpReturn=null;
function cycleDialog(e,dialog,heading){if(e.key!=='Tab'||e.altKey||e.ctrlKey||e.metaKey)return;const controls=[...dialog.querySelectorAll('button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled)')].filter(x=>x.getClientRects().length),first=controls[0],last=controls.at(-1),active=document.activeElement;if(!first)return;if(e.shiftKey&&(active===first||active===heading)){e.preventDefault();last.focus()}else if(!e.shiftKey&&active===last){e.preventDefault();first.focus()}}
function openScopeHelp(trigger=null){if(busy)return;scopeHelpReturn=trigger;$('help-dialog').showModal();$('workbench-help-title').focus({preventScroll:true})}
$('help-dialog').addEventListener('keydown',e=>cycleDialog(e,$('help-dialog'),$('workbench-help-title')));
$('help-dialog').addEventListener('close',()=>{if(scopeHelpReturn?.isConnected&&scopeHelpReturn.getClientRects().length)scopeHelpReturn.focus({preventScroll:true});else document.querySelector('.menubar details:last-of-type summary')?.focus({preventScroll:true});scopeHelpReturn=null});
let taskHelpReturn=null,taskHelpSelected='start';
function updateTaskHelp(){
 const matches=findHelp($('task-help-search').value),list=$('task-help-topics'),content=$('task-help-content');
 if(!matches.some(t=>t.id===taskHelpSelected))taskHelpSelected=matches[0]?.id||null;
 list.replaceChildren();
 for(const topic of matches){const b=document.createElement('button');b.type='button';b.textContent=topic.title;b.dataset.topic=topic.id;b.setAttribute('aria-pressed',String(topic.id===taskHelpSelected));b.onclick=()=>{taskHelpSelected=topic.id;for(const item of list.querySelectorAll('button'))item.setAttribute('aria-pressed',String(item.dataset.topic===topic.id));renderHelpTopic(content,topic)};list.append(b)}
 $('task-help-count').textContent=matches.length+' of '+HELP_TOPICS.length+' topics';
 const selected=matches.find(t=>t.id===taskHelpSelected);
 if(selected)renderHelpTopic(content,selected);else{content.replaceChildren();const p=document.createElement('p');p.textContent='No matching topics. Try a shorter search or clear the search to see every guide.';content.append(p)}
}
function openTaskHelp(trigger=null){if(busy||$('task-help-dialog').open)return;taskHelpReturn=trigger;taskHelpSelected='start';$('task-help-search').value='';updateTaskHelp();$('task-help-dialog').showModal();$('task-help-title').focus({preventScroll:true})}
$('task-help-search').addEventListener('input',updateTaskHelp);
$('task-help-close').onclick=()=>$('task-help-dialog').close();
$('task-help-dialog').addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();$('task-help-dialog').close();return}cycleDialog(e,$('task-help-dialog'),$('task-help-title'))});
$('task-help-dialog').addEventListener('close',()=>{if(taskHelpReturn?.isConnected&&taskHelpReturn.getClientRects().length)taskHelpReturn.focus({preventScroll:true});else document.querySelector('.menubar details:last-of-type summary')?.focus({preventScroll:true});taskHelpReturn=null});
const commands={taskHelp:openTaskHelp,privacyHelp:openPrivacyHelp,savingHelp:openSavingHelp,welcome:showWelcome,importVideo:()=>{if(!busy)$('video-file').click()},importAudio:()=>{if(!busy)$('audio-file').click()},importImage:()=>{if(!busy)$('image-file').click()},zipExport:downloadWebsiteZip,zipImport:()=>{if(!busy){clearProjectMessage();$('zip-file').click()}},importHtml:()=>{if(!busy){clearProjectMessage();$('html-file').click()}},importPhaser:()=>{if(!busy){clearProjectMessage();$('phaser-file').click()}},recovery:openRecovery,history:openHistory,recent:openProjects,newproject:()=>nameDialog('new'),save:()=>saveProject(),saveas:()=>nameDialog('saveas'),openproject:openProjects,import:()=>{if(!busy){clearProjectMessage();$('import-file').click()}},run:()=>{hideWelcome();return runPreview()},previewFile:()=>{if(active&&/\.html?$/i.test(active))runPreview(active);else{$('preview-status').textContent='Select an HTML file in Explorer before using Preview file.';if(view==='code')setView('split')}},stop:stopPreview,console:()=>{panel='console';bottom=true;applyLayout();renderPanel()},export:download,backup:downloadBackup,newfile:()=>fileDialog('file'),newfolder:()=>fileDialog('folder'),rename:()=>fileDialog('rename'),delete:deleteSelected,reset,undo:()=>{if(active)editor.trigger('workbench','undo',null)},redo:()=>{if(active)editor.trigger('workbench','redo',null)},find:()=>action('actions.find'),replace:()=>action('editor.action.startFindReplaceAction'),format:async()=>{await action('editor.action.formatDocument');note('Format requested for '+(active||'no file'))},selectall:()=>action('editor.action.selectAll'),focus:()=>editor.focus(),explorer:()=>{sidebar=!sidebar;applyLayout()},code:()=>setView('code'),split:()=>setView('split'),preview:()=>setView('preview'),bottom:()=>{bottom=!bottom;applyLayout()},theme:()=>{theme=theme==='dark'?'light':'dark';applyLayout()},wrap:()=>{wordWrap=wordWrap==='on'?'off':'on';editor.updateOptions({wordWrap});syncWordWrap();persistLayout()},learn:()=>{hideWelcome();activity='learn';sidebar=true;renderSidebar();applyLayout()},help:openScopeHelp};
const shellCommands=new Set(['welcome','newproject','openproject','recent','import','zipImport','importHtml','importPhaser','recovery','help','taskHelp','privacyHelp','savingHelp','theme']);
for(const b of document.querySelectorAll('[data-command]'))b.onclick=async()=>{document.querySelectorAll('.menubar details[open]').forEach(d=>d.open=false);try{if(isPython()&&b.closest('.menubar')){
 if(b.dataset.command==='run')return executePython();
 if(b.dataset.command==='stop')return stopPython();
}if(!editor&&!shellCommands.has(b.dataset.command)){
 await enterWorkspace(()=>commands[b.dataset.command]());return;
}if(b.dataset.command==='recovery')await openRecovery(b.closest('details')?.querySelector('summary')||b);else if(b.dataset.command==='savingHelp')openSavingHelp(b.closest('details')?.querySelector('summary')||b);else if(b.dataset.command==='privacyHelp')openPrivacyHelp(b.closest('details')?.querySelector('summary')||b);else if(b.dataset.command==='taskHelp')openTaskHelp(b.closest('details')?.querySelector('summary')||b);else if(b.dataset.command==='help')openScopeHelp(b.closest('details')?.querySelector('summary')||b);else if(['openproject','recent'].includes(b.dataset.command))await openProjects(b.closest('details')?.querySelector('summary')||b);else await commands[b.dataset.command]()}catch(e){note('Command error: '+String(e));panel='output';renderPanel()}};
for(const b of document.querySelectorAll('[data-activity]'))b.onclick=()=>enterWorkspace(()=>setActivity(b.dataset.activity));
for(const b of document.querySelectorAll('[data-panel]'))b.onclick=()=>{panel=b.dataset.panel;if(panel!=='inspector'&&inspectEnabled)toggleInspector(false);renderPanel()};
document.querySelector('.menubar').addEventListener('toggle',e=>{if(e.target.tagName==='DETAILS'&&e.target.open)document.querySelectorAll('.menubar details[open]').forEach(x=>{if(x!==e.target)x.open=false})},true);
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.menubar'))document.querySelectorAll('.menubar details[open]').forEach(x=>x.open=false)});
document.addEventListener('keydown',e=>{if(document.getElementById('flask-lab')?.open)return;if(e.key==='Escape')document.querySelectorAll('.menubar details[open]').forEach(x=>x.open=false);if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();e.stopPropagation();if(!document.querySelector('dialog[open]')){enterWorkspace(()=>e.shiftKey?nameDialog('saveas'):saveProject())}}if((e.ctrlKey||e.metaKey)&&e.shiftKey&&e.key.toLowerCase()==='f'){e.preventDefault();enterWorkspace(()=>{hideWelcome();activity='search';sidebar=true;renderSidebar();applyLayout();$('project-search')?.focus()})}},true);
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
function grip(id,property,measure,min,max,axis,sign){const el=$(id);const apply=v=>{const n=Math.round(Math.max(min,Math.min(max(),v)));wb.style.setProperty(property,n+'px');el.setAttribute('aria-valuenow',String(n));editor?.layout()};el.setAttribute('aria-valuemin',String(min));el.setAttribute('aria-valuemax',String(max()));el.setAttribute('aria-valuenow',String(Math.round(measure())));el.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();el.setPointerCapture(e.pointerId);const start=axis==='x'?e.clientX:e.clientY,value=measure();const move=a=>apply(value+sign*((axis==='x'?a.clientX:a.clientY)-start));const finish=()=>{el.removeEventListener('pointermove',move);el.removeEventListener('pointerup',finish);el.removeEventListener('pointercancel',finish)};el.addEventListener('pointermove',move);el.addEventListener('pointerup',finish);el.addEventListener('pointercancel',finish)});el.addEventListener('keydown',e=>{const neg=axis==='x'?'ArrowLeft':'ArrowUp',pos=axis==='x'?'ArrowRight':'ArrowDown';if(e.key===neg||e.key===pos){e.preventDefault();apply(measure()+sign*(e.key===pos?16:-16))}})}
grip('sidebar-grip','--sidebar-width',()=>$('sidebar').getBoundingClientRect().width,120,()=>Math.max(120,Math.min(420,wb.clientWidth-300)),'x',1);
grip('preview-grip','--preview-width',()=>$('preview-pane').getBoundingClientRect().width,180,()=>Math.max(180,$('editor-row').clientWidth-220),'x',-1);
grip('bottom-grip','--bottom-height',()=>$('bottom-panel').getBoundingClientRect().height,75,()=>Math.max(75,$('workspace').clientHeight-160),'y',-1);

$('preview-back').onclick=()=>preview.back();$('preview-forward').onclick=()=>preview.forward();$('preview-home').onclick=()=>preview.home();

function setWelcomePreference(value){showWelcomeOnStartup=!!value;$('welcome-startup').checked=showWelcomeOnStartup;persistLayout()}
function hideWelcome(focus=false){if(!welcomeActive)return;welcomeActive=false;welcomeGeneration++;wb.dataset.welcome='false';$('welcome-workspace').hidden=true;requestAnimationFrame(()=>{editor?.layout();updateDimensions();const target=document.activeElement;if(focus&&active&&!welcomeActive&&(!target||target===document.body||$('welcome-workspace').contains(target)))editor.focus()})}
async function refreshWelcomeRecent(){const generation=++welcomeGeneration,host=$('welcome-recent');host.replaceChildren(text('p','Loading local projects…'));try{const records=await projectStore.list();if(!welcomeActive||generation!==welcomeGeneration)return;host.replaceChildren();if(!records.length)host.append(text('p','No saved projects yet.'));for(const record of records.slice(0,5)){const b=button(record.name,()=>openSaved(record.id));if(record.learning){b.dataset.guided='true';b.title=record.name+' · Learning module · '+record.learning.checked+' checked'}b.title=(b.title||record.name)+' · Last opened '+new Date(record.lastOpened||record.updated).toLocaleString();host.append(b)}}catch(e){if(welcomeActive&&generation===welcomeGeneration)host.replaceChildren(text('p','Local projects unavailable. Use Open saved project to retry.'))}}
function showWelcome(initial=false){if(pythonEnabled)stopPython();if(busy)return;welcomeActive=true;wb.dataset.welcome='true';$('welcome-workspace').hidden=false;$('welcome-startup').checked=showWelcomeOnStartup;$('welcome-message').textContent='';$('welcome-templates').hidden=true;$('welcome-templates-toggle').setAttribute('aria-expanded','false');refreshWelcomeRecent();$('welcome-workspace').querySelector('.welcome-scroll').scrollTop=0;if(initial!==true)$('welcome-heading').focus({preventScroll:true})}
const templates=[['club','Multi-page website'],['portable','Portfolio website'],['quiz','Interactive application'],['exhibit','Multimedia project'],['gallery','Responsive website']];
async function openWelcomeTemplate(id,label){if(busy)return;busy=true;try{await ensureLessons();const project=await verifyProjectImages(lessons.buildLearnProject(id));if(!canDiscard())return;await loadProject({...project,name:label},null,null);baseline='';updateDirty();activity='explorer';sidebar=true;setView('split');renderSidebar();$('project-message').textContent='Template opened as an editable unsaved copy. Run when ready.';note('Opened template '+label)}catch(e){projectError(e);if(welcomeActive)$('welcome-message').textContent=e.message}finally{busy=false}}
function applyWelcomePreset(preset){if(busy)return;if(expandedPreview){expandedPreview=null;syncExpandPreview()}activity=preset==='learning'?'learn':'explorer';sidebar=true;bottom=preset==='development';view=preset==='development'?'code':'split';if(preset==='development')panel='problems';renderSidebar();applyLayout();renderPanel();hideWelcome(true)}
function initWelcome(){
 if(import.meta.env.VITE_FLASK_LAB==='1'){
  const launch=document.createElement('button');
  launch.id='flask-launch';
  launch.textContent='Flask Lab · Museum tickets';
  $('welcome-templates-toggle').before(launch);
  launch.onclick=async()=>{
   if(busy||launch.disabled)return;
   launch.disabled=true;
   try{
    const {openLab}=await import('./flask-lab/panel.js');
    if(welcomeActive&&!busy)openLab(launch);
   }catch{
    $('welcome-message').textContent='Could not load Flask Lab. Reconnect and try again.';
   }finally{launch.disabled=false}
  };
 }
 $('welcome-close').onclick=()=>enterWorkspace(()=>{hideWelcome(true);editor.focus()});$('welcome-continue').onclick=()=>enterWorkspace(()=>{hideWelcome(true);editor.focus()});$('welcome-startup').onchange=e=>setWelcomePreference(e.target.checked);
 $('welcome-templates-toggle').onclick=()=>{const h=$('welcome-templates');h.hidden=!h.hidden;$('welcome-templates-toggle').setAttribute('aria-expanded',String(!h.hidden))};
 for(const [id,label] of templates)$('welcome-templates').append(button(label,()=>openWelcomeTemplate(id,label)));
 for(const lesson of catalog.slice(0,6)){const b=button('',()=>openLearnSample(lesson.id));const level=text('span',lesson.level),desc=text('span',lesson.level+' · '+lesson.description);level.className='welcome-level';level.setAttribute('aria-hidden','true');desc.className='welcome-description';b.title=lesson.description;b.append(text('strong',lesson.title),level,desc);$('welcome-lessons').append(b)}
 for(const b of document.querySelectorAll('[data-launch]'))b.onclick=()=>b.dataset.launch==='recovery'?openRecovery(b):b.dataset.launch==='openproject'?openProjects(b):b.dataset.launch==='help'?openScopeHelp(b):b.dataset.launch==='learn'?enterWorkspace(commands.learn):commands[b.dataset.launch]();
 for(const b of document.querySelectorAll('[data-preset]'))b.onclick=()=>enterWorkspace(()=>applyWelcomePreset(b.dataset.preset));
}

async function startWorkbench(){
 initWelcome();
 applyLayout();
 if(showWelcomeOnStartup)showWelcome(true);
 else await enterWorkspace(()=>{});
 document.documentElement.dataset.ready='true';
 recoveryHint();
}
startWorkbench();
