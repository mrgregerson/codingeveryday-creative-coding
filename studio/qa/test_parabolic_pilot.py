"""Exercise the built regular Studio from its learner entry point."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import os

from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]
server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=root / 'dist'))
Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'))
        page = browser.new_page(viewport={'width': 1440, 'height': 1000})
        page.on('dialog', lambda dialog: dialog.accept())
        page.goto(f'http://127.0.0.1:{server.server_port}/')
        page.locator('#toggle-tutorials').click()
        def choose(key):
            page.locator(f'[data-project="{key}"]').click()
            page.locator('#start-guide').click()
        choose('parabolic-string-art')
        preview = page.frame_locator('#framehost iframe')
        code = page.locator('#code')
        def tab(name):
            page.locator(f'[data-file="{name}"]').click()
        def edit(old, new):
            source = code.input_value()
            assert old in source
            code.fill(source.replace(old, new, 1))
        def marks(axis, count):
            slider = preview.locator('#n' + str(axis))
            slider.focus()
            slider.press('Home')
            for _ in range(count - 2):
                slider.press('ArrowRight')
        def check_pairs(expected):
            expect(preview.locator('#pairs li')).to_have_text([f'+Y {a} → +X {b}' for a,b in expected])
        expect(preview.locator('h1')).to_have_text('Parabolic String Art — Starter')
        edit('<h1>Parabolic String Art — Starter', '<h1>Blue thread')
        page.locator('#next').click()
        tab('style.css')
        edit('padding:18px','padding:24px')
        edit('main{padding:10px}', 'main{padding:16px}')
        page.locator('#run').click()
        expect(preview.locator('h1')).to_have_text('Blue thread')
        expect(preview.locator('main')).to_have_css('padding-top','16px')
        marks(0,4)
        check_pairs([(1,1),(2,2),(3,3),(4,4)])
        before = preview.locator('[data-string]').first.get_attribute('x2')
        page.locator('#next').click()
        tab('script.js')
        edit('const j=1+Math.round(k*(b-1)', 'const j=1+Math.round((m-1-k)*(b-1)')
        edited_js = code.input_value()
        page.locator('#run').click()
        marks(0,4)
        check_pairs([(1,4),(2,3),(3,2),(4,1)])
        assert preview.locator('[data-string]').first.get_attribute('x2') != before
        page.locator('#previous').click()
        expect(code).to_have_value(edited_js)
        page.locator('#show-steps').click()
        page.locator('#nav button').nth(3).click()
        preview.locator('#lock').uncheck()
        marks(1,3)
        marks(0,5)
        check_pairs([(1,5),(2,4),(2,3),(3,2),(3,1)])
        page.get_by_text('Reflection', exact=True).click()
        page.locator('#reflection').fill('Rounding reuses the middle mark.')
        page.locator('#tested').check()
        page.locator('#project-name').fill('Blue thread pilot')
        page.locator('#save').click()
        page.locator('#web-project-menu summary').click()
        with page.expect_download() as download:
            page.locator('#download-project').click()
        backup = download.value.path()
        page.reload()
        page.locator('#web-project-menu summary').click()
        page.locator('#saved-project').select_option(label='Blue thread pilot — Parabolic String Art')
        def verify_reopen():
            expect(page.locator('#progress')).to_have_text('Lesson 4 of 4')
            expect(page.locator('#tested')).to_be_checked()
            expect(page.locator('#reflection')).to_have_value('Rounding reuses the middle mark.')
            expect(code).to_have_value(edited_js)
            expect(preview.locator('h1')).to_have_text('Blue thread')
            expect(preview.locator('main')).to_have_css('padding-top','16px')
            marks(0,4)
            check_pairs([(1,4),(2,3),(3,2),(4,1)])
        verify_reopen()
        page.reload()
        page.locator('#file').set_input_files(backup)
        verify_reopen()
        for profile, count, definition in [('canvas',5,'STUDIO_PROJECT'),('phaser',12,'STUDIO_PHASER_PROJECT')]:
            page.locator('#browse-lessons').click()
            choose('endless-runner-' + profile)
            page.locator('#show-steps').click()
            expect(page.locator('#nav button')).to_have_count(count)
            for i in range(count):
                if i:
                    page.locator('#show-steps').click()
                page.locator('#nav button').nth(i).click()
                code.fill(page.evaluate(f'{definition}.lessons[{i}].complete["main.ts"]'))
                page.locator('#run').click()
                expect(preview.locator('canvas')).to_be_visible(timeout=20000)
                expect(page.locator('#console')).to_contain_text('ready:',timeout=20000)
                assert 'error:' not in page.locator('#console').text_content().lower()
        print('Passed parabolic edit, endpoint, navigation, local save and backup round trips, 5 Canvas and 12 real Phaser checkpoint previews.')
        browser.close()
finally:
    server.shutdown()
