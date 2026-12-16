// Also serialized into the isolated preview and standalone site. Keep this function self-contained.
export function installData(files){
 function read(path,ext){
   if(typeof path!=='string')throw Error('Choose a project file path.');
   const key=path.replace(/^\.\//,'');
   if(!key.toLowerCase().endsWith(ext)||!Object.hasOwn(files,key)||typeof files[key]!=='string')throw Error('No project '+ext+' file named '+key+'. Use a path from the project root.');
   return files[key].replace(/^\uFEFF/,'');
 }
 function json(path){
   try{return JSON.parse(read(path,'.json'))}
   catch(e){throw Error(path+' · '+e.message)}
 }
 function csv(path){
   const source=read(path,'.csv'),rows=[];
   let row=[],value='',quoted=false,closed=false;
   function field(){
     if(row.length>=100)throw Error(path+' · Use at most 100 columns.');
     row.push(value);value='';closed=false;
   }
   for(let i=0;i<=source.length;i++){
     const ch=source[i];
     if(quoted){
       if(ch===undefined)throw Error(path+' · Missing closing quote on record '+(rows.length+1)+'.');
       if(ch==='"'){if(source[i+1]==='"'){value+='"';i++}else{quoted=false;closed=true}}
       else value+=ch;
     }else if(ch==='\n'||ch==='\r'||ch===undefined){
       if(row.length||value||closed){field();rows.push(row);row=[]}
       if(ch==='\r'&&source[i+1]==='\n')i++;
     }else if(ch===',')field();
     else if(closed)throw Error(path+' · Unexpected text after a quote on record '+(rows.length+1)+'.');
     else if(ch==='"'){
       if(value)throw Error(path+' · Unexpected quote on record '+(rows.length+1)+'.');
       quoted=true;
     }else value+=ch;
   }
   const names=(rows.shift()||[]).map(v=>v.trim());
   if(!names.length||names.some(k=>!k)||new Set(names.map(k=>k.toLowerCase())).size!==names.length)
     throw Error(path+' · Give each column a unique, nonempty header.');
   if(rows.length>5000)throw Error(path+' · Use at most 5,000 data rows.');
   return rows.map((values,i)=>{
     if(values.length!==names.length)throw Error(path+' · Record '+(i+2)+' needs '+names.length+' columns.');
     return Object.fromEntries(names.map((k,j)=>[k,values[j]]));
   });
 }
 return Object.freeze({json,csv});
}

// Preserve the same explicit project-file API when the site is opened offline.
export function siteWithData(project){
 const data=Object.fromEntries(project.entries.filter(f=>typeof f.text==='string'&&/\.(csv|json)$/i.test(f.path)).map(f=>[f.path,f.text]));
 if(!Object.keys(data).length||!project.entries.some(f=>/\.(?:html?|js)$/i.test(f.path)&&/\bprojectData\b/.test(f.text)))return project;
 const literal=JSON.stringify(JSON.stringify(data)).replaceAll('<','\\u003c');
 const code='<script data-pro-files>window.projectData=('+installData.toString()+')(JSON.parse('+literal+'));<\/script>';
 return {...project,entries:project.entries.map(f=>{
   if(!/\.html?$/i.test(f.path)||!f.text)return f;
   const html=f.text.replace(/<script data-pro-files>[\s\S]*?<\/script>/i,'');
   const text=/<head\b[^>]*>/i.test(html)?html.replace(/<head\b[^>]*>/i,m=>m+code):html.replace(/^(\s*<!doctype[^>]*>)?/i,m=>m+code);
   if(text.length>250000)throw Error('Data is too large to embed in '+f.path+'. Use a project backup or reduce the data.');
   return {...f,text};
 })};
}
