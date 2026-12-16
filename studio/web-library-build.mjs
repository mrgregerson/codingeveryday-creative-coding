import {readFile,mkdir,writeFile,rm} from 'node:fs/promises';
import {gunzipSync,inflateSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
export function validateWebLibrary(bytes){
 if(sha(bytes)!=='09cb81e5c7ee67d02a00defce74cd389578fc8dd47e5c4f5ea8e1aec9ca96336')throw Error('Web asset bundle SHA-256 mismatch');
 const bundle=JSON.parse(gunzipSync(bytes,{maxOutputLength:8*1024*1024}));
 if(bundle.version!==1||bundle.files.length!==343)throw Error('Unexpected Web asset inventory');
 const files=new Map();
 for(const f of bundle.files){if(!/^[a-zA-Z0-9_./-]+$/.test(f.path)||f.path.split('/').some(p=>!p||p==='.'||p==='..')||files.has(f.path.toLowerCase()))throw Error('Invalid asset path');const data=Buffer.from(f.base64,'base64');if(sha(data)!==f.sha256)throw Error('Asset checksum mismatch');files.set(f.path.toLowerCase(),{path:f.path,bytes:data});}
 const catalog=JSON.parse(files.get('catalog.json').bytes),paths=new Set();
 if(catalog.version!==1||catalog.entries.length!==324||new Set(catalog.entries.map(e=>e.category)).size!==9)throw Error('Unexpected Web catalog');
 for(const e of catalog.entries){const b=files.get(e.path)?.bytes;
  if(!e.path.startsWith('media/')||e.projectPath!=='assets/'+e.path.slice(6)||!/^assets\/(?:[a-z0-9][a-z0-9_-]*\/)*[a-z0-9][a-z0-9_-]*\.png$/.test(e.projectPath)||paths.has(e.path)||!b||b.length!==e.bytes||sha(b)!==e.sha256||b.length>1000000||b.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||b.readUInt32BE(16)!==e.width||b.readUInt32BE(20)!==e.height||e.width<1||e.height<1||e.width>512||e.height>512||b[24]!==8||b[25]!==6||b[26]||b[27]||b[28])throw Error('Invalid PNG '+e.path);
  let pos=8,parts=[],ended=false;while(pos+12<=b.length){const len=b.readUInt32BE(pos),type=b.toString('ascii',pos+4,pos+8),end=pos+12+len;if(end>b.length||!['IHDR','IDAT','IEND'].includes(type))throw Error('Invalid PNG chunk');if(type==='IDAT')parts.push(b.subarray(pos+8,end-4));if(type==='IEND'){if(len||end!==b.length)throw Error('Invalid PNG end');ended=true;break;}pos=end;}
  const stride=e.width*4+1,expected=stride*e.height,decoded=inflateSync(Buffer.concat(parts),{maxOutputLength:expected});if(!ended||decoded.length!==expected)throw Error('Invalid PNG payload');for(let i=0;i<expected;i+=stride)if(decoded[i]>4)throw Error('Invalid PNG filter');paths.add(e.path);
 }
 return {files,catalog};
}
export async function installWebLibrary(source,dest){const {files}=validateWebLibrary(await readFile(source));await rm(dest,{recursive:true,force:true});await mkdir(dest,{recursive:true});for(const f of files.values()){const url=new URL(f.path,dest);await mkdir(new URL('./',url),{recursive:true});await writeFile(url,f.bytes);}console.log('Installed 324 verified Web Studio PNG images.');}
