import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const base='http://127.0.0.1:4173',browser=await chromium.launch({headless:true});
const context=await browser.newContext({viewport:{width:1366,height:768}}),page=await context.newPage();
const report={checks:[],errors:[],unexpected:[]};
page.on('pageerror',e=>report.errors.push(String(e)));
await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin===base||['blob:','data:'].includes(u.protocol))return r.continue();report.unexpected.push(u.href);return r.abort()});
const frame=()=>page.frameLocator('#preview-host iframe'),run=()=>page.locator('#preview-pane [data-command=run]').click();
const source={
 'index.html':'<h1>Maker website</h1><a href="pages/about.html">About</a><a href="missing.html">Missing</a><a href="https://example.invalid/">External</a><a href="../index.html">Escape</a><a href="style.css">Not HTML</a>',
 'pages/about.html':'<link rel="stylesheet" href="../style.css"><h1>About us</h1><button id="join">Join</button><a href="help/">Help</a><a href="../index.html#top">Home link</a><a href="#details">Details</a><div style="height:900px"></div><h2 id="details">More details</h2><script src="../script.js"></script>',
 'pages/help/index.html':'<h1>Help page</h1><a href="/index.html">Home root</a><a href="../about.html">Back to About</a>',
 'style.css':'h1 { color: rgb(30, 90, 160); }',
 'script.js':'document.querySelector("#join").onclick=()=>document.querySelector("#join").textContent="Welcome";'
};
async function check(name,fn){try{await fn();report.checks.push({name,pass:true})}catch(e){report.checks.push({name,pass:false,error:String(e)});throw e}}
const route=async expected=>{await page.waitForFunction(p=>document.querySelector('#preview-path').textContent===p,expected);assert.equal(await page.locator('#preview-host iframe').getAttribute('sandbox'),'allow-scripts')};
const heading=async name=>frame().getByRole('heading',{name,exact:true}).waitFor();
try{
 await page.goto(base+'/');await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
 // Legacy fixture is explicitly selected; the production default is blank.
 await page.locator('.menubar summary').filter({hasText:/^File$/}).click();await page.locator('.menubar details[open] [data-command="reset"]').click();await page.waitForFunction(()=>document.querySelector('.project-title').textContent==='School Club');
 await check('Legacy sample and hosted root still run',async()=>{await run();await heading('Maker Club');await frame().getByRole('button',{name:'Join'}).click();await frame().getByRole('button',{name:'Welcome!'}).waitFor();await route('index.html')});
 await check('Import does not run; root navigation and nested assets work',async()=>{
  await page.locator('#import-file').setInputFiles({name:'multi.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(source))});
  await page.waitForFunction(()=>document.querySelector('#project-message').textContent.includes('Imported as unsaved copy'));
  assert.equal(await page.locator('#preview-host iframe').count(),0);await run();await heading('Maker website');
  await frame().getByRole('link',{name:'About',exact:true}).click();await heading('About us');await route('pages/about.html');
  assert.equal(await frame().locator('h1').evaluate(e=>getComputedStyle(e).color),'rgb(30, 90, 160)');
  await frame().getByRole('button',{name:'Join'}).click();await frame().getByRole('button',{name:'Welcome'}).waitFor();
 });
 await check('Directory index, virtual Back and Forward',async()=>{
  await frame().getByRole('link',{name:'Help',exact:true}).click();await heading('Help page');await route('pages/help/index.html');
  await page.locator('#preview-back').click();await heading('About us');await route('pages/about.html');
  await page.locator('#preview-forward').click();await heading('Help page');await route('pages/help/index.html');
  await frame().getByRole('link',{name:'Back to About'}).click();await heading('About us');await route('pages/about.html');
  assert.equal(await page.locator('#preview-forward').isDisabled(),true);
 });
 await check('Fragment scroll and root-relative home',async()=>{
  await frame().getByRole('link',{name:'Details',exact:true}).click();await heading('More details');await route('pages/about.html#details');
  await frame().locator('#details').evaluate(e=>{if(e.getBoundingClientRect().top>=innerHeight)throw Error('Fragment not visible')});
  await page.locator('#preview-home').click();await heading('Maker website');await route('index.html');
  await frame().getByRole('link',{name:'About',exact:true}).click();await heading('About us');
  await frame().getByRole('link',{name:'Help',exact:true}).click();await heading('Help page');
  await frame().getByRole('link',{name:'Home root'}).click();await heading('Maker website');await route('index.html');
 });
 await check('Blocked or missing destinations keep current page',async()=>{
  for(const label of ['Missing','External','Escape','Not HTML']){
   await frame().getByRole('link',{name:label,exact:true}).click();
   await page.waitForFunction(()=>document.querySelector('#preview-status').textContent.startsWith('Missing or unsupported local page'));
   await heading('Maker website');await route('index.html');
  }
  assert.equal(report.unexpected.length,0);
 });
 await check('Preview active file, Run refreshes current page, Stop resets history',async()=>{
  await page.locator('[data-folder="pages"]').click();
  await page.locator('#sidebar-content [data-file="pages/about.html"]').last().click();
  await page.locator('[data-command=previewFile]').click();await heading('About us');await route('pages/about.html');
  await run();await heading('About us');await route('pages/about.html');assert.equal(await page.locator('#preview-back').isDisabled(),true);
  await page.screenshot({path:'multipage-1366.png'});
  await page.setViewportSize({width:1024,height:600});
  const toolbar=await page.locator('.preview-navigation').boundingBox(),pane=await page.locator('#preview-pane').boundingBox();
  assert.ok(toolbar.x>=pane.x-1&&toolbar.x+toolbar.width<=pane.x+pane.width+1);
  await page.screenshot({path:'multipage-1024.png'});
  await page.locator('#preview-pane [data-command=stop]').click();assert.equal(await page.locator('#preview-host iframe').count(),0);assert.equal(await page.locator('#preview-back').isDisabled(),true);
  await run();await heading('Maker website');await route('index.html');
 });
 assert.deepEqual(report.errors,[]);assert.deepEqual(report.unexpected,[]);
}catch(e){report.failure=String(e);process.exitCode=1;await page.screenshot({path:'multipage-failure.png'}).catch(()=>{})}
finally{await context.close();await browser.close();await writeFile('multipage-report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report))}
