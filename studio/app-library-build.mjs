import {readFile,mkdir,writeFile,rm} from 'node:fs/promises';
import {gunzipSync,inflateSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const fail=message=>{throw Error(message)};
export function validateAppLibrary(bytes){
 if(sha(bytes)!=='01427e0434ee63d6ba89d70a78285bb48b57bbd7c1cb6820f343ed2d408725a0')fail('App asset bundle SHA-256 mismatch');
 const bundle=JSON.parse(gunzipSync(bytes,{maxOutputLength:8*1024*1024}));
 if(bundle.version!==1||bundle.files.length!==322)fail('Unexpected App asset inventory');
 const files=new Map();
 for(const f of bundle.files){
  if(typeof f.path!=='string'||!/^[A-Za-z0-9_./-]+$/.test(f.path)||f.path.split('/').some(p=>!p||p==='.'||p==='..')||files.has(f.path.toLowerCase()))fail('Invalid asset path');
  const data=Buffer.from(f.base64,'base64');if(sha(data)!==f.sha256)fail('Asset checksum mismatch');
  files.set(f.path.toLowerCase(),{path:f.path,bytes:data});
 }
 const catalog=JSON.parse(files.get('catalog.json').bytes),paths=new Set();
 if(catalog.version!==1||catalog.entries.length!==303||new Set(catalog.entries.map(e=>e.category)).size!==8)fail('Unexpected App catalog');
 for(const e of catalog.entries){
  const b=files.get(e.path)?.bytes;
  if(!e.path.startsWith('media/')||!e.path.endsWith('.png')||paths.has(e.path)||!b||b.length!==e.bytes||sha(b)!==e.sha256||b.length>1000000||b.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||b.readUInt32BE(16)!==e.width||b.readUInt32BE(20)!==e.height||e.width<1||e.height<1||e.width>512||e.height>512||b[24]!==8||b[25]!==6||b[26]||b[27]||b[28])fail('Invalid App PNG: '+e.path);
  let pos=8,compressed=[],ended=false;while(pos+12<=b.length){
    const len=b.readUInt32BE(pos),type=b.toString('ascii',pos+4,pos+8),end=pos+12+len;
    if(end>b.length||!['IHDR','IDAT','IEND'].includes(type))fail('Invalid PNG chunk');
    if(type==='IDAT')compressed.push(b.subarray(pos+8,end-4));
    if(type==='IEND'){if(len||end!==b.length)fail('Invalid PNG ending');ended=true;break;}
    pos=end;
  }
  const stride=e.width*4+1,expected=stride*e.height;
  const decoded=inflateSync(Buffer.concat(compressed),{maxOutputLength:expected});
  if(!ended||decoded.length!==expected)fail('Invalid PNG payload');
  for(let i=0;i<expected;i+=stride)if(decoded[i]>4)fail('Invalid PNG filter');
  paths.add(e.path);
 }
 return {files,catalog};
}
export async function installAppLibrary(source,dest){
 const {files}=validateAppLibrary(await readFile(source));
 await rm(dest,{recursive:true,force:true});await mkdir(dest,{recursive:true});
 for(const f of files.values()){const url=new URL(f.path,dest);await mkdir(new URL('./',url),{recursive:true});await writeFile(url,f.bytes);}
 console.log('Installed 303 verified App Studio PNG images.');
}
