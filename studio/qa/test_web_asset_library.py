"""Real Chromium: project-local image paths, isolated preview, backup, source ZIP and independent HTML."""
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright,expect
import json,zipfile,tempfile
root=Path(__file__).resolve().parent.parent/'dist'
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(server.server_port)+'/'
with sync_playwright() as pw:
 browser=pw.chromium.launch()
 p=browser.new_page(viewport={'width':1440,'height':900},accept_downloads=True)
 p.on('dialog',lambda d:d.accept())
 p.goto(url)
 p.locator('[data-file="script.js"]').click()
 p.locator('#code').fill('var assetURL = "learner variable"; document.body.dataset.legacy = assetURL;')
 p.locator('#run').click()
 expect(p.frame_locator('#framehost iframe').locator('body')).to_have_attribute('data-legacy','learner variable')
 p.locator('#browse-web-assets').click()
 expect(p.locator('#web-asset-count')).to_have_text('324 of 324 images',timeout=15000)
 p.locator('#web-asset-category').select_option('Animals')
 expect(p.locator('#web-asset-count')).to_have_text('10 of 324 images')
 p.locator('#web-asset-search').fill('elephant')
 p.get_by_role('button',name='Add Elephant',exact=True).click()
 expect(p.locator('#web-asset-status')).to_contain_text('Added assets/animals/elephant.png')
 p.locator('#close-web-asset-dialog').click()
 p.locator('#project-assets .web-asset-path').click()
 expect(p.locator('#web-asset-html-example')).to_contain_text('assets/animals/elephant.png')
 p.locator('#close-web-asset-usage').click()
 p.locator('[data-file="index.html"]').click()
 p.locator('#code').fill('<html><body><img id="animal" src="assets/animals/elephant.png"><div id="bg">Background</div><canvas id="canvas" width="100" height="100"></canvas></body></html>')
 p.locator('[data-file="style.css"]').click()
 p.locator('#code').fill('#bg{width:100px;height:100px;background-image:url("./assets/animals/elephant.png")}')
 p.locator('[data-file="script.js"]').click()
 p.locator('#code').fill('const image=new Image(); image.onload=()=>{document.querySelector("canvas").getContext("2d").drawImage(image,0,0,100,100); document.body.dataset.drawn="yes";}; image.src=assetURL("assets/animals/elephant.png");')
 p.locator('#run').click()
 f=p.frame_locator('#framehost iframe')
 expect(f.locator('body')).to_have_attribute('data-drawn','yes',timeout=15000)
 assert f.locator('#animal').evaluate('(e)=>e.complete && e.naturalWidth>0')
 assert f.locator('#bg').evaluate('(e)=>getComputedStyle(e).backgroundImage.includes("data:image/png")')
 assert p.locator('#framehost iframe').get_attribute('sandbox')=='allow-scripts'
 p.locator('#project-name').fill('Image fixture')
 p.locator('#save').click()
 expect(p.locator('#status')).to_contain_text('Saved in this browser')
 saved=p.evaluate("Object.entries(localStorage).filter(([k])=>k.startsWith('codingeveryday.web-studio.v1.')).map(([k,v])=>JSON.parse(v))[0]")
 assert saved['assets']['assets/animals/elephant.png'].startswith('data:image/png;base64,')
 with p.expect_download() as z:p.locator('#download-source-zip').click()
 with zipfile.ZipFile(z.value.path()) as archive:
  assert archive.testzip() is None
  assert 'assets/animals/elephant.png' in archive.namelist()
  assert archive.read('index.html').decode()==saved['files']['index.html']
 p.locator('#export').click()
 with p.expect_download() as d:p.locator('#share-download').click()
 with tempfile.TemporaryDirectory() as tmp:
  path=Path(tmp)/'export.html';d.value.save_as(path)
  offline=browser.new_context(offline=True);q=offline.new_page();q.goto(path.as_uri())
  expect(q.locator('body')).to_have_attribute('data-drawn','yes',timeout=15000)
  assert q.locator('#animal').evaluate('(e)=>e.complete && e.naturalWidth>0')
  offline.close()
 p.locator('#close-share').click()
 if not p.locator('#web-project-menu').evaluate('(e)=>e.open'):p.locator('#web-project-menu summary').click()
 with p.expect_download() as backup:p.locator('#download-project').click()
 backup_data=json.loads(Path(backup.value.path()).read_text())
 assert backup_data['assets']==saved['assets']
 assert backup_data['files']==saved['files']
 p.reload()
 if not p.locator('#web-project-menu').evaluate('(e)=>e.open'):p.locator('#web-project-menu summary').click()
 p.locator('#saved-project').select_option(saved['id'])
 expect(p.locator('#project-assets')).to_contain_text('assets/animals/elephant.png')
 p.locator('#run').click()
 expect(p.frame_locator('#framehost iframe').locator('body')).to_have_attribute('data-drawn','yes',timeout=15000)
 p.set_viewport_size({'width':390,'height':844})
 p.locator('#browse-web-assets').click()
 expect(p.locator('#web-asset-count')).to_have_text('324 of 324 images')
 assert p.locator('#web-asset-dialog').evaluate('(e)=>e.getBoundingClientRect().width<=innerWidth')
 p.locator('#close-web-asset-dialog').click()
 p.set_viewport_size({'width':1440,'height':900})
 p.locator('#file').set_input_files(backup.value.path())
 expect(p.locator('#status')).to_contain_text('Imported Image fixture')
 expect(p.locator('#project-assets')).to_contain_text('assets/animals/elephant.png')
 p.locator('#run').click()
 expect(p.frame_locator('#framehost iframe').locator('body')).to_have_attribute('data-drawn','yes',timeout=15000)
 print('Web Studio asset library: paths, Canvas, CSS, local save/reopen, ZIP and offline HTML PASS')
 browser.close()
server.shutdown()
