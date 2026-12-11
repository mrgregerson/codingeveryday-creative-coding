from pathlib import Path
from playwright.sync_api import sync_playwright
import json, time, tempfile, os, re
p=Path(__file__).resolve().parent.parent
outputs=Path(tempfile.mkdtemp(prefix='studio-qa-'))
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 ctx=b.new_context(viewport={'width':1440,'height':900},accept_downloads=True)
 pg=ctx.new_page(); pg.on('dialog',lambda d:d.accept()); errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
 try:
  pg.goto((p/'index.html').as_uri(),timeout=5000);pg.wait_for_function('typeof window.ts !== "undefined" && document.querySelector("#nav button")',timeout=5000);mode='actual local file'
 except Exception as e:
  print('local navigation failed:',str(e)[:300]);mode='injected'
  pg.close();pg=ctx.new_page();pg.on('dialog',lambda d:d.accept());pg.on('pageerror',lambda e:errors.append(str(e)))
  html=(p/'index.html').read_text().replace('<link rel="stylesheet" href="studio.css">','');html=re.sub(r'<script src="[^"]+"></script>','',html);pg.set_content(html);pg.add_style_tag(path=p/'studio.css');
  for f in ['libs/typescript.js','lessons.js','phaser-lessons.js','phaser-runtime.js','studio.js']:pg.add_script_tag(path=p/f)
 pg.locator('#projectSelect').select_option('endless-runner-canvas');pg.wait_for_timeout(400);assert pg.locator('#nav button').count()==5
 pg.screenshot(path=str(outputs/'preview.png'),full_page=True)
 print('mode:',mode,'layout',pg.evaluate('''()=>({title:document.getElementById('title').getBoundingClientRect().toJSON(),nav:document.getElementById('nav').getBoundingClientRect().toJSON(),lesson:document.querySelector('.lesson').clientHeight,scroll:document.querySelector('.lesson').scrollHeight,next:document.getElementById('next').getBoundingClientRect().bottom})'''))
 code=pg.locator('#code'); initial=code.input_value(); personal=initial.replace('// TODO: draw the player here.','ctx.fillStyle = "tomato";\n  ctx.fillRect(PLAYER_X, y, PLAYER_W, PLAYER_H);');code.fill(personal);pg.locator('[data-file="index.html"]').click();h=code.input_value().replace('My Endless Runner','Space Adventure');code.fill(h);pg.locator('[data-file="style.css"]').click();c=code.input_value().replace('background: #f5f8f5','background: lavender');code.fill(c);pg.locator('[data-file="main.ts"]').click();pg.locator('#run').click();pg.wait_for_timeout(350)
 fr=pg.frame_locator('iframe');assert fr.locator('h1').inner_text()=='Space Adventure';assert fr.locator('canvas').evaluate('(c)=>Array.from(c.getContext("2d").getImageData(80,170,1,1).data)')[:3]==[255,99,71]
 pg.locator('#tested').check(); pg.locator('#next').click();assert code.input_value()==personal;assert fr.locator('h1').inner_text()=='Space Adventure';assert pg.locator('#progress').inner_text()=='Lesson 2 of 5';assert not pg.locator('#tested').is_checked()
 # All references and navigation do not mutate actual source.
 pg.locator('summary').filter(has_text='Compare with completed code').click();assert 'function update' in pg.locator('#solution').inner_text();assert code.input_value()==personal
 pg.locator('[data-file="index.html"]').click();assert code.input_value()==h;assert 'My Endless Runner' in pg.locator('#solution').inner_text()
 pg.locator('[data-file="style.css"]').click();assert code.input_value()==c
 pg.locator('[data-file="main.ts"]').click();pg.locator('#nav button').nth(4).click();assert code.input_value()==personal;pg.locator('#nav button').nth(0).click();assert pg.locator('#tested').is_checked();assert code.input_value()==personal
 # Simulate manually entered additive code using source references with personal color kept; no navigation mutation.
 for i in range(1,5):
  pg.locator('#next').click();before=code.input_value();ref=pg.evaluate('(i)=>LESSONS[i].finish',i);assert before==personal;personal=ref.replace('"royalblue"','"tomato"');code.fill(personal);pg.locator('#run').click();pg.wait_for_timeout(160);assert 'transpiled successfully' in pg.locator('#console').inner_text();assert fr.locator('h1').inner_text()=='Space Adventure'
 assert pg.locator('#next').is_disabled();assert fr.locator('canvas').evaluate('(c)=>Array.from(c.getContext("2d").getImageData(80,170,1,1).data)')[:3]==[255,99,71]
 # palette references are non-mutating
 pg.locator('summary').filter(has_text='Color choices').click();assert pg.locator('#palette button').count()==18;pg.locator('#palette button').filter(has_text='seagreen').click();assert code.input_value()==personal
 pg.locator('#colorHex').fill('#8a2be2');assert pg.locator('#hexValue').inner_text()=='#8a2be2';assert code.input_value()==personal
 with pg.expect_download() as d:pg.locator('#save').click()
 save=outputs/'source.json';d.value.save_as(save);saved=json.loads(save.read_text());assert saved['version']==2 and saved['files']['main.ts']==personal and saved['files']['index.html']==h and saved['files']['style.css']==c and saved['tested']['0']
 pg.locator('#export').click()
 with pg.expect_download() as d: pg.locator('#share-download').click()
 pg.locator('#close-share').click()
 out=outputs/'sample-export.html';d.value.save_as(out);assert 'Space Adventure' in out.read_text();export=ctx.new_page();export.set_content(out.read_text());assert export.locator('h1').inner_text()=='Space Adventure';assert export.locator('canvas').evaluate('(c)=>Array.from(c.getContext("2d").getImageData(80,170,1,1).data)')[:3]==[255,99,71]
 # reload persistence if normal file mode, then reimport via saved JSON
 if mode=='actual local file':
  pg.reload();pg.wait_for_function('document.querySelector("#nav button")');pg.locator('#projectSelect').select_option('endless-runner-canvas');assert code.input_value()==personal
 pg.locator('#file').set_input_files(save);pg.wait_for_timeout(400);assert code.input_value()==personal and pg.locator('#progress').inner_text()=='Lesson 5 of 5'
 # v0.1 migration imports current snapshot (not merges older snapshots)
 old={'version':1,'lesson':1,'active':'main.ts','work':{'0':{'index.html':'old','style.css':'old','main.ts':'old'},'1':{'index.html':h,'style.css':c,'main.ts':personal}},'notes':{'1':'old note'}};oldpath=outputs/'legacy.json';oldpath.write_text(json.dumps(old));pg.locator('#file').set_input_files(oldpath);pg.wait_for_timeout(400);assert code.input_value()==personal and pg.locator('#progress').inner_text()=='Lesson 2 of 5'
 # mobile layout and no page-wide overflow
 pg.set_viewport_size({'width':390,'height':844});pg.wait_for_timeout(100);assert pg.evaluate('document.documentElement.scrollWidth <= innerWidth');print('all continuity/color/source/export/migration checks passed; page errors:',errors);b.close()
