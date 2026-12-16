import { cp, readdir, readFile, lstat, appendFile, rm } from 'node:fs/promises';
import { join, resolve, relative, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';

import { installAppLibrary } from './app-library-build.mjs';

// Publish a pinned, editor-only App Studio release. Keep development repositories independent.
export async function publishAppStudio(release = fileURLToPath(new URL('./app-release/', import.meta.url)), output = fileURLToPath(new URL('./dist/', import.meta.url)), manifest = null) {
  manifest ??= JSON.parse(await readFile(new URL('./app-release-manifest.json', import.meta.url), 'utf8'));
  const root = resolve(release);
  const out = resolve(output);
  const found = [];
  if (!(await lstat(root)).isDirectory() || (await lstat(root)).isSymbolicLink()) throw Error('App Studio release must be a real directory.');
  async function visit(dir) {
    for (const item of await readdir(dir, { withFileTypes: true })) {
      const file = join(dir, item.name);
      if (item.isSymbolicLink()) throw Error('App Studio release contains a symlink: ' + item.name);
      if (item.isDirectory()) await visit(file);
      else if (item.isFile()) found.push(relative(root, file).split(sep).join('/'));
      else throw Error('Unexpected App Studio release entry: ' + item.name);
    }
  }
  await visit(root);
  const expected = Object.keys(manifest.files).sort();
  if (JSON.stringify(found.sort()) !== JSON.stringify(expected)) throw Error('App Studio release contents do not match the manifest.');
  for (const name of expected) {
    const bytes = await readFile(join(root, name));
    const sha = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
    if (bytes.length !== manifest.files[name].size || sha !== manifest.files[name].sha) throw Error('App Studio release checksum mismatch: ' + name);
  }
  const html = await readFile(join(root, 'index.html'), 'utf8');
  for (const match of html.matchAll(/(?:src|href)="\.\/([^"]+)"/g)) {
    if (!manifest.files[match[1]]) throw Error('Missing App Studio entry asset: ' + match[1]);
  }
  for (const required of ['index.html', 'runtime-worker.js', 'export-runtime.js', 'src/main.js', 'src/projects.js', 'src/preview.css', 'licenses/Code.org-NOTICE.txt', 'licenses/Code.org.txt', 'licenses/Droplet.txt', 'licenses/JS-Interpreter.txt']) {
    if (!manifest.files[required]) throw Error('Missing required App Studio file: ' + required);
  }
  await lstat(join(out, 'index.html'));
  await cp(root, join(out, 'app'), {recursive:true, errorOnExist:true, force:false});
  if(manifest.packedLibrary){
    const packed=manifest.packedLibrary;
    if(packed.path!=='asset-library.bundle.gz'||!manifest.files[packed.path]||packed.files!==322)throw Error('Invalid packed App image library manifest.');
    const source=new URL('./asset-library.bundle.gz',pathToFileURL(join(root,'index.html')));
    if(createHash('sha256').update(await readFile(source)).digest('hex')!==packed.sha256)throw Error('Packed App library checksum mismatch.');
    await installAppLibrary(source,pathToFileURL(join(out,'app','asset-library')+sep));
    await rm(join(out,'app',packed.path));
  }
  const headerPath = join(out, '_headers');
  const headers = await readFile(headerPath, 'utf8');
  if (headers.includes('/app/runtime-worker.js')) throw Error('Duplicate App Studio worker header rule.');
  await appendFile(headerPath, '\n/app/runtime-worker.js\n  Content-Security-Policy: default-src \'none\'; script-src \'none\'; connect-src \'none\'\n');
  console.log('Published App Studio (' + expected.length + ' files, ' + manifest.commit + ') at dist/app/.');
}
