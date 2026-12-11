import {test} from 'node:test';import assert from 'node:assert/strict';
import {rewriteCssImages,rewriteSrcset} from './image-references.js';
import {resolveLocal} from './preview-runtime.js';
const assets={'assets/logo.png':{},'assets/large.png':{},'assets/club banner.png':{}};
const mapper=from=>raw=>{const p=resolveLocal(raw,assets,from);return p?'blob:test/'+p.split('/').at(-1).replace(/ /g,'-'):null};
test('CSS url() resolves against stylesheet, retains ordinary declarations, comments and quoted strings',()=>{
 const source='/* url(skip.png) */ .a{background:url("../assets/logo.png");content:"url(skip.png)";mask:URL(../assets/large.png);color:red}';
 const actual=rewriteCssImages(source,mapper('css/site.css'));
 assert.equal(actual,'/* url(skip.png) */ .a{background:url("blob:test/logo.png");content:"url(skip.png)";mask:url("blob:test/large.png");color:red}');
});
test('Quoted spaces, multiple images and embedded data are preserved; invalid local paths fail closed',()=>{
 const source='.a{background:url("assets/club banner.png"),url(assets/logo.png);list-style-image:url(data:image/png;base64,AA==);mask:url(https://example.invalid/a.png)}';
 assert.equal(rewriteCssImages(source,mapper('index.html')),'.a{background:url("blob:test/club-banner.png"),url("blob:test/logo.png");list-style-image:url(data:image/png;base64,AA==);mask:url("data:,")}');
});
test('Responsive local candidates retain width and density descriptors',()=>{
 const m=mapper('pages/about.html');
 assert.equal(rewriteSrcset('../assets/logo.png 1x, ../assets/large.png 2x',m),'blob:test/logo.png 1x, blob:test/large.png 2x');
 assert.equal(rewriteSrcset('../assets/logo.png 320w, ../assets/large.png 960w',m),'blob:test/logo.png 320w, blob:test/large.png 960w');
 assert.equal(rewriteSrcset('../assets/logo.png',m),'blob:test/logo.png 1x');
});
test('Reject unsupported, mixed, duplicate, missing and malformed srcset candidates',()=>{
 const m=mapper('index.html');
 for(const bad of ['assets/logo.png 1x, assets/large.png 300w','assets/logo.png 1x, assets/large.png 1x','assets/logo.png 0x','assets/logo.png 0w','assets/logo.png 1x,','assets/missing.png 1x','https://example.invalid/a.png 1x','assets/club banner.png 2x','data:image/png;base64,AAAA 1x','assets/logo.png 1x 2x'])assert.equal(rewriteSrcset(bad,m),null,bad);
});
