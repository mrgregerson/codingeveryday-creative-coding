// Compile data only. The resulting script runs inside Pro's existing sandboxed preview.
importScripts('./typescript.js');
const own=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
const isSource=p=>/\.(ts|m?js)$/i.test(p)&&!(/\.d\.ts$/i.test(p));
function resolve(spec,from,files){
 if(!/^\.{1,2}\//.test(spec)||/[:\\?#%]/.test(spec))return null;
 const parts=from.split('/').slice(0,-1);
 for(const part of spec.split('/')){
   if(part==='..'){if(!parts.length)return null;parts.pop()}
   else if(part&&part!=='.')parts.push(part);
 }
 const path=parts.join('/');
 const choices=isSource(path)?[path,...(path.endsWith('.js')?[path.slice(0,-3)+'.ts']:[])]:['.ts','.js','.mjs','/index.ts','/index.js','/index.mjs'].map(s=>path+s);
 return choices.find(p=>own(files,p)&&isSource(p))||null;
}
function compile(files,entry,libs){
 if(!isSource(entry)||!own(files,entry))throw Error('Select a .ts, .js or .mjs entry file.');
 const diagnostics=[],graph=new Map(),sources=new Map();
 const options={target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,allowJs:true,
   checkJs:false,noEmit:true,strict:true,skipLibCheck:true,allowImportingTsExtensions:true,
   moduleDetection:ts.ModuleDetectionKind.Force,types:[],esModuleInterop:true};
 function issue(origin,sf,pos,message){
   const point=sf?.getLineAndCharacterOfPosition(pos||0);
   if(diagnostics.length<40)diagnostics.push({origin,path:sf?.fileName.replace(/^\/src\//,'')||entry,
     line:(point?.line??0)+1,column:(point?.character??0)+1,level:'error',message});
 }
 function report(origin,d){issue(origin,d.file,d.start,'TS'+d.code+' · '+ts.flattenDiagnosticMessageText(d.messageText,' '))}
 function visit(path){
   if(graph.has(path))return;
   const deps=new Map();
   graph.set(path,deps);
   const sf=ts.createSourceFile('/src/'+path,files[path],options.target,true,path.endsWith('.ts')?ts.ScriptKind.TS:ts.ScriptKind.JS);
   sources.set(sf.fileName,sf);
   for(const d of sf.parseDiagnostics)report('Syntax',d);
   if(sf.parseDiagnostics.length)return;
   if(sf.referencedFiles.length||sf.typeReferenceDirectives.length||sf.libReferenceDirectives.length||sf.hasNoDefaultLib)
     issue('Import',sf,0,'Use relative imports instead of triple-slash references.');
   function scan(node){
     if(ts.isImportDeclaration(node)||ts.isExportDeclaration(node)){
       const spec=node.moduleSpecifier;
       if(spec&&ts.isStringLiteralLike(spec)){
         const target=resolve(spec.text,path,files);
         if(!target)issue('Import',sf,spec.getStart(sf),'Cannot resolve "'+spec.text+'". Use a project file such as ./helpers or ../shared/math.js.');
         else{deps.set(spec.text,target);visit(target)}
       }
     }
     if(ts.isImportEqualsDeclaration(node)||ts.isMetaProperty(node)&&node.keywordToken===ts.SyntaxKind.ImportKeyword||
         ts.isCallExpression(node)&&(node.expression.kind===ts.SyntaxKind.ImportKeyword||ts.isIdentifier(node.expression)&&node.expression.text==='require'))
       issue('Import',sf,node.getStart(sf),'Use a static relative import. Dynamic loading, import.meta and require are unsupported.');
     ts.forEachChild(node,scan);
   }
   scan(sf);
 }
 visit(entry);
 if(diagnostics.length)return {diagnostics};
 const lib=p=>p.startsWith('/lib/')&&own(libs,p.slice(5))?libs[p.slice(5)]:undefined;
 const host={
   getSourceFile(path,language){
     if(!sources.has(path)&&lib(path)!==undefined)sources.set(path,ts.createSourceFile(path,lib(path),language));
     return sources.get(path);
   },
   getDefaultLibFileName:()=>'/lib/lib.es2020.full.d.ts',getCurrentDirectory:()=>'/src',
   getCanonicalFileName:p=>p,useCaseSensitiveFileNames:()=>true,getNewLine:()=>'\n',
   fileExists:p=>sources.has(p)||lib(p)!==undefined,readFile:p=>sources.get(p)?.text??lib(p),
   writeFile(){},
   resolveModuleNames(names,from){
     return names.map(spec=>{
       const path=graph.get(from.slice(5))?.get(spec);
       return path?{resolvedFileName:'/src/'+path,extension:path.endsWith('.ts')?ts.Extension.Ts:ts.Extension.Js}:undefined;
     });
   }
 };
 sources.set('/project-data.d.ts',ts.createSourceFile('/project-data.d.ts','declare const projectData: { json<T=unknown>(path:string):T; csv(path:string):Record<string,string>[] };',options.target));
 const program=ts.createProgram(['/project-data.d.ts','/src/'+entry],options,host);
 for(const path of graph.keys()){
   const sf=sources.get('/src/'+path);
   for(const d of program.getSyntacticDiagnostics(sf))report('Syntax',d);
   for(const d of program.getSemanticDiagnostics(sf))report('Type check',d);
 }
 if(diagnostics.length)return {diagnostics};
 const parts=[];
 for(const [path,deps] of graph){
   const out=ts.transpileModule(files[path],{fileName:path.endsWith('.mjs')?path.slice(0,-4)+'.js':path,
     compilerOptions:{target:options.target,module:options.module,moduleDetection:options.moduleDetection,allowJs:true,esModuleInterop:true},
     reportDiagnostics:true});
   for(const d of out.diagnostics||[])if(d.category===ts.DiagnosticCategory.Error)report('Compile',d);
   parts.push('['+JSON.stringify(path)+',[new Map('+JSON.stringify([...deps])+'),function(exports,require,module){\n'+out.outputText.replace(/^#![^\n]*/,'')+'\n}]]');
 }
 if(diagnostics.length)return {diagnostics};
 const bundle='(function(){\nconst modules=new Map(['+parts.join(',\n')+']);\n'+
   'const cache=new Map();\nfunction load(id){if(cache.has(id))return cache.get(id).exports;\n'+
   'const [deps,execute]=modules.get(id);const item={exports:{}};cache.set(id,item);\n'+
   'execute(item.exports,key=>load(deps.get(key)),item);return item.exports}\nload('+JSON.stringify(entry)+');\n})();\n';
 return {bundle,paths:[...graph.keys()],typed:[...graph.keys()].filter(p=>p.endsWith('.ts')).length};
}
self.onmessage=async({data})=>{
 try{
   const response=await fetch('./libs.json');
   if(!response.ok)throw Error('Cannot load the local type declarations. Retry Build and Run.');
   postMessage(compile(data.files,data.entry,await response.json()));
 }catch(e){postMessage({error:e.message})}
};
