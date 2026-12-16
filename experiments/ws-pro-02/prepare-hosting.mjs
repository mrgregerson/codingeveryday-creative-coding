import {readFile,writeFile,mkdir,copyFile,readdir} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const expected='0c6c4a09d77f5f1d3ba9549f6d4ac650104245fa8df7c84d1b68e3ca6727810d';
if(createHash('sha256').update(await readFile('package-lock.json')).digest('hex')!==expected)throw Error('Unexpected dependency lockfile; review before publishing.');
const phaser=await readFile('../../studio/libs/phaser.min.js');
if(phaser.length!==1196122||createHash('sha256').update(phaser).digest('hex')!=='e92ddef111ba42e92d316979c732311757093688ea1810591cb7aa2858eba7a7')throw Error('Pinned Phaser runtime mismatch');
await mkdir('dist/managed-runtime',{recursive:true});await writeFile('dist/managed-runtime/phaser.min.js',phaser);
await copyFile('../../studio/libs/Phaser-LICENSE.txt','dist/managed-runtime/Phaser-LICENSE.txt');
execFileSync('python3',['flask-lab/package_lab.py'],{stdio:'inherit'});
const original=await readFile('dist/workbench.html','utf8');
if(!original.includes('id="workbench"')||!original.includes('id="preview-host"'))throw Error('Workbench build missing');
if(original.includes('testing only')||original.includes('class="stage"'))throw Error('Unexpected development title-bar label');
const html=original;
await writeFile('dist/workbench.html',html);await writeFile('dist/index.html',html);
for(const pkg of ['monaco-editor','ace-builds']){
 const dest='dist/licenses/'+pkg;await mkdir(dest,{recursive:true});const names=(await readdir('node_modules/'+pkg,{withFileTypes:true})).filter(x=>x.isFile()&&/^(license|copying)|notice/i.test(x.name)).map(x=>x.name);
 if(!names.some(n=>/^license/i.test(n)))throw Error('Missing license '+pkg);
 for(const n of names)await copyFile('node_modules/'+pkg+'/'+n,dest+'/'+n);
}
await copyFile('PORTABLE-TEST.md','dist/DEVELOPMENT-README.md');
await copyFile('PRIVACY-AND-SAFE-USE.md','dist/PRIVACY-AND-SAFE-USE.md');
await writeFile('dist/_headers',[
 '/*','  X-Robots-Tag: noindex, nofollow, noarchive','  X-Content-Type-Options: nosniff','  Referrer-Policy: no-referrer','  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()',''
].join('\n'));
await writeFile('dist/robots.txt','User-agent: *\nDisallow: /\n');
await writeFile('dist/release.json',JSON.stringify({version:'WS-LANG-02K',verifiedBaseline:'05f7c68d44c58eeb94ec533f155c2156fe06e5b9',candidateParent:'05f7c68d44c58eeb94ec533f155c2156fe06e5b9',hostingCommit:process.env.CF_PAGES_COMMIT_SHA||process.env.GITHUB_SHA||null,developmentOnly:true},null,2)+'\n');
console.log('Professional workbench hosting output prepared in dist; index.html opens full workbench.');

// WS-SQL-01A: standalone preview only. No startup imports.
await mkdir("dist/museum-sqlite",{recursive:true});
for (const asset of ["app.js","index.html","LICENSE","results.sql","sql-wasm.js","starter.sql","worker.js","sql-wasm.wasm"]) {
  await copyFile("museum-sqlite/"+asset, "dist/museum-sqlite/"+asset);
}

// WS-SQL-01B: keep the teaching prototype separate from the Pass A kiosk.
await mkdir("dist/museum-sqlite/results",{recursive:true});
for(const asset of ["index.html","museum.css","practice.js","results.js"]) {
  await copyFile("museum-sqlite/results/"+asset,"dist/museum-sqlite/results/"+asset);
}

await copyFile('museum-sqlite/poll-worker.js','dist/museum-sqlite/poll-worker.js');
