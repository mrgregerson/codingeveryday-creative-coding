// Convert the specific regular Studio exported envelope, without executing it.
import {fromSourceMap} from './project-store.js';
import {PHASER_PATH,PHASER_MARKER,PHASER_LICENSE_PATH,PHASER_LICENSE,verifyPhaserBytes} from './managed-phaser.js';
export const PHASER_HTML_LIMIT=2_000_000;
export async function importPhaserArtifact(name,bytes){
 if(typeof name!=='string'||! /\.html?$/i.test(name)||!(bytes instanceof Uint8Array)||bytes.length<1||bytes.length>PHASER_HTML_LIMIT)throw Error('Choose a regular Web Studio Phaser HTML export up to 2 MB.');
 let html;try{html=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch{throw Error('Phaser export must be valid UTF-8.')}
 const prefix='(()=>{const p=',start=html.indexOf(prefix),end=html.indexOf(', token=null;',start+prefix.length);
 if(start<0||end<=start)throw Error('Not a supported regular Web Studio standalone Phaser export.');
 let p;try{p=JSON.parse(html.slice(start+prefix.length,end))}catch{throw Error('Invalid Phaser export payload.')}
 if(!p||Object.keys(p).sort().join(',')!=='assets,css,html,js,library,license'||!['css','html','js','library','license'].every(k=>typeof p[k]==='string')||!p.assets||typeof p.assets!=='object'||Array.isArray(p.assets))throw Error('Invalid Phaser export payload.');
 if(Object.keys(p.assets).length)throw Error('Image-bearing Phaser exports are not supported in this pass. Keep the original backup.');
 if(p.license.trim()!==PHASER_LICENSE.trim())throw Error('Phaser license does not match the pinned notice.');
 await verifyPhaserBytes(new TextEncoder().encode(p.library));
 // Scope to regular single-page course output with no competing embedded runtime/dependencies.
 if(!/<\/head>/i.test(p.html)||!/<\/body>/i.test(p.html)||/<(?:script|link|base|style|iframe|object|embed)\b|<meta\b[^>]*http-equiv\s*=|\son[a-z]+\s*=/i.test(p.html))throw Error('Phaser HTML contains unsupported embedded scripts or dependencies. Keep the original export.');
 const index=p.html.replace(/<\/head>/i,'<link rel="stylesheet" href="style.css"></head>').replace(/<\/body>/i,'<script src="'+PHASER_PATH+'"></script><script src="game.js"></script></body>');
 const projectName=name.replace(/\.html?$/i,'').replace(/[\x00-\x1f\x7f]/g,' ').trim().slice(0,80).trim()||'Imported Phaser game';
 return fromSourceMap({'index.html':index,'style.css':p.css,'game.js':p.js,[PHASER_PATH]:PHASER_MARKER,[PHASER_LICENSE_PATH]:PHASER_LICENSE,'README.txt':'Imported compiled Phaser game from regular Web Studio. Keep the original .cedweb.json for TypeScript and lesson progress. The engine is a managed dependency in Pro; website ZIP includes the exact engine and its MIT notice.\n'},projectName);
}
