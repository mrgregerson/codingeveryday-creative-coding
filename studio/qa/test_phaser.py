from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json,tempfile
p=Path(__file__).resolve().parent.parent
out=Path('/mnt/data')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 ctx=b.new_context(viewport={'width':1440,'height':900},accept_downloads=True);pg=ctx.new_page();pg.on('dialog',lambda d:d.accept());errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
 try:
  pg.goto((p/'index.html').as_uri(),timeout=3000);pg.wait_for_function('typeof window.ts!=="undefined" && document.querySelector("#nav button")',timeout=3000);mode='actual file'
 except Exception as e:
  print('Normal file navigation failed:',str(e)[:200]);mode='injected';pg.close();pg=ctx.new_page();pg.on('dialog',lambda d:d.accept());pg.on('pageerror',lambda e:errors.append(str(e)))
  html=(p/'index.html').read_text().replace('<link rel="stylesheet" href="studio.css">','');import re;html=re.sub(r'<script src="[^"]+"></script>','',html);pg.set_content(html);pg.add_style_tag(path=p/'studio.css');
  for f in ['libs/typescript.js','lessons.js','phaser-lessons.js','phaser-runtime.js','studio.js']:pg.add_script_tag(path=p/f)
 pg.wait_for_timeout(250);assert pg.locator('#nav button').count()==12
 assert 'required' in pg.locator('#status').inner_text()
 # All actual TS checkpoints transpile, but this does NOT execute Phaser itself.
 result=pg.evaluate('''()=>[STUDIO_PROJECT,STUDIO_PHASER_PROJECT].map(p=>({id:p.id,stages:p.lessons.map((l,i)=>{const r=ts.transpileModule(l.finish,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.None},reportDiagnostics:true});return {errors:(r.diagnostics||[]).filter(d=>d.category===ts.DiagnosticCategory.Error).length,chain:i===0||l.start===p.lessons[i-1].finish,syntax:(()=>{try{new Function(r.outputText);return true}catch{return false}})()}})}))''')
 print('checkpoint validation',result);assert all(s['errors']==0 and s['chain'] and s['syntax'] for p1 in result for s in p1['stages'])
 pg.screenshot(path=str(out/'codingeveryday-studio-v03-preview.png'),full_page=True)
 code=pg.locator('#code');original=code.input_value();personal=original.replace('ENDLESS RUNNER','SPACE ADVENTURE');code.fill(personal)
 pg.locator('#next').click();assert code.input_value()==personal;pg.locator('#nav button').nth(11).click();assert code.input_value()==personal
 pg.locator('summary').filter(has_text='Compare with completed code').click();assert 'onTouchMove' in pg.locator('#solution').inner_text();assert code.input_value()==personal
 pg.locator('#projectSelect').select_option('endless-runner-canvas');assert pg.locator('#nav button').count()==5;canvas_src=code.input_value().replace('royalblue','tomato')+'\n// My canvas project';code.fill(canvas_src);pg.locator('#run').click();pg.frame_locator('iframe').locator('canvas').wait_for();assert pg.frame_locator('iframe').locator('h1').inner_text()=='My Endless Runner'
 pg.locator('#projectSelect').select_option('endless-runner-phaser');assert code.input_value()==personal and pg.locator('#nav button').count()==12
 pg.locator('#projectSelect').select_option('endless-runner-canvas');assert code.input_value()==canvas_src
 pg.locator('#projectSelect').select_option('endless-runner-phaser');assert code.input_value()==personal
 with pg.expect_download() as d:pg.locator('#save').click()
 f=Path(tempfile.mkdtemp())/'source.json';d.value.save_as(f);saved=json.loads(f.read_text());assert saved['projectId']=='endless-runner-phaser' and saved['files']['main.ts']==personal
 code.fill('// temporary');pg.locator('#file').set_input_files(f);pg.wait_for_timeout(200);assert code.input_value()==personal
 # checksum rejects an invalid library; no fake runtime ships.
 bad=pg.evaluate('''async()=>{try{await STUDIO_PHASER_RUNTIME.fromFile(new File([new Uint8Array(1196122)],'phaser.min.js'));return 'accepted'}catch(e){return e.message}}''');print('invalid library:',bad);assert 'checksum' in bad.lower() and not pg.evaluate('Boolean(STUDIO_PHASER_RUNTIME.source)')
 # Test preview/export orchestration with an explicitly mocked library, not gameplay.
 pg.evaluate('''()=>{Object.defineProperty(STUDIO_PHASER_RUNTIME,'source',{get:()=>`window.Phaser={VERSION:"3.90.0",Scene:class{},CANVAS:1,Scale:{FIT:1,CENTER_BOTH:1},Game:class{constructor(){document.getElementById("app").textContent="TEST DOUBLE ONLY";}}};`});}''')
 pg.locator('#run').click();pg.frame_locator('iframe').locator('#app').wait_for();assert pg.frame_locator('iframe').locator('#app').inner_text()=='TEST DOUBLE ONLY'
 pg.locator('#export').click()
 with pg.expect_download() as d: pg.locator('#share-download').click()
 pg.locator('#close-share').click()
 exported=f.with_name('test-double-export.html');d.value.save_as(exported);assert 'TEST DOUBLE ONLY' in exported.read_text() and 'Phaser Studio Inc.' in exported.read_text();ep=ctx.new_page();ep.set_content(exported.read_text());assert ep.locator('#app').inner_text()=='TEST DOUBLE ONLY';ep.close()
 pg.set_viewport_size({'width':390,'height':844});pg.wait_for_timeout(100);assert pg.evaluate('document.documentElement.scrollWidth<=innerWidth')
 print('mode',mode,'profile continuity, reference, save/import, invalid runtime rejection, mocked runtime preview/export, responsive layout passed; page errors',errors);assert not errors;b.close()
