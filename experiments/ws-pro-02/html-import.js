// Explicit import of a single UTF-8 HTML artifact, not a native guided project.
import {fromSourceMap,projectName} from './project-store.js';
export const HTML_IMPORT_BYTES=1_000_000,HTML_IMPORT_CHARS=250_000;
export function importHtmlArtifact(filename,bytes){
 if(typeof filename!=='string'||! /\.html?$/i.test(filename))throw Error('Choose a local .html or .htm file.');
 if(!(bytes instanceof Uint8Array)||!bytes.length||bytes.length>HTML_IMPORT_BYTES)throw Error('HTML file is empty or exceeds 1 MB.');
 let source;try{source=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes)}catch{throw Error('HTML file must be valid UTF-8.')}
 if(source.length>HTML_IMPORT_CHARS)throw Error('HTML exceeds the 250,000-character text limit. Keep the original file and use its standalone browser output.');
 if(!source.trim()||source.includes('\u0000'))throw Error('HTML file is empty or contains binary data.');
 const name=filename.replace(/\.html?$/i,'').replace(/[\x00-\x1f\x7f]/g,' ').trim().slice(0,80).trim()||'Imported HTML';
 return fromSourceMap({'index.html':source},projectName(name));
}
