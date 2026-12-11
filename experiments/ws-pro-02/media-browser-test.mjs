import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {png} from './media-fixture.mjs';
const browser=await chromium.launch({headless:true}),context=await browser.newContext({viewport:{width:1366,height:768}}),page=await context.newPage(),base='http://127.0.0.1:4173';
const report={checks:[],errors:[],unexpected:[]};
page.on('pageerror',e=>report.errors.push(String(e)));await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin===base||['blob:','data:'].includes(u.protocol))return r.continue();report.unexpected.push(u.href);return r.abort()});
const menu=async cmd=>{await page.locator('.menubar summary').filter({hasText:/^File$/}).click();await page.locator('.menubar details[open] [data-command="'+cmd+'"]').click()};
const ready=()=>page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
const frame=()=>page.frameLocator('#preview-host iframe'),run=()=>page.locator('#preview-pane [data-command=run]').click();
const source={'index.html':'<h1>Media home</h1><img alt="Home logo" src="assets/logo.png"><a href="pages/about.html">About</a>','pages/about.html':'<h1>About media</h1><img alt="Nested logo" src="../assets/logo.png"><img alt="Missing" src="../assets/missing.png"><a href="../index.html">Home</a>'};
const status=page.locator('#project-message'),asset=page.locator('#asset-dialog'),file=p=>page.locator('#sidebar-content [data-file="'+p+'"]').last();
async function check(name,fn){try{await fn();report.checks.push({name,pass:true})}catch(e){report.checks.push({name,pass:false,error:String(e)});throw e}}
async function download(cmd){const [d]=await Promise.all([page.waitForEvent('download'),menu(cmd)]);const parts=[];for await(const b of await d.createReadStream())parts.push(b);return Buffer.concat(parts)}
const backup=async()=>JSON.parse((await download('backup')).toString());
const assertBytes=p=>{assert.equal(p.version,3);const a=p.entries.find(n=>n.path==='assets/logo.png').asset;assert.deepEqual(Buffer.from(a.base64,'base64'),png);assert.equal(a.size,png.length)};
async function uploadImage(name,buffer){await page.locator('#image-file').setInputFiles({name,mimeType:'image/png',buffer})}
async function decoded(label){await frame().getByRole('img',{name:label,exact:true}).waitFor();await frame().getByRole('img',{name:label,exact:true}).evaluate(async e=>{await e.decode();if(e.naturalWidth!==2||e.naturalHeight!==2)throw Error('Decoded image dimensions mismatch')})}
async function save(name){await menu('save');await page.locator('#project-name').fill(name);await page.locator('#project-dialog button[type=submit]').click();await page.locator('#project-dialog').waitFor({state:'hidden'});await page.waitForFunction(()=>document.querySelector('#project-status').textContent.startsWith('Saved locally'))}
try{
 await page.goto(base+'/');await ready();
 await page.locator('#import-file').setInputFiles({name:'media.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(source))});await status.getByText(/Imported as unsaved copy/).waitFor();
 await check('Import real PNG into selected folder and inspect dimensions and paths',async()=>{
  await page.getByRole('button',{name:'Project root',exact:true}).click();await page.locator('.file-tools').getByRole('button',{name:'New folder',exact:true}).click();await page.locator('#file-path').fill('assets');await page.locator('#file-dialog button[type=submit]').click();await page.locator('#file-dialog').waitFor({state:'hidden'});
  await uploadImage('logo.png',png);await asset.waitFor();await page.locator('#asset-info').getByText(/2 × 2 px/).waitFor();assert.equal(await page.locator('#asset-path').inputValue(),'assets/logo.png');await page.screenshot({path:'media-inspector.png'});await page.locator('#asset-close').click();assert.equal(await file('assets/logo.png').locator('img.asset-thumb').count(),1);
  await page.locator('[data-folder="pages"]').click();await file('pages/about.html').click();await file('assets/logo.png').click();await asset.waitFor();assert.equal(await page.locator('#asset-path').inputValue(),'../assets/logo.png');await page.locator('#asset-close').click();
 });
 await check('Reject duplicate and malformed images without altering existing asset',async()=>{
  await uploadImage('logo.png',png);await status.getByText(/already uses|Duplicate/i).waitFor();await uploadImage('bad.png',Buffer.from('not an image'));await status.getByText(/Unsupported|mismatched/i).waitFor();assertBytes(await backup());
 });
 await check('Root and nested images render inside isolated preview',async()=>{
  await run();await decoded('Home logo');await frame().getByRole('link',{name:'About'}).click();await decoded('Nested logo');await page.locator('[data-panel=console]').click();await page.locator('#panel-content').getByText(/Missing or unsupported local image/).waitFor();assert.equal(await page.locator('#preview-host iframe').getAttribute('sandbox'),'allow-scripts');assert.equal(report.unexpected.length,0);await page.screenshot({path:'media-nested-preview.png'});
 });
 let json,zip;
 await check('Save, reopen and retain exact bytes in versioned JSON and standard ZIP',async()=>{
  await save('Media club');json=await backup();assertBytes(json);zip=await download('zipExport');await writeFile('media-browser-export.zip',zip);await page.reload();await ready();await menu('openproject');await page.getByRole('button',{name:'Open Media club',exact:true}).click();await page.locator('#saved-dialog').waitFor({state:'hidden'});assertBytes(await backup());await run();await decoded('Home logo');
 });
 await check('ZIP and JSON imports preserve image bytes and do not execute automatically',async()=>{
  await page.locator('#zip-file').setInputFiles({name:'media-copy.zip',mimeType:'application/zip',buffer:zip});await status.getByText(/ZIP imported as unsaved copy/).waitFor();assertBytes(await backup());assert.equal(await page.locator('#preview-host iframe').count(),0);page.once('dialog',d=>d.accept());await page.locator('#import-file').setInputFiles({name:'media-backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(json))});await status.getByText(/Imported as unsaved copy/).waitFor();assertBytes(await backup());assert.equal(await page.locator('#preview-host iframe').count(),0);
 });
 await check('Recovery retains assets and source after unsaved reload',async()=>{
  await page.waitForFunction(()=>document.querySelector('#draft-status').textContent==='Recovery draft saved',{},{timeout:15000});page.once('dialog',d=>d.accept());await page.reload();await ready();await menu('recovery');await page.getByRole('button',{name:'Recover Media club',exact:true}).first().click();await page.locator('#recovery-dialog').waitFor({state:'hidden'});assertBytes(await backup());
 });
 await check('Rename and delete asset without changing the learner source',async()=>{
  if(!await file('assets/logo.png').isVisible())await page.locator('[data-folder="assets"]').click();
  await file('assets/logo.png').click();await asset.waitFor();await page.locator('#asset-close').click();
  await page.locator('.file-tools').getByRole('button',{name:'Rename / move',exact:true}).click();await page.locator('#file-path').fill('assets/renamed.png');await page.locator('#file-dialog button[type=submit]').click();await page.locator('#file-dialog').waitFor({state:'hidden'});
  let p=await backup();assert.deepEqual(Buffer.from(p.entries.find(n=>n.path==='assets/renamed.png').asset.base64,'base64'),png);assert.equal(p.entries.find(n=>n.path==='index.html').text,source['index.html']);
  page.once('dialog',d=>d.accept());await page.locator('.file-tools').getByRole('button',{name:'Delete',exact:true}).click();p=await backup();assert.equal(p.entries.some(n=>n.asset),false);assert.equal(p.version,2);assert.equal(p.entries.find(n=>n.path==='index.html').text,source['index.html']);
 });
 assert.deepEqual(report.errors,[]);assert.deepEqual(report.unexpected,[]);
}catch(e){report.failure=String(e);process.exitCode=1;await page.screenshot({path:'media-failure.png'}).catch(()=>{})}
finally{await context.close();await browser.close();await writeFile('media-report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report))}
