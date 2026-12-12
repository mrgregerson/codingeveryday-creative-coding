import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {png} from './media-fixture.mjs';
const base='http://127.0.0.1:4173',browser=await chromium.launch({headless:true}),context=await browser.newContext({viewport:{width:1366,height:768},acceptDownloads:true}),p=await context.newPage(),report={checks:[],errors:[],external:[]};
p.on('pageerror',e=>report.errors.push(String(e)));await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin===base||['blob:','data:'].includes(u.protocol))return r.continue();report.external.push(u.href);return r.abort()});
const path='assets/runner/player.png',uri='data:image/png;base64,'+Buffer.from(png).toString('base64'),files={'index.html':'<html><head><link rel="stylesheet" href="style.css"></head><body><img alt="Player" src="'+path+'"><div id="tile">Tile</div><script src="script.js"></script></body></html>','style.css':'#tile{background-image:url('+path+')}','script.js':'const player = new Image(); player.alt="Dynamic player"; player.src="'+path+'"; document.body.append(player);'};
const old={version:2,projectId:'web-blank',name:'Runner assets',lesson:0,active:'script.js',files,notes:{},tested:{},assets:{[path]:uri}};
const menu=async cmd=>{await p.locator('.menubar summary').filter({hasText:/^File$/}).click();await p.locator('.menubar details[open] [data-command="'+cmd+'"]').click()};
async function dl(cmd){const [d]=await Promise.all([p.waitForEvent('download'),menu(cmd)]);const chunks=[];for await(const c of await d.createReadStream())chunks.push(c);return Buffer.concat(chunks)}
const backup=async()=>JSON.parse((await dl('backup')).toString());
const input=x=>p.locator('#import-file').setInputFiles({name:'runner.cedweb.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(x))});
const check=async(name,fn)=>{try{await fn();report.checks.push({name,pass:true})}catch(e){report.checks.push({name,pass:false,error:String(e)});throw e}};
const ready=()=>p.waitForFunction(()=>document.documentElement.dataset.ready==='true');
const frame=()=>p.frameLocator('#preview-host iframe');
async function verify(){const b=await backup();assert.equal(b.version,3);for(const [k,v] of Object.entries(files))assert.equal(b.entries.find(n=>n.path===k).text,v);assert.deepEqual(Buffer.from(b.entries.find(n=>n.path===path).asset.base64,'base64'),Buffer.from(png));assert.match(b.entries.find(n=>n.path==='ASSET-CREDITS.txt').text,/Kenney.*CC0/);return b}
async function run(){await p.locator('#preview-pane [data-command=run]').click();for(const name of ['Player','Dynamic player']){const im=frame().getByRole('img',{name,exact:true});await im.waitFor();await im.evaluate(async el=>{await el.decode();if(el.naturalWidth!==2||el.naturalHeight!==2)throw Error('wrong image size')})}assert.match(await frame().locator('#tile').evaluate(el=>getComputedStyle(el).backgroundImage),/blob:/);assert.equal(await p.locator('#preview-host iframe').getAttribute('sandbox'),'allow-scripts')}
try{
 await p.goto(base+'/');await ready();if(await p.locator('#welcome-workspace').isVisible())await p.getByRole('button',{name:'Close Welcome'}).click();
 await check('Import legacy PNG backup with no automatic execution and visible migration guidance',async()=>{await input(old);await p.locator('#project-message').getByText(/Library PNGs and a credit note were preserved/).waitFor();assert.equal(await p.locator('#preview-host iframe').count(),0);assert.match(await p.locator('#project-status').innerText(),/Unsaved/);await verify()});
 await check('HTML CSS and ordinary dynamic JavaScript image references render',run);
 await check('Malformed legacy PNG rejected without replacing current source',async()=>{await input({...old,assets:{[path]:'data:image/png;base64,YWJjZA=='}});await p.locator('#project-message').getByText(/Invalid legacy PNG/).waitFor();await verify()});
 await check('Save and reopen migrated native copy; export exact image bytes',async()=>{await menu('saveas');await p.locator('#project-name').fill(old.name);await p.locator('#project-dialog button[type=submit]').click();await p.waitForFunction(()=>document.querySelector('#project-status').textContent.startsWith('Saved locally'));await p.reload();await ready();if(await p.locator('#welcome-workspace').isVisible())await p.getByRole('button',{name:'Close Welcome'}).click();await menu('openproject');await p.getByRole('button',{name:'Open '+old.name,exact:true}).click();await p.locator('#saved-dialog').waitFor({state:'hidden'});await verify();await run();await writeFile('06d2-export.zip',await dl('zipExport'));await writeFile('06d2-original.png',png);await writeFile('06d2-source.json',JSON.stringify(files))});
 assert.deepEqual(report.errors,[]);assert.deepEqual(report.external,[]);
}catch(e){report.failure=String(e);process.exitCode=1;await p.screenshot({path:'06d2-failure.png'}).catch(()=>{})}
finally{await context.close();await browser.close();await writeFile('06d2-report.json',JSON.stringify(report,null,2));console.log('IMAGE_TRANSFER '+JSON.stringify(report))}
