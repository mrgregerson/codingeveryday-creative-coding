"""Exercise the level picker in the built Web Studio. Run after npm run build."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright

dist = Path(__file__).resolve().parents[1] / 'dist'
server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=dist))
Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}/'
categories = {'String art': 4, 'Canvas': 5, 'Phaser': 12, 'Flask': 3}
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'))
        page = browser.new_page(viewport={'width': 1366, 'height': 768})
        page.set_default_timeout(5000)
        errors, downloads = [], []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('request', lambda r: downloads.append(r.url) if '/flask/' in r.url or 'phaser.min.js' in r.url else None)
        page.goto(url)
        click = page.click
        rows = page.locator('#nav button')
        code = page.locator('#code')

        def category(name):
            return page.locator('#learn-cards button').filter(has_text=name)

        click('#toggle-tutorials')
        for width, height in [(1366,768), (1024,768), (768,1024), (390,844), (320,640), (650,360)]:
            page.set_viewport_size(dict(width=width, height=height))
            for name, total in categories.items():
                category(name).click()
                expect(page.locator('#learn-title')).to_have_text(name)
                expect(page.locator('#learn-cards')).to_be_hidden()
                expect(rows).to_have_count(total)
                expect(page.locator('.level-number')).to_have_text([f'Level {k+1}' for k in range(total)])
                assert set(page.locator('.difficulty').all_text_contents()) == {'Beginner', 'Intermediate', 'Challenge'}
                assert all(page.locator('.level-goal').all_text_contents())
                assert page.locator('#learn-picker').evaluate('d => d.scrollWidth <= d.clientWidth + 1')
                assert rows.evaluate_all('bs => bs.every(b => b.scrollWidth <= b.clientWidth + 1 && b.scrollHeight <= b.clientHeight + 1)')
                rows.last.focus()
                expect(rows.last).to_be_in_viewport()
                click('#all-projects')
                expect(category(name)).to_be_focused()
        assert not downloads
        print('Four categories and 24 levels fit at six sizes. Browsing did not load Flask or Phaser.')
        page.set_viewport_size(dict(width=1366, height=768))
        category('Flask').click()
        rows.last.press('Enter')
        expect(page.locator('#progress')).to_have_text('Level 3 of 8')
        original = code.input_value()
        assert '\n@app.get("/about")' in original and '# @app.get("/hello/<name>")' in original
        assert not downloads
        edited = original.replace('Welcome to our museum!', 'Hello, class!')
        assert edited != original
        code.fill(edited)
        click('#tested')
        click('#show-steps')
        expect(rows.last).to_contain_text('Self-checked')
        expect(rows.last).to_have_attribute('aria-current', 'step')
        rows.first.click()
        expect(code).to_have_value(edited)
        click('#show-steps')
        click('#separate-starter')
        rows.nth(1).click()
        assert '# @app.get("/about")' in code.input_value()
        click('#save')
        page.reload()
        click('#toggle-tutorials')
        category('Flask').click()
        expect(rows.first).to_contain_text('Last opened')
        expect(rows.last).to_contain_text('Self-checked')
        rows.last.click()
        expect(code).to_have_value(edited)
        expect(page.locator('#tested')).to_be_checked()
        click('#web-project-menu summary')
        page.select_option('#saved-project', label='Greet a visitor · Level 2 practice — Flask')
        expect(page.locator('#progress')).to_have_text('Level 2 of 8')
        assert '# @app.get("/about")' in code.input_value()
        assert not downloads
        print('Direct entry, keyboard, draft, self-check and separate practice copy passed.')
        # Open every existing starter directly in a new draft through the picker.
        for name, total in categories.items():
            for i in range(total):
                page.evaluate('localStorage.clear()')
                page.reload()
                click('#toggle-tutorials')
                category(name).click()
                rows.nth(i).click()
                expect(page.locator('#progress')).to_have_text(f'Level {i+1} of 8' if name=='Flask' else f'Lesson {i+1} of {total}')
                assert page.evaluate("""i => {
                    const p = [STUDIO_PROJECT,STUDIO_PHASER_PROJECT,STUDIO_PARABOLIC_PROJECT,GreetingLab.profile]
                        .find(p => p.id === localStorage.getItem('codingeveryday.web-studio.last-guide'));
                    const draft = JSON.parse(localStorage.getItem('codingeveryday-studio-prototype-02:'+p.id));
                    return draft.lesson === i && p.files.every(k => draft.files[k] === p.lessons[i].starter[k]);
                }""", i)
        assert not errors, errors
        print('All 24 direct lesson launches matched their starter files.')
        browser.close()
finally:
    server.shutdown()
