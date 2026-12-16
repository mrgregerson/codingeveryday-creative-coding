"""Exercise image selection, short references, portable HTML and old project paths."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from zipfile import ZipFile
import json
import os

from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1] / 'dist'
server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=root))
Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}/'
path = 'assets/animals/elephant.png'
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'))
        page = browser.new_page()
        page.set_default_timeout(6000)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(url)
        page.click('#browse-web-assets')
        cards = page.locator('#web-asset-grid button')
        expect(cards).to_have_count(324)
        labels = cards.locator('span').all_text_contents()
        assert len(set(labels)) == 324 and 'elephant' in labels
        for width, height in [(1366,768),(1024,768),(768,1024),(390,844),(320,640),(650,360)]:
            page.set_viewport_size(dict(width=width,height=height))
            assert page.locator('#web-asset-grid').evaluate("""grid=>{
              const cards=[...grid.children];
              return grid.scrollWidth<=grid.clientWidth+1 && cards.every((card,i)=>{
                const r=card.getBoundingClientRect();
                const img=card.querySelector('img').getBoundingClientRect();
                const label=card.querySelector('span').getBoundingClientRect();
                const prev=cards[i-1]?.getBoundingClientRect();
                return img.top>=r.top && img.bottom<label.top && label.bottom<=r.bottom
                  && card.scrollWidth<=card.clientWidth+1 && card.scrollHeight<=card.clientHeight+1
                  && (!prev || prev.right<=r.left-8 || prev.bottom<=r.top-8);
              });
            }"""), width
        print('All 324 cards fit at six viewport sizes.')
        page.set_viewport_size(dict(width=1024,height=768))
        page.fill('#web-asset-search','elephant')
        expect(cards).to_have_count(1)
        cards.first.click()
        expect(cards.first).to_be_disabled()
        expect(page.locator('#web-asset-status')).to_contain_text('Added elephant')
        page.click('#close-web-asset-dialog')
        thumb=page.locator('.web-asset-path')
        expect(thumb).to_have_text('elephant')
        assert thumb.locator('img').evaluate('async img=>{await img.decode();return img.naturalWidth>0}')
        thumb.click()
        expect(page.locator('#web-asset-file')).to_have_text(path)
        for example in ['html','css','js','phaser']:
            expect(page.locator('#web-asset-'+example+'-example')).to_contain_text('"elephant"')
        page.click('#close-web-asset-usage')
        page.fill('#code', '<img id="short" src="elephant"><img id="old" src="./'+path+'"><div id="bg">CSS</div>')
        for name,code in [('style.css','#bg{background-image:url("elephant")}'),
                          ('script.js','const im=new Image();im.id="js";im.src=assetURL("elephant");document.body.append(im)')]:
            page.click('[data-file="'+name+'"]')
            page.fill('#code',code)
        def verify(doc):
            expect(doc.locator('img')).to_have_count(3)
            assert doc.locator('img').evaluate_all("""async imgs=>{
              await Promise.all(imgs.map(i=>i.decode()));
              return imgs.every(i=>i.naturalWidth>0&&i.src===imgs[0].src&&i.src.startsWith('data:image/png'));
            }""")
            assert doc.locator('#bg').evaluate("e=>getComputedStyle(e).backgroundImage.includes('data:image/png')")
        page.click('#run')
        verify(page.frame_locator('#framehost iframe'))
        print('HTML, CSS, JavaScript and old path all resolved.')
        page.click('#save')
        def download(selector):
            with page.expect_download() as dl:
                page.click(selector)
            return dl.value.path()
        with ZipFile(download('#download-source-zip')) as z:
            assert 'elephant  =  '+path in z.read('IMAGE-PATHS.txt').decode()
            assert z.read(path)==(root/'web-asset-library/media/animals/elephant.png').read_bytes()
        page.click('#export')
        html=download('#share-download')
        page.click('#close-share')
        site=browser.new_page()
        site.set_content(html.read_text())
        verify(site)
        page.click('#web-project-menu summary')
        backup=download('#download-project')
        assert list(json.loads(backup.read_text())['assets'])==[path]
        page.reload()
        page.click('#web-project-menu summary')
        page.select_option('#saved-project',index=1)
        expect(thumb).to_have_text('elephant')
        verify(page.frame_locator('#framehost iframe'))
        clean=browser.new_page()
        clean.goto(url)
        clean.set_input_files('#file',backup)
        expect(clean.locator('.web-asset-path')).to_have_text('elephant')
        verify(clean.frame_locator('#framehost iframe'))
        clean.once('dialog', lambda d:d.accept())
        clean.get_by_role('button',name='Remove elephant').click()
        expect(clean.locator('.web-asset-path')).to_have_count(0)
        assert page.evaluate("""()=>{
          const a='assets/animals/elephant.png',b='assets/other/elephant.png';
          const r=STUDIO_WEB_ASSETS.references({[a]:1,[b]:2});
          return r[a]===a && r[b]===b;
        }""")
        assert not errors,errors
        print('Source ZIP, HTML export, local save, clean backup import, removal and collision handling passed.')
        browser.close()
finally:
    server.shutdown()
