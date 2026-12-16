import {siteWithData} from './project-data.js';
import {createDataLab,saveData} from './data-lab.js';
import {entries,linkedEntry,makeSite,compilerJob} from './module-build.js';
import {studioCopy} from './studio-copy.js';
import './workbench.css';
import {mediaMime,encodeImage,validateImages,verifyDecodedImage,verifyProjectImages,relativeImagePath,MEDIA_FILE_LIMIT} from './media-codec.js';
import {exportZip,importZip,ZIP_LIMIT} from './project-zip.js';
import {createPreview} from './preview-runtime.js';
import {previewGeometry} from './preview-fit.js';
import {diagnoseProject} from './project-diagnostics.js';
import {LEARN_SAMPLES,buildLearnProject} from './learn-samples.js';
import {learningSteps,startLearning,LEARNING_VERSION} from './learning-progress.js';
import {activityInstruction} from './learn-instructions.js';
import {constructionCheckpoint} from './construction-checkpoints.js';
import {BLANK_PROJECT_NAME,BLANK_SOURCE} from './blank-project.js';
import {LOG_LIMIT,filterLogs,explainDiagnostic} from './debug-console.js';
import {ProjectTree,languageFor} from './project-tree.js';
import {HELP_TOPICS,findHelp,renderHelpTopic} from './task-help.js';
import {importPhaserArtifact,PHASER_HTML_LIMIT} from './phaser-import.js';
import {usesPhaser,loadManagedPhaser,PHASER_PATH,PHASER_LICENSE_PATH} from './managed-phaser.js';
import {importHtmlArtifact,HTML_IMPORT_BYTES} from './html-import.js';
import {FORMAT,VERSION,MAX_BACKUP,projectName,validateProject,fromSourceMap,importProject,contentSignature,projectStore} from './project-store.js';
import {DRAFT_DELAY,DRAFT_LIMIT,recoveryStore,createDraftQueue} from './recovery-store.js';
import {monaco,sourceEditorOptions} from './monaco-source.js';
const $=id=>document.getElementById(id),wb=$('workbench');
const sample=Object.freeze({'index.html':'<!doctype html>\n<html lang="en">\n<head>\n  <title>School Club</title>\n  <link rel="stylesheet" href="style.css">\n</head>\n<body>\n  <h1>Maker Club</h1>\n  <button id="join">Join</button>\n  <script src="script.js"></script>\n</body>\n</html>','style.css':'body { font-family: system-ui; }\nh1 { color: steelblue; }','script.js':'const button = document.querySelector("#join");\nbutton.addEventListener("click", () => { button.textContent = "Welcome!"; });'});
const models=new Map(),views=new Map(),assets=new Map();let tree=new ProjectTree(Object.keys(BLANK_SOURCE)),selected='',expanded=new Set();
let projectId=null,revision=null,name=BLANK_PROJECT_NAME,baseline='',savedText=new Map(Object.entries(BLANK_SOURCE)),busy=false,projectOperation='',learnId=null,learnSolution=false,learnStep=0,learnCompleted=new Set(),learnTargets={};
const draftQueue=createDraftQueue();let draftId=crypto.randomUUID(),draftTimer=null,draftTouched=false,draftSeq=0,draftRemovedSeq=-1,draftEnabled=true,historyRows=[],historySnapshot=null;
let tabs=[],active=null,epoch=0,activity='explorer',sidebar=true,bottom=true,panel='problems',theme='dark',dirty=false,query='',view='split',font=14,wordWrap='on',showWelcomeOnStartup=true,welcomeActive=false,welcomeGeneration=0;
try{const p=JSON.parse(localStorage.getItem('ced.wspro.layout.v1')||'{}');if(['dark','light'].includes(p.theme))theme=p.theme;if(['split','code','preview'].includes(p.view))view=p.view;if(typeof p.sidebar==='boolean')sidebar=p.sidebar;if(typeof p.bottom==='boolean')bottom=p.bottom;if(Number.isInteger(p.font)&&p.font>=11&&p.font<=24)font=p.font;if(typeof p.draftEnabled==='boolean')draftEnabled=p.draftEnabled;if(['on','off'].includes(p.wordWrap))wordWrap=p.wordWrap;if(typeof p.showWelcome==='boolean')showWelcomeOnStartup=p.showWelcome;}catch{}
// Resolve project-relative TypeScript modules in the editor as well as the isolated build.
const tsLanguage=monaco.languages.typescript;
tsLanguage.typescriptDefaults.setCompilerOptions({
 ...tsLanguage.typescriptDefaults.getCompilerOptions(),
 moduleResolution:tsLanguage.ModuleResolutionKind.NodeJs, module:tsLanguage.ModuleKind.ESNext,
 target:tsLanguage.ScriptTarget.ES2020,allowImportingTsExtensions:true,noEmit:true,allowJs:true
});
tsLanguage.typescriptDefaults.setEagerModelSync(true);
for(const defaults of [tsLanguage.typescriptDefaults,tsLanguage.javascriptDefaults])defaults.addExtraLib('declare const projectData: { json<T=unknown>(path:string):T; csv(path:string):Record<string,string>[] };','file:///project-data.d.ts');
const editor=monaco.editor.create($('editor'),{...sourceEditorOptions,model:null,fontSize:font,wordWrap,ariaLabel:'Source code editor',theme:theme==='dark'?'vs-dark':'vs'});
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
const preview=createPreview($('preview-host'),(kind,message,location=null,page=null)=>{if(runtimeLogs.length<LOG_LIMIT)runtimeLogs.push({kind,message,location,page});if(kind==='error'){runtimeError=true;previewState='error';$('preview-status').textContent='Runtime error — see Console';panel='console';bottom=true;applyLayout()}else if(kind==='ready'){inspectReady=true;syncInspector()}if(kind==='ready'&&!runtimeError){previewState='ready';$('preview-status').textContent=built?.label||'Preview running · press Run to refresh'}else if(kind==='warn'&&(message.startsWith('No ready signal')||message.startsWith('Missing or unsupported local page')))$('preview-status').textContent=message;if(panel==='console'||panel==='inspector'&&kind==='ready')renderPanel()},({route,canBack,canForward})=>{previewRoute=route;applyDevice();$('preview-path').textContent=route?route.path+(route.fragment?'#'+route.fragment:''):'No page running';$('preview-path').title=$('preview-path').textContent;$('preview-back').disabled=!canBack;$('preview-forward').disabled=!canForward;$('preview-home').disabled=!route;inspectReady=false;syncInspector();if(route){runtimeError=false;previewState='starting';$('preview-status').textContent='Starting '+route.path+'…'}},(info,enabled)=>{inspection=info;inspectEnabled=enabled;syncInspector();if(panel==='inspector')renderPanel()});
// Only the lesson's Run action starts SQLite. Never evaluate project JavaScript here.
import {pollSession} from './poll-host.js';
const museumSession=pollSession(()=>$('preview-host').querySelector('iframe'),'./museum-sqlite/poll-worker.js');
async function museumPreview(source,sql){
 const marker='/* SQLite rows */ null';
 const imported=Object.hasOwn(source,'studio-poll.js');
 const target=imported?'studio-poll.js':'report.js';
 if(imported&&sql==='')return {...source,[target]:source[target].replace(marker,'[]')};
 if(!sql?.trim()) throw Error('Open report.sql and enter a SELECT query.');
 if(!source[target]?.includes(marker)) throw Error('Restore the SQLite rows marker in '+target+' to show live results.');
 const rows=await museumSession.run(sql);
 const json=JSON.stringify(rows).replaceAll('<','\\u003c');
 return {...source,[target]:source[target].replace(marker,()=>json)};
}
let runGeneration=0;
let buildJob=null,built=null,buildIssues=[],chosenEntry='',buildShown=false,lastBuildSource=null;
function clearBuild(){
 if(buildJob){++runGeneration;buildJob.cancel();buildJob=null}
 built=null;buildIssues=[];lastBuildSource=null;
 $('built-zip').disabled=true;
}
function updateBuilder(reset=false){
 if(reset){chosenEntry='';buildShown=false}
 const files=allSource(),choices=entries(files),linked=linkedEntry(files);
 if(!choices.includes(chosenEntry))chosenEntry='';
 const referenceGame=files['README.txt']?.startsWith('Edit script.js to change the running game.')&&linked===null;
 const enabled=!referenceGame&&learnId!=='flaskpoll'&&learnId!=='museum'&&!usesPhaser(files);
 const entry=chosenEntry||linked||choices.find(k=>/^main\.(ts|mjs|js)$/.test(k))||choices[0];
 const bar=$('build-tools'),select=$('build-entry');
 bar.hidden=!enabled||!(buildShown||linked!==null||learnId==='visitplan'||choices.some(k=>k.endsWith('.ts')||k.endsWith('.mjs')));
 if(!bar.hidden){
   if([...select.options].map(o=>o.value).join('\n')!==choices.join('\n'))select.replaceChildren(...choices.map(k=>new Option(k,k)));
   select.value=entry||'';
   $('build-now').disabled=!choices.length;
 }
 if(lastBuildSource&&lastBuildSource!==JSON.stringify(files)){
    clearBuild();
    $('preview-status').textContent='Source changed. Build and Run to refresh.';
    renderPanel();
 }
 return {entry,linked,enabled};
}
$('build-entry').onchange=e=>{
 chosenEntry=e.target.value;
 clearBuild();renderPanel();
 $('preview-status').textContent='Entry changed. Choose Build and Run.';
};
async function buildAndRun(){
 hideWelcome();buildShown=true;
 const {entry,enabled,linked}=updateBuilder();
 if(view==='code')setView('split');
 if(!enabled||!entry){
   $('preview-status').textContent=enabled?'Add a .ts, .js or .mjs file first.':'Use Run for this managed example.';
   return;
 }
 stopPreview();
 const generation=++runGeneration;
 const source=allSource(),project=captureProject();
 lastBuildSource=JSON.stringify(source);
 runtimeLogs=[];runtimeError=false;previewState='starting';runSource=source;
 const status=$('preview-status');
 status.textContent='Building '+entry+' · loading local TypeScript compiler… Stop cancels.';
 $('preview-host').replaceChildren(text('p','Building '+entry+'…'));
 try{
   if(linked===''&&!chosenEntry)throw Error('Check the script src in index.html. Use one local module entry.');
   buildJob=compilerJob(source,entry);
   const result=await buildJob.promise;
   if(generation!==runGeneration)return;
   buildJob=null;
   if(result.diagnostics?.length){buildIssues=result.diagnostics;throw Error(buildIssues[0].origin+' · '+buildIssues[0].message)}
   const {site,files}=makeSite(project,source,entry,result);
   preview.run(files,'index.html',Object.fromEntries(assets));
   const label='Built '+entry+' · '+result.paths.length+(result.paths.length===1?' file · ':' files · ')+(result.typed?'TypeScript checked':'JavaScript modules');
   built={site,label};
   $('built-zip').disabled=false;
   status.textContent=label;
   note(label);renderPanel();
 }catch(error){
   if(generation!==runGeneration)return;
   buildJob=null;built=null;previewState='error';
   if(!buildIssues.length)buildIssues=[{origin:'Build',path:'index.html',line:1,column:1,level:'error',message:error.message}];
   status.textContent=error.message;
   const first=buildIssues[0];
   $('preview-host').replaceChildren(button('Open '+first.path+' · line '+first.line,()=>showFile(first.path,first.line,first.column),'build-jump'));
   diagnosticLevel=$('diagnostics-level').value='all';
   diagnosticQuery=$('diagnostics-query').value='';
   panel='problems';bottom=true;
   if(view==='preview')view='split';
   applyLayout();renderPanel();note('Build stopped. '+error.message);
 }
}
function downloadBuilt(){
 if(!built||lastBuildSource!==JSON.stringify(allSource())){projectError(Error('Build and Run successfully before downloading a built website.'));return}
 try{
   const bytes=exportZip(siteWithData(built.site)),a=document.createElement('a');
   a.href=URL.createObjectURL(new Blob([bytes],{type:'application/zip'}));
   a.download=safeFilename()+'-built.zip';a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),1000);
   $('project-message').textContent='Built site downloaded. Use Download project backup for editable modules.';
 }catch(e){projectError(e)}
}

