import {chromium} from 'playwright';
import {writeFile,readFile} from 'node:fs/promises';
import {SourceMap} from 'node:module';
const browser=await chromium.launch({headless:true});const results=[];
const base='http://127.0.0.1:4173';
async function mapped(stack){const out=[];for(const m of String(stack).matchAll(/\/assets\/([\w.-]+\.js):(\d+):(\d+)/g)){try{const map=new SourceMap(JSON.parse(await readFile('dist/assets/'+m[1]+'.map','utf8')));const e=map.findEntry(+m[2]-1,+m[3]-1);out.push({source:e.originalSource,line:e.originalLine+1,column:e.originalColumn+1,name:e.name})}catch{}}return out;}
const stats=xs=>{const s=[...xs].sort((a,b)=>a-b);return {median:s[Math.floor(s.length/2)],min:s[0],max:s.at(-1)}};
for(const [engine,profile] of [['plain','classroom'],['ace','classroom'],['monaco','default'],['monaco','classroom']]){
 const r={engine,profile,loads:[],errors:[],external:[],features:{},stress:{}};let phase='start',ctx,page;try{
 for(let i=0;i<3;i++){
 ctx=await browser.newContext({viewport:{width:1366,height:768}});page=await ctx.newPage();page.on('pageerror',e=>r.errors.push({phase,message:String(e),stack:String(e.stack||'')}));page.on('request',q=>{const u=new URL(q.url());if(u.origin!==base&&!['blob:','data:'].includes(u.protocol))r.external.push(u.origin)});
 phase='cold-'+i;let start=performance.now();await page.goto(base+'/?engine='+engine+'&profile='+profile);await page.waitForFunction(()=>document.documentElement.dataset.ready==='true',{},{timeout:45000});r.loads.push({kind:'cold',ms:performance.now()-start});
 phase='warm-'+i;start=performance.now();await page.reload();await page.waitForFunction(()=>document.documentElement.dataset.ready==='true',{},{timeout:45000});r.loads.push({kind:'warm',ms:performance.now()-start});
 if(i<2){await ctx.close();ctx=null;}
 }
 const session=await ctx.newCDPSession(page);async function heap(){try{await session.send('HeapProfiler.collectGarbage');return (await session.send('Runtime.getHeapUsage')).usedSize}catch{return null}}
 r.heapBefore=await heap();
 phase='stress-switch';r.stress=await page.evaluate(async()=>{const l=window.lab;const initial=l.read();l.write(initial+'\n<!-- retained -->');for(let i=0;i<20;i++){l.open('style.css');l.open('script.js');l.open('index.html')}const retained=l.read().endsWith('<!-- retained -->');const count=l.count();const globalModels=l.modelTotal();return {retained,count,globalModels}});
 phase='stress-reset';for(let i=0;i<10;i++){await page.evaluate(()=>window.lab.reset());await page.evaluate(()=>{window.lab.open('style.css');window.lab.open('script.js');window.lab.open('index.html')})}await page.evaluate(()=>window.lab.reset());await page.waitForTimeout(700);r.stress.after=await page.evaluate(()=>({count:window.lab.count(),globalModels:window.lab.modelTotal(),clean:!window.lab.read().includes('retained')}));r.heapAfter=await heap();
 phase='keyboard';await page.evaluate(()=>{window.lab.open('script.js');window.lab.write('');window.lab.cursorEnd()});await page.keyboard.type('const answer = 42;');r.features.keyboardTyping=await page.evaluate(()=>window.lab.read().includes('const answer = 42;'));
 // Explicit user-visible suggestion lists; no fabricated providers. Exact suggestion text is recorded.
 for(const [file,code,needle] of [['index.html','<di','div'],['style.css','body { backg','background'],['script.js','document.querySelec','querySelector']]){
 phase='completion:'+file;await page.evaluate(([file,code])=>{window.lab.open(file);window.lab.write(code);window.lab.cursorEnd()},[file,code]);if(engine==='plain'){r.features[file+'Completion']={supported:false};continue}
 await page.keyboard.press('Control+Space');const selector=engine==='monaco'?'.suggest-widget.visible':'.ace_autocomplete';const widget=page.locator(selector).first();let visible=false,txt='';try{await widget.waitFor({state:'visible',timeout:5000});visible=true;await page.waitForTimeout(400);txt=await widget.innerText()}catch{}r.features[file+'Completion']={visible,expected:needle,found:txt.toLowerCase().includes(needle.toLowerCase()),sample:txt.slice(0,500)};await page.keyboard.press('Escape');
 }
 phase='format';await page.evaluate(()=>{window.lab.open('script.js');window.lab.write('function test(){return 42;}')});const before=await page.evaluate(()=>window.lab.read());let supported=false;try{supported=await page.evaluate(()=>window.lab.format())}catch(e){r.features.formatError=String(e)}const after=await page.evaluate(()=>window.lab.read());r.features.format={supported,changed:before!==after,expectedTokens:after.replace(/\s/g,'')==='functiontest(){return42;}',before,after};
 phase='focus';await page.getByRole('button',{name:'Reset fixture'}).focus();r.features.resetKeyboardFocus=await page.evaluate(()=>document.activeElement?.id==='reset');await page.keyboard.press('Tab');r.features.tabMoved=await page.evaluate(()=>document.activeElement?.id!=='reset');
 phase='small-screen';await page.setViewportSize({width:1024,height:600});await page.screenshot({path:engine+'-'+profile+'-comparison.png'});r.features.horizontalOverflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);r.resources=await page.evaluate(()=>{const a=performance.getEntriesByType('resource');return {entries:a.length,encodedBytes:a.reduce((n,x)=>n+x.encodedBodySize,0),transferBytes:a.reduce((n,x)=>n+x.transferSize,0)}});
 r.cold=stats(r.loads.filter(x=>x.kind==='cold').map(x=>x.ms));r.warm=stats(r.loads.filter(x=>x.kind==='warm').map(x=>x.ms));
 }catch(e){r.failure=String(e);if(page)await page.screenshot({path:engine+'-'+profile+'-comparison-failure.png'}).catch(()=>{})}finally{await ctx?.close();for(const e of r.errors)e.mapped=await mapped(e.stack);r.status=r.failure||r.errors.length||r.external.length||r.stress.retained!==true||r.stress.after?.clean!==true||!r.features.keyboardTyping?'failed':'completed';results.push(r);console.log('COMPARISON '+JSON.stringify(r))}
}
await browser.close();await writeFile('comparison-report.json',JSON.stringify(results,null,2));if(results.filter(r=>r.profile==='classroom').some(r=>r.status!=='completed'))process.exitCode=1;
