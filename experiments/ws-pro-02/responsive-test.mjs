import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true}),context=await browser.newContext({viewport:{width:1366,height:768}}),page=await context.newPage();
const report={checks:[],errors:[],unexpected:[]},base='http://127.0.0.1:4173';
page.on('pageerror',e=>report.errors.push(String(e)));
await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin===base||['blob:','data:'].includes(u.protocol))return r.continue();report.unexpected.push(u.href);return r.abort()});
const frame=()=>page.frameLocator('#preview-host iframe'),run=()=>page.locator('#preview-pane [data-command=run]').click();
const source={'index.html':'<meta name="viewport" content="width=device-width,initial-scale=1"><style>h1{color:red}@media(min-width:600px){h1{color:green}}@media(min-width:1000px){h1{color:blue}}</style><h1>Responsive test</h1><button id="count" onclick="this.textContent=Number(this.textContent)+1">0</button><a href="about.html">About</a>','about.html':'<h1>About</h1><a href="index.html">Home</a>'};
async function check(name,fn){try{await fn();report.checks.push({name,pass:true})}catch(e){report.checks.push({name,pass:false,error:String(e)});throw e}}
async function width(n){await page.waitForFunction(n=>document.querySelector('#preview-host iframe')?.clientWidth===n,n);assert.equal(await frame().locator('html').evaluate(()=>innerWidth),n)}
async function preset(mode,n,color){await page.locator('#preview-device').selectOption(mode);await width(n);assert.equal(await frame().locator('h1').evaluate(e=>getComputedStyle(e).color),color)}
try{
 await page.goto(base+'/');await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
 await page.locator('#import-file').setInputFiles({name:'responsive.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(source))});await page.waitForFunction(()=>document.querySelector('#project-message').textContent.includes('Imported as unsaved copy'));
 await run();await frame().getByRole('heading',{name:'Responsive test'}).waitFor();
 await check('Fit panel uses available width',async()=>{const n=await page.locator('#preview-host').evaluate(e=>e.clientWidth);await width(n)});
 await check('Phone, tablet and desktop trigger real media queries without reload',async()=>{
  await frame().getByRole('button',{name:'0',exact:true}).click();
  await preset('mobile',390,'rgb(255, 0, 0)');await frame().getByRole('button',{name:'1',exact:true}).waitFor();
  await preset('tablet',768,'rgb(0, 128, 0)');await frame().getByRole('button',{name:'1',exact:true}).waitFor();
  await preset('desktop',1280,'rgb(0, 0, 255)');await frame().getByRole('button',{name:'1',exact:true}).waitFor();
  assert.equal(await page.locator('#preview-host').evaluate(e=>e.scrollWidth>e.clientWidth),false);await page.locator('#preview-zoom').selectOption('actual');await width(1280);assert.equal(await page.locator('#preview-host').evaluate(e=>e.scrollWidth>e.clientWidth),true);await page.locator('#preview-zoom').selectOption('fit');await width(1280);
 });
 await check('Custom width, input bounds and dimension label',async()=>{
  await page.locator('#preview-device').selectOption('custom');const input=page.locator('#preview-width');await input.fill('520');await input.press('Tab');await width(520);assert.match(await page.locator('#preview-dimensions').innerText(),/^520 × /);
  await input.fill('12');await input.press('Tab');await width(520);assert.equal(await input.inputValue(),'520');
 });
 await check('Page navigation and Run keep chosen device',async()=>{
  await page.locator('#preview-device').selectOption('mobile');await width(390);await frame().getByRole('link',{name:'About'}).click();await frame().getByRole('heading',{name:'About'}).waitFor();await width(390);await page.locator('#preview-back').click();await frame().getByRole('heading',{name:'Responsive test'}).waitFor();await width(390);await run();await width(390);
 });
 await check('Narrow shell stays contained and fit remains available',async()=>{
  await page.setViewportSize({width:1024,height:600});const bounds=await page.locator('.device-toolbar').boundingBox(),pane=await page.locator('#preview-pane').boundingBox();assert.ok(bounds.x>=pane.x-1&&bounds.x+bounds.width<=pane.x+pane.width+1);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await page.screenshot({path:'responsive-1024.png'});
  await page.locator('#preview-device').selectOption('fit');const n=await page.locator('#preview-host').evaluate(e=>e.clientWidth);await width(n);
 });
 await check('Device preference restored after reload',async()=>{
  await page.locator('#preview-device').selectOption('tablet');await page.reload();await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');assert.equal(await page.locator('#preview-device').inputValue(),'tablet');assert.equal(await page.locator('.project-title').textContent(),'Untitled website');await run();await frame().locator('body').waitFor({state:'attached'});assert.equal(await frame().locator('h1').count(),0);await width(768);await page.screenshot({path:'responsive-tablet.png'});
 });
 assert.deepEqual(report.errors,[]);assert.deepEqual(report.unexpected,[]);
}catch(e){report.failure=String(e);process.exitCode=1;await page.screenshot({path:'responsive-failure.png'}).catch(()=>{})}
finally{await context.close();await browser.close();await writeFile('responsive-report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report))}
