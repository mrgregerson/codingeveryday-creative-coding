import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {validateWebLibrary} from '../web-library-build.mjs';
import '../web-assets.js';
const media=globalThis.STUDIO_WEB_ASSETS,source=new URL('../asset-bundles/web-visual-library.json.gz',import.meta.url);
test('324 PNG images, nine categories and exact hashes',async()=>{const bytes=await readFile(source),{files,catalog}=validateWebLibrary(bytes);assert.equal(files.size,343);assert.equal(media.filter(catalog.entries,'elephant','Animals').length,1);assert.equal(media.filter(catalog.entries,'','Backgrounds').length,24);const e=catalog.entries.find(e=>e.name==='Elephant');const data='data:image/png;base64,'+files.get(e.path).bytes.toString('base64');assert.deepEqual(media.normalize({[e.projectPath]:data}),{[e.projectPath]:data});assert.throws(()=>media.normalize({'assets/../escape.png':data}),/Invalid/);assert.throws(()=>media.normalize({'assets/a.png':'data:image/png;base64,AAAA'}),/Invalid/);bytes[0]^=1;assert.throws(()=>validateWebLibrary(bytes),/SHA-256/);});
test('legacy asset-less projects and source ZIP',async()=>{assert.deepEqual(media.normalize(undefined),{});assert.equal(media.valid([]),false);const zip=media.zipFiles([['index.html','hello'],['assets/test.png',new Uint8Array([1,2,3])]]);const b=Buffer.from(await zip.arrayBuffer());assert.equal(b.readUInt32LE(0),0x04034b50);assert.equal(b.readUInt32LE(b.length-22),0x06054b50);assert.equal(b.readUInt16LE(b.length-12),2);});
