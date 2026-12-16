// Development only. Supply a local, unpacked @micropython/micropython-webassembly-pyscript@1.29.0-6.
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {files} from './python-assets.js';
const folder=process.argv[2];
if(!folder)throw Error('Pass the path to the unpacked MicroPython package.');
const checked=await Promise.all(Object.entries(files).map(async ([name,hash])=>{
 const bytes=await readFile(join(folder,name));
 if(createHash('sha256').update(bytes).digest('hex')!==hash)throw Error('Unexpected '+name);
 return [name,bytes];
}));
await mkdir('dist/python',{recursive:true});
for(const [name,bytes] of checked)await writeFile('dist/python/'+name,bytes);
