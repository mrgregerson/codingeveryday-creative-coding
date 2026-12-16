import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
const page=await browser.newPage({viewport:{width:1366,height:768}});
const cdp=await page.context().newCDPSession(page);
const requests=[],errors=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,300))});
page.on('request',r=>{if(r.url().includes('/python/'))requests.push(r.url())});
page.on('dialog',d=>d.accept());
page.setDefaultTimeout(10000);
const state=async value=>page.waitForFunction(v=>document.querySelector('#python-state').textContent===v,value);
const output=()=>page.innerText('#python-output');
const command=id=>page.locator('[data-command="'+id+'"]').first().evaluate(b=>b.click());
async function run(expected='Finished'){
 const t=performance.now();
 await page.click('#python-run');
 await state(expected);
 console.log(expected,Math.round(performance.now()-t),'ms',(await output()).slice(0,140));
}
async function edit(code){
 await page.locator('#editor .view-lines').click({position:{x:12,y:8}});
 await page.keyboard.press('Control+a');await page.keyboard.insertText(code);
}
async function cleanup(){
 const start=performance.now();
 while(page.workers().some(w=>w.url().startsWith('blob:'))&&performance.now()-start<5000)await page.waitForTimeout(100);
 assert.equal(page.workers().filter(w=>w.url().startsWith('blob:')).length,0);
 assert.equal(await page.locator('iframe[title="Python execution"]').count(),0);
 console.log('Cleanup observed after',Math.round(performance.now()-start),'ms');
}
async function memory(){
 await cdp.send('HeapProfiler.collectGarbage');
 console.log('main heap MiB',((await cdp.send('Runtime.getHeapUsage')).usedSize/1048576).toFixed(2));
}
try{
 await page.goto(process.argv[2]||'http://127.0.0.1:4173/workbench.html');
 await page.click('#python-new');await page.waitForSelector('#python-run');
 await page.fill('#python-input','7');
 await page.waitForTimeout(700);
 assert.equal(requests.length,0);
 assert.equal(await page.innerText('#problem-count'),'0');
 console.log("initial workers",page.workers().map(w=>w.url()));
 await memory();await run();assert.match(await output(),/Total cost: 28/);
 await run();assert.equal(requests.length,2);await memory();
 console.log('Wasm bytes',await page.getAttribute('#python-state','data-wasm-bytes'));
 await edit('print("Hello class")');
 await run();assert.match(await output(),/Hello class/);
 await edit('counter=100');await run();
 await edit('print(counter)');await run('Python error');assert.match(await output(),/NameError/);
 await edit('print(unknown_name)');await run('Python error');assert.match(await output(),/NameError/);
 await edit('if True print(1)');await run('Python error');assert.match(await output(),/SyntaxError/);
 await edit('print("a"*18000)');await run('Output limit');assert((await output()).length<16500);
 await edit('while True: pass');
 await page.click('#python-run');await state('Running…');await page.click('#python-stop');await state('Stopped');
 await run('Time limit');
 await page.click('#python-run');await state('Running…');await edit('print(42)');await state('Stopped after edit');
 await run();assert.equal((await output()).trim(),'42');
 await cleanup();
 assert.equal(requests.length,2);
 await memory();
 const [backup]=await Promise.all([page.waitForEvent('download'),command('backup')]);
 const data=JSON.parse(await readFile(await backup.path(),'utf8'));
 assert.equal(data.entries[0].text,'print(42)');
 await edit('while True: pass');await page.click('#python-run');await state('Running…');
 await page.setInputFiles('#import-file',{name:'site.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({'index.html':'<title>Home</title>'}))});
 await page.waitForSelector('#python-run',{state:'hidden'});
 await page.setInputFiles('#import-file',await backup.path());
 await page.waitForSelector('#python-run');await state('Ready');
 assert.equal(await page.inputValue('#python-input'),'');
 await run();assert.equal((await output()).trim(),'42');
 console.log('project replacement and JSON roundtrip');
 const [zip]=await Promise.all([page.waitForEvent('download'),command('zipExport')]);
 await page.setInputFiles('#zip-file',await zip.path());
 await page.waitForFunction(()=>document.querySelector('#project-message').textContent.includes('ZIP imported'));
 await state('Ready');await run();assert.equal((await output()).trim(),'42');
 await cleanup();
 await page.reload();await page.click('#python-new');await page.waitForSelector('#python-run');
 await edit('print("retry")');
 const runtime='**/python/micropython.wasm';
 await page.route(runtime,r=>r.fulfill({body:'corrupt'}),{times:1});
 await run('Python unavailable');
 await page.route(runtime,r=>r.abort('connectionreset'),{times:1});
 await run('Python unavailable');
 await run();assert.equal((await output()).trim(),'retry');
 await page.waitForTimeout(400);
 assert.equal(page.workers().filter(w=>w.url().startsWith('blob:')).length,0);
 console.log('ZIP, integrity rejection, interrupted download and retry passed');
 assert.deepEqual(errors,[]);
}catch(e){console.log(await page.innerText('#python-state'),await output(),errors);throw e}finally{await browser.close()}
