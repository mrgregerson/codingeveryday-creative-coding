import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {svgText,svgBytes} from './svg-fixture.mjs';
const browser=await chromium.launch({headless:true}),context=await browser.newContext({viewport:{width:1366,height:768}}),page=await context.newPage(),base='http://127.0.0.1:4173';
const report={checks:[],errors:[],unexpected:[]};page.on('pageerror',e=>report.errors.push(String(e)));await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin===base||['blob:','data:'].includes(u.protocol))return r.continue();report.unexpected.push(u.href);return r.abort()});
const menu=async cmd=>{await page.locator('.menubar summary').filter({hasText:/^File$/}).click();await page.locator('.menubar details[open] [data-command="'+cmd+'"]').click()};
const frame=()=>page.frameLocator('#preview-host iframe'),run=()=>page.locator('#preview-pane [data-command=run]').click(),status=page.locator('#project-message');
const source={'index.html':'<h1>Vector home</h1><img alt="Vector logo" src="assets/logo.svg"><a href="pages/about.html">About</a>','pages/about.html':'<link rel="stylesheet" href="../css/site.css"><h1>Vector exhibit</h1><div id="banner"></div><img id="dynamic" alt="Vector logo"><button id="load">Load image</button><script>document.querySelector("#load").onclick=()=>document.querySelector("#dynamic").src="../assets/logo.svg";</script>','css/site.css':'#banner{width:80px;height:40px;background-image:url("../assets/logo.svg")}'};
async function check(name,fn){try{await fn();report.checks.push({name,pass:true})}catch(e){report.checks.push({name,pass:false,error:String(e)});throw e}}
async function download(cmd){const [d]=await Promise.all([page.waitForEvent('download'),menu(cmd)]);const parts=[];for await(const b of await d.createReadStream())parts.push(b);return Buffer.concat(parts)}
const backup=async()=>JSON.parse((await download('backup')).toString());
const assertBytes=p=>{const a=p.entries.find(n=>n.path==='assets/logo.svg').asset;assert.equal(a.mime,'image/svg+xml');assert.deepEqual(Buffer.from(a.base64,'base64'),Buffer.from(svgBytes))};
async function upload(name,bytes){await page.locator('#image-file').setInputFiles({name,mimeType:'image/svg+xml',buffer:Buffer.from(bytes)})}
async function decoded(selector){await frame().locator(selector).evaluate(async e=>{await e.decode();if(e.naturalWidth!==80||e.naturalHeight!==40)throw Error('Vector dimensions mismatch')})}
try{
 await page.goto(base+'/');await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');await page.locator('#import-file').setInputFiles({name:'svg-source.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(source))});await status.getByText(/Imported as unsaved copy/).waitFor();
 await check('Import validated SVG, inspect dimensions and thumbnail without document embedding',async()=>{
  await page.getByRole('button',{name:'Project root',exact:true}).click();await page.locator('.file-tools').getByRole('button',{name:'New folder',exact:true}).click();await page.locator('#file-path').fill('assets');await page.locator('#file-dialog button[type=submit]').click();await page.locator('#file-dialog').waitFor({state:'hidden'});
  await upload('logo.svg',svgBytes);await page.waitForFunction(()=>document.querySelector('#asset-dialog').open||document.querySelector('#image-file').value==='');assert.equal(await page.locator('#asset-dialog').isVisible(),true,'SVG import status: '+await status.innerText());await page.locator('#asset-info').getByText(/80 × 40 px/).waitFor();assert.equal(await page.locator('#asset-path').inputValue(),'assets/logo.svg');assert.equal(await page.locator('#asset-dialog img').count(),1);await page.screenshot({path:'svg-inspector.png'});await page.locator('#asset-close').click();assert.equal(await page.locator('[data-file="assets/logo.svg"] img.asset-thumb').count(),1);
 });
 await check('Reject script, foreignObject and external-reference SVG without altering accepted asset',async()=>{
  for(const [i,markup] of ['<script>alert(1)</script>','<foreignObject/>','<image href="https://example.invalid/x.png"/>'].entries()){
   await upload('bad'+i+'.svg',new TextEncoder().encode(svgText.replace('</svg>',markup+'</svg>')));await status.getByText(/Unsupported SVG image/).waitFor();await page.waitForFunction(()=>document.querySelector('#image-file').value==='');
  }
  const p=await backup();assertBytes(p);assert.equal(p.entries.filter(n=>n.asset).length,1);
 });
 await check('HTML, nested CSS background and JavaScript image assignments render validated SVG',async()=>{
  await run();await frame().getByRole('heading',{name:'Vector home'}).waitFor();await decoded('img');await frame().getByRole('link',{name:'About'}).click();await frame().getByRole('heading',{name:'Vector exhibit'}).waitFor();
  await frame().locator('#banner').evaluate(async e=>{const raw=getComputedStyle(e).backgroundImage,url=raw.match(/^url\(["']?(.*?)["']?\)$/)?.[1];if(!url?.startsWith('blob:'))throw Error('Missing vector background');const im=new Image();im.src=url;await im.decode();if(im.naturalWidth!==80)throw Error('CSS SVG decode failed')});
  await frame().getByRole('button',{name:'Load image'}).click();await decoded('#dynamic');assert.equal(await page.locator('#preview-host iframe').getAttribute('sandbox'),'allow-scripts');assert.deepEqual(report.unexpected,[]);await page.screenshot({path:'svg-preview.png'});
 });
 let zip,json;
 await check('Original SVG bytes preserved in JSON and ZIP',async()=>{json=await backup();assertBytes(json);zip=await download('zipExport');await writeFile('svg-browser-export.zip',zip);assert.equal(json.entries.find(n=>n.path==='pages/about.html').text,source['pages/about.html'])});
 await check('Saved project reopen and ZIP reimport preserve SVG; import does not execute',async()=>{
  await menu('save');await page.locator('#project-name').fill('Vector club');await page.locator('#project-dialog button[type=submit]').click();await page.locator('#project-dialog').waitFor({state:'hidden'});await page.waitForFunction(()=>document.querySelector('#project-status').textContent.startsWith('Saved locally'));await page.reload();await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');await menu('openproject');await page.getByRole('button',{name:'Open Vector club',exact:true}).click();await page.locator('#saved-dialog').waitFor({state:'hidden'});assertBytes(await backup());
  await page.locator('#zip-file').setInputFiles({name:'vector-copy.zip',mimeType:'application/zip',buffer:zip});await status.getByText(/ZIP imported as unsaved copy/).waitFor();assertBytes(await backup());assert.equal(await page.locator('#preview-host iframe').count(),0);await run();await decoded('img');
 });
 assert.deepEqual(report.errors,[]);assert.deepEqual(report.unexpected,[]);
}catch(e){report.failure=String(e);process.exitCode=1;await page.screenshot({path:'svg-failure.png'}).catch(()=>{})}
finally{await context.close();await browser.close();await writeFile('svg-report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report))}
