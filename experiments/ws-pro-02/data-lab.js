import {installData} from './project-data.js';
export function saveData(value,name){
 const link=document.createElement('a');
 link.href=URL.createObjectURL(new Blob([value],{type:'application/octet-stream'}));
 link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);
}
export function createDataLab({source,addFile,active,name}){
 const $=id=>document.getElementById('data-'+id);
 let worker=null,bytes=null,timer,revision=0;
 const status=s=>$('status').textContent=s;
 const element=(tag,value)=>{const el=document.createElement(tag);el.textContent=value;return el};
 const grid=$('grid'),file=$('file'),query=$('query');
 function sync(){
   const paths=Object.keys(source()).filter(k=>/\.(json|csv)$/i.test(k));
   const old=file.value;
   if(JSON.stringify(paths)!==file.dataset.paths){
     file.dataset.paths=JSON.stringify(paths);
     file.replaceChildren(...(paths.length?paths:['Import a file']).map(x=>new Option(x,paths.length?x:'')));
     if(paths.includes(old))file.value=old;
   }
   for(const key of ['load','view','file'])$(key).disabled=!paths.length;
   $('save').disabled=!bytes?.length;
   $('stop').disabled=!worker;
 }
 function stop(){
   revision++;clearTimeout(timer);worker?.terminate();worker=null;sync();
 }
 function resetProject(){
   bytes=null;stop();file.dataset.paths='';file.replaceChildren();grid.replaceChildren();
   query.value='SELECT * FROM records';status('Empty database. Load a file or create a table with SQL.');
 }
 function render(columns,rows){
   grid.replaceChildren();
   if(!columns.length)return;
   const table=document.createElement('table'),header=table.insertRow();
   for(const c of columns)header.append(element('th',c));
   for(const row of rows.slice(0,100)){
     const tr=table.insertRow();
     for(const v of row)tr.append(element('td',v===null?'NULL':v));
   }
   grid.append(table);
 }
 function run(input,label){
   stop();grid.replaceChildren();status('Running SQLite…');
   const w=worker=new Worker('./museum-sqlite/data-worker.js');
   sync();
   const fail=message=>{if(worker===w){stop();status(message+' Database unchanged.')}};
   timer=setTimeout(()=>fail('Time limit reached.'),12000);
   w.onerror=()=>fail('Could not start SQLite.');
   w.onmessage=({data})=>{
     if(w!==worker)return;
     if(data.error)return fail(data.error);
     bytes=data.bytes;stop();
     render(data.columns,data.rows);
     status(label+' · '+(data.columns.length?(data.more?'First 100 rows':data.rows.length+' rows'):'Statement complete · '+data.modified+' rows changed'));
   };
   w.postMessage(input);
 }
 function read(){
   const api=installData(source()),csv=/\.csv$/i.test(file.value);
   return {csv,rows:csv?api.csv(file.value):api.json(file.value)};
 }
 function view(){
   stop();grid.replaceChildren();
   try{
     const {rows,csv}=read();
     if(csv&&rows.length)render(Object.keys(rows[0]),rows.slice(0,100).map(r=>Object.values(r)));
     else grid.append(element('pre',JSON.stringify(rows,null,2).slice(0,16000)));
     status(file.value+' · '+(csv?rows.length+' records (up to 100 shown)':'JSON preview (up to 16,000 characters)')+' · projectData.'+(csv?'csv':'json')+'('+JSON.stringify(file.value)+')');
   }catch(e){status(e.message)}
 }
 const replace=()=>!bytes?.length||confirm('Replace the temporary database? Download a snapshot first to keep your changes.');
 $('import').onclick=()=>$('input').click();
 $('input').onchange=async e=>{
   const f=e.target.files[0],rev=revision;e.target.value='';if(!f)return;
   try{
     if(!/\.(csv|json)$/i.test(f.name)||f.size>750000)throw Error('Choose a small JSON or CSV file.');
     const s=await f.text();if(rev!==revision)return;
     addFile(f.name,s);sync();file.value=f.name;view();
   }catch(e){status(e.message)}
 };
 $('view').onclick=file.onchange=view;
 $('load').onclick=()=>{try{const input=read();if(replace())run(input,'Loaded '+file.value+' as records')}catch(e){status(e.message)}};
 $('copy').onclick=()=>{
   const path=active();
   if(!/\.sql$/i.test(path))return status('Open a .sql file in the editor first.');
   query.value=source()[path];status('Copied '+path+' to temporary SQL. Choose Run SQL.');
 };
 $('run').onclick=()=>run({sql:query.value,bytes},'SQLite');
 $('stop').onclick=()=>{stop();status('Stopped. Database unchanged.')};
 $('save').onclick=()=>{if(bytes?.length)saveData(bytes,name()+'.sqlite')};
 $('restore').onclick=()=>$('db').click();
 $('db').onchange=async e=>{
   const f=e.target.files[0],rev=revision;e.target.value='';if(!f)return;
   try{
     if(f.size>2097152||f.size<100)throw Error('Choose a SQLite database up to 2 MB.');
     const data=new Uint8Array(await f.arrayBuffer());if(rev!==revision)return;
     if(new TextDecoder().decode(data.slice(0,16))!=='SQLite format 3\0')throw Error('Invalid SQLite header.');
     if(replace())run({bytes:data,restore:true},'Restored '+f.name+' · database objects');
   }catch(e){status(e.message+' Database unchanged.')}
 };
 $('reset').onclick=()=>{if(replace()){resetProject();sync()}};
 resetProject();
 return {resetProject,sync,view,hasDatabase:()=>!!bytes?.length};
}
