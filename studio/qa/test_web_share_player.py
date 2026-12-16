"""Real Chromium, actual built Web viewer and pinned runtimes, synthetic public API."""
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parent.parent/'dist'
host='https://studio.codingeveryday.com'
api='https://codingeveryday-interactive-studio.pages.dev/api/play'
token='a'*64
plain={'name':'Shared HTML','projectId':'web-blank','files':{'index.html':'<h1 id="heading">Hello</h1><button id="increment">Count</button><p id="count">0</p><p id="isolation"></p><img src="https://outside.test/forbidden">','style.css':'h1{color:rgb(20,100,50)}','script.js':'let n=0;document.querySelector("#increment").onclick=()=>document.querySelector("#count").textContent=++n;let blocked=0;try{parent.document.body.textContent="bad"}catch{blocked++}try{localStorage.setItem("secret","bad")}catch{blocked++}document.querySelector("#isolation").textContent=blocked;fetch("https://outside.test/forbidden").catch(()=>{});'}}
canvas={'name':'Shared Canvas','projectId':'endless-runner-canvas','files':{'index.html':'<canvas id="app" width="200" height="150"></canvas>','style.css':'canvas{display:block}','main.ts':'const canvas=document.querySelector("canvas") as HTMLCanvasElement;const context=canvas.getContext("2d")!;context.fillStyle="rgb(255,99,71)";context.fillRect(0,0,200,150);'}}
phaser={'name':'Shared Phaser','projectId':'endless-runner-phaser','files':{'index.html':'<div id="app"></div>','style.css':'#app{width:100%}','main.ts':'const config: any={type:Phaser.CANVAS,width:200,height:150,parent:"app",audio:{noAudio:true},scene:{create(){this.add.rectangle(100,75,200,150,0x24674d);}}};new Phaser.Game(config);'}}
with sync_playwright() as pw:
 browser=pw.chromium.launch()
 for project in [plain,canvas,phaser,None]:
  ctx=browser.new_context(viewport={'width':1366,'height':768})
  seen=[];outside=[]
  def route(r):
   url=r.request.url
   if url==api:
    if r.request.method=='OPTIONS':
     r.fulfill(status=204,headers={'Access-Control-Allow-Origin':host,'Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'X-Play-Link, X-Play-Kind'})
     return
    assert r.request.headers.get('x-play-kind')=='web'
    assert r.request.headers.get('x-play-link')==token
    assert 'cookie' not in r.request.headers
    seen.append(url)
    r.fulfill(status=200 if project else 404,json={'project':project} if project else {'message':'This link is unavailable.'},headers={'Access-Control-Allow-Origin':host})
   elif url.startswith(host+'/'):
    f=root/url[len(host)+1:].split('?')[0]
    if f.is_dir():f=f/'index.html'
    if not f.is_file():r.fulfill(status=404,body='');return
    mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.txt':'text/plain'}.get(f.suffix,'application/octet-stream')
    r.fulfill(body=f.read_bytes(),content_type=mime)
   else:outside.append(url);r.abort()
  ctx.route('**/*',route)
  p=ctx.new_page()
  p.goto(host+'/shared/#'+token)
  if not project:
   expect(p.locator('#status')).to_contain_text('unavailable')
   assert p.locator('iframe').count()==0
  else:
   expect(p.locator('#title')).to_have_text(project['name'])
   expect(p.locator('iframe')).to_have_attribute('sandbox','allow-scripts')
   f=p.frame_locator('iframe')
   if project is plain:
    expect(f.locator('#heading')).to_have_text('Hello')
    expect(f.locator('#heading')).to_have_css('color','rgb(20, 100, 50)')
    expect(f.locator('#isolation')).to_have_text('2')
    f.locator('#increment').click();expect(f.locator('#count')).to_have_text('1')
    p.locator('#restart').click();expect(f.locator('#count')).to_have_text('0')
    assert not outside,outside
   else:
    expect(f.locator('canvas')).to_be_visible(timeout=15000)
    if project is canvas:assert f.locator('canvas').evaluate('(c)=>Array.from(c.getContext("2d").getImageData(10,10,1,1).data)')[:3]==[255,99,71]
    else:assert f.locator('canvas').evaluate('(c)=>c.width')==200
   p.locator('#stop').click();expect(p.locator('iframe')).to_have_count(0)
   assert p.locator('#code,#online-projects,#cloud-recovery').count()==0
  assert len(seen)==1,seen
  print('Shared Web',project['projectId'] if project else 'unavailable','PASS')
  ctx.close()
 # Actual editor popup and independent HTML download.
 ctx=browser.new_context(accept_downloads=True)
 def editor_route(r):
  if r.request.url.startswith(host+'/'):
   f=root/r.request.url[len(host)+1:].split('?')[0]
   if f.is_dir():f=f/'index.html'
   if f.is_file():r.fulfill(body=f.read_bytes(),content_type={'.js':'text/javascript','.css':'text/css','.html':'text/html','.txt':'text/plain'}.get(f.suffix,'application/octet-stream'));return
  r.abort()
 ctx.route('**/*',editor_route)
 p=ctx.new_page();p.goto(host+'/')
 expect(p.locator('#export')).to_have_text('Share')
 p.locator('#code').fill('<h1>Independent website</h1>')
 p.locator('#export').click()
 expect(p.locator('#share-online')).to_be_visible()
 with p.expect_download() as download:p.locator('#share-download').click()
 with tempfile.TemporaryDirectory() as tmp:
  file=Path(tmp)/'test.html';download.value.save_as(file)
  offline=browser.new_context(offline=True);q=offline.new_page();q.goto(file.as_uri());expect(q.locator('h1')).to_have_text('Independent website');offline.close()
 print('Web Share popup and offline HTML PASS')
 browser.close()
