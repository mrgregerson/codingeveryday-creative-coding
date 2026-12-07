import { cp, readdir, readFile, lstat, appendFile } from 'node:fs/promises';
import { join, resolve, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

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
  const headerPath = join(out, '_headers');
  const headers = await readFile(headerPath, 'utf8');
  if (headers.includes('/app/runtime-worker.js')) throw Error('Duplicate App Studio worker header rule.');
  await appendFile(headerPath, '\n/app/runtime-worker.js\n  Content-Security-Policy: default-src \'none\'; script-src \'none\'; connect-src \'none\'\n');
  console.log('Published App Studio (' + expected.length + ' files, ' + manifest.commit + ') at dist/app/.');
}
