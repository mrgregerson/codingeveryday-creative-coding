import {readFile,writeFile,mkdir,copyFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const expected='0c6c4a09d77f5f1d3ba9549f6d4ac650104245fa8df7c84d1b68e3ca6727810d';
if(createHash('sha256').update(await readFile('package-lock.json')).digest('hex')!==expected)throw Error('Unexpected dependency lockfile; review before publishing.');
const original=await readFile('dist/workbench.html','utf8');
if(!original.includes('id="workbench"')||!original.includes('id="preview-host"'))throw Error('Workbench build missing');
const html=original.replace('Development · WS-PRO-05B5','Development · WS-PRO-05B5 — testing only');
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
await writeFile('dist/release.json',JSON.stringify({version:'WS-PRO-05B5',verifiedBaseline:'f7ab4b6fd73c11670a5db6d8adca3fb8aa2d480f',candidateParent:'f7ab4b6fd73c11670a5db6d8adca3fb8aa2d480f',hostingCommit:process.env.CF_PAGES_COMMIT_SHA||process.env.GITHUB_SHA||null,developmentOnly:true},null,2)+'\n');
console.log('Professional workbench hosting output prepared in dist; index.html opens full workbench.');
