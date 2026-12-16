import {execFileSync} from 'node:child_process';
import { mkdir, copyFile, readFile, writeFile, rm, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { publishAppStudio } from './integrate-app.mjs';
import { installWebLibrary } from './web-library-build.mjs';
const require=createRequire(import.meta.url);
const phaserHash='e92ddef111ba42e92d316979c732311757093688ea1810591cb7aa2858eba7a7';
const runtime=await readFile('libs/phaser.min.js').catch(()=>{throw Error('Missing official Phaser 3.90.0 runtime at libs/phaser.min.js. Do not deploy without it.');});
if(createHash('sha256').update(runtime).digest('hex')!==phaserHash)throw Error('Phaser runtime checksum mismatch.');
const tsDir=new URL('./node_modules/typescript/',import.meta.url);
let compiler,license,notices;
try {if(require('typescript').version!=='5.8.3')throw Error('Compiler version mismatch'); compiler=new URL('lib/typescript.js',tsDir);license=new URL('LICENSE.txt',tsDir);notices=new URL('ThirdPartyNoticeText.txt',tsDir);await stat(compiler);}
catch(e){if(process.env.STUDIO_USE_LOCAL_COMPILER!=='1')throw e; if(require('./libs/typescript.js').version!=='5.8.3')throw Error('Local TypeScript mismatch');compiler='libs/typescript.js';license='libs/TypeScript-LICENSE.txt';notices='libs/TypeScript-ThirdPartyNotice.txt';}
await rm('dist',{recursive:true,force:true});await mkdir('dist/libs',{recursive:true});
for(const f of ['index.html','learn.css','poll.js','greeting.js','studio.css','studio.js','web-assets.js','web-asset-picker.js','workspace-client.js','workspace-protocol.js','lessons.js','phaser-lessons.js','parabolic-source.js','parabolic-lessons.js','phaser-runtime.js','codingeveryday-robot-favicon.png','_headers'])await copyFile(f,'dist/'+f);
for(const f of ['phaser.min.js','Phaser-LICENSE.txt'])await copyFile('libs/'+f,'dist/libs/'+f);
execFileSync('python3',['flask/package_lab.py'],{stdio:'inherit'});
await copyFile(compiler,'dist/libs/typescript.js');await copyFile(license,'dist/libs/TypeScript-LICENSE.txt');await copyFile(notices,'dist/libs/TypeScript-ThirdPartyNotice.txt');
console.log('Studio 0.4 static dist built with verified Phaser and TypeScript 5.8.3.');

await installWebLibrary(new URL('./asset-bundles/web-visual-library.json.gz',import.meta.url),new URL('./dist/web-asset-library/',import.meta.url));
await publishAppStudio();
 
// Apply host branding to the validated copy, leaving the pinned App Studio release intact.
const appPage = new URL('./dist/app/index.html', import.meta.url);
const appSource = await readFile(appPage, 'utf8');
if (!/<\/head>/i.test(appSource)) throw Error('Missing App Studio document head.');
await writeFile(appPage, appSource.replace(/<\/head>/i, '<link rel="icon" type="image/png" sizes="64x64" href="/codingeveryday-robot-favicon.png"></head>'));

// The interactive editor remains on a separate origin during its runtime audit.
await mkdir('dist/interactive',{recursive:true});
await copyFile('interactive/index.html','dist/interactive/index.html');
console.log('Published Game Studio preview entry at dist/interactive/.');

await mkdir('dist/shared',{recursive:true});
for(const f of ['index.html','player.css','player.js'])await copyFile('shared/'+f,'dist/shared/'+f);

// WS-SQL-01A: standalone preview only. No startup imports.
await mkdir("dist/museum-sqlite",{recursive:true});
for (const asset of ["app.js","index.html","LICENSE","results.sql","sql-wasm.js","starter.sql","worker.js","sql-wasm.wasm"]) {
  await copyFile("museum-sqlite/"+asset, "dist/museum-sqlite/"+asset);
}

// WS-SQL-01B: keep the teaching prototype separate from the Pass A kiosk.
await mkdir("dist/museum-sqlite/lesson",{recursive:true});
for(const asset of ["index.html","museum.css","practice.js","lesson.js"]) {
  await copyFile("museum-sqlite/lesson/"+asset,"dist/museum-sqlite/lesson/"+asset);
}

await mkdir('dist/museum-sqlite/build',{recursive:true});
for(const asset of ['poll-host.js'])await copyFile('museum-sqlite/build/'+asset,'dist/museum-sqlite/build/'+asset);
await copyFile('museum-sqlite/poll-worker.js','dist/museum-sqlite/poll-worker.js');

await writeFile('dist/museum-sqlite/build/index.html','<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=../../?learn=museum-picks"><title>Museum Picks</title><a href="../../?learn=museum-picks">Open Museum Picks in Web Studio</a>');