let flaskPreview;
function closeFlask(){
 flaskPreview?.stop();
 flaskPreview=null;
}
function runFlask(source){
 if(!flaskPreview)preview.stop();
 try{
   const {d,keep}=self.PollProject.parse(source['app.py']||'');
   if(keep)throw Error('Keep KEEP_VOTES = False for this temporary demo.');
   if(!flaskPreview){
     const host=document.createElement('div');
     host.style.cssText='box-sizing:border-box;width:100%;height:100%;overflow:auto;padding:1rem;background:white;color:#163b55;line-height:1.6;overflow-wrap:anywhere';
     $('preview-host').replaceChildren(host);
     flaskPreview=self.PollProject.preview({root:'./flask-lab/',host,status:$('preview-status'),scope:()=>learnId,
       busy:pending=>{previewState=pending?'starting':'ready'}});
   }
   flaskPreview.run(d,false);
 }catch(e){closeFlask();throw e}
}
async function runPreview(page=previewRoute?.path||'index.html'){
 if(page==='index.html'&&learnId!=='museum'&&learnId!=='flaskpoll'&&linkedEntry(allSource())!==null)return buildAndRun();
 clearBuild();const generation=++runGeneration;museumSession.stop();runtimeLogs=[];runtimeError=false;previewState='starting';if(view==='code')setView('split');$('preview-status').textContent='Starting preview…';try{const source=allSource();runSource=source;
 if(learnId==='flaskpoll'){runFlask(source);renderPanel();return}
 closeFlask();if(!Object.hasOwn(source,page))page='index.html';const media=Object.fromEntries(assets),runtime=usesPhaser(source)?await loadManagedPhaser():null;if(generation!==runGeneration)return;const output=learnId==='museum'?await museumPreview(source,source[tree.entries().find(n=>n.id===learnTargets['read-results'])?.path]):source;
 if(generation!==runGeneration)return;
 preview.run(output,page,media,runtime);note('Started '+page+' preview.')}catch(e){if(generation!==runGeneration)return;preview.stop();runtimeError=true;previewState='error';runtimeLogs.push({kind:'error',message:e.message});$('preview-status').textContent=e.message;panel='console';bottom=true;applyLayout()}renderPanel()}
function stopPreview(){clearBuild();runGeneration++;museumSession.stop();closeFlask();preview.stop();previewState='stopped';$('preview-status').textContent='Preview stopped. Press Run to restart.';$('preview-host').append(text('p','Preview stopped.'));note('Stopped website preview.');if(panel==='console')renderPanel()}

function persistLayout(){try{localStorage.setItem('ced.wspro.layout.v1',JSON.stringify({theme,view:expandedPreview?.view??view,sidebar:expandedPreview?.sidebar??sidebar,bottom:expandedPreview?.bottom??bottom,font,draftEnabled,deviceMode,customWidth,previewZoom,wordWrap,showWelcome:showWelcomeOnStartup}))}catch{}}
function button(label,handler,cls=''){const b=document.createElement('button');b.type='button';b.textContent=label;b.className=cls;b.addEventListener('click',handler);return b}
function text(tag,value){const e=document.createElement(tag);e.textContent=value;return e}
function projectLabel(){return name}
function allSource(){return Object.fromEntries([...models].map(([k,m])=>[k,m.getValue()]))}
function captureLearning(){if(!learnId)return null;const keys=learningSteps(learnId,learnSolution);return {version:LEARNING_VERSION,lesson:learnId,solution:learnSolution,step:keys[learnStep],checked:keys.filter((k,i)=>learnCompleted.has(i)),targets:{...learnTargets}}}
function captureProject(){const learning=captureLearning();return {format:FORMAT,version:learning?4:assets.size?3:VERSION,name,entries:tree.entries().map(n=>n.kind==='file'?(assets.has(n.path)?{...n,asset:assets.get(n.path)}:{...n,text:models.get(n.path).getValue()}):n),workspace:{tabs:[...tabs],active,selected,expanded:[...expanded],cursor:editor.getPosition()},...(learning?{learning}:{})}}
let projectChecks={issues:[],truncated:false,htmlFiles:0},diagnosticTimer=null,diagnosticLevel='all',diagnosticQuery='';
function checkProject(){clearTimeout(diagnosticTimer);diagnosticTimer=null;projectChecks=diagnoseProject(allSource(),Object.fromEntries(assets));renderPanel()}
function scheduleProjectCheck(){clearTimeout(diagnosticTimer);$('diagnostics-summary').textContent='Checking project…';diagnosticTimer=setTimeout(checkProject,350)}
function updateDirty(){updateBuilder();dirty=contentSignature(captureProject())!==baseline;$('project-status').textContent=dirty?'Unsaved edits · '+name:projectId?'Saved locally · '+name:'Not saved · '+name;document.querySelector('.project-title').textContent=name;document.title=name+' — Web Studio Professional';$('breadcrumb').textContent=name+(active?' / '+active:'');scheduleDraft();scheduleProjectCheck()}
function updateCursor(){const p=editor.getPosition();$('cursor-status').textContent=p?'Ln '+p.lineNumber+', Col '+p.column:'Ln —, Col —';$('language-status').textContent=active?languageFor(active).toUpperCase():'No file'}
function createModel(name,code){const uri=monaco.Uri.from({scheme:'file',path:'/workbench-'+epoch+'/'+name});const m=monaco.editor.createModel(code,languageFor(name),uri);models.set(name,m);m.onDidChangeContent(()=>{
 if(learnId==='flaskpoll'&&flaskPreview){stopPreview();$('preview-status').textContent='Poll changed. Press Run for a fresh vote.'}
 updateDirty();renderTabs();if(activity==='search')renderSearchResults()});return m}
