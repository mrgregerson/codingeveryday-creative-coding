/* Project-owned PNG files; no network access is added to learner previews. */
(function(root){
'use strict';
const pathPattern=/^assets\/(?:[a-z0-9][a-z0-9_-]*\/)*[a-z0-9][a-z0-9_-]*\.png$/;
const maxEncoded=2_000_000, maxFiles=60;
function normalize(value){
 if(value===undefined)return {};
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid project assets.');
 const entries=Object.entries(value);let total=0;
 if(entries.length>maxFiles)throw Error('Choose up to 60 project images.');
 for(const [path,data] of entries){
  if(path.length>180||!pathPattern.test(path)||typeof data!=='string'||data.length>1_400_000||!/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(data))throw Error('Invalid project image.');
  const encoded=data.slice(22);if(encoded.length%4!==0)throw Error('Invalid PNG encoding.');
  const raw=atob(encoded);if(raw.length<45||raw.slice(0,8)!=='\x89PNG\r\n\x1a\n'||raw.slice(12,16)!=='IHDR')throw Error('Invalid PNG image.');
  const width=(raw.charCodeAt(16)*16777216)+(raw.charCodeAt(17)<<16)+(raw.charCodeAt(18)<<8)+raw.charCodeAt(19);
  const height=(raw.charCodeAt(20)*16777216)+(raw.charCodeAt(21)<<16)+(raw.charCodeAt(22)<<8)+raw.charCodeAt(23);
  if(width<1||height<1||width>512||height>512)throw Error('Use PNG images up to 512 × 512.');
  total+=data.length;
 }
 if(total>maxEncoded)throw Error('Project image budget is 2 MB of encoded data. Remove an image first.');
 return Object.fromEntries(entries);
}
function valid(value){try{normalize(value);return true;}catch{return false;}}
function filter(entries,query,category){
 const words=String(query).toLowerCase().replace(/[_-]+/g,' ').trim().split(/\s+/).filter(Boolean);
 return entries.filter(e=>(!category||e.category===category)&&words.every(w=>(e.name+' '+e.category+' '+e.projectPath).toLowerCase().replace(/[_-]+/g,' ').includes(w)));
}
// Keep the project format and file paths intact. Never guess between matching basenames.
function references(files){
 const stems=new Map(), counts=new Map();
 for(const path of Object.keys(files||{})){
   const stem=path.split('/').pop().slice(0,-4);
   stems.set(path,stem);
   counts.set(stem,(counts.get(stem)||0)+1);
 }
 return Object.fromEntries([...stems].map(([path,stem])=>[path,counts.get(stem)===1?stem:path]));
}
// This exact function runs in the isolated preview or exported HTML, never the editor origin.
function installPreviewAssets(doc,css,files,refs){
 const lookup=Object.assign(Object.create(null),files||{});
 if(!Object.keys(lookup).length)return css;
 for(const [path,name] of Object.entries(refs||{})){
   if(Object.hasOwn(lookup,path))lookup[name]=lookup[path];
 }
 function resolve(path){const key=String(path).replace(/^\.\//,'');return Object.hasOwn(lookup,key)?lookup[key]:String(path);}
 function assetURL(path){const key=String(path).replace(/^\.\//,'');if(!Object.hasOwn(lookup,key))throw Error('Project asset not found: '+key);return lookup[key];}
 Object.defineProperty(window,'assetURL',{value:assetURL,writable:false,configurable:false});
 function rewriteCSS(value){return String(value).replace(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^\s)]+))\s*\)/gi,(whole,a,b,c)=>{const path=a??b??c;const resolved=resolve(path);return resolved===path?whole:'url("'+resolved+'")';});}
 for(const node of doc.querySelectorAll('img[src],input[type=image][src],video[poster]')){
  const attr=node.hasAttribute('poster')?'poster':'src';node.setAttribute(attr,resolve(node.getAttribute(attr)));
 }
 for(const node of doc.querySelectorAll('[style]'))node.setAttribute('style',rewriteCSS(node.getAttribute('style')));
 for(const node of doc.querySelectorAll('style'))node.textContent=rewriteCSS(node.textContent);
 return rewriteCSS(css);
}
// Separate source ZIP retains ordinary project paths for later editing/publishing.
function zipFiles(entries){
 const encoder=new TextEncoder(),parts=[],central=[];let offset=0,centralSize=0;
 const table=Uint32Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=(n&1)?0xedb88320^(n>>>1):n>>>1;return n>>>0;});
 for(const [name,data] of entries){
  const bytes=typeof data==='string'?encoder.encode(data):data,path=encoder.encode(name);
  let crc=0xffffffff;for(const byte of bytes)crc=table[(crc^byte)&255]^(crc>>>8);crc=(crc^0xffffffff)>>>0;
  const local=new Uint8Array(30+path.length),l=new DataView(local.buffer);
  l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint16(6,0x0800,true);l.setUint16(12,33,true);l.setUint32(14,crc,true);l.setUint32(18,bytes.length,true);l.setUint32(22,bytes.length,true);l.setUint16(26,path.length,true);local.set(path,30);
  const e=new Uint8Array(46+path.length),c=new DataView(e.buffer);c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(14,33,true);c.setUint32(16,crc,true);c.setUint32(20,bytes.length,true);c.setUint32(24,bytes.length,true);c.setUint16(28,path.length,true);c.setUint32(42,offset,true);e.set(path,46);parts.push(local,bytes);central.push(e);offset+=local.length+bytes.length;centralSize+=e.length;
 }
 const end=new Uint8Array(22),v=new DataView(end.buffer);v.setUint32(0,0x06054b50,true);v.setUint16(8,entries.length,true);v.setUint16(10,entries.length,true);v.setUint32(12,centralSize,true);v.setUint32(16,offset,true);
 return new Blob([...parts,...central,end],{type:'application/zip'});
}
root.STUDIO_WEB_ASSETS={normalize,valid,filter,references,installPreviewAssets,zipFiles,maxEncoded,maxFiles};
})(globalThis);
