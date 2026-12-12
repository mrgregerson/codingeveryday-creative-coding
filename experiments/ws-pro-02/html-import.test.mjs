import {test} from 'node:test';
import assert from 'node:assert/strict';
import {importHtmlArtifact} from './html-import.js';
const enc=s=>new TextEncoder().encode(s);
test('single HTML import preserves UTF-8 source including BOM and line endings, derives project name',()=>{const source='\ufeff<!doctype html>\r\n<h1>Runner 🎮</h1>\n<script>let score=0;</script>';const p=importHtmlArtifact('My runner.HTML',enc(source));assert.equal(p.name,'My runner');assert.equal(p.entries.length,1);assert.equal(p.entries[0].path,'index.html');assert.equal(p.entries[0].text,source);assert.deepEqual(enc(p.entries[0].text),enc(source));assert.equal(p.workspace.active,'index.html')});
test('HTML import rejects invalid extension, empty, binary, invalid UTF-8, and oversize inputs',()=>{for(const [name,data] of [['runner.js',enc('<h1>Hi</h1>')],['runner.html',enc('')],['runner.html',enc('  ')],['runner.html',enc('<h1>\u0000</h1>')],['runner.html',new Uint8Array([255,254])],['runner.html',enc('x'.repeat(250001))],['runner.html',new Uint8Array(1000001)]])assert.throws(()=>importHtmlArtifact(name,data));});
test('bounded names and ordinary .htm files do not become project paths',()=>{const p=importHtmlArtifact('x'.repeat(100)+'.htm',enc('<p>ok</p>'));assert.equal(p.name.length,80);assert.equal(p.entries[0].path,'index.html')});
