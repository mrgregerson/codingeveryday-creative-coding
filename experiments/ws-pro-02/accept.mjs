import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true});const report={engine:'monaco',profile:'classroom',checks:[],errors:[],external:[]};let page,context,failed;
const base='http://127.0.0.1:4173';
async function check(name,fn){try{const data=await fn();report.checks.push({name,status:'passed',data})}catch(e){report.checks.push({name,status:'failed',error:String(e)});throw e}}
try{
 context=await browser.newContext({viewport:{width:1366,height:768}});page=await context.newPage();
 page.on('pageerror',e=>report.errors.push(String(e)));
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin===base||['blob:','data:'].includes(u.protocol))return r.continue();report.external.push(u.origin);return r.abort()});
 await page.goto(base+'/?engine=monaco&profile=classroom');await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
 for(const [file,code,wanted,expected] of [['index.html','<di','div',/<div(?:[\s>]|$)/],['style.css','body { backg','background',/background\s*:/],['script.js','document.querySelec','querySelector',/document\.querySelector(?!All)/]]){
 await check('Accept '+file+' completion',async()=>{
 await page.evaluate(([file,code])=>{window.lab.open(file);window.lab.write(code);window.lab.cursorEnd()},[file,code]);await page.keyboard.press('Control+Space');
 const widget=page.locator('.suggest-widget.visible').first();await widget.waitFor({state:'visible',timeout:15000});
 const labels=widget.locator('.monaco-list-row .label-name');const candidate=labels.filter({hasText:new RegExp('^'+wanted+'$')}).first();await candidate.waitFor({state:'visible',timeout:10000});await candidate.click();
 // Some completion selection configurations require Enter; only send if no edit occurred.
 if(await page.evaluate(()=>window.lab.read())===code)await page.keyboard.press('Enter');
 const value=await page.evaluate(()=>window.lab.read());assert.match(value,expected);assert.notEqual(value,code);await page.keyboard.press('Escape');return value;
 });
 }
 await check('Actual format action',async()=>{await page.evaluate(()=>{window.lab.open('script.js');window.lab.write('function test(){return 42;}')});await page.getByRole('button',{name:'Format',exact:true}).click();await page.waitForFunction(()=>window.lab.read().includes('function test() {'));const value=await page.evaluate(()=>window.lab.read());assert.equal(value.replace(/\s/g,''),'functiontest(){return42;}');return value});
 await check('Escape dismisses suggestions',async()=>{await page.evaluate(()=>{window.lab.open('script.js');window.lab.write('document.querySelec');window.lab.cursorEnd()});await page.keyboard.press('Control+Space');const widget=page.locator('.suggest-widget.visible');await widget.waitFor({state:'visible'});await page.keyboard.press('Escape');await widget.waitFor({state:'hidden'});return true});
 await check('Keyboard leaves editor with tab-focus mode',async()=>{await page.evaluate(()=>window.lab.focus());await page.keyboard.press('Control+m');await page.keyboard.press('Tab');const outside=await page.evaluate(()=>!document.querySelector('#host').contains(document.activeElement));assert.equal(outside,true);await page.evaluate(()=>window.lab.focus());await page.keyboard.press('Control+m');return outside});
 await check('Theme toggle retains text',async()=>{const before=await page.evaluate(()=>window.lab.read());await page.getByRole('button',{name:'Toggle theme'}).click();await page.waitForFunction(()=>!!document.querySelector('.monaco-editor.vs-dark'));assert.equal(await page.evaluate(()=>window.lab.read()),before);await page.getByRole('button',{name:'Toggle theme'}).click();return true});
 await check('Source JSON download contains current file contents',async()=>{const want=await page.evaluate(()=>window.lab.files());const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Download source JSON'}).click()]);const stream=await download.createReadStream();let chunks=[];for await(const chunk of stream)chunks.push(chunk);assert.deepEqual(JSON.parse(Buffer.concat(chunks).toString('utf8')),want);return download.suggestedFilename()});
 await page.evaluate(()=>window.lab.reset());await page.waitForTimeout(700);
 await page.screenshot({path:'monaco-user-preview.png'});assert.deepEqual(report.errors,[]);assert.deepEqual(report.external,[]);
}catch(e){failed=e;report.failure=String(e);if(page)await page.screenshot({path:'monaco-acceptance-failure.png'}).catch(()=>{})}finally{await context?.close();await browser.close();await writeFile('acceptance-report.json',JSON.stringify(report,null,2));console.log('USER_ACCEPTANCE '+JSON.stringify(report));if(failed)process.exitCode=1}
