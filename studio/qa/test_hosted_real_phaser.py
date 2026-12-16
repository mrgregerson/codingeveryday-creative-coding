"""Real-engine browser smoke test. Requires npm ci && npm run build, Playwright Chromium.
No mocks, no student work. Tests run in fresh browser storage."""
import contextlib, functools, http.server, threading, tempfile, json
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent
assert (root/'dist/libs/phaser.min.js').is_file(), 'Run npm run build first'
server=http.server.ThreadingHTTPServer(('127.0.0.1',0), functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(root/'dist')))
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(headless=True)
  context=browser.new_context(accept_downloads=True,viewport={'width':1440,'height':900})
  page=context.new_page()
  page.on('pageerror', lambda error: print('Browser page error:',error))
  page.goto('http://127.0.0.1:'+str(server.server_port)+'/',wait_until='load')
  # Web Studio opens a blank website by design. Select a guided Phaser project first.
  page.locator('#toggle-tutorials').click()
  page.locator('[data-project="endless-runner-phaser"]').click()
  page.locator('#start-guide').click()
  page.locator('#runtimePanel').wait_for(state='visible')
  if not page.locator('#runtimePanel').evaluate('(el) => el.open'):
   page.locator('#runtimePanel summary').click()
  page.locator('#smoke').wait_for()
  page.wait_for_function('!document.getElementById("smoke").disabled',timeout=30000)
  original=page.locator('#code').input_value()
  page.locator('#smoke').click()
  page.wait_for_function('document.getElementById("console").textContent.includes("ready: Phaser game canvas created.")',timeout=16000)
  assert page.locator('#code').input_value()==original
  page.wait_for_function('document.getElementById("console").textContent.includes("Engine test scene created")',timeout=16000)
  if page.locator('#runtimePanel').evaluate('(el) => el.open'):
   page.locator('#runtimePanel summary').click()
  steps=page.evaluate('STUDIO_PHASER_PROJECT.lessons.map(l=>l.complete["main.ts"])')
  for i,source in enumerate(steps):
   page.locator('#show-steps').click()
   page.locator('#nav button').nth(i).click()
   page.locator('#code').fill(source.replace('new Phaser.Game(config);','(window as any).__qaGame = new Phaser.Game(config);'))
   page.locator('#run').click()
   page.wait_for_function('document.getElementById("console").textContent.includes("ready: Phaser game canvas created.")',timeout=16000)
   f=page.frame_locator('iframe')
   f.locator('canvas').wait_for()
   assert f.locator('canvas').count()>=1
   assert 'error:' not in page.locator('#console').inner_text().lower()
   print('Real Phaser checkpoint',i+1,'canvas startup passed')
  page.locator('#code').fill(steps[-1].replace('ENDLESS RUNNER','SPACE ADVENTURE'))
  page.locator('#run').click()
  page.wait_for_function('document.getElementById("console").textContent.includes("ready: Phaser game canvas created.")',timeout=16000)
  saved=page.locator('#code').input_value()
  page.locator('#show-steps').click()
  page.locator('#nav button').nth(0).click()
  assert page.locator('#code').input_value()==saved
  page.locator('#export').click()
  with page.expect_download() as dl: page.locator('#share-download').click()
  page.locator('#close-share').click()
  with tempfile.TemporaryDirectory() as tmp:
   file=Path(tmp)/'index.html'; dl.value.save_as(file)
   offline=browser.new_context(offline=True)
   p=offline.new_page()
   p.goto(file.as_uri(),wait_until='load')
   p.locator('canvas').wait_for(timeout=16000)
   offline.close()
  browser.close()
  print('Real Phaser startup, non-destructive lesson navigation and offline export smoke passed. Manual gameplay/physics acceptance still required.')
finally:
 server.shutdown()
