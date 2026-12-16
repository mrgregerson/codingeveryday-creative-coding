import {importProject,validateProject} from './project-store.js';
import {startLearning} from './learning-progress.js';
import {PHASER_PATH,PHASER_MARKER,PHASER_LICENSE_PATH,PHASER_LICENSE} from './managed-phaser.js';

const profiles=['web-blank','parabolic-string-art','museum-sqlite-guided','endless-runner-canvas','endless-runner-phaser'];
const bridge="// The Studio runs SQLite outside the preview. Only an exhibit ID crosses over.\nfunction recordVote(id) {\n  return new Promise((resolve, reject) => {\n    if (parent === window) return reject(Error('Open this project in Studio to vote.'));\n    function receive(event) {\n      if (event.source !== parent || event.data?.kind !== 'museum-result') return;\n      window.removeEventListener('message', receive);\n      if (event.data.error) reject(Error(event.data.error));\n      else resolve(event.data.rows);\n    }\n    window.addEventListener('message', receive);\n    parent.postMessage({kind: 'museum-vote', id}, '*');\n  });\n}";
const sqlHelper=`// Run in Web Studio Pro to apply report.sql. The website ZIP shows starter counts.
const studioRows = /* SQLite rows */ null;
const resultRows = studioRows ?? [['Fossils',2],['Space',1],['Robotics',0]];
if(!studioRows)document.querySelector('#ballot')?.setAttribute('hidden','');
`+bridge;

// Link the files that regular Studio runs together. Do not parse or mount student HTML in the editor.
function linkPage(html,dependencies){
 const css='<link rel="stylesheet" href="style.css">';
 if(!/<link\b[^>]*\bhref\s*=\s*["']?(?:\.\/)?style\.css(?=["'\s>])/i.test(html)){
   if(/<\/head\s*>/i.test(html))html=html.replace(/<\/head\s*>/i,m=>css+'\n'+m);
   else if(/<body\b/i.test(html))html=html.replace(/<body\b/i,m=>css+'\n'+m);
   else html='<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n'+css+'\n</head><body>\n'+html+'\n</body></html>';
 }
 const scripts=dependencies.map(src=>'<script src="'+src+'"></script>').join('\n');
 const existing=/<script\b[^>]*\bsrc\s*=\s*["']?(?:\.\/)?script\.js(?=["'\s>])/i;
 if(existing.test(html))return html.replace(existing,m=>(scripts?scripts+'\n':'')+m);
 const tags=(scripts?scripts+'\n':'')+'<script src="script.js"></script>';
 return /<\/body\s*>/i.test(html)?html.replace(/<\/body\s*>/i,m=>tags+'\n'+m):html+'\n'+tags;
}
export function studioCopy(raw){
 const transfer=raw?.format==='ced-web-transfer';
 const legacy=raw?.version===2&&!Object.hasOwn(raw,'format')&&['museum-sqlite-guided','parabolic-string-art'].includes(raw.projectId);
 if(!transfer&&!legacy)return null;
 const id=raw.projectId,sql=id==='museum-sqlite-guided',game=id==='endless-runner-canvas'||id==='endless-runner-phaser';
 if(!profiles.includes(id)||(transfer&&raw.version!==1))throw Error('Unsupported Web Studio copy. Open the original in Web Studio and choose Continue in Pro.');
 const expected=['index.html','style.css',game?'main.ts':'script.js'];
 if(sql)expected.push('report.sql');
 const f=raw.files;
 if(!f||typeof f!=='object'||Array.isArray(f)||Object.keys(f).length!==expected.length||
    expected.some(k=>!Object.hasOwn(f,k)||typeof f[k]!=='string'||f[k].length>250000))
   throw Error('Incomplete Web Studio copy. Keep your original and download a new copy.');
 const files={...f},before=[];
 if(game){
   if(typeof raw.javascript!=='string')throw Error('Use Continue in Pro in Web Studio to include the compiled game.');
   files['script.js']=raw.javascript;
   files['README.txt']='Edit script.js to change the running game. main.ts is your original TypeScript source for reference. Keep the guided project in Web Studio to compile further TypeScript changes.';
   if(id==='endless-runner-phaser'){
     files[PHASER_PATH]=PHASER_MARKER;
     files[PHASER_LICENSE_PATH]=PHASER_LICENSE;
     before.push(PHASER_PATH);
   }
 }
 if(raw.assets&&Object.keys(raw.assets).length&&files['script.js'].includes('assetURL')){
   files['studio-assets.js']='window.assetURL ??= path => path;';
   before.push('studio-assets.js');
 }
 if(sql){files['studio-poll.js']=sqlHelper;before.push('studio-poll.js')}
 files['index.html']=linkPage(files['index.html'],before);
 // Reuse the existing path, media, size and name checks. No notes or checks enter the new copy.
 const data=importProject({version:2,projectId:'web-blank',name:raw.name,files,assets:raw.assets,lesson:0});
 const active=game?'script.js':expected.includes(raw.active)?raw.active:'index.html';
 data.workspace={tabs:[...new Set(['index.html',active])],active,selected:active,expanded:[]};
 if(sql){
   data.version=4;
   data.learning=startLearning('museum',false,Array.from({length:3},()=>({file:'report.sql'})),data.entries);
 }
 return {project:validateProject(data),message:sql?'Museum copy · Run for fresh sample votes. Edit report.sql or script.js. Save As keeps your code.':game?'Game copy · Edit script.js and press Run. main.ts is the original source. Save As to keep this copy.':'Web Studio copy · Press Run to preview. Choose Save As to keep your work in Pro.'};
}
