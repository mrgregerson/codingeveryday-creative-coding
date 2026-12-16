from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread,Lock
from time import perf_counter,sleep
import os,sys,urllib.request,urllib.parse,urllib.error
from playwright.sync_api import sync_playwright
from werkzeug.serving import make_server
from app import app

cases=[('7',200,'Total cost: $28'),('0',200,'Total cost: $0'),('',400,'Enter 0 to 30'),('-1',400,'Enter 0 to 30'),('seven',400,'Enter 0 to 30'),('2.5',400,'Enter 0 to 30'),('30',200,'Total cost: $120'),('31',400,'Enter 0 to 30')]
def start(server):
    Thread(target=server.serve_forever,daemon=True).start()
    return 'http://127.0.0.1:'+str(server.server_port)
server=make_server('127.0.0.1',0,app)
url=start(server)+'/tickets'
assert b'<form' in urllib.request.urlopen(url).read()
for raw,status,msg in cases:
    try:r=urllib.request.urlopen(url,urllib.parse.urlencode({'count':raw}).encode())
    except urllib.error.HTTPError as e:r=e
    assert r.code==status and msg.encode() in r.read()
server.shutdown()
print('CPython',sys.version.split()[0],'local HTTP passed')
root=Path(sys.argv[1])
requests=[]
lock=Lock()
slow=bool(os.getenv("SLOW_LAB"))
class Handler(SimpleHTTPRequestHandler):
    def copyfile(self,source,output):
        if not slow:
            try:return super().copyfile(source,output)
            except (ConnectionResetError,BrokenPipeError):return  # Stop may cancel an in-flight asset.
        sleep(.1)
        while block:=source.read(16384):
            with lock:
                sleep(len(block)/625000)
                output.write(block)
    def log_message(self,*args):pass
    def send_response(self,code,message=None):
        requests.append((self.path,Path(self.translate_path(self.path)).stat().st_size if code==200 and self.path!='/' else 0))
        super().send_response(code,message)
static=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(root)))
base=start(static)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    p=b.new_page()
    p.on('console',lambda m:print(m.text[:1200]))
    p.on('pageerror',lambda e:print(e))
    p.set_default_timeout(55000)
    p.goto(base+'/index.html')
    print('before start',requests)
    assert len(requests)==1
    requests.clear()
    def launch(page):
        t=perf_counter()
        page.click('#start')
        page.wait_for_function("document.querySelector('#status').textContent.includes('request 1') || !document.querySelector('#start').disabled")
        print(page.inner_text('#status'),round(perf_counter()-t,3),sum(v for _,v in requests),requests)
        assert 'GET /tickets → 200' in page.inner_text('#status')
        assert '<form' in page.text_content('pre'), page.text_content('pre')[:500]
        requests.clear()
    launch(p)
    for i,(raw,status,msg) in enumerate(cases,2):
        p.fill('input',raw)
        p.click('form button')
        p.wait_for_function("i=>document.querySelector('#status').textContent.endsWith('request '+i)",arg=i)
        assert f'POST /tickets → {status}' in p.inner_text('#status') and msg in p.inner_text('output')
    print('POST requests to file server',requests)
    assert not requests
    if not slow:
        other=b.new_page()
        other.goto(base+'/index.html')
        requests.clear()
        launch(other)
        assert 'request 9' in p.inner_text('#status')
        other.close()
        print('Separate browser contexts have distinct counters')
    p.click('#reset')
    assert p.input_value('input')=='' and not p.text_content('pre')
    if not slow:
        p.route('**/flask.zip',lambda route:route.abort(),times=1)
        p.click('#start')
        p.wait_for_function("document.querySelector('#status').textContent.includes('failed')")
        assert not p.is_visible('form')
        p.unroute('**/flask.zip')
        requests.clear()
        print('Retry after interrupted bundle')
        launch(p)
        p.click('#reset')
        p.click('#start')
        p.click('#reset')
        p.wait_for_timeout(500)
        assert not p.is_visible('form')
        assert p.inner_text('#status').startswith('Stopped')
    print('GET/POST and reset passed')
    b.close()