function initModels(){for(const [name,code] of Object.entries(BLANK_SOURCE))createModel(name,code)}
function showFile(name,line,column){hideWelcome();if(assets.has(name)){selected=name;renderSidebar();openAsset(name);return}if(!models.has(name))return;selected=name;let p=name;while(p.includes('/')){p=p.slice(0,p.lastIndexOf('/'));expanded.add(p)}if(active&&active!==name)views.set(active,editor.saveViewState());if(!tabs.includes(name))tabs.push(name);if(active!==name||editor.getModel()!==models.get(name)){active=name;editor.setModel(models.get(name));editor.updateOptions({readOnly:usesPhaser(allSource())&&[PHASER_PATH,PHASER_LICENSE_PATH].includes(name)});if(views.has(name))editor.restoreViewState(views.get(name))}$('editor').hidden=false;$('empty-editor').hidden=true;renderTabs();if(activity==='explorer')renderSidebar();$('breadcrumb').textContent=projectLabel()+' / '+name;updateCursor();if(line){if(view==='preview')setView('split');editor.setPosition({lineNumber:line,column:column||1});editor.revealLineInCenter(line);editor.focus()}}
function closeTab(name){if(!tabs.includes(name))return;const i=tabs.indexOf(name);tabs.splice(i,1);if(active===name){views.set(name,editor.saveViewState());const next=tabs[Math.min(i,tabs.length-1)];if(next)showFile(next);else{editor.setModel(null);active=null;$('editor').hidden=true;$('empty-editor').hidden=false;$('breadcrumb').textContent=projectLabel();updateCursor()}}renderTabs();if(activity==='explorer')renderSidebar()}
function focusReplacement(selector,key,value,index=0){const matches=[...document.querySelectorAll(selector)].filter(e=>e.dataset[key]===value);(matches[Math.min(index,matches.length-1)]||document.querySelector('[data-activity=explorer]'))?.focus()}
function renderTabs(){const bar=$('tabs');bar.replaceChildren(...tabs.map(name=>{const wrap=document.createElement('div');wrap.className='tab'+(active===name?' active':'');const b=button(name+(models.get(name).getValue()!==savedText.get(name)?' •':''),e=>{showFile(name);if(e.detail===0)focusReplacement('#tabs [data-tab]','tab',name)},'tab-open');b.dataset.tab=name;b.setAttribute('aria-current',String(active===name));const x=button('×',e=>{closeTab(name);if(e.detail===0){if(active)focusReplacement('#tabs [data-tab]','tab',active);else document.querySelector('[data-activity=explorer]')?.focus()}},'tab-close');x.setAttribute('aria-label','Close '+name);wrap.append(b,x);return wrap}))}
function fileRow(name){const b=button('',e=>{const siblings=[...document.querySelectorAll('#sidebar-content [data-file]')].filter(x=>x.dataset.file===name),index=siblings.indexOf(e.currentTarget);showFile(name);if(e.detail===0&&!assets.has(name))focusReplacement('#sidebar-content [data-file]','file',name,Math.max(0,index))},'file-row');b.dataset.file=name;b.setAttribute('aria-current',String(active===name));const icon=text('span',assets.has(name)?(assets.get(name).mime.startsWith('audio/')?'♫':assets.get(name).mime.startsWith('video/')?'▶':'▧'):name.endsWith('.html')?'‹›':name.endsWith('.css')?'#':name.endsWith('.js')?'JS':'·');icon.className='file-icon '+languageFor(name).replace('javascript','js');icon.setAttribute('aria-hidden','true');b.append(icon,text('span',name));if(assets.has(name)&&assets.get(name).mime.startsWith('image/')){const a=assets.get(name),thumb=document.createElement('img');thumb.className='asset-thumb';thumb.alt='';thumb.src='data:'+a.mime+';base64,'+a.base64;b.prepend(thumb)}b.title=name;return b}
function treeRows(folder='',depth=0){const rows=[];for(const node of tree.children(folder)){const name=node.path,base=name.split('/').at(-1);let b;if(node.kind==='folder'){b=button((expanded.has(name)?'▾ ':'▸ ')+base,e=>{selected=name;if(expanded.has(name))expanded.delete(name);else expanded.add(name);renderSidebar();if(e.detail===0)focusReplacement('#sidebar-content [data-folder]','folder',name)},'file-row folder-row');b.dataset.folder=name;b.setAttribute('aria-expanded',String(expanded.has(name)))}else{b=fileRow(name);b.lastChild.textContent=base}b.style.paddingInlineStart=(10+depth*15)+'px';b.dataset.selected=String(selected===name);rows.push(b);if(node.kind==='folder'&&expanded.has(name))rows.push(...treeRows(name,depth+1))}return rows}
function renderSearchResults(){const results=$('search-results');if(!results)return;results.replaceChildren();if(!query.trim()){results.append(text('p','Enter a search term.'));return}let n=0;for(const [name,m] of models){for(let i=1;i<=m.getLineCount();i++){const line=m.getLineContent(i),col=line.toLowerCase().indexOf(query.toLowerCase());if(col<0)continue;if(n++>=100)break;results.append(button(name+':'+i+' · '+line.trim().slice(0,90),()=>showFile(name,i,col+1),'search-result'))}if(n>=100)break}if(!n)results.append(text('p','No matches.'))}
function renderSidebar(){const host=$('sidebar-content');$('sidebar-title').textContent=activity.toUpperCase();host.replaceChildren();if(activity==='explorer'){const tools=document.createElement('div');tools.className='file-tools';for(const [label,cmd] of [['New file','newfile'],['New folder','newfolder'],['Import image','importImage'],['Import audio','importAudio'],['Import video','importVideo'],['Rename / move','rename'],['Delete','delete']]){const b=button(label,()=>commands[cmd]());if(['rename','delete'].includes(cmd)&&!tree.get(selected))b.disabled=true;tools.append(b)}host.append(text('h3','OPEN EDITORS'),...tabs.map(fileRow),text('h3',projectLabel().toUpperCase()),tools,button('Project root',e=>{selected='';renderSidebar();if(e.detail===0)document.querySelector('#sidebar-content .root-row')?.focus()},'file-row root-row'),...treeRows());host.append(text('p',selected?'Selected: '+selected:'Selected: project root'));}else if(activity==='search'){const input=document.createElement('input');input.id='project-search';input.setAttribute('aria-label','Search project');input.placeholder='Search all source files';input.value=query;input.oninput=()=>{query=input.value;renderSearchResults()};const results=document.createElement('div');results.id='search-results';host.append(input,results);renderSearchResults()}else if(activity==='run'){buildShown=true;updateBuilder();host.append(text('h3','TypeScript & modules'),text('p','Choose one entry file above Preview. Use relative imports like ./visit. Build and Run checks TypeScript and combines local files. No npm or remote imports.'),button('Build and Run',buildAndRun),button('Download built website ZIP',downloadBuilt),text('p','Use File → Download project backup for editable sources.'),text('p','Run the current preview or choose Preview file for the active HTML file. Local page links, relative CSS and classic scripts use a snapshot of the project. Use trusted code only; full isolation remains pending.'),button('Run website',()=>runPreview()),button('Stop preview',stopPreview),button('Show preview panel',()=>setView('split')))}else if(activity==='learn'){renderLearn(host)}else{const label=text('label','Editor font size ');label.className='setting';const input=document.createElement('input');input.type='number';input.min='11';input.max='24';input.value=font;input.setAttribute('aria-label','Editor font size');input.onchange=()=>{const n=Math.max(11,Math.min(24,Math.round(Number(input.value)||14)));font=n;input.value=n;editor.updateOptions({fontSize:n});persistLayout()};label.append(input);const recoveryLabel=text('label',' Automatic recovery drafts');recoveryLabel.className='setting';const checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.checked=draftEnabled;checkbox.setAttribute('aria-label','Automatic recovery drafts');checkbox.onchange=()=>{draftEnabled=checkbox.checked;persistLayout();scheduleDraft()};recoveryLabel.prepend(checkbox);const startup=text('label',' Show welcome page on startup');startup.className='setting';const welcomeCheck=document.createElement('input');welcomeCheck.type='checkbox';welcomeCheck.checked=showWelcomeOnStartup;welcomeCheck.setAttribute('aria-label','Show welcome page on startup');welcomeCheck.onchange=()=>setWelcomePreference(welcomeCheck.checked);startup.prepend(welcomeCheck);host.append(button('Toggle light / dark',()=>commands.theme()),label,recoveryLabel,startup,button('Open Welcome',showWelcome))}}

