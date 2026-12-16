// Run against a staged development build. See README.md.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
const p=await browser.newPage({viewport:{width:1366,height:768}});
p.setDefaultTimeout(40000);
const errors=[],requests=[];
p.on('pageerror',e=>errors.push(e.message));
p.on('request',r=>requests.push(new URL(r.url()).pathname));
const labRequests=()=>requests.filter(s=>s.includes('/flask-lab/'));
const button=id=>p.locator('#flask-'+id);
const click=id=>button(id).click();
const wait=async text=>p.waitForFunction(t=>document.querySelector('#flask-status')?.textContent.includes(t),text);
const value=id=>button(id).textContent();
const command=id=>p.locator('[data-command="'+id+'"]').first().evaluate(b=>b.click());
async function closed(){
 await p.waitForFunction(()=>!document.querySelector('#flask-lab')&&document.activeElement.id==='flask-launch');
}
try{
 await p.goto(process.argv[2]||'http://127.0.0.1:4173/workbench.html');
 await button('launch').focus();await p.keyboard.press('Enter');
 await button('start').waitFor();
 assert(await button('start').evaluate(b=>b===document.activeElement));
 assert.match(await value('status'),/13 MB/);
 assert.match(await value('source'),/@app.route/);
 await p.click('[data-file-name="tickets.py"]');
 assert.match(await value('source'),/def total/);
 assert.match(await value('source'),/CAPACITY = 30/);
 for(const [key,bad] of [['price','-1'],['price','100'],['price','2.5'],['capacity','0'],['capacity','100'],['capacity','']]){
  await button(key).fill(bad);await click('apply');
  assert(await button('start').isDisabled());await click('restore');
 }
 await button('price').fill('8');await click('apply');
 assert.match(await value('source'),/PRICE = 8/);
 await click('restore');
 await p.keyboard.press('Control+Shift+f');
 assert.equal(p.workers().length,0);
 assert(!requests.some(s=>/editor\.main-|pyodide|micropython|flask\.zip/.test(s)));
 assert.deepEqual(labRequests(),[]);
 console.log('No engine or editor on Welcome or source review');
 await click('start');await wait('request 1');
 assert.equal(await value('request'),'GET /tickets');
 assert.equal(await value('code'),'200 OK');
 assert.match(await value('html'),/<form/);
 const loaded=labRequests().length;
 assert.equal(labRequests().filter(s=>s.endsWith('.wasm')).length,1);
 const cases=[['7','28'],['0','0'],['',null],['-1',null],['seven',null],['2.5',null],['30','120'],['31',null]];
 let n=1;
 for(const [raw,total] of cases){
  await button('count').fill(raw);
  await button('count').press('Enter');await wait('request '+(++n));
  assert.equal(await value('request'),'POST /tickets');
  assert.equal(await value('body'),'count='+raw);
  assert.equal(await value('code'),total?'200 OK':'400 Bad Request');
  assert.equal(await value('result'),total?'Total cost: $'+total:'Enter 0 to 30 whole tickets.');
  if(n===2&&process.env.LAB_SCREENSHOT)await p.screenshot({path:process.env.LAB_SCREENSHOT});
 }
 await button('count').fill('<b>5</b>');
 await button('count').press('Enter');await wait('request 10');
 assert.match(await value('html'),/&lt;b&gt;5&lt;\/b&gt;/);
 assert.equal(await button('html').locator('b').count(),0);
 await click('get');await wait('request 11');
 assert.equal(await value('request'),'GET /tickets');
 assert.equal(labRequests().length,loaded);
 assert.equal(p.workers().length,1);
 console.log('GET, eight POST cases, GET again, single worker, no extra downloads');
 const engine=p.workers()[0];
 let sequence=11;
 async function submit(raw,expected,code='200 OK'){
  await button('count').fill(raw);
  await button('count').press('Enter');await wait('request '+(++sequence));
  assert.equal(await value('code'),code);
  assert.equal(await value('result'),expected);
 }
 await button('price').fill('5');await button('capacity').fill('12');
 assert(await button('count').isDisabled());
 await click('apply');
 assert.equal(await value('html'),'');
 assert.match(await value('source'),/PRICE = 5/);
 assert.match(await value('source'),/CAPACITY = 12/);
 await submit('7','Total cost: $35');
 await submit('12','Total cost: $60');
 await submit('13','Enter 0 to 12 whole tickets.','400 Bad Request');
 if(process.env.RULE_SCREENSHOT){
  await button('discount').selectOption('fifth');
  await button('message').fill('Please choose 0 to 12 tickets.');
  await click('apply');
  await submit('10','Total cost: $40');
  await p.setViewportSize({width:1366,height:1000});
  await p.screenshot({path:process.env.RULE_SCREENSHOT});
  await p.setViewportSize({width:1366,height:768});
 }
 const custom='Try again <b>please</b> "hello" {{7*7}}';
 await button('discount').selectOption('fifth');
 await button('message').fill(custom);
 await click('apply');
 assert.match(await value('source'),/FIFTH_FREE = True/);
 assert((await value('source')).includes(JSON.stringify(custom)));
 assert.equal(await button('source').locator('b').count(),0);
 await submit('9','Total cost: $40');await submit('10','Total cost: $40');

 await submit('13',custom,'400 Bad Request');
 assert.match(await value('html'),/&lt;b&gt;please&lt;\/b&gt;/);
 assert.equal(await button('result').locator('b').count(),0);
 await click('get');await wait('request '+(++sequence));
 assert.match(await value('html'),/\$5 per visitor · 0 to 12 tickets/);
 await button('price').fill('0');await button('capacity').fill('99');await click('apply');
 await submit('99','Total cost: $0');
 await click('restore');
 assert.equal(await button('source').locator('mark').count(),0);
 assert.equal(await button('message').inputValue(),'');
 assert.equal(await button('discount').inputValue(),'none');
 assert.equal(await button('count').inputValue(),'7');
 await submit('10','Total cost: $40');
 await submit('30','Total cost: $120');await submit('31','Enter 0 to 30 whole tickets.','400 Bad Request');
 assert.equal(p.workers()[0],engine);assert.equal(labRequests().length,loaded);
 console.log('Price, capacity, free tickets, text escaping, source, original rules and same worker passed');
 await p.setViewportSize({width:390,height:844});
 assert(await button('lab').evaluate(d=>d.scrollWidth<=d.clientWidth+1));
 await button('capacity').fill('8');await click('apply');
 await click('stop');assert.equal(await button('capacity').inputValue(),'30');
 assert.equal(await value('html'),'');
 assert.equal(await button('count').inputValue(),'7');
 await p.keyboard.press('Escape');await closed();
 await p.setViewportSize({width:1366,height:768});
 await p.click('#welcome-continue');await p.waitForSelector('.monaco-editor');
 await p.keyboard.press('Control+Home');await p.keyboard.insertText('<!-- unsaved 02C -->');
 await command('welcome');await click('launch');
 await button('capacity').fill('15');await click('apply');
 await p.route('**/flask.zip',r=>r.abort(),{times:1});
 await click('start');await wait('could not load');
 assert.equal(await button('capacity').inputValue(),'15');
 await click('start');await wait('request 1');
 assert.match(await value('html'),/0 to 15 tickets/);
 await click('close');await closed();
 await p.click('#welcome-continue');
 const [backup]=await Promise.all([p.waitForEvent('download'),command('backup')]);
 const project=JSON.parse(await readFile(await backup.path(),'utf8'));
 assert(project.entries.some(x=>x.text?.includes('unsaved 02C')));
 await command('welcome');await click('launch');
 await click('start');await click('stop');await p.waitForTimeout(500);
 assert.match(await value('status'),/Stopped/);
 assert(!p.workers().some(w=>w.url().includes('flask-lab/worker.js')));
 assert.deepEqual(errors,[]);
 console.log('Mobile width, keyboard, interrupted download, retry, unsaved work and Stop passed');
}finally{await browser.close()}
