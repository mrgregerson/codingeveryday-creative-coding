// After npm run build and npm run preview, run node classroom-readiness.mjs.
// Chromium only. All projects and storage are disposable and local to this run.
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {exportZip,ZIP_LIMIT} from './project-zip.js';
import {fromSourceMap} from './project-store.js';
import {PHASER_MARKER,PHASER_LICENSE,PHASER_PATH,PHASER_LICENSE_PATH} from './managed-phaser.js';
const url=process.argv[2]||'http://127.0.0.1:4173/workbench.html';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
const page=await browser.newPage({viewport:{width:1366,height:768}});
page.setDefaultTimeout(12000);
const session=await page.context().newCDPSession(page);
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('dialog',d=>d.accept());
const start=async()=>{await page.goto(url);await page.waitForSelector('html[data-ready=true]')};
const waitText=(selector,value)=>page.waitForFunction(([s,v])=>document.querySelector(s)?.textContent.includes(v),[selector,value]);
const command=id=>page.locator('[data-command="'+id+'"]').first().evaluate(b=>b.click());
const html={'index.html':'<!doctype html><title>Short</title><p>Ready</p>'};
const large={...html,'style.css':'p {color:blue}','script.js':'const ready=true;','data.json':'{"ready":true}'};
for(let i=0;i<196;i++)large['note'+i+'.txt']=('Line '+i+'\n').repeat(1100).slice(0,7500);
const zip=files=>Buffer.from(exportZip(fromSourceMap(files)));
const big=zip(large),small=zip(html);
async function upload(name,buffer,expected='ZIP imported'){
 await page.setInputFiles('#zip-file',{name:name+'.zip',mimeType:'application/zip',buffer});
 await page.waitForFunction(()=>!document.querySelector('#zip-file').files.length);
 await waitText('#project-message',expected);
 assert.equal(await page.locator('#preview-host iframe').count(),0);
}
async function sample(round){
 await page.waitForTimeout(650);
 await session.send('HeapProfiler.collectGarbage');
 const {usedSize}=await session.send('Runtime.getHeapUsage');
 const {nodes,jsEventListeners}=await session.send('Memory.getDOMCounters');
 console.log({round,mainHeapMiB:+(usedSize/1048576).toFixed(2),nodes,jsEventListeners,workers:page.workers().length});
}
try{
 await start();
 console.log('Chromium',browser.version(),'bytes',big.length,'entries',Object.keys(large).length);
 await upload('Large',big);
 assert.equal(await page.locator('#sidebar-content [data-file]').evaluateAll(rows=>new Set(rows.map(r=>r.dataset.file)).size),200);
 await upload('Incomplete',big.subarray(0,-15),'Invalid or unsupported ZIP');
 await upload('TooLarge',Buffer.alloc(ZIP_LIMIT+1),'exceeds 8 MB');
 assert.equal(await page.innerText('.project-title'),'Large');
 assert.equal(await page.locator('#sidebar-content [data-file]').evaluateAll(rows=>new Set(rows.map(r=>r.dataset.file)).size),200);
 const check=()=>page.locator('#diagnostics-refresh').evaluate(b=>b.click());
 await check();
 await page.waitForFunction(()=>document.querySelector('#resource-status').hidden);
 await page.waitForTimeout(1800);
 const workers=page.workers();
 assert.equal(workers.length,5);
 await upload('Short',small);await sample(0);
 for(let round=1;round<=15;round++){
  await upload('Large',big);await check();
  await upload('Short',small);
  assert.equal(await page.locator('#sidebar-content [data-file]').evaluateAll(rows=>new Set(rows.map(r=>r.dataset.file)).size),1);
  if(round%5===0)await sample(round);
 }
 assert.equal(page.workers().length,workers.length);
 assert(page.workers().every(w=>workers.includes(w)));
 console.log('30 switches passed');
 await upload('Large',big);
 const backup=async()=>{
  const [download]=await Promise.all([page.waitForEvent('download'),command('backup')]);
  const data=JSON.parse(await readFile(await download.path(),'utf8'));
  return Object.fromEntries(data.entries.map(e=>[e.path,e.text]));
 };
 assert.deepEqual(await backup(),large);
 await page.click('[data-activity=search]');
 await page.fill('#project-search','Line 195');
 await page.locator('#search-results button').first().click();
 await page.keyboard.press('Home');
 await page.keyboard.type('Updated ');
 assert.deepEqual(await backup(),{...large,'note195.txt':'Updated '+large['note195.txt']});
 console.log('unopened file backup, search, editing and second backup');
 await start();
 const key=k=>page.keyboard.press(k);
 const focused=s=>page.evaluate(selector=>document.activeElement.matches(selector),s);
 async function tabTo(selector){
  for(let i=0;i<75;i++){
   if(await focused(selector))return;
   await key('Tab');
  }
  throw Error('Tab could not reach '+selector);
 }
 for(const [launch,id] of [['openproject','saved-dialog'],['recovery','recovery-dialog'],['help','help-dialog']]){
  const selector='[data-launch="'+launch+'"]';
  await tabTo(selector);
  await key('Enter');await page.waitForSelector('#'+id+'[open]');
  await key('Escape');
  await page.waitForFunction(s=>document.activeElement.matches(s),selector);
 }
 assert.equal(page.workers().length,0);
 console.log('keyboard dialogs');
 await start();await tabTo('#welcome-templates-toggle');await key('Space');
 await key('Tab');assert(await focused('#welcome-templates button'));
 await key('Enter');await page.waitForSelector('html[data-editor-ready=true]');
 await page.waitForFunction(()=>document.activeElement.closest('.monaco-editor'));
 console.log('keyboard template focus');
 // The hosted test requires the existing pinned engine in dist/managed-runtime.
 await start();
 await page.setInputFiles('#import-file',{name:'Game.json',mimeType:'application/json',
  buffer:Buffer.from(JSON.stringify({...html,[PHASER_PATH]:PHASER_MARKER,[PHASER_LICENSE_PATH]:PHASER_LICENSE}))});
 await waitText('#project-message','Imported as unsaved copy');
 const runtime='**/managed-runtime/phaser.min.js';
 await page.route(runtime,r=>r.abort('connectionreset'),{times:1});
 await command('run');
 await waitText('#resource-announcement','Unavailable');
 assert.equal(await page.locator('#preview-host iframe').count(),0);
 const files=await backup();
 assert.equal(files[PHASER_PATH],PHASER_MARKER);
 assert.equal(files[PHASER_LICENSE_PATH],PHASER_LICENSE);
 console.log('interrupted download, failure status and intact backup');
 if(process.env.TEST_MANAGED_PHASER==='1'){
  let release;
  const pending=new Promise(resolve=>{release=resolve});
  await page.route(runtime,async route=>{await pending;await route.continue()},{times:1});
  await command('run');
  await waitText('#resource-announcement','Loading Phaser');
  const {nodes}=await session.send('Accessibility.getFullAXTree');
  assert(nodes.some(n=>n.role.value==='status'&&n.properties.some(p=>p.name==='live'&&p.value.value==='polite')));
  assert(nodes.some(n=>n.role.value==='StaticText'&&n.name.value.includes('Loading Phaser')));
  await command('stop');await upload('Short',small);
  release();
  await waitText('#resource-announcement','Resources ready');
  await page.waitForTimeout(450);
  assert.equal(await page.locator('#preview-host iframe').count(),0);
  assert.equal(await page.innerText('.project-title'),'Short');
  console.log('live status in accessibility tree, stopped runtime ignored after switch');
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
