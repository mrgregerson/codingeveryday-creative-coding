"""Stage a pinned compiler and its declarations for same-origin, on-demand builds."""
import base64
import hashlib
import io
from pathlib import Path
import json
import tarfile
import time
from urllib.request import urlopen

version = '5.8.3'
digest = 'p1diW6TqL9L07nNxvRMM7hMMw4c5XOo/1ibL4aAIGmSAt9slTE1Xgw5KWuof2uTOvCg9BY7ZRi+GaF+7sfgPeQ=='
for attempt in range(3):
    try:
        with urlopen(f'https://registry.npmjs.org/typescript/-/typescript-{version}.tgz', timeout=60) as response:
            archive = response.read()
        break
    except OSError:
        if attempt == 2:
            raise
        time.sleep(2 ** attempt)
if hashlib.sha512(archive).digest() != base64.b64decode(digest):
    raise ValueError('TypeScript checksum mismatch')

out = Path('dist/compiler')
out.mkdir(parents=True, exist_ok=True)
with tarfile.open(fileobj=io.BytesIO(archive), mode='r:gz') as tar:
    for name in ('lib/typescript.js','LICENSE.txt','ThirdPartyNoticeText.txt'):
        (out / Path(name).name).write_bytes(tar.extractfile('package/'+name).read())
    libs = {Path(name).name:tar.extractfile(name).read().decode('utf-8')
            for name in tar.getnames() if name.startswith('package/lib/lib.') and name.endswith('.d.ts')}
    if not {'lib.es2020.full.d.ts','lib.dom.d.ts'} <= set(libs):
        raise ValueError('Missing TypeScript libraries')
    (out / 'libs.json').write_text(json.dumps(libs), encoding='utf-8')
(out / 'build-worker.js').write_bytes(Path('build-worker.js').read_bytes())
print('Verified TypeScript', version, 'and staged local build files.')
