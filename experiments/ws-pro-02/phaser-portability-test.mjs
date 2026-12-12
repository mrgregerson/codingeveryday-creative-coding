// Actual Phaser export feasibility. No production runtime changes; no student data.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {writeFile,readFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {importHtmlArtifact} from './html-import.js';
import {fromSourceMap} from './project-store.js';
const web='http://127.0.0.1:4174',pro='http://127.0.0.1:4173';
const browser=await chromium.launch({headless:true}),context=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true});
const w=await context.newPage(),p=await context.newPage(),offline=await context.newPage(),split=await context.newPage(),report={checks:[],errors:[],external:[]};
for(const page of [w,p,offline,split])page.on('pageerror',e=>report.errors.push(String(e)));
await context.route('**/*',r=>{const u=new URL(r.request().url());if([web,pro].includes(u.origin)||['blob:','data:','file:'].includes(u.protocol))return r.continue();report.external.push(u.href);return r.abort()});
const hash=b=>createHash('sha256').update(b).digest('hex');
const pinned='e92ddef111ba42e92d316979c732311757093688ea1810591cb7aa2858eba7a7';
const check=async(name,fn)=>{try{report.checks.push({name,pass:true,data:await fn()})}catch(e){report.checks.push({name,pass:false,error:String(e)});throw e}};
const menu=async cmd=>{await p.locator('.menubar summary').filter({hasText:/^File$/}).click();await p.locator('.menubar details[open] [data-command="'+cmd+'"]').click()};
async function dl(page,action){await page.bringToFront();const [d]=await Promise.all([page.waitForEvent('download'),action()]);const chunks=[];for await(const c of await d.createReadStream())chunks.push(c);return {name:d.suggestedFilename(),bytes:Buffer.concat(chunks)}}
const backup=async()=>{await w.bringToFront();const m=w.locator('#web-project-menu');if(!await m.evaluate(e=>e.open))await m.locator('summary').click();return dl(w,()=>w.locator('#download-project').click())};
const native=async()=>JSON.parse((await dl(p,()=>menu('backup'))).bytes.toString());
const ready=()=>p.waitForFunction(()=>document.documentElement.dataset.ready==='true');
let original,html,payload,source;
function readPayload(text){const prefix='(()=>{const p=',start=text.indexOf(prefix),end=text.indexOf(', token=null;',start+prefix.length);assert.ok(start>=0&&end>start,'expected exact regular Studio standalone envelope');const data=JSON.parse(text.slice(start+prefix.length,end));assert.equal(typeof data.library,'string');assert.equal(typeof data.js,'string');return data}
async function testGame(page,f){
 await page.bringToFront();
 const canvas=f.locator('#app canvas');await canvas.waitFor({timeout:20000});
 const result=await canvas.evaluate(e=>({w:e.width,h:e.height,version:window.Phaser?.VERSION}));assert.deepEqual(result,{w:720,h:720,version:'3.90.0'});
 // Observe pixels in the original, unmodified game. No QA state hooks or gameplay code changes.
 const poll=async(mode)=>canvas.evaluate((e,mode)=>new Promise((resolve,reject)=>{const start=performance.now(),ctx=e.getContext('2d');function tick(){
  const d=ctx.getImageData(0,0,e.width,e.height).data,w=e.width;
  let title=0,over=0,blueTop=720,blue=0,obstacles=0;
  for(let y=85;y<210;y+=3)for(let x=100;x<620;x+=3){const i=(y*w+x)*4;if(d[i]<15&&d[i+1]<15&&d[i+2]<15&&d[i+3]>240){if(y<155)title++;if(y>=155)over++}}
  for(let y=220;y<540;y+=2)for(let x=80;x<220;x+=2){const i=(y*w+x)*4;if(d[i]===65&&d[i+1]===105&&d[i+2]===225){blue++;blueTop=Math.min(blueTop,y)}}
  for(let y=360;y<540;y+=5)for(let x=225;x<720;x+=5){const i=(y*w+x)*4;if((d[i]===255&&d[i+1]===165&&d[i+2]===0)||(d[i]===0&&d[i+1]===191&&d[i+2]===255))obstacles++}
  const ok=mode==='ready'?title>50&&blue>20:mode==='running'?title<10&&over<10:mode==='grounded'?blueTop>=410&&blueTop<=430:mode==='jump'?blueTop<400:mode==='obstacle'?obstacles>0:mode==='over'?over>50:false;
  if(ok)return resolve({title,over,blueTop,blue,obstacles});if(performance.now()-start>12000)return reject(Error(mode+' pixels not detected: '+JSON.stringify({title,over,blueTop,blue,obstacles})));requestAnimationFrame(tick)
 }tick()}),mode);
 await poll('ready');
 await canvas.evaluate(e=>{e.tabIndex=0;e.focus()});
 await page.keyboard.press('Space',{delay:100});await poll('running');await poll('grounded');await page.keyboard.press('Space',{delay:100});await poll('jump');
 await poll('obstacle');await poll('over');
 await page.keyboard.press('r',{delay:100});await poll('ready');
 return result;
}
try{
 await w.bringToFront();await w.goto(web+'/');await w.locator('#code').waitFor();await w.locator('#toggle-tutorials').click();await w.locator('#projectSelect').selectOption('endless-runner-phaser');
 await check('Actual completed Phaser lesson 12 and editable native backup',async()=>{await w.locator('#nav button').nth(11).click();const complete=await w.evaluate(()=>window.STUDIO_PHASER_PROJECT.lessons[11].complete);for(const [path,code] of Object.entries(complete)){await w.locator('#tabs [data-file="'+path+'"]').click();await w.locator('#code').fill(code)}await w.locator('summary').getByText('Reflection',{exact:true}).click();await w.locator('#reflection').fill('Phaser portability QA: preserve original source.');await w.locator('#tested').check();await w.locator('#project-name').fill('Phaser portability QA');await w.locator('#save').click();original=await backup();source=JSON.parse(original.bytes.toString());assert.equal(source.projectId,'endless-runner-phaser');assert.equal(source.lesson,11);assert.deepEqual(source.files,complete);assert.equal(source.tested['11'],true);assert.match(source.notes['11'],/preserve original/);await writeFile('06d4-original.cedweb.json',original.bytes);return {sha256:hash(original.bytes),lesson:12}});
 await check('Real regular Phaser runner loads pinned engine and gameplay',async()=>{await w.bringToFront();await w.waitForFunction(()=>Boolean(window.STUDIO_PHASER_RUNTIME.source),{},{timeout:30000});await w.locator('#run').click();const result=await testGame(w,w.frameLocator('#framehost iframe'));assert.ok(!(await w.locator('#console').textContent()).includes('error:'));return result});
 await check('Download actual standalone HTML; verify embedded engine, license and exact size',async()=>{await w.locator('#export').click();html=await dl(w,()=>w.locator('#share-download').click());await w.locator('#close-share').click();payload=readPayload(html.bytes.toString('utf8'));const lib=Buffer.from(payload.library,'utf8');assert.equal(lib.length,1196122);assert.equal(hash(lib),pinned);assert.match(payload.license,/MIT License/);assert.match(payload.license,/Richard Davey/);assert.match(payload.license,/Phaser Studio Inc/);assert.ok(html.bytes.length>1000000);assert.equal(payload.html,source.files['index.html']);assert.equal(payload.css,source.files['style.css']);await writeFile('06d4-runnable.html',html.bytes);return {name:html.name,bytes:html.bytes.length,sha256:hash(html.bytes),engineBytes:lib.length,engineSHA256:hash(lib),compiledJsBytes:Buffer.byteLength(payload.js),licenseBytes:Buffer.byteLength(payload.license)}});
 await check('Original standalone export runs offline without network requests',async()=>{await offline.bringToFront();await context.setOffline(true);try{await offline.setContent(html.bytes.toString('utf8'));return await testGame(offline,offline)}finally{await context.setOffline(false)}});
 await p.bringToFront();await p.goto(pro+'/');await ready();if(await p.locator('#welcome-workspace').isVisible())await p.getByRole('button',{name:'Close Welcome'}).click();
 await check('Existing Pro limits reject large HTML and native guided backup without replacing workspace',async()=>{const before=await native();await p.locator('#html-file').setInputFiles({name:html.name,mimeType:'text/html',buffer:html.bytes});await p.locator('#project-message').getByText(/HTML file exceeds 1 MB/).waitFor();assert.deepEqual(await native(),before);await p.locator('#import-file').setInputFiles({name:original.name,mimeType:'application/json',buffer:original.bytes});await p.locator('#project-message').getByText(/unsupported data or guided progress/i).waitFor();assert.deepEqual(await native(),before);assert.equal(await p.locator('#preview-host iframe').count(),0);assert.throws(()=>importHtmlArtifact(html.name,html.bytes),/1 MB/);return true});
 await check('Separate engine/compiled game static package prototype preserves pinned library and notices',async()=>{assert.deepEqual(payload.assets,{});const index=payload.html.replace('</head>','<link rel="stylesheet" href="style.css"></head>').replace('</body>','<script src="vendor/phaser.min.js"></script><script src="game.js"></script></body>');const files={'index.html':index,'style.css':payload.css,'game.js':payload.js,'vendor/phaser.min.js':payload.library,'vendor/Phaser-LICENSE.txt':payload.license};assert.throws(()=>fromSourceMap(files,'Phaser package'),/text limits/);await mkdir('06d4-split/vendor',{recursive:true});for(const [path,text] of Object.entries(files))await writeFile('06d4-split/'+path,text);await writeFile('06d4-split/README.txt','QA prototype derived from actual regular Studio export. Original TypeScript and lesson state remain in the original backup. No new Pro support. Engine: Phaser 3.90.0, exact pinned SHA-256. No image-bearing projects tested.');return {files:Object.keys(files),engineSHA256:hash(await readFile('06d4-split/vendor/phaser.min.js'))}});
 await check('Separate static package runs offline from local files, not inside Pro',async()=>{await split.bringToFront();await context.setOffline(true);try{await split.goto(pathToFileURL(resolve('06d4-split/index.html')).href);return await testGame(split,split)}finally{await context.setOffline(false)}});
 await check('Original guided backup is unchanged',async()=>{assert.equal(hash((await backup()).bytes),hash(original.bytes));return true});
 assert.deepEqual(report.errors,[]);assert.deepEqual(report.external,[]);
}catch(e){report.failure=String(e);process.exitCode=1;for(const [n,page] of [['web',w],['pro',p],['offline',offline],['split',split]])await page.screenshot({path:'06d4-'+n+'-failure.png'}).catch(()=>{})}
finally{await context.close();await browser.close();await writeFile('06d4-report.json',JSON.stringify(report,null,2));console.log('PHASER_PORTABILITY '+JSON.stringify(report))}
