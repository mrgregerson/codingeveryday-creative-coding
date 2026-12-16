import {PHASER_PATH,PHASER_MARKER,PHASER_BYTES,usesPhaser,requirePhaserLicense,verifyPhaserBytes,verifiedPhaserText} from './managed-phaser.js';
import {ProjectTree,validatePath} from './project-tree.js';
import {validateProject,projectName} from './project-store.js';
import {mediaMime,encodeImage,decodeImage} from './media-codec.js';
import {validateSvgBytes} from './svg-image-profile.js';
export const ZIP_LIMIT=8_000_000,EXPANDED_LIMIT=6_000_000;
const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});
const table=Uint32Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0});
export function crc32(bytes){let c=0xffffffff;for(const b of bytes)c=table[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0}
const allowed=/\.(html?|css|m?js|ts|json|txt|md|svg|xml|csv|webmanifest)$/i;
function textPath(path){if(!allowed.test(path)&&!(import.meta.env?.MODE==='python'&&/\.py$/i.test(path)))throw Error('Unsupported file type in ZIP: '+path+'. Only web/text source is supported in this pass.');}
function assertText(s){if(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(s))throw Error('Binary or unsupported control characters in source.');}
function fail(message){throw Error('Invalid or unsupported ZIP: '+message)}
function concat(parts){const a=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let i=0;for(const p of parts){a.set(p,i);i+=p.length}return a}
export function exportZip(project,runtime=null){
 const p=validateProject(project),parts=[],central=[];let offset=0;const files=Object.fromEntries(p.entries.filter(n=>n.kind==='file'&&!n.asset).map(n=>[n.path,n.text]));const managed=usesPhaser(files);if(managed)requirePhaserLicense(files);
 for(const n of p.entries){const folder=n.kind==='folder';if(!folder&&!n.asset){textPath(n.path);assertText(n.text);if(/\.svg$/i.test(n.path))validateSvgBytes(enc.encode(n.text))}
  const path=enc.encode(n.path+(folder?'/':'')),bytes=folder?new Uint8Array():n.asset?decodeImage(n.path,n.asset):enc.encode(managed&&n.path===PHASER_PATH?verifiedPhaserText(runtime):n.text),crc=crc32(bytes);
  const local=new Uint8Array(30+path.length),l=new DataView(local.buffer);l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint16(6,0x800,true);l.setUint16(12,33,true);l.setUint32(14,crc,true);l.setUint32(18,bytes.length,true);l.setUint32(22,bytes.length,true);l.setUint16(26,path.length,true);local.set(path,30);
  const entry=new Uint8Array(46+path.length),c=new DataView(entry.buffer);c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x800,true);c.setUint16(14,33,true);c.setUint32(16,crc,true);c.setUint32(20,bytes.length,true);c.setUint32(24,bytes.length,true);c.setUint16(28,path.length,true);c.setUint32(38,folder?16:0,true);c.setUint32(42,offset,true);entry.set(path,46);parts.push(local,bytes);central.push(entry);offset+=local.length+bytes.length;
 }
 const size=central.reduce((n,x)=>n+x.length,0),end=new Uint8Array(22),v=new DataView(end.buffer);v.setUint32(0,0x06054b50,true);v.setUint16(8,p.entries.length,true);v.setUint16(10,p.entries.length,true);v.setUint32(12,size,true);v.setUint32(16,offset,true);const zip=concat([...parts,...central,end]);if(zip.length>ZIP_LIMIT)fail('archive exceeds size limit');return zip
}
async function inflate(bytes,size){
 if(typeof DecompressionStream!=='function')fail('this browser cannot decompress ZIP files');
 let reader;try{reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();const parts=[];let total=0;while(true){const {value,done}=await reader.read();if(done)break;total+=value.length;if(total>size||total>EXPANDED_LIMIT){await reader.cancel();fail('expanded entry exceeds declared size')}parts.push(value)}if(total!==size)fail('expanded size mismatch');return concat(parts)}finally{reader?.releaseLock()}
}
export async function importZip(input,name='Imported website'){
 const a=input instanceof Uint8Array?input:new Uint8Array(input);if(a.length>ZIP_LIMIT||a.length<22)fail('archive size');const v=new DataView(a.buffer,a.byteOffset,a.byteLength);
 const u16=i=>v.getUint16(i,true),u32=i=>v.getUint32(i,true);
 let end=-1;for(let i=a.length-22;i>=Math.max(0,a.length-65557);i--)if(u32(i)===0x06054b50&&i+22+u16(i+20)===a.length){end=i;break}
 if(end<0)fail('end record missing');const count=u16(end+10),size=u32(end+12),start=u32(end+16);
 if(u16(end+4)||u16(end+6)||u16(end+8)!==count||count>200||start+size!==end)fail('split, ZIP64, invalid directory or entry limit');
 let cursor=start,total=0;const seen=new Set(),records=[],ranges=[];
 for(let i=0;i<count;i++){
  if(cursor+46>end||u32(cursor)!==0x02014b50)fail('central directory entry');
  const made=u16(cursor+4),flags=u16(cursor+8),method=u16(cursor+10),crc=u32(cursor+16),compressed=u32(cursor+20),expanded=u32(cursor+24),nl=u16(cursor+28),xl=u16(cursor+30),cl=u16(cursor+32),disk=u16(cursor+34),external=u32(cursor+38),off=u32(cursor+42),next=cursor+46+nl+xl+cl;
  if(next>end||!nl||disk||flags&~0x080e||![0,8].includes(method))fail('unsupported encryption, flags or compression');
  const mode=external>>>16,kind=mode&0xf000;if((made>>>8)===3&&kind&&kind!==0x8000&&kind!==0x4000)fail('symlink or special file');
  const pathRaw=dec.decode(a.subarray(cursor+46,cursor+46+nl)),folder=pathRaw.endsWith('/'),path=pathRaw.replace(/\/$/,'');validatePath(path);if(seen.has(path.toLowerCase()))fail('duplicate path '+path);seen.add(path.toLowerCase());
  if(folder){if(expanded!==0)fail('directory contains data')}else{if(!mediaMime(path))textPath(path);if(expanded>1_000_000&&(path!==PHASER_PATH||expanded!==PHASER_BYTES))fail('entry exceeds expanded byte limit')}
  total+=expanded;if(total>EXPANDED_LIMIT)fail('expanded archive exceeds limit');
  if(off+30>start||u32(off)!==0x04034b50||u16(off+6)!==flags||u16(off+8)!==method)fail('local header mismatch');
  const ln=u16(off+26),lx=u16(off+28),dataStart=off+30+ln+lx,dataEnd=dataStart+compressed;
  if(dataStart>start||dataEnd>start||ln!==nl||dec.decode(a.subarray(off+30,off+30+ln))!==pathRaw)fail('local path or data bounds');
  let rangeEnd=dataEnd;
  if(flags&8){let d=dataEnd;if(d+4<=start&&u32(d)===0x08074b50)d+=4;if(d+12>start||u32(d)!==crc||u32(d+4)!==compressed||u32(d+8)!==expanded)fail('data descriptor mismatch');rangeEnd=d+12}
  else if(u32(off+14)!==crc||u32(off+18)!==compressed||u32(off+22)!==expanded)fail('local size or checksum mismatch');
  if(method===0&&compressed!==expanded)fail('stored size mismatch');
  ranges.push([off,rangeEnd]);records.push({path,folder,method,crc,expanded,dataStart,dataEnd});cursor=next
 }
 if(cursor!==end)fail('central directory length');ranges.sort((x,y)=>x[0]-y[0]);for(let i=1;i<ranges.length;i++)if(ranges[i][0]<ranges[i-1][1])fail('overlapping entries');
 const tree=new ProjectTree(),contents=new Map();
 // Validate every name and tree relationship before decoding any source.
 for(const r of records){const parts=r.path.split('/');for(let i=1;i<parts.length;i++){const dir=parts.slice(0,i).join('/');if(!tree.get(dir))tree.create(dir,'folder');else if(tree.get(dir).kind!=='folder')fail('file/folder conflict')}
  if(tree.get(r.path)){if(!r.folder||tree.get(r.path).kind!=='folder')fail('file/folder conflict')}else tree.create(r.path,r.folder?'folder':'file')}
 for(const r of records){const packed=a.subarray(r.dataStart,r.dataEnd),bytes=r.method===0?packed:await inflate(packed,r.expanded);if(bytes.length!==r.expanded||crc32(bytes)!==r.crc)fail('checksum mismatch: '+r.path);if(!r.folder){if(r.path===PHASER_PATH){await verifyPhaserBytes(bytes);contents.set(r.path,{text:PHASER_MARKER})}else if(mediaMime(r.path))contents.set(r.path,{asset:encodeImage(r.path,bytes)});else{const s=dec.decode(bytes);assertText(s);contents.set(r.path,{text:s})}}}
 const result=validateProject({format:'ced-web-pro',version:3,name:projectName(name),entries:tree.entries().map(n=>n.kind==='file'?{...n,...contents.get(n.path)}:n)});const files=Object.fromEntries(result.entries.filter(n=>n.kind==='file'&&!n.asset).map(n=>[n.path,n.text]));if(usesPhaser(files))requirePhaserLicense(files);return result
}
