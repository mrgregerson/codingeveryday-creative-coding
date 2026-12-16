// Run after npm run build with a local static server. Supply the workbench URL as argv[2].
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
 assert.deepEqual(errors,[]);console.log('template, preview and startup preference passed');
} finally {await browser.close()}
