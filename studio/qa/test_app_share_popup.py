"""App Studio Share popup and offline HTML export, actual pinned release."""
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parent.parent/'dist'
host='https://studio.codingeveryday.com'
broker='https://codingeveryday-interactive-studio.pages.dev'
with sync_playwright() as pw:
 browser=pw.chromium.launch()
 ctx=browser.new_context(accept_downloads=True,viewport={'width':1366,'height':768})
 def route(r):
  url=r.request.url
  if url.startswith(host+'/app/'):
   path=url[len(host)+1:].split('?')[0]
   f=root/path
   if f.is_dir():f=f/'index.html'
   if not f.is_file():r.fulfill(status=404,body='');return
   mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.txt':'text/plain'}.get(f.suffix,'application/octet-stream')
   r.fulfill(body=f.read_bytes(),content_type=mime)
  elif url==broker+'/workspace.html':r.fulfill(content_type='text/html',body='<p>Test broker</p>')
  else:r.abort()
 ctx.route('**/*',route)
 p=ctx.new_page();p.goto(host+'/app/')
 expect(p.locator('#export')).to_have_text('Share')
 p.locator('#export').click()
 expect(p.locator('#share-options')).to_be_visible()
 expect(p.locator('#share-online')).to_be_visible()
 expect(p.locator('#share-download')).to_be_visible()
 p.locator('#close-share').click()
 expect(p.locator('#share-options')).to_be_hidden()
 # Use the existing example and download the currently edited app.
 p.locator('#project-menu summary').click()
 p.locator('#example').click()
 p.locator('#export').click()
 with p.expect_download() as download:p.locator('#share-download').click()
 expect(p.locator('#share-download-status')).to_contain_text('HTML downloaded')
 with tempfile.TemporaryDirectory() as tmp:
  path=Path(tmp)/'shared.html';download.value.save_as(path)
  offline=browser.new_context(offline=True)
  q=offline.new_page();q.goto(path.as_uri())
  expect(q.locator('[data-id="countButton"]')).to_be_visible(timeout=10000)
  q.locator('[data-id="countButton"]').click()
  expect(q.locator('#stage')).to_contain_text('1')
  offline.close()
 print('App Share popup and offline HTML playback PASS')
 browser.close()
