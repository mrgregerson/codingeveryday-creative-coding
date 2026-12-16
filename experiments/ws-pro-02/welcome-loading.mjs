// Run after npm run build with a local static server. Supply the workbench URL as argv[2].
import {PHASER_MARKER,PHASER_LICENSE,PHASER_PATH,PHASER_LICENSE_PATH} from './managed-phaser.js';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import {LEARN_SAMPLES} from './learn-samples.js';
import {catalog} from './welcome-catalog.js';
const url=process.argv[2]||'http://127.0.0.1:4173/workbench.html';
assert.deepEqual(catalog, JSON.parse(JSON.stringify(LEARN_SAMPLES.map(({id,title,level,description,focus,hasSolution})=>({id,title,level,description,focus,hasSolution})))));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
const context=await browser.newContext({viewport:{width:1440,height:900}});
const page=await context.newPage();
const errors=[],requests=[];
page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
page.on('request',r=>requests.push(r.url()));
page.setDefaultTimeout(9000);
const click=s=>page.locator(s).first().click();
const wait=s=>page.locator(s).first().waitFor();
const command=id=>page.locator('[data-command="'+id+'"]').first().evaluate(b=>b.click());
async function start(){
 await page.goto(url);
 await wait('html[data-ready="true"]');
}
const editor=async()=>{await wait('html[data-editor-ready=true]');await page.locator('#welcome-workspace').waitFor({state:'hidden'})};
async function worker(name){
 const matches=w=>w.url().includes(name+'.worker-');
 if(!page.workers().some(matches))await page.waitForEvent('worker',{predicate:matches});
 assert.equal(page.workers().filter(matches).length,1);
}
const idle=()=>assert.equal(page.workers().length,0);
try{
 await start();
 await wait('#welcome-heading');
 assert.equal(await page.locator('#welcome-lessons button').count(),6);
 await click('#welcome-templates-toggle');
 assert.equal(await page.locator('#welcome-templates button').count(),5);
 await click('[data-launch=help]');await wait('#help-dialog');await page.keyboard.press('Escape');
 await click('[data-launch=openproject]');await wait('#saved-dialog');await click('#saved-close');
 await click('[data-launch=recovery]');await wait('#recovery-dialog');await click('#recovery-close');
 await page.waitForTimeout(500);
 idle();
 assert(!requests.some(s=>/editor\.main-|monaco-source-|\.worker-|learn-samples-|learn-instructions-/.test(s)),requests.join(' '));
 console.log('Welcome, help, saved and recovery stayed light');
 await click('#welcome-continue');await editor();
 await worker('html');
 assert(!page.workers().some(w=>/(ts|css)\.worker-/.test(w.url())));
 await click('#sidebar-content [data-file="style.css"]');
 await worker('css');
 await click('#sidebar-content [data-file="script.js"]');
 await worker('ts');
 console.log('HTML, CSS and JS activated in order');
 await start();await click('[data-launch=newproject]');await wait('#project-dialog');idle();
 await page.fill('#project-name','Welcome QA');await click('#project-form button[type=submit]');await editor();
 await command('saveas');await page.fill('#project-name','Cold save');await click('#project-form button[type=submit]');
 await page.waitForFunction(()=>document.querySelector('#project-status').textContent.includes('Saved locally'));
 await start();await wait('#welcome-recent button');idle();await click('#welcome-recent button');await editor();
 assert((await page.locator('.project-title').textContent()).includes('Cold save'));
 console.log('new, save and reopen recent');
 await start();await click('[data-launch=learn]');await editor();assert.equal(await page.locator('.learn-card').count(),7);
 for(let i=0;i<6;i++){
  await start();await page.locator('#welcome-lessons button').nth(i).click();await editor();await wait('.learn-guide');
 }
 await start();await click('[data-launch=learn]');await click('.learn-card:last-of-type .learn-open');await wait('.learn-guide');
 console.log('seven lessons');
 const [download]=await Promise.all([page.waitForEvent('download'),command('backup')]);
 await start();
 const [picker]=await Promise.all([page.waitForEvent('filechooser'),click('[data-launch=import]')]);
 await picker.setFiles([]);idle();
 await page.setInputFiles('#import-file',await download.path());await editor();
 assert.equal(await page.locator('#preview-host iframe').count(),0);
 await page.waitForFunction(()=>document.querySelector('#draft-status').textContent.includes('draft saved'));
 await start();await click('[data-launch=recovery]');await wait('#recovery-list button');idle();
 await page.getByText('Recover as copy',{exact:true}).first().click();await editor();
 await page.waitForFunction(()=>document.querySelector('#project-message').textContent.includes('Recovered as unsaved copy'));
 console.log('cancel import, restore backup and recover copy');
 for(const preset of ['learning','design','development']){
  await start();await click('[data-preset='+preset+']');await editor();
 }
 await page.locator('#diagnostics-refresh').evaluate(b=>b.click());
 await worker('css');await worker('ts');
 console.log('presets and project diagnostics');
 await page.route('**/editor.main-*.js',route=>route.abort());
 await start();await click('#welcome-continue');
 await page.waitForFunction(()=>document.querySelector('#welcome-message').textContent.includes('unavailable'));
 await wait('#welcome-heading');idle();
 await page.unroute('**/editor.main-*.js');
 await start();await click('#welcome-continue');await editor();
 await page.waitForFunction(()=>document.activeElement.closest('.monaco-editor'));
 console.log('blocked editor, reload and keyboard focus');
 for(let i=0;i<5;i++){
  await start();await click('#welcome-templates-toggle');await page.locator('#welcome-templates button').nth(i).click();await editor();
 }
 await command('run');await wait('#preview-host iframe');
 await start();await page.uncheck('#welcome-startup');await start();await editor();
 await command('welcome');await page.check('#welcome-startup');await start();await wait('#welcome-heading');idle();
 // additional resource checks
 // Delay the editor response and repeat the action while it is pending.
 let editorRequests=0;
 await page.route('**/editor.main-*.js',async route=>{
  editorRequests++;
  await new Promise(resolve=>setTimeout(resolve,1100));
  await route.continue();
 });
 await start();await click('#welcome-continue');await wait('#resource-status');
 assert.match(await page.innerText('#resource-status'),/Loading Code editor/);
 await click('#welcome-continue');await editor();assert.equal(editorRequests,1);
 await page.unroute('**/editor.main-*.js');
 await page.locator('#resource-status').waitFor({state:'hidden'});
 console.log('slow editor and repeat selection');
 await start();
 const restore=async files=>{
  await page.setInputFiles('#import-file',{name:'lesson.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(files))});
  await page.waitForFunction(()=>document.querySelector('#import-file').files.length===0);
  await editor();
 };
 const source={'index.html':'<!doctype html><title>Test</title>','bad.js':'const num = ;','bad.css':'p { color: ; }','bad.json':'{"answer": }'};
 await restore(source);await worker('html');
 const panelText=()=>page.innerText('#panel-content');
 assert(!page.workers().some(w=>/(ts|css|json)\.worker-/.test(w.url())));
 assert.match(await panelText(),/opened files/);
 const checkAll=()=>page.locator('#diagnostics-refresh').evaluate(b=>b.click());
 await checkAll();
 for(const ext of ['js','json','css']){
  await page.waitForFunction(ext=>document.querySelector('#panel-content').textContent.includes('bad.'+ext+':'),ext);
 }
 console.log('unopened JS, JSON and CSS diagnostics');
 const prior=page.workers();
 page.on('dialog',d=>d.accept());
 await restore({'index.html':'<!doctype html><title>Next</title>'});
 await page.waitForTimeout(700);
 assert.doesNotMatch(await panelText(),/bad\.(js|json|css)/);
 const viewPanel=id=>page.locator('[data-panel="'+id+'"]').evaluate(b=>b.click());
 await viewPanel('output');
 assert.equal(await page.innerText('#panel-content strong'),'Project languages activated · html');
 assert.match(await panelText(),/Code editor ready/);
 await viewPanel('problems');
 await restore(source);await checkAll();
 await page.waitForFunction(()=>document.querySelector('#panel-content').textContent.includes('bad.js:'));
 assert.deepEqual(page.workers().map(w=>prior.includes(w)),prior.map(()=>true));
 console.log('project isolation and reuse of '+prior.length+' workers');
 // A corrupt response must never reach the preview. Optional full runtime test
 // uses the verified managed-runtime file supplied by the hosting build.
 const phaserURL='**/managed-runtime/phaser.min.js';
 const runtimeRequests=()=>requests.filter(s=>s.endsWith('/managed-runtime/phaser.min.js')).length;
 assert.equal(runtimeRequests(),0);
 await restore({'index.html':'<!doctype html><title>Engine</title><script src="vendor/phaser.min.js"></script>',
  [PHASER_PATH]:PHASER_MARKER,[PHASER_LICENSE_PATH]:PHASER_LICENSE});
 assert.equal(runtimeRequests(),0);
 await page.route(phaserURL,r=>r.fulfill({body:'incomplete'}),{times:1});
 await command('run');
 await page.waitForFunction(()=>document.querySelector('#preview-status').textContent.includes('runtime size'));
 assert.equal(await page.locator('#preview-host iframe').count(),0);
 assert.equal(runtimeRequests(),1);
 if(process.env.TEST_MANAGED_PHASER==='1'){
  await command('run');await wait('#preview-host iframe');
  await command('run');await wait('#preview-host iframe');
  assert.equal(runtimeRequests(),2);
  await viewPanel('output');assert.match(await panelText(),/Phaser 3.90.0 ready/);
  console.log('verified Phaser retry and reuse');
 }
 assert.deepEqual(errors,[]);console.log('template, preview and startup preference passed');
} finally {await browser.close()}
