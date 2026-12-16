"""Check the shared rule in the existing Python-mode workbench."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,os,json
source=Path(__file__).with_name('tickets.py').read_text()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    page=browser.new_page()
    page.set_default_timeout(10000)
    requests=[]
    page.on('request',lambda r:requests.append(r.url) if '/python/' in r.url else None)
    page.goto(sys.argv[1])
    page.on('dialog',lambda d:d.accept())
    def edit(code):
        page.set_input_files('#import-file',dict(name='project.json',mimeType='application/json',
            buffer=json.dumps({'main.py':code}).encode()))
        page.wait_for_function("!document.querySelector('#import-file').files.length")
        page.wait_for_selector('#python-run')
    edit(source+'\nprint([total(s) for s in ["7","0","","-1","seven","2.5","30","31"]])')
    assert not requests
    page.click('#python-run')
    page.wait_for_selector('#python-run:enabled')
    result=page.inner_text('#python-output')
    print(result,requests)
    assert result.strip()=='[28, 0, None, None, None, None, 120, None]'
    edit('import flask')
    page.click('#python-run')
    page.wait_for_selector('#python-run:enabled')
    result=page.inner_text('#python-output')
    print(result)
    assert 'ImportError' in result and len(requests)==2
    browser.close()
