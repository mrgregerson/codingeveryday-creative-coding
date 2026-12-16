"""Run after npm run build with Python Playwright and Chromium."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from zipfile import ZipFile
import os
import json

from playwright.sync_api import sync_playwright, expect

dist = Path(__file__).resolve().parents[1] / 'dist'
requests = []
class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path.startswith('/flask/'):
            requests.append(self.path)
        try:
            return super().do_GET()
        except (BrokenPipeError,ConnectionResetError):
            pass  # Stopping an in-flight worker cancels local asset requests.

server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=dist))
Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}/'
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'))
        page = browser.new_page(viewport={'width': 1366, 'height': 768})
        page.set_default_timeout(6000)
        errors = []
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(url)
        choose = '[data-project="flask-greeting"]'
        click = page.click
        code = page.locator('#code')
        click('#toggle-tutorials')
        expect(page.locator('#learn-cards button')).to_have_count(4)
        click(choose)
        page.keyboard.press('Escape')
        expect(page.locator('#toggle-tutorials')).to_be_focused()
        code.fill('<h1>Unsaved</h1>')
        click('#run')
        click('#toggle-tutorials')
        click(choose)
        page.once('dialog', lambda d:d.dismiss())
        click('#start-guide')
        page.keyboard.press('Escape')
        expect(code).to_have_value('<h1>Unsaved</h1>')
        expect(page.frame_locator('#framehost iframe').locator('h1')).to_have_text('Unsaved')
        click('#toggle-tutorials')
        click(choose)
        page.once('dialog',lambda d:d.accept())
        click('#start-guide')
        source = code.input_value().replace('Welcome!', 'Welcome to our museum!')
        code.fill(source)
        click('#next')
        assert code.input_value() == source
        click('#previous')
        assert not requests, requests
        assert page.is_disabled('#auto')
        print('Picker cancellation preserved live edit. No runtime on browse, select, edit or navigation.')
        result = page.locator('#route-state')
        def visit(path, status, text):
            page.fill('#route',path)
            click('#run')
            expect(result).to_contain_text(str(status),timeout=30000)
            expect(page.locator('#framehost h2')).to_have_text(text)
        visit('/',200,'Welcome to our museum!')
        assert '/flask/flask.zip' in requests
        loaded = requests.copy()
        click('#next')
        visit('/about',404,'No matching route')
        source=source.replace('# @app.get("/about")','@app.get("/about")')
        code.fill(source)
        visit('/about',200,'Our museum')
        click('#show-steps')
        page.locator('#nav button').nth(2).click()
        source=source.replace('# @app.get','@app.get')
        code.fill(source)
        visit('/hello/Sam',200,'Hello, Sam!')
        visit('/hello/Jo',200,'Hello, Jo!')
        visit('/abotu',404,'No matching route')
        visit('/',200,'Welcome to our museum!')
        code.fill(source+'print("unsupported")')
        click('#run')
        expect(result).to_contain_text('Check line')
        expect(page.locator('#framehost h2')).to_have_text('Welcome to our museum!')
        code.fill(source)
        page.fill('#route','https://example.org')
        click('#run')
        expect(result).to_contain_text('local path')
        assert loaded==requests
        print('Real Flask 200/404, path parameter, controlled edits, last response and reuse passed.')
        click('#next')
        expect(page.locator('#finish-guide')).to_be_visible()
        click('#return-guide')
        click('#tested')
        page.get_by_text('Reflection',exact=True).click()
        page.fill('#reflection','The address chooses the function.')
        click('#save')
        with page.expect_download() as z:
            click('#export')
        with ZipFile(z.value.path()) as bundle:
            assert bundle.read('app.py').decode()==source
        click('#web-project-menu summary')
        with page.expect_download() as d:
            click('#download-project')
        backup=d.value.path()
        assert json.loads(backup.read_text())['files']=={'app.py':source}
        page.reload()
        click('#toggle-tutorials')
        click('#resume-guide')
        def restored():
            expect(code).to_have_value(source)
            expect(page.locator('#tested')).to_be_checked()
            expect(page.locator('#progress')).to_have_text('Level 3 of 8')
            expect(page.locator('#reflection')).to_have_value('The address chooses the function.')
            assert requests==loaded
        restored()
        page.reload()
        click('#web-project-menu summary')
        page.select_option('#saved-project',index=1)
        restored()
        page=browser.new_page()
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_default_timeout(6000)
        click=page.click
        code=page.locator('#code')
        result=page.locator('#route-state')
        page.goto(url)
        page.set_input_files('#file',backup)
        restored()
        print('Local save, Continue, source ZIP and fresh-profile JSON including self-check passed.')
        for width,height in [(1366,768),(1024,768),(768,1024),(390,844),(320,640)]:
            page.set_viewport_size(dict(width=width,height=height))
            # Wait for the responsive guide to switch modes before inspecting its footer.
            page.wait_for_function("small => document.querySelector('.web-workspace').classList.contains('compact-guide') === small", arg=width<=1000)
            if width<=1000 and not page.is_visible('#tutorials'):
                click('#current-step')
            expect(page.locator('#next')).to_be_visible()
            page.wait_for_function("() => document.querySelector('#next').getBoundingClientRect().bottom <= innerHeight+1")
            footer=page.locator('#next').bounding_box()
            print(width,footer)
            assert footer['y']+footer['height']<=height+1
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            if width<=1000:
                click('#guide-code')
                expect(code).to_be_visible()
                click('#view-preview')
                expect(page.locator('#route')).to_be_visible()
                click('#current-step')
            assert code.input_value()==source
        page.set_viewport_size(dict(width=1366,height=768))
        page.route('**/flask/flask.zip',lambda r:r.abort(),times=1)
        click('#run')
        expect(result).to_contain_text('retry',timeout=30000)
        visit('/hello/Ari',200,'Hello, Ari!')
        click('#next')
        click('#finish-save')
        expect(page.locator('#status')).to_contain_text('Saved in this browser')
        click('#stop')
        click('#run')
        click('#stop')
        expect(page.locator('#framehost')).to_contain_text('stopped')
        assert code.input_value()==source
        page.once('dialog',lambda d:d.accept())
        click('#reset')
        expect(page.locator('#export')).to_have_text('Share')
        assert not errors,errors
        print('Five layouts, aborted download, retry, Stop and exit passed.')
        browser.close()
finally:
    server.shutdown()
