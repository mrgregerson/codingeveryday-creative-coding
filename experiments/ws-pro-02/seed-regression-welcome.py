"""Adapt existing browser fixtures to explicitly opt out of the new default startup page.
No test assertions or production files are changed. Welcome has its own unseeded suite."""
import pathlib,re
for path in pathlib.Path('.').glob('*test.mjs'):
    if path.name in ('welcome-browser-test.mjs','blank-startup-test.mjs'): continue
    source=path.read_text()
    match=re.search(r'await (\w+)\.goto\(',source)
    if not match: continue
    page=match.group(1)
    setup="await "+page+".context().addInitScript(()=>{try{const p=JSON.parse(localStorage.getItem('ced.wspro.layout.v1')||'{}');p.showWelcome=false;localStorage.setItem('ced.wspro.layout.v1',JSON.stringify(p))}catch{}});"
    path.write_text(source[:match.start()]+setup+source[match.start():])
