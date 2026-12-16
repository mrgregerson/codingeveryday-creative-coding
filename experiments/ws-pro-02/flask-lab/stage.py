"""Build a disposable set of static lab files outside the repository."""
from pathlib import Path
import shutil,sys,zipfile,json
base=Path(__file__).resolve().parent
deps,runtime,out=map(Path,sys.argv[1:])
assert json.loads((runtime/'package.json').read_text())['version']=='0.29.3'
(out/'package').mkdir(parents=True,exist_ok=True)
for name in ['pyodide.js','pyodide.asm.js','pyodide.asm.wasm','pyodide-lock.json','python_stdlib.zip']:
    shutil.copy(runtime/name,out/'package')
for name in ['index.html','worker.js','tickets.py','app.py']:
    shutil.copy(base/name,out)
with zipfile.ZipFile(out/'flask.zip','w',zipfile.ZIP_DEFLATED) as z:
    for path in sorted(deps.rglob('*')):
        if path.is_file() and (path.suffix=='.py' or '.dist-info' in str(path.parent)):
            z.write(path,path.relative_to(deps))
