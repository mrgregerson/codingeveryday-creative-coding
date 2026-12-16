/* Approved runtime loader. Only the pinned upstream Phaser file is accepted. */
(() => {
  'use strict';
  const VERSION='3.90.0';
  const SHA256='e92ddef111ba42e92d316979c732311757093688ea1810591cb7aa2858eba7a7';
  const RAW_URL='https://raw.githubusercontent.com/phaserjs/phaser/v3.90.0/dist/phaser.min.js';
  const CDN_URL='https://cdn.jsdelivr.net/npm/phaser@3.90.0/dist/phaser.min.js';
  const LICENSE=`The MIT License (MIT)

Copyright (c) 2024 Richard Davey, Phaser Studio Inc.

Permission is hereby granted, free of charge, to any person obtaining a copy of
this software and associated documentation files (the "Software"), to deal in
the Software without restriction, including without limitation the rights to
use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of
the Software, and to permit persons to whom the Software is furnished to do so,
subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS
FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER
IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN
CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`;
  let source='', pending=null;
  // Web Crypto when available; deterministic local fallback for file/insecure contexts.
  function sha256Fallback(bytes){
    const K=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    let h=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    const n=bytes.byteLength,b=new Uint8Array(Math.ceil((n+9)/64)*64);b.set(new Uint8Array(bytes));b[n]=128;const v=new DataView(b.buffer);v.setUint32(b.length-4,n*8,false);const w=new Int32Array(64),r=(x,n)=>(x>>>n)|(x<<(32-n));
    for(let o=0;o<b.length;o+=64){for(let i=0;i<16;i++)w[i]=v.getInt32(o+i*4);for(let i=16;i<64;i++){const a=w[i-15],z=w[i-2];w[i]=(w[i-16]+(r(a,7)^r(a,18)^(a>>>3))+w[i-7]+(r(z,17)^r(z,19)^(z>>>10)))|0;}let [a,c,d,e,f,g,j,k]=h;for(let i=0;i<64;i++){const t1=(k+(r(f,6)^r(f,11)^r(f,25))+((f&g)^(~f&j))+K[i]+w[i])|0;const t2=((r(a,2)^r(a,13)^r(a,22))+((a&c)^(a&d)^(c&d)))|0;k=j;j=g;g=f;f=(e+t1)|0;e=d;d=c;c=a;a=(t1+t2)|0;}h=h.map((v,i)=>(v+[a,c,d,e,f,g,j,k][i])|0);}
    return h.map(v=>(v>>>0).toString(16).padStart(8,'0')).join('');
  }
  async function digest(bytes){return globalThis.crypto?.subtle?Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join(''):sha256Fallback(bytes);}
  async function verify(bytes){
    if(bytes.byteLength!==1196122)throw Error('Select the exact official Phaser 3.90.0 phaser.min.js file (1,196,122 bytes), not a web page or ZIP.');
    if(await digest(bytes)!==SHA256)throw Error('Library checksum does not match the pinned Phaser 3.90.0 GitHub release. Download the exact official raw file.');
    const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
    source=text;return source;
  }
  async function fromFile(file){if(!file||file.size>4000000)throw Error('Choose phaser.min.js (under 4 MB).');return verify(await file.arrayBuffer());}
  async function fetchFile(url){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),5000);try{const response=await fetch(url,{signal:controller.signal,credentials:'omit'});if(!response.ok)throw Error('HTTP '+response.status);return await verify(await response.arrayBuffer());}finally{clearTimeout(timer);}}
  async function load(){if(source)return source;if(pending)return pending;pending=(async()=>{for(const url of ['libs/phaser.min.js']){try{return await fetchFile(url)}catch{}}throw Error('Phaser library not loaded. The hosted library is unavailable. Use the official file and Load local library.');})();try{return await pending;}finally{pending=null;}}
  window.STUDIO_PHASER_RUNTIME={version:VERSION,rawUrl:RAW_URL,license:LICENSE,load,fromFile,get source(){return source}};
})();