async function openLearnSample(id,solution=false){
 if(busy)return;busy=true;
 try{const project=buildLearnProject(id,solution);await verifyProjectImages(project);if(!canDiscard())return;clearProjectMessage();const lesson=LEARN_SAMPLES.find(s=>s.id===id);const learning=startLearning(id,solution,solution?lesson.solutionSteps:lesson.steps,project.entries);loadProject({...project,version:4,learning},null,null);baseline='';updateDirty();activity='learn';if(expandedPreview){expandedPreview=null;syncExpandPreview()}sidebar=true;view='split';renderSidebar();applyLayout();scrollToActiveLearn();$('project-message').textContent='Sample opened as an editable unsaved copy. Run when ready; Save As to keep your work.';note('Opened Learn sample: '+name);
 if(id==='attendance'){
   showFile('attendance.csv');await runPreview();openDataPanel();$('data-file').value='attendance.csv';dataLab.view();
 }
 if(id==='visitplan'){
   showFile('main.ts');
   $('project-message').textContent='Build and Run checks TypeScript locally. Download a project backup to keep the source.';
   await buildAndRun();
 }
 if(id==='museum'){
   showFile('report.sql');
   $('project-message').textContent='Museum Picks · Vote in Preview. Project backup saves code, not votes. Website ZIP shows the starting tally.';
   await runPreview();
 }
 if(id==='flaskpoll'){
   showFile('app.py');
   $('project-message').textContent='Choose an exhibit and vote in Preview. Edit lines 6–7 only. Votes reset on edit or Stop.';
   await runPreview();
 }}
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
function emphasize(node,copy){
 copy.split('*').forEach((part,i)=>node.append(i%2?text('strong',part):document.createTextNode(part)));
}
function renderLearn(host){

 host.append(text('h3','SAMPLE PROJECTS'),text('p','Explore a working website, follow the guided activities and make it your own. Each sample opens as a new editable copy. Save your current work before switching.'));
 const lesson=LEARN_SAMPLES.find(s=>s.id===learnId);
 if(lesson){
 const guide=document.createElement('section');guide.className='learn-guide';const steps=learnSolution&&lesson.solutionSteps?lesson.solutionSteps:lesson.steps;
 const header=document.createElement('header');header.className='learn-active-header';header.append(text('span','ACTIVE PROJECT'),text('h3',lesson.title+(learnSolution?' — Repaired':'')),text('p','Guided activities · '+learnCompleted.size+' of '+steps.length+' checked'));
 const progress=document.createElement('progress');progress.max=steps.length;progress.value=learnCompleted.size;progress.setAttribute('aria-label','Guided activities checked');header.append(progress);guide.append(header);if(learnSolution)guide.append(text('p','Compare the repaired code with your saved workshop copy.'));
 const step=steps[learnStep],stepKey=learningSteps(learnId,learnSolution)[learnStep],instruction=activityInstruction(learnId,learnSolution,stepKey);const activityHeading=text('h4',(learnStep+1)+'. '+step.title);activityHeading.tabIndex=-1;guide.append(activityHeading);const section=(label,value,key)=>{const group=document.createElement('div');group.className='learn-instruction';group.dataset.instruction=key;group.append(text('h5',label),text('p',value));guide.append(group)};section('Learning objective',instruction.objective,'objective');section('Predict',instruction.predict,'predict');const directions=document.createElement('div');directions.className='learn-instruction learn-directions';directions.dataset.instruction='task';
 const list=document.createElement('ol');
 for(const line of instruction.task.split('\n')){
   const li=document.createElement('li');emphasize(li,line);list.append(li);
 }
 directions.append(text('h5','Locate and do'),list);guide.append(directions);
 const checkpoint=constructionCheckpoint(learnId,learnSolution,stepKey);
 if(checkpoint){
  const block=document.createElement('section');block.className='learn-code-checkpoint';block.dataset.checkpoint=stepKey;
  block.append(text('h5',checkpoint.kind==='observe'?'Locate this code':'Code change'),text('p',checkpoint.note));
  const snippet=(label,value,kind)=>{const part=document.createElement('div');part.dataset.snippet=kind;part.append(text('h6',label));const pre=document.createElement('pre');pre.append(text('code',value));part.append(pre);return part};
  block.append(snippet(checkpoint.kind==='observe'?'Find':'Before',checkpoint.before,'before'));
  if(checkpoint.after)block.append(snippet(checkpoint.kind==='choice'?'Example choice':'After',checkpoint.after,'after'));
  block.append(text('small','Use this example as a reference. Make edits in the middle editor, then click Run above Website Preview.'));
  guide.append(block);
 }
 section('Expected result',instruction.expect,'expect');
 const actions=document.createElement('div');actions.className='learn-actions';
 const target=tree.entries().find(n=>n.id===learnTargets[stepKey]&&models.has(n.path));const path=target?.path;const open=button('Open '+(path||step.file),()=>{if(path&&models.has(path)){showFile(path);if(view==='preview')setView('split')}});open.disabled=!path;if(!path)guide.append(text('small','The original activity file was removed. Use Explorer to locate or recreate your work.'));
 const prev=button('Previous',event=>{if(busy)return;learnStep--;updateDirty();refreshLearnAfterAction(event,'navigate')});prev.disabled=learnStep===0;
 const next=button('Next',event=>{if(busy)return;learnStep++;updateDirty();refreshLearnAfterAction(event,'navigate')});next.disabled=learnStep>=steps.length-1;
 const mark=button(learnCompleted.has(learnStep)?'Uncheck step':'Mark step checked',event=>{if(busy)return;if(learnCompleted.has(learnStep))learnCompleted.delete(learnStep);else learnCompleted.add(learnStep);updateDirty();refreshLearnAfterAction(event,'mark')});mark.dataset.learnControl='mark';
 actions.append(open);
 const related={'explore-files':['style.css','js/club.js'],'change-question':['js/quiz.js'],'explore-exhibit':['pages/media.html'],'try-video':['js/media.js']};
 for(const file of related[stepKey]||[]){
   const key=Object.keys(learnTargets).find(k=>steps[learningSteps(learnId,learnSolution).indexOf(k)]?.file===file);
   const current=tree.entries().find(n=>n.id===learnTargets[key])?.path||file;
   if(models.has(current))actions.append(button('Open '+current,()=>{if(view==='preview')setView('split');showFile(current)}));
 }
 actions.append(button('Run website',()=>runPreview()));
 directions.insertBefore(actions,list);
 if(learnStep===0&&steps.length>1)directions.append(text('p','Scroll down in Learn to mark this step checked and click Next. The book icon on the left returns you to Learn.'));
 section('Reflect',instruction.reflect,'reflect');if(instruction.extend)section('Extend your learning',instruction.extend,'extend');const navigation=document.createElement('div');navigation.className='learn-actions learn-navigation';navigation.append(prev,next,mark);guide.append(navigation,text('small','Mark your own progress. Save to keep your place. Project backups and recovery include checked steps. Website ZIPs keep the website files only.'));
 if(learnId!=='attendance'&&learnId!=='visitplan'&&learnId!=='museum'&&learnId!=='flaskpoll'&&(learnStep===steps.length-1||learnCompleted.size===steps.length)){const compare=document.createElement('div');compare.className='learn-comparison';const link=document.createElement('a');link.className='learn-comparison-link';link.href='./learn-completed.html?lesson='+encodeURIComponent(lesson.id);link.target='_blank';link.rel='noopener noreferrer';link.textContent='View completed example ↗';compare.append(text('h4','Compare your work'),text('p','See one possible finished result, with its source and running preview. Opens in a new read-only tab; your project stays unchanged.'),link);guide.append(compare)}

 if(learnId==='attendance'){
   const demo=document.createElement('section');demo.className='learn-guide attendance-guide';
   function step(parent,title,copy,action){
     const block=document.createElement('div');block.className='learn-instruction';
     const p=document.createElement('p');
     copy.split('*').forEach((part,i)=>p.append(i%2?text('strong',part):document.createTextNode(part)));
     block.append(text('h5',title),p);
     if(action){const row=document.createElement('div');row.className='learn-actions';row.append(action);block.append(row)}
     parent.append(block);
   }
   function openTools(){
     openDataPanel();
     $('project-data').scrollTop=0;
     const field=$('data-file').disabled?$('data-import'):$('data-file');
     field.focus();field.scrollIntoView({block:'nearest'});
   }
   demo.append(text('h3','Museum Attendance'),text('p','Which exhibit drew more visitors?'));
   step(demo,'1. Find the Data panel','Click *Open Data* below. Look at the bottom of the screen, under the editor. The *Data* tab may already be open.',button('Open Data',openTools));
   step(demo,'2. Load the visits','In Data’s top row, choose *attendance.csv* from the dropdown next to *Import CSV / JSON*. Click *Load as records*. Look for *Loaded attendance.csv* above the table.');
   step(demo,'3. Open the report','Click *report.sql* below. The editor in the middle now shows the query that adds up visits by exhibit.',button('report.sql',()=>showFile('report.sql')));
   step(demo,'4. Run the report','Back in Data at the bottom, click *Use open .sql* beside the query box to copy the report into it. Then click *Run SQL* next to that button.');
   const result=text('p','Check the table below the query. Space has 96 visits and Ocean has 64. Scroll down inside Data if needed.');result.className='attendance-check';demo.append(result);
   const challenge=document.createElement('details');
   challenge.append(text('summary','Try it · Change the winner'));
   step(challenge,'5. Edit one count','Click *attendance.csv* below. On line 2 in the editor, change Friday’s Ocean count from *28* to *68*. Click *Run* above Website Preview on the right. Look for *200 of 200 visits*.',button('attendance.csv',()=>showFile('attendance.csv')));
   step(challenge,'6. Refresh the report','SQL uses a separate copy. In Data, select *attendance.csv* and click *Load as records* again. Confirm replacing the sample database. Click *Run SQL* again. Who leads now?');
   challenge.append(text('p','Check your result. Ocean now leads Space by 104 visits to 96.'));
   const more=document.createElement('details'),files=document.createElement('div');files.className='learn-actions';
   for(const path of ['museum.json','script.js'])files.append(button(path,()=>showFile(path)));
   more.append(text('summary','Explore the files and save'),text('p','Open museum.json to find the goal. Open script.js to see how the page reads the goal and the CSV.'),files,
     text('p','Save As keeps the files in this browser. In Data, use Download .sqlite to keep a database copy. Restore opens that copy. Reset DB clears the temporary database.'));
   demo.append(challenge,more);host.prepend(demo);
 }else if(learnId==='visitplan'||learnId==='museum'){
   const demo=document.createElement('section');demo.className='learn-guide quick-guide';
   const fileButton=(label,file)=>{
     const b=button(label,()=>{if(view==='preview')setView('split');showFile(file)});
     b.disabled=!models.has(file);return b;
   };
   function part(title,copy,...buttons){
     const group=document.createElement('div');group.className='learn-instruction';
     const p=document.createElement('p');emphasize(p,copy);
     group.append(text('h5',title),p);
     if(buttons.length){const row=document.createElement('div');row.className='learn-actions';row.append(...buttons);group.append(row)}
     demo.append(group);
   }
   if(learnId==='visitplan'){
     demo.append(text('h3','Museum Visit Planner'),text('p','How many 15-minute stops fit in one hour?'));
     part('1. Find the starting plan','Above the page on the right, check that *Entry* says main.ts. Click *Build and Run* beside it. Look for *4 of 8 exhibits* in Website Preview.');
     part('2. Give the group more time','Click *main.ts* below. In the middle editor change 60 on line 3 to 90. Click *Build and Run* again. Look for *6 of 8 exhibits*.',fileButton('main.ts','main.ts'));
     part('3. Try a type error','Put quotes around 90 so it reads "90". Click *Build and Run*. Click the type error in *Problems* below the editor to jump to the line. Remove the quotes and click *Build and Run* again.');
     part('4. Change the length of a stop','Click *visit.ts* below. Change minutesPerStop from 15 to 30. Keep *Entry* set to main.ts and click *Build and Run*. With 90 minutes you now have 3 stops.',fileButton('visit.ts','visit.ts'),fileButton('index.html','index.html'));
     demo.append(text('p','At the top left, File → Download project backup keeps editable TypeScript. Built ZIP beside Build and Run saves the finished website.'));
   }else{
     const copied=models.has('studio-poll.js'),codeFile=copied?'script.js':'report.js';
     const sql=tree.entries().find(n=>n.id===learnTargets['read-results'])?.path;
     demo.append(text('small',copied?'WEB STUDIO COPY':'QUICK DEMO · 1 MIN'),text('h3',copied?name:'Museum Picks'));
     part('1. Try the poll',copied?'Click *Run* above Website Preview on the right. Your copy starts with three votes. Pick an exhibit in the dropdown and click *Vote*. Look for the new total below the form.':'In *Website Preview* on the right, open *Choose an exhibit*. Select *Robotics*, then click *Vote*. Scroll down inside the page. Robotics and Space each have one vote. Robotics comes first alphabetically.');
     part('2. Change the sort order','Click *Show SQL* below. Find ORDER BY in the middle editor. '+(copied?'Switch DESC to ASC or ASC to DESC.':'Change DESC to ASC to list the smallest totals first.')+' Click *Run* above Website Preview. Wait for the report to refresh below the form.',fileButton('Show SQL',sql));
     part('3. Keep a tally','Click *Download votes* below. Vote again, then click *Restore votes*. Choose the downloaded JSON file and confirm. Look for the earlier tally. *Reset votes* brings back the three starting votes.',
       button('Download votes',()=>saveData(JSON.stringify(museumSession.snapshot()),'museum-votes.json')),button('Restore votes',restoreVotes),button('Reset votes',()=>{museumSession.clear();runPreview()}));
     part('Explore the files','Click *Show form* for the dropdown in index.html. Click *Show code* to see how '+codeFile+' displays the results.',fileButton('Show form','index.html'),fileButton('Show code',codeFile));
     demo.append(text('p',copied?'Use File → Save As… to keep a Pro copy. The SQLite connection is in studio-poll.js. Your lesson and notes stay in Web Studio.':'For the full build, open Web Studio → Learn → SQLite.'),text('small','Save votes separately from the project backup. Website ZIP shows the starting tally.'));
   }
   host.prepend(demo);
 } else host.prepend(guide);
 }
 for(const item of LEARN_SAMPLES){const card=document.createElement('section');card.className='learn-card';if(item.id===learnId){card.classList.add('learn-current');card.append(text('span',learnSolution?'ACTIVE — REPAIRED VERSION':'ACTIVE PROJECT'))}card.append(text('h3',item.title),text('small',item.level),text('p',item.description),text('p',item.focus.join(' · ')),button('Open '+item.title.slice(5),()=>openLearnSample(item.id),'learn-open'));if(item.hasSolution)card.append(button('Open repaired Debugging Workshop',()=>openLearnSample(item.id,true),'learn-open'));host.append(card)}
 host.append(button('Keyboard help',()=>commands.help()));
}

function setActivity(name){hideWelcome();if(activity===name&&sidebar){sidebar=false}else{activity=name;sidebar=true;renderSidebar()}applyLayout()}
function setView(v){hideWelcome();if(expandedPreview){({sidebar,bottom}=expandedPreview);expandedPreview=null;syncExpandPreview()}view=v;applyLayout()}
function syncWordWrap(){const b=$('word-wrap-toggle');b.textContent='Word wrap: '+(wordWrap==='on'?'On':'Off');b.setAttribute('aria-pressed',String(wordWrap==='on'))}
function applyLayout(){syncWordWrap();wb.dataset.view=view;wb.classList.toggle('sidebar-hidden',!sidebar);wb.classList.toggle('bottom-hidden',!bottom);document.documentElement.dataset.theme=theme;monaco.editor.setTheme(theme==='dark'?'vs-dark':'vs');for(const b of document.querySelectorAll('[data-activity]'))b.setAttribute('aria-pressed',String(sidebar&&b.dataset.activity===activity));for(const b of document.querySelectorAll('.view-buttons button'))b.setAttribute('aria-pressed',String(b.dataset.command===view));requestAnimationFrame(()=>{editor.layout();updateDimensions()});persistLayout()}
function renderPanel(){const markers=monaco.editor.getModelMarkers({}).filter(m=>[...models.values()].some(x=>x.uri.toString()===m.resource.toString()));const count=markers.length+projectChecks.issues.length+buildIssues.length;$('problem-count').textContent=count;$('diagnostic-status').textContent='Problems: '+count;for(const b of document.querySelectorAll('[data-panel]'))b.setAttribute('aria-pressed',String(b.dataset.panel===panel));const host=$('panel-content');host.hidden=panel==='data';$('project-data').hidden=panel!=='data';host.replaceChildren();if(panel==='data'){dataLab.sync()}else if(panel==='problems'){renderProblems(host,markers)}else if(panel==='output'){for(const line of output.slice(-30))host.append(text('p',line))}else if(panel==='inspector'){renderInspector(host)}else{renderConsole(host)}$('console-tools').hidden=panel!=='console';$('diagnostics-tools').hidden=panel!=='problems'}


function renderProblems(host,markers){
 const rows=[...buildIssues,...projectChecks.issues.map(i=>({...i,origin:'Project check'}))];
 for(const m of markers){const path=[...models].find(([,x])=>x.uri.toString()===m.resource.toString())?.[0];if(path)rows.push({path,line:m.startLineNumber,column:m.startColumn,level:m.severity===monaco.MarkerSeverity.Error?'error':m.severity===monaco.MarkerSeverity.Warning?'warning':'info',message:m.message,origin:'Editor'})}
 const q=diagnosticQuery.trim().toLowerCase(),visible=rows.filter(r=>(diagnosticLevel==='all'||r.level===diagnosticLevel)&&(!q||[r.path,r.message,r.origin,r.code||''].some(v=>v.toLowerCase().includes(q))));
 $('diagnostics-summary').textContent=diagnosticTimer?'Checking project…':projectChecks.htmlFiles+' HTML page(s) · '+visible.length+' / '+rows.length+' messages'+(projectChecks.truncated?' · check limit reached':'');
 if(!visible.length)host.append(text('p',rows.length?'No diagnostics match these filters.':'No diagnostics reported by the supported checks.'));
 for(const row of visible){const group=document.createElement('div');group.className='diagnostic-entry diagnostic-'+row.level;group.append(text('small',row.level.toUpperCase()+' · '+row.origin));const label=(row.path?row.path+':'+row.line+':'+row.column+' — ':'Project — ')+row.message;
 if(row.path&&models.has(row.path)){const b=button(label,()=>{if(diagnosticTimer&&row.origin==='Project check'){checkProject();return}const m=models.get(row.path);if(!m||row.line>m.getLineCount())return;showFile(row.path,row.line,Math.min(row.column,m.getLineMaxColumn(row.line)))},'problem-row');group.append(b)}else group.append(text('p',label));host.append(group)}
 host.append(text('small','Static checks do not execute code or verify external websites. JavaScript-generated links and IDs may differ from source.'));
}
$('diagnostics-level').onchange=e=>{diagnosticLevel=e.target.value;renderPanel()};
$('diagnostics-query').oninput=e=>{diagnosticQuery=e.target.value;renderPanel()};
$('diagnostics-refresh').onclick=checkProject;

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

function renderConsole(host){const rows=filterLogs(runtimeLogs,consoleLevel,consoleQuery);$('console-count').textContent=rows.length+' / '+runtimeLogs.length;$('console-clear').disabled=!runtimeLogs.length;if(!rows.length)host.append(text('p',runtimeLogs.length?'No messages match these filters.':'No console messages. Run the website to see output.'));for(const row of rows){const group=document.createElement('div');group.className='console-entry';const p=text('p',row.kind+': '+row.message);p.className='runtime-line runtime-'+row.kind;group.append(p);if(row.location){const {path,line,column}=row.location;const current=models.get(path);if(current&&current.getValue()===runSource[path]){const b=button(path+':'+line+':'+column,()=>{const m=models.get(path);if(!m||m.getValue()!==runSource[path]){renderPanel();return}showFile(path,line,Math.min(column,m.getLineMaxColumn(line)))} ,'console-location');b.title='Open linked script at reported location';group.append(b)}else group.append(text('small',path+':'+line+' — source changed; Run again.'))}else if(row.page)group.append(text('small','Preview: '+row.page));const hint=consoleHints?explainDiagnostic(row.kind,row.message):'';if(hint){const h=text('p',hint);h.className='console-hint';group.append(h)}host.append(group)}}
$('console-level').onchange=e=>{consoleLevel=e.target.value;renderPanel()};$('console-query').oninput=e=>{consoleQuery=e.target.value;renderPanel()};$('console-hints').onchange=e=>{consoleHints=e.target.checked;renderPanel()};$('console-clear').onclick=()=>{runtimeLogs=[];renderPanel()};
function note(s){output.push(s);if(panel==='output')renderPanel()}
function download(){if(assets.size){projectError(Error('Source JSON is text-only. Use project backup or website ZIP to retain images.'));return}const url=URL.createObjectURL(new Blob([JSON.stringify(allSource(),null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=safeFilename()+'-source.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);note('Downloaded source JSON.')}
function reset(){if(busy||!canDiscard())return;loadProject(fromSourceMap(sample,'School Club'),null,null);note('Sample reset.')}
function downloadBackup(){try{const data=validateProject(captureProject());const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=safeFilename()+'.cedwebpro.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);note('Project backup download requested: '+a.download+'. Check Downloads and keep it in an approved location.');$('project-message').textContent='JSON backup requested. Check Downloads for '+a.download+'.'}catch(e){projectError(e)}}
function safeFilename(){return name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')||'website'}
function canDiscard(){if(dataLab.hasDatabase())return confirm("Leave this project and discard the temporary database and any unsaved edits? Save the project and download .sqlite first to keep both.");return !dirty||confirm('Leave unsaved changes? Save or download a backup first. A completed recovery draft may remain.')}
function projectError(e){const msg=e?.message||String(e);$('project-message').textContent=msg;$('project-dialog-error').textContent=msg;note('Project error: '+msg)}
function clearProjectMessage(){$('project-message').textContent='';$('project-dialog-error').textContent=''}
function loadProject(raw,id,rev){
 const data=validateProject(raw),nextTree=ProjectTree.restore(data.entries),newModels=new Map(),nextEpoch=epoch+1;
 // Prepare every model before touching the active workspace.
 try{for(const n of data.entries.filter(x=>x.kind==='file'&&!x.asset)){const m=monaco.editor.createModel(n.text,languageFor(n.path),monaco.Uri.from({scheme:'file',path:'/workbench-'+nextEpoch+'/'+n.path}));newModels.set(n.path,m)}}catch(e){for(const m of newModels.values())m.dispose();throw e}
 const l=data.learning;learnId=l?.lesson??null;learnSolution=l?.solution??false;const keys=l?learningSteps(l.lesson,l.solution):[];learnStep=l?keys.indexOf(l.step):0;learnCompleted=new Set(l?l.checked.map(k=>keys.indexOf(k)):[]);learnTargets=l?{...l.targets}:{};rotateDraft();dataLab.resetProject();museumSession.clear();stopPreview();runtimeLogs=[];runSource={};editor.setModel(null);for(const m of models.values())m.dispose();models.clear();assets.clear();for(const n of data.entries)if(n.asset)assets.set(n.path,n.asset);views.clear();epoch=nextEpoch;tree=nextTree;name=data.name;projectId=id;revision=rev;savedText=new Map(data.entries.filter(n=>n.kind==='file').map(n=>[n.path,n.text]));baseline=contentSignature(data);
 for(const [path,m] of newModels){models.set(path,m);m.onDidChangeContent(()=>{updateDirty();renderTabs();if(activity==='search')renderSearchResults()})}
 tabs=[...data.workspace.tabs];active=null;expanded=new Set(data.workspace.expanded);selected=data.workspace.selected;
 if(data.workspace.active){showFile(data.workspace.active);if(data.workspace.cursor)editor.setPosition(editor.getModel().validatePosition(data.workspace.cursor));selected=data.workspace.selected}else setNoActive();
 updateBuilder(true);refreshProject();clearProjectMessage();if(l){activity='learn';sidebar=true;if(expandedPreview){expandedPreview=null;syncExpandPreview()}view='split';renderSidebar();applyLayout();scrollToActiveLearn()}else if(activity==='learn')renderSidebar();hideWelcome();
}
function nameDialog(kind){if(busy)return;projectOperation=kind;clearProjectMessage();$('project-dialog-title').textContent=kind==='new'?'New website project':'Save project as';$('project-name').value=kind==='new'?BLANK_PROJECT_NAME:name;$('project-dialog').showModal();$('project-name').select()}
async function saveProject(asName=null){
 if(busy)return;if(!projectId&&asName===null){nameDialog('saveas');return}
 busy=true;clearProjectMessage();
 try{const data=validateProject({...captureProject(),name:asName===null?name:projectName(asName)});const id=asName===null?projectId:crypto.randomUUID(),expected=asName===null?revision:null;const result=await projectStore.save(id,expected,data);
  projectId=result.id;revision=result.revision;name=data.name;baseline=contentSignature(data);savedText=new Map(data.entries.filter(n=>n.kind==='file').map(n=>[n.path,n.text]));refreshProject();note('Saved '+name+' in this browser.');$('project-message').textContent='Saved in this browser profile only. Download a JSON backup for another device.';if($('project-dialog').open)$('project-dialog').close()
 }catch(e){projectError(e);$('project-message').textContent=e.message+' — Keep the editor open; download a JSON backup.';$('project-dialog-error').textContent=e.message+' — Keep the editor open; download a JSON backup.'}finally{busy=false}
}
$('project-form').addEventListener('submit',async e=>{e.preventDefault();if(busy)return;try{const value=projectName($('project-name').value);if(projectOperation==='new'){if(!canDiscard())return;loadProject(fromSourceMap(BLANK_SOURCE,value),null,null);baseline='';updateDirty();$('project-dialog').close();note('Created new website project.')}else await saveProject(value)}catch(error){projectError(error)}});
$('project-cancel').onclick=()=>{if(!busy)$('project-dialog').close()};for(const id of ['project-dialog','saved-dialog'])$(id).addEventListener('cancel',e=>{if(busy)e.preventDefault()});
let savedReturnFocus=null;
async function openProjects(trigger=null){if(busy)return;savedReturnFocus=trigger;busy=true;clearProjectMessage();const list=$('saved-project-list');$('saved-error').textContent='';list.replaceChildren();$('saved-dialog').showModal();$('saved-dialog-title').focus({preventScroll:true});try{const records=await projectStore.list();if(!records.length)list.append(text('p','No saved projects in this browser.'));for(const record of records){const row=document.createElement('div');row.className='saved-row';const label=text('span',record.name+' · last opened/saved '+new Date(record.lastOpened||record.updated).toLocaleString()+' · '+String(record.id).slice(0,8));const open=button('Open',()=>openSaved(record.id));open.setAttribute('aria-label','Open '+record.name);const del=button('Delete saved copy',()=>deleteSaved(record));del.setAttribute('aria-label','Delete saved '+record.name);row.append(label,open,del);list.append(row)}}catch(e){$('saved-error').textContent=e.message;projectError(e);if(welcomeActive)$('welcome-message').textContent=e.message}finally{busy=false}}
async function openSaved(id){if(busy)return;busy=true;try{const record=await projectStore.get(id);if(!record)throw Error('Saved project no longer exists.');const valid=validateProject(record.project);if(!canDiscard())return;loadProject(valid,record.id,record.revision);if($('saved-dialog').open)$('saved-dialog').close();note('Opened '+name);projectStore.touch(record.id).catch(e=>note('Recent access not recorded: '+e.message))}catch(e){$('saved-error').textContent=e.message;projectError(e)}finally{busy=false}}
async function deleteSaved(record){if(busy||!confirm('Delete the saved copy of '+record.name+'? Download a backup first.'))return;busy=true;try{await projectStore.remove(record.id,record.revision);if(projectId===record.id){projectId=null;revision=null;baseline='';updateDirty()}$('saved-dialog').close();note('Deleted saved copy. Current editor contents were not removed.')}catch(e){$('saved-error').textContent=e.message;projectError(e)}finally{busy=false}}
$('saved-close').onclick=()=>{if(!busy)$('saved-dialog').close()};
$('saved-dialog').addEventListener('keydown',e=>cycleDialog(e,$('saved-dialog'),$('saved-dialog-title')));
$('saved-dialog').addEventListener('close',()=>{const target=savedReturnFocus;savedReturnFocus=null;if(target?.isConnected&&target.getClientRects().length)target.focus({preventScroll:true});else document.querySelector('.menubar details:first-child summary')?.focus({preventScroll:true})});
async function importFile(file){if(busy||!file)return;busy=true;clearProjectMessage();try{if(file.size>MAX_BACKUP)throw Error('Project backup exceeds 8 MB.');const raw=JSON.parse(await file.text()),legacyImages=raw?.projectId==='web-blank'&&raw?.assets&&Object.keys(raw.assets).length>0;const copy=studioCopy(raw);const data=await verifyProjectImages(copy?.project??importProject(raw));if(!canDiscard())return;loadProject(data,null,null);baseline='';updateDirty();note('Imported project as unsaved copy. Run only trusted source.');$('project-message').textContent=copy?.message??'Imported as unsaved copy. Save As or download a backup. No imported code has run.'+(legacyImages?' Library PNGs and a credit note were preserved. Use relative image paths; replace regular Studio assetURL(path) calls with ordinary relative paths when needed. Link CSS and JS in HTML.':'')}catch(e){projectError(e);if(welcomeActive)$('welcome-message').textContent=e.message}finally{busy=false;$('import-file').value=''}}
$('import-file').onchange=e=>importFile(e.target.files[0]);
async function downloadWebsiteZip(){if(linkedEntry(allSource())!==null)return downloadBuilt();try{const project=captureProject(),source=Object.fromEntries(project.entries.filter(n=>n.kind==='file'&&!n.asset).map(n=>[n.path,n.text])),filename=safeFilename(),runtime=usesPhaser(source)?await loadManagedPhaser():null;const bytes=exportZip(siteWithData(project),runtime),url=URL.createObjectURL(new Blob([bytes],{type:'application/zip'})),a=document.createElement('a');a.href=url;a.download=filename+'.zip';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);note('Downloaded standard website ZIP.');$('project-message').textContent=learnId==='museum'?'Website ZIP shows the original tally. Download project backup to keep the editable SQLite demo.':'Website ZIP download requested. Check Downloads. ZIP is for website files; JSON backup retains workspace and learning progress.'}catch(e){projectError(e)}}
async function importWebsiteZip(file){if(busy||!file)return;busy=true;clearProjectMessage();try{if(file.size>ZIP_LIMIT)throw Error('ZIP archive exceeds 8 MB.');const data=await verifyProjectImages(await importZip(await file.arrayBuffer(),file.name.replace(/\.zip$/i,'').slice(0,80)||'Imported website'));if(!canDiscard())return;loadProject(data,null,null);baseline='';updateDirty();note('Imported website ZIP as unsaved copy. No code has run.');$('project-message').textContent='ZIP imported as unsaved copy. Save As to keep it. No code has run.'}catch(e){projectError(e)}finally{busy=false;$('zip-file').value=''}}
$('zip-file').onchange=e=>importWebsiteZip(e.target.files[0]);
async function importHtmlFile(file){if(busy||!file)return;busy=true;clearProjectMessage();try{if(file.size>HTML_IMPORT_BYTES)throw Error('HTML file exceeds 1 MB. Keep the original standalone file.');const project=importHtmlArtifact(file.name,new Uint8Array(await file.arrayBuffer()));if(!canDiscard())return;loadProject(project,null,null);baseline='';updateDirty();note('Imported standalone HTML as unsaved copy. Run only trusted source.');$('project-message').textContent='HTML imported as unsaved copy. Original HTML preserved as index.html; no code has run. Keep your original source backup. Separate files and external dependencies are not imported.'}catch(e){projectError(e)}finally{busy=false;$('html-file').value=''}}
$('html-file').onchange=e=>importHtmlFile(e.target.files[0]);
async function importPhaserFile(file){if(busy||!file)return;busy=true;clearProjectMessage();try{if(file.size>PHASER_HTML_LIMIT)throw Error('Phaser export exceeds 2 MB.');const project=await importPhaserArtifact(file.name,new Uint8Array(await file.arrayBuffer()));if(!canDiscard())return;loadProject(project,null,null);baseline='';updateDirty();note('Imported compiled Phaser game with pinned managed engine.');$('project-message').textContent='Phaser game imported as unsaved copy. Engine verified; game.js is editable. No code has run. Keep your original TypeScript project.'}catch(e){projectError(e)}finally{busy=false;$('phaser-file').value=''}}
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
async function recoverDraft(id){if(busy)return;busy=true;try{const record=await draftQueue('get',id);if(!record)throw Error('Recovery draft no longer exists.');const data=validateProject(record.project);if(!canDiscard())return;loadProject(data,null,null);baseline='';updateDirty();$('recovery-dialog').close();$('project-message').textContent='Recovered as unsaved copy. Save As to keep it. No code has run.';note('Recovered draft of '+name+' as independent copy.')}catch(e){$('recovery-error').textContent=e.message}finally{busy=false}}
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
$('history-restore-copy').onclick=()=>{if(busy||!historySnapshot||!canDiscard())return;try{loadProject(historySnapshot,null,null);baseline='';updateDirty();$('history-dialog').close();$('project-message').textContent='Restored history as unsaved copy. Use Save As.'}catch(e){$('history-error').textContent=e.message}};
$('history-restore-file').onclick=()=>{if(busy||!historySnapshot)return;const old=historySnapshot.entries.find(n=>n.id===$('history-file').value&&n.kind==='file'),now=old&&tree.entries().find(n=>n.id===old.id&&n.kind==='file');if(!now||old.asset||assets.has(now.path)||!confirm('Restore this file text into the current workspace? Undo is available until model disposal. Save explicitly to commit.'))return;showFile(now.path);editor.pushUndoStop();editor.executeEdits('restore-history',[{range:editor.getModel().getFullModelRange(),text:old.text}]);editor.pushUndoStop();$('history-dialog').close();$('project-message').textContent='Previous file text restored as unsaved edit.'};
$('history-close').onclick=()=>{if(!busy)$('history-dialog').close()};
for(const id of ['history-dialog','recovery-dialog'])$(id).addEventListener('cancel',e=>{if(busy)e.preventDefault()});
async function recoveryHint(){try{const drafts=await draftQueue('list');if(drafts.length&&!dirty)$('project-message').textContent=drafts.length+' of '+DRAFT_LIMIT+' recovery drafts used. File > Recover drafts to manage.'}catch(e){draftStatus('Recovery unavailable: '+e.message)}}
let operation='';
function fileDialog(kind){if(busy)return;if(kind==='rename'&&!tree.get(selected))return;operation=kind;const parent=tree.get(selected)?.kind==='folder'?selected:selected.includes('/')?selected.slice(0,selected.lastIndexOf('/')):'';$('file-dialog-title').textContent=kind==='rename'?'Rename or move entry':kind==='folder'?'New folder':'New file';$('file-path').value=kind==='rename'?selected:parent?parent+'/':'';$('file-dialog-error').textContent='';$('file-dialog').showModal();$('file-path').focus();if(kind==='rename')$('file-path').select()}
function setNoActive(){editor.setModel(null);active=null;$('editor').hidden=true;$('empty-editor').hidden=false;$('breadcrumb').textContent=projectLabel();updateCursor()}
function refreshProject(pathsChanged=false){updateDirty();renderTabs();if(activity==='explorer'||(pathsChanged&&activity==='learn'))renderSidebar();if(activity==='search')renderSearchResults();renderPanel()}
function moveSelected(dest){const old=selected;for(const [path,a] of assets){if(path===old||path.startsWith(old+'/')){const next=dest+path.slice(old.length);if(mediaMime(next)!==a.mime)throw Error('Media extension must match its existing format.')}}const moves=tree.rename(old,dest);if(!moves.length)return;const map=new Map(moves.map(m=>[m.from,m.to])),oldActive=active;const changed=moves.filter(m=>m.kind==='file');if(oldActive&&map.has(oldActive)){views.set(oldActive,editor.saveViewState());editor.setModel(null);active=null}
 const snapshots=changed.map(m=>({...m,asset:assets.get(m.from),code:models.get(m.from)?.getValue(),view:views.get(m.from)}));for(const m of snapshots){models.get(m.from)?.dispose();models.delete(m.from);assets.delete(m.from);views.delete(m.from)}
 for(const m of snapshots){if(m.asset)assets.set(m.to,m.asset);else{createModel(m.to,m.code);if(m.view)views.set(m.to,m.view)}}
 tabs=tabs.map(p=>map.get(p)||p);expanded=new Set([...expanded].map(p=>map.get(p)||p));selected=dest;let p=dest;while(p.includes('/')){p=p.slice(0,p.lastIndexOf('/'));expanded.add(p)}if(oldActive&&map.has(oldActive))showFile(map.get(oldActive));selected=dest;note('Renamed '+old+' to '+dest+'. References are not rewritten; undo history resets for renamed files.');refreshProject(true)}
function deleteSelected(){if(busy)return;const node=tree.get(selected);if(!node)return;if(!confirm('Delete '+node.path+(node.kind==='folder'?' and all its contents':'')+'? This cannot be undone.'))return;const removed=tree.remove(node.path),paths=new Set(removed.map(n=>n.path)),oldActive=active;const removedIds=new Set(removed.map(n=>n.id));for(const k of Object.keys(learnTargets))if(removedIds.has(learnTargets[k]))learnTargets[k]=null;if(paths.has(active))setNoActive();for(const p of paths){models.get(p)?.dispose();models.delete(p);assets.delete(p);views.delete(p);expanded.delete(p)}tabs=tabs.filter(p=>!paths.has(p));selected=node.path.includes('/')?node.path.slice(0,node.path.lastIndexOf('/')):'';if(oldActive&&paths.has(oldActive)&&tabs.length)showFile(tabs.at(-1));note('Deleted '+node.path);refreshProject(true)}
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
const commands={openData:openDataPanel,importData:()=>{openDataPanel();$('data-input').click()},build:buildAndRun,builtZip:downloadBuilt,taskHelp:openTaskHelp,privacyHelp:openPrivacyHelp,savingHelp:openSavingHelp,welcome:showWelcome,importVideo:()=>{if(!busy)$('video-file').click()},importAudio:()=>{if(!busy)$('audio-file').click()},importImage:()=>{if(!busy)$('image-file').click()},zipExport:downloadWebsiteZip,zipImport:()=>{if(!busy){clearProjectMessage();$('zip-file').click()}},importHtml:()=>{if(!busy){clearProjectMessage();$('html-file').click()}},importPhaser:()=>{if(!busy){clearProjectMessage();$('phaser-file').click()}},recovery:openRecovery,history:openHistory,recent:openProjects,newproject:()=>nameDialog('new'),save:()=>saveProject(),saveas:()=>nameDialog('saveas'),openproject:openProjects,import:()=>{if(!busy){clearProjectMessage();$('import-file').click()}},run:()=>{hideWelcome();return runPreview()},previewFile:()=>{if(active&&/\.html?$/i.test(active))runPreview(active);else{$('preview-status').textContent='Select an HTML file in Explorer before using Preview file.';if(view==='code')setView('split')}},stop:stopPreview,console:()=>{panel='console';bottom=true;applyLayout();renderPanel()},export:download,backup:downloadBackup,newfile:()=>fileDialog('file'),newfolder:()=>fileDialog('folder'),rename:()=>fileDialog('rename'),delete:deleteSelected,reset,undo:()=>{if(active)editor.trigger('workbench','undo',null)},redo:()=>{if(active)editor.trigger('workbench','redo',null)},find:()=>action('actions.find'),replace:()=>action('editor.action.startFindReplaceAction'),format:async()=>{await action('editor.action.formatDocument');note('Format requested for '+(active||'no file'))},selectall:()=>action('editor.action.selectAll'),focus:()=>editor.focus(),explorer:()=>{sidebar=!sidebar;applyLayout()},code:()=>setView('code'),split:()=>setView('split'),preview:()=>setView('preview'),bottom:()=>{bottom=!bottom;applyLayout()},theme:()=>{theme=theme==='dark'?'light':'dark';applyLayout()},wrap:()=>{wordWrap=wordWrap==='on'?'off':'on';editor.updateOptions({wordWrap});syncWordWrap();persistLayout()},learn:()=>{hideWelcome();activity='learn';sidebar=true;renderSidebar();applyLayout()},help:openScopeHelp};
for(const b of document.querySelectorAll('[data-command]'))b.onclick=async()=>{document.querySelectorAll('.menubar details[open]').forEach(d=>d.open=false);try{if(b.dataset.command==='recovery')await openRecovery(b.closest('details')?.querySelector('summary')||b);else if(b.dataset.command==='savingHelp')openSavingHelp(b.closest('details')?.querySelector('summary')||b);else if(b.dataset.command==='privacyHelp')openPrivacyHelp(b.closest('details')?.querySelector('summary')||b);else if(b.dataset.command==='taskHelp')openTaskHelp(b.closest('details')?.querySelector('summary')||b);else if(b.dataset.command==='help')openScopeHelp(b.closest('details')?.querySelector('summary')||b);else if(['openproject','recent'].includes(b.dataset.command))await openProjects(b.closest('details')?.querySelector('summary')||b);else await commands[b.dataset.command]()}catch(e){note('Command error: '+String(e));panel='output';renderPanel()}};
for(const b of document.querySelectorAll('[data-activity]'))b.onclick=()=>setActivity(b.dataset.activity);
for(const b of document.querySelectorAll('[data-panel]'))b.onclick=()=>{if(b.dataset.panel==='data')return openDataPanel();panel=b.dataset.panel;if(panel!=='inspector'&&inspectEnabled)toggleInspector(false);renderPanel()};
document.querySelector('.menubar').addEventListener('toggle',e=>{if(e.target.tagName==='DETAILS'&&e.target.open)document.querySelectorAll('.menubar details[open]').forEach(x=>{if(x!==e.target)x.open=false})},true);
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.menubar'))document.querySelectorAll('.menubar details[open]').forEach(x=>x.open=false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('.menubar details[open]').forEach(x=>x.open=false);if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();e.stopPropagation();if(!document.querySelector('dialog[open]')){if(e.shiftKey)nameDialog('saveas');else saveProject()}}if((e.ctrlKey||e.metaKey)&&e.shiftKey&&e.key.toLowerCase()==='f'){e.preventDefault();activity='search';sidebar=true;renderSidebar();applyLayout();$('project-search')?.focus()}},true);
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
function grip(id,property,measure,min,max,axis,sign){const el=$(id);const apply=v=>{const n=Math.round(Math.max(min,Math.min(max(),v)));wb.style.setProperty(property,n+'px');el.setAttribute('aria-valuenow',String(n));editor.layout()};el.setAttribute('aria-valuemin',String(min));el.setAttribute('aria-valuemax',String(max()));el.setAttribute('aria-valuenow',String(Math.round(measure())));el.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();el.setPointerCapture(e.pointerId);const start=axis==='x'?e.clientX:e.clientY,value=measure();const move=a=>apply(value+sign*((axis==='x'?a.clientX:a.clientY)-start));const finish=()=>{el.removeEventListener('pointermove',move);el.removeEventListener('pointerup',finish);el.removeEventListener('pointercancel',finish)};el.addEventListener('pointermove',move);el.addEventListener('pointerup',finish);el.addEventListener('pointercancel',finish)});el.addEventListener('keydown',e=>{const neg=axis==='x'?'ArrowLeft':'ArrowUp',pos=axis==='x'?'ArrowRight':'ArrowDown';if(e.key===neg||e.key===pos){e.preventDefault();apply(measure()+sign*(e.key===pos?16:-16))}})}
grip('sidebar-grip','--sidebar-width',()=>$('sidebar').getBoundingClientRect().width,120,()=>Math.max(120,Math.min(420,wb.clientWidth-300)),'x',1);
grip('preview-grip','--preview-width',()=>$('preview-pane').getBoundingClientRect().width,180,()=>Math.max(180,$('editor-row').clientWidth-220),'x',-1);
grip('bottom-grip','--bottom-height',()=>$('bottom-panel').getBoundingClientRect().height,75,()=>Math.max(75,$('workspace').clientHeight-160),'y',-1);
monaco.editor.onDidChangeMarkers(renderPanel);editor.onDidChangeCursorPosition(updateCursor);
$('preview-back').onclick=()=>preview.back();$('preview-forward').onclick=()=>preview.forward();$('preview-home').onclick=()=>preview.home();

function setWelcomePreference(value){showWelcomeOnStartup=!!value;$('welcome-startup').checked=showWelcomeOnStartup;persistLayout()}
function hideWelcome(focus=false){if(!welcomeActive)return;welcomeActive=false;welcomeGeneration++;wb.dataset.welcome='false';$('welcome-workspace').hidden=true;requestAnimationFrame(()=>{editor.layout();updateDimensions();const target=document.activeElement;if(focus&&active&&!welcomeActive&&(!target||target===document.body||$('welcome-workspace').contains(target)))editor.focus()})}
async function refreshWelcomeRecent(){const generation=++welcomeGeneration,host=$('welcome-recent');host.replaceChildren(text('p','Loading local projects…'));try{const records=await projectStore.list();if(!welcomeActive||generation!==welcomeGeneration)return;host.replaceChildren();if(!records.length)host.append(text('p','No saved projects yet.'));for(const record of records.slice(0,5)){const b=button(record.name,()=>openSaved(record.id));if(record.learning){b.dataset.guided='true';b.title=record.name+' · Learning module · '+record.learning.checked+' checked'}b.title=(b.title||record.name)+' · Last opened '+new Date(record.lastOpened||record.updated).toLocaleString();host.append(b)}}catch(e){if(welcomeActive&&generation===welcomeGeneration)host.replaceChildren(text('p','Local projects unavailable. Use Open saved project to retry.'))}}
function showWelcome(initial=false){if(busy)return;welcomeActive=true;wb.dataset.welcome='true';$('welcome-workspace').hidden=false;$('welcome-startup').checked=showWelcomeOnStartup;$('welcome-message').textContent='';$('welcome-templates').hidden=true;$('welcome-templates-toggle').setAttribute('aria-expanded','false');refreshWelcomeRecent();$('welcome-workspace').querySelector('.welcome-scroll').scrollTop=0;if(initial!==true)$('welcome-heading').focus({preventScroll:true})}
const templates=[['club','Multi-page website'],['portable','Portfolio website'],['quiz','Interactive application'],['exhibit','Multimedia project'],['gallery','Responsive website']];
async function openWelcomeTemplate(id,label){if(busy)return;busy=true;try{const project=await verifyProjectImages(buildLearnProject(id));if(!canDiscard())return;loadProject({...project,name:label},null,null);baseline='';updateDirty();activity='explorer';sidebar=true;setView('split');renderSidebar();$('project-message').textContent='Template opened as an editable unsaved copy. Run when ready.';note('Opened template '+label)}catch(e){projectError(e);if(welcomeActive)$('welcome-message').textContent=e.message}finally{busy=false}}
function applyWelcomePreset(preset){if(busy)return;if(expandedPreview){expandedPreview=null;syncExpandPreview()}activity=preset==='learning'?'learn':'explorer';sidebar=true;bottom=preset==='development';view=preset==='development'?'code':'split';if(preset==='development')panel='problems';renderSidebar();applyLayout();renderPanel();hideWelcome(true)}
function initWelcome(){
 $('welcome-close').onclick=()=>hideWelcome(true);$('welcome-continue').onclick=()=>hideWelcome(true);$('welcome-startup').onchange=e=>setWelcomePreference(e.target.checked);
 $('welcome-templates-toggle').onclick=()=>{const h=$('welcome-templates');h.hidden=!h.hidden;$('welcome-templates-toggle').setAttribute('aria-expanded',String(!h.hidden))};
 for(const [id,label] of templates)$('welcome-templates').append(button(label,()=>openWelcomeTemplate(id,label)));
 for(const lesson of LEARN_SAMPLES){
  const b=button('',()=>openLearnSample(lesson.id));
  const level=text('span',lesson.level),desc=text('span',lesson.level+' · '+lesson.description);
  level.className='welcome-level';level.setAttribute('aria-hidden','true');
  desc.className='welcome-description';b.title=lesson.description;
  b.append(text('strong',lesson.title),level,desc);
  $('welcome-lessons').append(b);
 }
 for(const b of document.querySelectorAll('[data-launch]'))b.onclick=()=>b.dataset.launch==='recovery'?openRecovery(b):b.dataset.launch==='openproject'?openProjects(b):b.dataset.launch==='help'?openScopeHelp(b):commands[b.dataset.launch]();
 for(const b of document.querySelectorAll('[data-preset]'))b.onclick=()=>applyWelcomePreset(b.dataset.preset);
}

function openDataPanel(){
 setView(view==='preview'?'split':view);
 if(inspectEnabled)toggleInspector(false);
 bottom=true;panel='data';
 if($('bottom-panel').clientHeight<210)wb.style.setProperty('--bottom-height',Math.min(260,Math.max(120,$('workspace').clientHeight-190))+'px');
 applyLayout();renderPanel();
}
const dataLab=createDataLab({source:allSource,active:()=>active,name:safeFilename,addFile(path,code){
 if(busy)throw Error('Finish the current project action first.');
 if(tree.entries().length>=200||code.length>250000||Object.values(allSource()).reduce((n,v)=>n+v.length,code.length)>1500000)throw Error('Project limit reached. Use a file under 250,000 characters.');
 tree.create(path,'file');createModel(path,code);showFile(path);refreshProject();
}});
function restoreVotes(){
 const input=document.createElement('input'),start=epoch;input.type='file';input.accept='.json';
 input.onchange=async()=>{
   const f=input.files[0];if(!f)return;
   try{
     if(f.size>10000)throw Error('Choose a Museum Picks vote file.');
     const saved=JSON.parse(await f.text());
     if(epoch!==start||learnId!=='museum'||!confirm('Replace votes with this saved tally?'))return;
     museumSession.restore(saved);await runPreview();
   }catch(e){projectError(e)}
 };
 input.click();
}
initWelcome();initModels();showFile('index.html');baseline=contentSignature(captureProject());renderSidebar();updateDirty();renderPanel();applyLayout();if(showWelcomeOnStartup)showWelcome(true);document.documentElement.dataset.ready='true';recoveryHint();
