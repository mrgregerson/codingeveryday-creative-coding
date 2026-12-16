"""Check the actual pinned App entry CSP in Chromium, with no real workspace data."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parent.parent
host='https://studio.codingeveryday.com'
broker='https://codingeveryday-interactive-studio.pages.dev'
html=(root/'dist/app/index.html').read_text()
# Keep the real entry CSP; replace only application script tags with a minimal test entry.
import re
html=re.sub(r'<script\b[^>]*>\s*</script>','',html)
html=html.replace('</body>','<script type="module" src="./test-csp.js"></script></body>')
entry="""window.violations=[];document.addEventListener('securitypolicyviolation',e=>window.violations.push(e.effectiveDirective));const good=document.createElement('iframe');good.id='good';good.src='https://codingeveryday-interactive-studio.pages.dev/workspace.html';document.body.append(good);const bad=document.createElement('iframe');bad.id='bad';bad.src='https://unapproved.example/workspace.html';document.body.append(bad);"""
with sync_playwright() as p:
 browser=p.chromium.launch()
 page=browser.new_page()
 def route(r):
  url=r.request.url
  if url==host+'/app/':r.fulfill(body=html,content_type='text/html')
  elif url==host+'/app/test-csp.js':r.fulfill(body=entry,content_type='text/javascript')
  elif url==broker+'/workspace.html':r.fulfill(body='<p id="ready">Allowed workspace frame</p>',content_type='text/html')
  elif url.startswith(host+'/app/'):r.fulfill(body='',content_type='text/css')
  else:r.abort()
 page.route('**/*',route)
 page.goto(host+'/app/')
 expect(page.frame_locator('#good').locator('#ready')).to_be_visible(timeout=10000)
 page.wait_for_function("window.violations.includes('frame-src')")
 print('App CSP permits exact workspace origin and blocks unapproved iframe')
 browser.close()
