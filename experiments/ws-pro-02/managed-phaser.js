// One pinned dependency. No arbitrary large script exception or dynamic import.
export const PHASER_PATH='vendor/phaser.min.js',PHASER_LICENSE_PATH='vendor/Phaser-LICENSE.txt';
export const PHASER_BYTES=1196122,PHASER_SHA256='e92ddef111ba42e92d316979c732311757093688ea1810591cb7aa2858eba7a7';
export const PHASER_MARKER='/* CodingEveryday managed Phaser 3.90.0 — verified local runtime, not editable engine source. */';
export const PHASER_LICENSE="The MIT License (MIT)\n\nCopyright (c) 2024 Richard Davey, Phaser Studio Inc.\n\nPermission is hereby granted, free of charge, to any person obtaining a copy of\nthis software and associated documentation files (the \"Software\"), to deal in\nthe Software without restriction, including without limitation the rights to\nuse, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of\nthe Software, and to permit persons to whom the Software is furnished to do so,\nsubject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all\ncopies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED \"AS IS\", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\nIMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS\nFOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR\nCOPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER\nIN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN\nCONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.\n";
const verified=new WeakSet();
export function usesPhaser(files){return Object.hasOwn(files,PHASER_PATH)&&files[PHASER_PATH]===PHASER_MARKER}
export function requirePhaserLicense(files){if(files[PHASER_LICENSE_PATH]!==PHASER_LICENSE)throw Error('Managed Phaser license is missing or altered. Reimport the original Phaser game or website ZIP.')}
export async function verifyPhaserBytes(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length!==PHASER_BYTES)throw Error('Unrecognized Phaser runtime size.');
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
 if(digest!==PHASER_SHA256)throw Error('Unrecognized or corrupted Phaser runtime checksum.');
 const runtime=Object.freeze({text:new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes)});
 verified.add(runtime);return runtime;
}
export function verifiedPhaserText(runtime){if(!runtime||!verified.has(runtime))throw Error('Managed Phaser runtime has not been verified.');return runtime.text}
let pending;
export function loadManagedPhaser(onProgress){
 if(!pending)pending=(async()=>{const response=await fetch(new URL('./managed-runtime/phaser.min.js',document.baseURI),{credentials:'same-origin',cache:'force-cache',redirect:'error'});if(!response.ok)throw Error('Managed Phaser runtime unavailable. Try again while connected.');const reader=response.body?.getReader();if(!reader)throw Error('Managed Phaser response unavailable.');const out=new Uint8Array(PHASER_BYTES);let n=0;try{while(true){const {done,value}=await reader.read();if(done)break;if(n+value.length>out.length){await reader.cancel();throw Error('Managed Phaser runtime exceeds expected size.')}out.set(value,n);n+=value.length;onProgress?.(n,out.length)}}finally{reader.releaseLock()}return verifyPhaserBytes(out.subarray(0,n))})().catch(e=>{pending=null;throw e});
 return pending;
}
