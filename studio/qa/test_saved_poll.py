"""Test built Level 8. Set POLL_PRO_DIST to also check a separately built Pro preview."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from zipfile import ZipFile
from playwright.sync_api import sync_playwright, expect
import os, json

servers=[]
def serve(path):
    s=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=path))
    servers.append(s)
    Thread(target=s.serve_forever,daemon=True).start()
    return f'http://127.0.0.1:{s.server_port}/'

try:
    url=serve(Path(__file__).resolve().parents[1]/'dist')
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'))
        context=browser.new_context(viewport={'width':1366,'height':820})
        context.set_default_timeout(6000)
        errors,workers=[],[]
        context.on('page',lambda p:p.on('pageerror',lambda e: errors.append(str(e))))
        context.on('request',lambda r:workers.append(r.url) if 'poll-worker.js' in r.url else None)
        web=context.new_page()
        web.goto(url)
        web.click('#toggle-tutorials')
        web.click('[data-project="flask-greeting"]')
        web.click('#save-level')
        assert web.evaluate("typeof PollProject === 'undefined'")
        web.click('#nav button')
        web.click('#find-edit')
        code=web.locator('#code')
        expect(code).to_be_focused()
        assert not workers
        assert web.locator('#open-poll-pro').get_attribute('href').endswith('/flask-lab/poll.html')
        def run(page):
            page.click('#run')
            expect(page.locator('.poll-preview select')).to_be_visible(timeout=30000)
        def totals(page,expected):
            expect(page.locator('.poll-preview li')).to_have_text(expected)
        def vote(page,choice):
            page.locator('.poll-preview select').select_option(label=choice)
            page.locator('.poll-preview form button').click()
            expect(page.locator('.poll-preview [role=status]')).to_have_text('You chose '+choice+'.')
        run(web)
        vote(web,'Space')
        totals(web,['Fossils · 0','Space · 1'])
        web.click('#stop')
        run(web)
        totals(web,['Fossils · 0','Space · 0'])
        changed=code.input_value().replace('KEEP_VOTES = False','KEEP_VOTES = True').replace('Which exhibit should we visit?', 'Which activity?').replace('["Fossils","Space"]','["Art", "Coding"]')
        code.fill(changed)
        run(web)
        vote(web,'Coding')
        totals(web,['Art · 0','Coding · 1'])
        web.click('#stop')
        run(web)
        totals(web,['Art · 0','Coding · 1'])
        web.reload()
        web.click('#toggle-tutorials')
        web.click('#resume-guide')
        run(web)
        totals(web,['Art · 0','Coding · 1'])
        print('Level 8 temporary reset, Stop/Run and reload with saving passed.')
        with web.expect_download() as d:
            web.click('#send-design')
        design=d.value.path()
        assert json.loads(design.read_text())=={'kind':'ced-poll-1','question':'Which activity?','choices':['Art','Coding']}
        with web.expect_download() as z:
            web.click('#export')
        with ZipFile(z.value.path()) as bundle:
            assert 'votes.json' not in bundle.namelist()
            assert bundle.read('app.py').decode()==changed
        web.once('dialog',lambda d:d.dismiss())
        web.click('.clear-votes')
        totals(web,['Art · 0','Coding · 1'])
        web.once('dialog',lambda d:d.accept())
        web.click('.clear-votes')
        totals(web,['Art · 0','Coding · 0'])
        code.fill(changed+'\nprint(123)')
        web.click('#run')
        expect(web.locator('#route-state')).to_contain_text('Check line')
        code.fill(changed)
        print('Design only, source ZIP, cancel/clear and unsupported edit checks passed.')
        if os.environ.get('POLL_PRO_DIST'):
            pro=context.new_page()
            pro.goto(serve(os.environ['POLL_PRO_DIST'])+'flask-lab/poll.html')
            pro.set_input_files('#file',str(design))
            expect(pro.locator('#question')).to_have_value('Which activity?')
            pro.click('#add')
            pro.get_by_label('Choice 3',exact=True).fill('Music')
            pro.check('#keep')
            run(pro)
            totals(pro,['Art · 0','Coding · 0','Music · 0'])
            vote(pro,'Music')
            totals(pro,['Art · 0','Coding · 0','Music · 1'])
            with pro.expect_download() as d2:
                pro.click('#save')
            with pro.expect_download() as src:
                pro.click('#python')
            py=src.value.path().read_text()
            compile(py,'app.py','exec')
            assert 'Music' in py and 'KEEP_VOTES = True' in py
            pro.reload()
            pro.set_input_files('#file',str(d2.value.path()))
            pro.check('#keep')
            run(pro)
            totals(pro,['Art · 0','Coding · 0','Music · 1'])
            pro.set_input_files('#file',{'name':'wrong.json','mimeType':'application/json','buffer':b'{"source":"print(123)"}'})
            expect(pro.locator('#notice')).to_contain_text('valid .poll.json')
            for width,height in [(1366,810),(390,844),(320,640)]:
                pro.set_viewport_size(dict(width=width,height=height))
                assert pro.evaluate('document.documentElement.scrollWidth<=innerWidth')
            print('Pro import, remix, fresh totals, local restore, invalid file, Python and layouts passed.')
        # With local storage denied, never report a successful saved vote.
        blocked=browser.new_page()
        blocked.add_init_script('Object.defineProperty(window,"localStorage",{get(){throw new Error("disabled")}})')
        blocked.goto(url)
        blocked.click('#toggle-tutorials')
        blocked.click('[data-project="flask-greeting"]')
        blocked.click('#save-level')
        blocked.click('#nav button')
        blocked.fill('#code',changed)
        blocked.click('#run')
        expect(blocked.locator('#route-state')).to_contain_text('Cannot read local totals')
        expect(blocked.locator('#run')).to_be_enabled()
        print('Storage denial is explained and the editor remains usable.')
        assert not errors, errors
        browser.close()
finally:
    for s in servers:s.shutdown()
