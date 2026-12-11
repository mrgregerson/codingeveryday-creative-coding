import {test} from 'node:test';import assert from 'node:assert/strict';import {snapshot,resolveRoot,resolveLocal,resolvePage,makePreview,PREVIEW_CSP} from './preview-runtime.js';
test('snapshot requires entry and bounds source',()=>{assert.throws(()=>snapshot({'a.html':''}));assert.throws(()=>snapshot({'index.html':'x'.repeat(250001)}));assert.throws(()=>snapshot({'index.html':'', 'x.js':null}));assert.equal(snapshot({'index.html':'<h1>A</h1>'})['index.html'],'<h1>A</h1>')});
test('relative reference resolution and case sensitivity',()=>{const f=snapshot({'index.html':'','css/style.css':'','js/main.js':''});for(const s of ['../index.html','https://a.com/x.js','/js/main.js','//host/a','js/main.js?x','js/main.js#x','js/%6dain.js','js\\main.js','CSS/style.css'])assert.equal(resolveRoot(s,f),null,s);assert.equal(resolveRoot('./css/style.css',f),'css/style.css');assert.equal(resolveRoot('js/../index.html',f),'index.html')});
test('payload cannot close bootstrap script',()=>{const source=makePreview(snapshot({'index.html':'</script><script>throw 1</script>','script.js':'console.log("</script>")'}),'token');assert.equal((source.match(/<\/script>/g)||[]).length,1);assert.ok(source.includes('\\u003c/script>'));assert.ok(PREVIEW_CSP.includes("connect-src 'none'"));assert.ok(PREVIEW_CSP.includes("form-action 'none'"))});

test('nested document references, root-relative paths and directory entry',()=>{
 const f=snapshot({'index.html':'','pages/about.html':'','pages/help/index.html':'','css/main.css':'','pages/js/app.js':''});
 assert.equal(resolveLocal('../css/main.css',f,'pages/about.html'),'css/main.css');
 assert.equal(resolveLocal('/css/main.css',f,'pages/about.html'),'css/main.css');
 assert.equal(resolveLocal('./js/app.js',f,'pages/about.html'),'pages/js/app.js');
 assert.deepEqual(resolvePage('pages/about.html',f),{path:'pages/about.html',fragment:''});
 assert.deepEqual(resolvePage('help/',f,'pages/about.html'),{path:'pages/help/index.html',fragment:''});
 assert.deepEqual(resolvePage('../index.html#intro',f,'pages/about.html'),{path:'index.html',fragment:'intro'});
 assert.deepEqual(resolvePage('#a%20b',f,'pages/about.html'),{path:'pages/about.html',fragment:'a b'});
});
test('reject nonlocal, malformed, traversing, non-HTML and missing destinations',()=>{
 const f=snapshot({'index.html':'','pages/about.html':'','style.css':''});
 for(const href of ['https://example.invalid/','//example.invalid/','javascript:alert(1)','../../index.html','/%69ndex.html','../style.css','missing.html','../index.html?x=1','../index.html#%ZZ','../Index.html','\\index.html'])assert.equal(resolvePage(href,f,'pages/about.html'),null,href);
 assert.equal(resolveLocal('../../style.css',f,'pages/about.html'),null);
});
