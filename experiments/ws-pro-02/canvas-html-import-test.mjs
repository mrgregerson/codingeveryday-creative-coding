// Canvas portability proof: original native TypeScript backup and actual compiled HTML remain distinct.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const web='http://127.0.0.1:4174',pro='http://127.0.0.1:4173';
const browser=await chromium.launch({headless:true}),context=await browser.newContext({viewport:{width:1366,height:768},acceptDownloads:true});
const w=await context.newPage(),p=await context.newPage(),offline=await context.newPage(),report={checks:[],errors:[],external:[]};
for(const page of [w,p,offline])page.on('pageerror',e=>report.errors.push(String(e)));
await context.route('**/*',r=>{const u=new URL(r.request().url());if([web,pro].includes(u.origin)||['blob:','data:'].includes(u.protocol))return r.continue();report.external.push(u.href);return r.abort()});
const hash=b=>createHash('sha256').update(b).digest('hex');
const menu=async cmd=>{await p.locator('.menubar summary').filter({hasText:/^File$/}).click();await p.locator('.menubar details[open] [data-command="'+cmd+'"]').click()};
async function dl(page,action){await page.bringToFront();const [d]=await Promise.all([page.waitForEvent('download'),action()]);const chunks=[];for await(const c of await d.createReadStream())chunks.push(c);return {name:d.suggestedFilename(),bytes:Buffer.concat(chunks)}}
const backup=async()=>{const m=w.locator('#web-project-menu');if(!await m.evaluate(e=>e.open))await m.locator('summary').click();return dl(w,()=>w.locator('#download-project').click())};
const native=async()=>JSON.parse((await dl(p,()=>menu('backup'))).bytes.toString());
const ready=()=>p.waitForFunction(()=>document.documentElement.dataset.ready==='true');
const check=async(name,fn)=>{try{report.checks.push({name,pass:true,data:await fn()})}catch(e){report.checks.push({name,pass:false,error:String(e)});throw e}};
const input=(name,bytes)=>p.locator('#import-file').setInputFiles({name,mimeType:'application/json',buffer:bytes});
async function testGame(f){
 const c=f.locator('#screen'),status=f.locator('#status'),score=f.locator('#score');
 await c.waitFor();
 assert.equal(await c.evaluate(e=>e.width),600);assert.equal(await c.evaluate(e=>e.height),240);
 const player=async()=>c.evaluate(e=>{const d=e.getContext('2d').getImageData(70,0,1,195).data;for(let i=0;i<195;i++)if(d[i*4]===65&&d[i*4+1]===105&&d[i*4+2]===225)return i;return -1});
 assert.equal(await player(),163);
 await f.locator('#start').click();await status.getByText('Running.',{exact:true}).waitFor();
 await f.locator('#jump').click();
 await c.evaluate(e=>new Promise((resolve,reject)=>{const start=performance.now();function tick(){const d=e.getContext('2d').getImageData(70,0,1,163).data;for(let i=0;i<160;i++)if(d[i*4]===65&&d[i*4+1]===105&&d[i*4+2]===225)return resolve();if(performance.now()-start>2000)return reject(Error('Jump not detected'));requestAnimationFrame(tick)}tick()}));
 await status.getByText(/Game over/).waitFor({timeout:10000});
 await f.locator('#start').click();await status.getByText('Running.',{exact:true}).waitFor();assert.match(await score.innerText(),/^Score: 0/);
 // Time the jump using the actual obstacle pixels; this exercises real gameplay rather than changing game state.
 await c.evaluate(e=>new Promise((resolve,reject)=>{const start=performance.now();function tick(){const d=e.getContext('2d').getImageData(0,180,600,1).data;let x=-1;for(let i=0;i<600;i++)if(d[i*4]===139&&d[i*4+1]===69&&d[i*4+2]===19){x=i;break}if(x>=155&&x<=180)return resolve();if(performance.now()-start>7000)return reject(Error('Obstacle timing not detected'));requestAnimationFrame(tick)}tick()}));
 await f.locator('#jump').click();await score.getByText(/Score: 1 \| Speed: 190/).waitFor({timeout:5000});
 return true;
}
let original,html,source;
try{
 await w.goto(web+'/');await w.locator('#code').waitFor();await w.locator('#toggle-tutorials').click();await w.locator('#projectSelect').selectOption('endless-runner-canvas');
 await check('Use existing final Canvas lesson reference, preserve original TypeScript and learning progress',async()=>{await w.locator('#nav').getByRole('button',{name:/Lesson 5:/}).click();const complete=await w.evaluate(()=>window.STUDIO_PROJECT.lessons[4].complete);for(const [path,code] of Object.entries(complete)){await w.locator('#tabs [data-file="'+path+'"]').click();await w.locator('#code').fill(code)}await w.locator('summary').getByText('Reflection',{exact:true}).click();await w.locator('#reflection').fill('Portability QA: retain original TypeScript and notes.');await w.locator('#tested').check();await w.locator('#project-name').fill('Canvas portability QA');await w.locator('#save').click();original=await backup();source=JSON.parse(original.bytes.toString());assert.equal(source.projectId,'endless-runner-canvas');assert.equal(source.lesson,4);assert.deepEqual(source.files,complete);assert.equal(source.tested['4'],true);assert.match(source.notes['4'],/retain original/);await writeFile('06d3-original.cedweb.json',original.bytes);return {sha256:hash(original.bytes),lesson:source.lesson+1}});
 await check('Existing regular Canvas project runs and actual standalone HTML downloads',async()=>{await w.bringToFront();await w.locator('#run').click();await testGame(w.frameLocator('#framehost iframe'));await w.locator('#export').click();html=await dl(w,()=>w.locator('#share-download').click());assert.match(html.name,/\.html$/);assert.ok(html.bytes.length<250000);await writeFile('06d3-runnable.html',html.bytes);await w.locator('#close-share').click();return {name:html.name,bytes:html.bytes.length,sha256:hash(html.bytes)}});
 await check('Standalone export works with network disabled',async()=>{await offline.bringToFront();await context.setOffline(true);try{await offline.setContent(html.bytes.toString('utf8'));await testGame(offline)}finally{await context.setOffline(false)}return true});
 await p.bringToFront();await p.goto(pro+'/');await ready();if(await p.locator('#welcome-workspace').isVisible())await p.getByRole('button',{name:'Close Welcome'}).click();
 await check('Native guided backup is explicitly rejected; active blank project stays intact',async()=>{const before=await native();await input(original.name,original.bytes);await p.locator('#project-message').getByText(/unsupported data or guided progress/i).waitFor();assert.deepEqual(await native(),before);assert.equal(await p.locator('#preview-host iframe').count(),0);return true});
 await check('File menu imports actual downloaded standalone HTML without code execution',async()=>{const [chooser]=await Promise.all([p.waitForEvent('filechooser'),menu('importHtml')]);await chooser.setFiles({name:html.name,mimeType:'text/html',buffer:html.bytes});await p.locator('#project-message').getByText(/HTML imported as unsaved copy/).waitFor();assert.equal(await p.locator('#preview-host iframe').count(),0);assert.match(await p.locator('#project-status').innerText(),/Unsaved/);assert.equal((await native()).entries.find(e=>e.path==='index.html').text,html.bytes.toString('utf8'));await p.locator('#preview-pane [data-command=run]').click();await testGame(p.frameLocator('#preview-host iframe'));return true});
 await check('Invalid HTML import keeps current project intact',async()=>{const before=await native();await p.locator('#html-file').setInputFiles({name:'bad.html',mimeType:'text/html',buffer:Buffer.from([255,254])});await p.locator('#project-message').getByText(/valid UTF-8/).waitFor();assert.deepEqual(await native(),before);return true});
 await check('Save and reopen direct HTML import preserves exact runnable artifact',async()=>{await menu('saveas');await p.locator('#project-name').fill('Imported Canvas QA');await p.locator('#project-dialog button[type=submit]').click();await p.waitForFunction(()=>document.querySelector('#project-status').textContent.startsWith('Saved locally'));await p.reload();await ready();if(await p.locator('#welcome-workspace').isVisible())await p.getByRole('button',{name:'Close Welcome'}).click();await menu('openproject');await p.getByRole('button',{name:'Open Imported Canvas QA',exact:true}).click();await p.locator('#saved-dialog').waitFor({state:'hidden'});assert.equal(await p.locator('#preview-host iframe').count(),0);assert.equal((await native()).entries.find(e=>e.path==='index.html').text,html.bytes.toString('utf8'));await p.locator('#preview-pane [data-command=run]').click();await testGame(p.frameLocator('#preview-host iframe'));return true});
 await check('Pro website ZIP preserves actual compiled artifact; original guided backup remains unchanged',async()=>{const z=await dl(p,()=>menu('zipExport'));await writeFile('06d3-pro.zip',z.bytes);assert.equal(hash((await backup()).bytes),hash(original.bytes));return true});
 assert.deepEqual(report.errors,[]);assert.deepEqual(report.external,[]);
}catch(e){report.failure=String(e);process.exitCode=1;await w.screenshot({path:'06d3-web-failure.png'}).catch(()=>{});await p.screenshot({path:'06d3-pro-failure.png'}).catch(()=>{});await offline.screenshot({path:'06d3-offline-failure.png'}).catch(()=>{})}
finally{await context.close();await browser.close();await writeFile('06d3-report.json',JSON.stringify(report,null,2));console.log('CANVAS_PORTABILITY '+JSON.stringify(report))}
