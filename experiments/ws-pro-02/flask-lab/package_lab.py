"""Stage the fixed lesson, verified Pyodide distribution and Python-only dependencies."""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import shutil
import tarfile
import time
from urllib.request import urlopen
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

root = Path(__file__).resolve().parent
out = root.parent / 'dist' / 'flask-lab'
manifest = json.loads((root / 'bundles.json').read_text())


def download(entry):
    url, expected = entry
    for attempt in range(3):
        try:
            with urlopen(url, timeout=45) as response:
                data = response.read()
            break
        except OSError:
            if attempt == 2:
                raise
            time.sleep(2 ** attempt)
    if sha256(data).hexdigest() != expected:
        raise ValueError('Unexpected dependency digest for ' + url)
    return BytesIO(data)


with ThreadPoolExecutor(max_workers=5) as pool:
    runtime, *wheels = pool.map(download, manifest)

(out / 'package').mkdir(parents=True, exist_ok=True)
with tarfile.open(fileobj=runtime, mode='r:gz') as archive:
    for name in ('pyodide.js', 'pyodide.asm.js', 'pyodide.asm.wasm',
                 'pyodide-lock.json', 'python_stdlib.zip'):
        (out / 'package' / name).write_bytes(archive.extractfile('package/' + name).read())

notices = [(root / 'THIRD-PARTY.txt').read_text()]
with ZipFile(out / 'flask.zip', 'w') as bundle:
    for wheel in wheels:
        with ZipFile(wheel) as archive:
            found = False
            for name in sorted(archive.namelist()):
                if name.endswith('/') or not (name.endswith('.py') or '.dist-info/' in name):
                    continue
                data = archive.read(name)
                if name.lower().endswith('/license.txt'):
                    notices.append(name + '\n' + data.decode())
                    found = True
                bundle.writestr(ZipInfo(name), data, compress_type=ZIP_DEFLATED)
            if not found:
                raise ValueError('Missing package license')
(out / 'notices.txt').write_text('\n\n'.join(notices))
for name in ('app.py', 'tickets.py', 'worker.js', 'poll-project.js', 'poll-worker.js', 'poll.html', 'builder.css', 'builder.js'):
    shutil.copyfile(root / name, out / name)
print('Staged the Flask lesson and verified all eight dependency archives.')
