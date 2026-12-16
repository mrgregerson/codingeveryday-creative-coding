"""Run against dist after npm run build. Only test projects in fresh browser contexts."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from zipfile import ZipFile
import os
from playwright.sync_api import sync_playwright, expect

dist = Path(__file__).resolve().parents[1] / 'dist'
server = ThreadingHTTPServer(('127.0.0.1',0), partial(SimpleHTTPRequestHandler,directory=dist))
Thread(target=server.serve_forever,daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}/'
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'))
        page = browser.new_page(viewport=dict(width=1366,height=768))
        page.set_default_timeout(6000)
        errors,requests = [],[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('request',lambda r:requests.append(r.url) if '/flask/' in r.url else None)
        page.goto(url)
        click = page.click
        code = page.locator('#code')
        status = page.locator('#route-state')
        preview = page.locator('.poll-preview')
        totals = preview.locator('li')
        rows = page.locator('#nav button')
        flask = '[data-project="flask-greeting"]'
        click('#toggle-tutorials')
        expect(page.locator(flask)).to_contain_text('8 levels')
        click(flask)
        click('#poll-levels')
        expect(rows.locator('.level-number')).to_have_text(['Level 4','Level 5','Level 6','Level 7'])
        for width,height in [(1366,768),(390,844),(320,640),(650,360)]:
            page.set_viewport_size(dict(width=width,height=height))
            assert page.locator('#learn-picker').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
            assert rows.evaluate_all('rs=>rs.every(r=>r.scrollWidth<=r.clientWidth+1)')
        page.set_viewport_size(dict(width=1366,height=768))
        click('#greeting-levels')
        rows.nth(2).click()
        greeting = code.input_value().replace('Welcome to our museum!', 'Hello, friends!')
        code.fill(greeting)
        click('#next')
        click('#next-flask')
        rows.first.click()
        assert not requests, requests
        def run():
            click('#run')
            expect(status).to_have_text('GET / → 200 OK',timeout=30000)
        def vote(item,expected='POST / → 200 OK'):
            preview.locator('select').select_option(label=item)
            preview.locator('button').click()
            expect(status).to_have_text(expected)
        def edit(before,after):
            text=code.input_value()
            click('#find-edit')
            expect(code).to_be_focused()
            line=code.evaluate("e=>e.value.slice(e.selectionStart).split('\\n')[0]")
            assert before in line, line
            assert code.input_value()==text
            assert before in text
            code.fill(text.replace(before,after))
            run()
        run()
        vote('Space','POST / → 405 METHOD NOT ALLOWED')
        edit('@app.get("/")','@app.route("/", methods=["GET", "POST"])')
        vote('Space')
        expect(preview).to_contain_text('No matching exhibit')
        click('#next')
        edit('"pick"', '"exhibit"')
        vote('Space')
        expect(preview).to_contain_text('Vote received.')
        click('#next')
        edit('Vote received.', 'You chose {{ choice }}.')
        vote('Space')
        expect(preview).to_contain_text('You chose Space.')
        vote('Fossils')
        expect(preview).to_contain_text('You chose Fossils.')
        expect(totals).to_have_text(['Fossils · 0','Space · 0'])
        click('#next')
        edit('# votes[choice]', 'votes[choice]')
        vote('Fossils')
        vote('Fossils')
        vote('Space')
        run()
        expect(totals).to_have_text(['Fossils · 2','Space · 1'])
        print('405, GET, POST, field mapping, Jinja replies and in-memory counts passed.')
        assert sum(req.endswith('flask.zip') for req in requests)==1
        click('#stop')
        run()
        expect(totals).to_have_text(['Fossils · 0','Space · 0'])
        final = code.input_value()
        code.fill(final+'print(123)')
        click('#run')
        expect(status).to_contain_text('Check line')
        expect(preview.locator('button')).to_be_disabled()
        code.fill(final)
        click('#tested')
        click('#next')
        expect(page.locator('#finish-title')).to_contain_text('remember')
        click('#finish-save')
        with page.expect_download() as z:
            click('#export')
        with ZipFile(z.value.path()) as bundle:
            assert bundle.read('app.py').decode()==final
        page.reload()
        click('#toggle-tutorials')
        expect(page.locator('#resume-guide')).to_contain_text('Level 7')
        click('#resume-guide')
        expect(code).to_have_value(final)
        expect(page.locator('#tested')).to_be_checked()
        click('#show-steps')
        click('#greeting-levels')
        click('#start-guide')
        expect(code).to_have_value(greeting)
        print('Reset, validation, Python ZIP, draft recovery and independent greeting passed.')
        for index in range(4):
            page.evaluate('localStorage.clear()')
            page.reload()
            click('#toggle-tutorials')
            click(flask)
            click('#poll-levels')
            rows.nth(index).click()
            expect(page.locator('#progress')).to_have_text(f'Level {index+4} of 8')
            assert code.input_value()==page.evaluate('i=>MuseumPoll.profile.lessons[i].start',index)
        assert not errors,errors
        print('Four direct poll starters passed.')
        browser.close()
finally:
    server.shutdown()
