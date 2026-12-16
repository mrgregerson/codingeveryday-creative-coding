// Disposable worker. Only a successfully exported main database becomes the next state.
importScripts('sql-wasm.js');
const ready=initSqlJs({locateFile:()=>new URL('sql-wasm.wasm',location.href).href});
const quote=name=>'"'+name.replaceAll('"','""')+'"';
function populate(db,rows,csv){
 if(!Array.isArray(rows)||!rows.length||rows.length>5000)throw Error('Load 1 to 5,000 rows. For JSON use an array of objects.');
 const keys=new Set();
 for(const row of rows){
   if(!row||typeof row!=='object'||Array.isArray(row))throw Error('Use an array of flat objects.');
   for(const key of Object.keys(row)){
     if(!key.trim()||key.includes('\0')||key.length>128)throw Error('Use short nonempty column names.');
     keys.add(key);
   }
 }
 const names=[...keys];
 if(!names.length||names.length>100||new Set(names.map(k=>k.toLowerCase())).size!==names.length)throw Error('Use 1 to 100 unique columns.');
 db.run('CREATE TABLE records ('+names.map(quote).join(',')+')');
 const insert=db.prepare('INSERT INTO records VALUES ('+names.map(()=>'?').join(',')+')');
 try{
   for(const row of rows)insert.run(names.map(k=>{
     if(!Object.hasOwn(row,k)||row[k]===null)return null;
     const v=row[k];
     if(typeof v==='object')throw Error('Nested JSON can be viewed. Use flat values to load a table.');
     if(csv&&/^-?(0|[1-9]\d*)(\.\d+)?$/.test(v)&&v.length<=15)return Number(v);
     return typeof v==='boolean'?Number(v):v;
   }));
 }finally{insert.free()}
}
onmessage=async({data})=>{
 let db;
 try{
   const SQL=await ready;
   db=data.bytes?new SQL.Database(data.bytes):new SQL.Database();
   db.run('PRAGMA trusted_schema=OFF');
   db.run('PRAGMA max_page_count=512');
   if(data.rows)populate(db,data.rows,data.csv);
   if(data.restore&&db.exec('PRAGMA quick_check')[0]?.values[0][0]!=='ok')throw Error('Database check failed.');
   const sql=data.restore?"SELECT name, type FROM sqlite_master ORDER BY name":data.rows?'SELECT * FROM records':data.sql;
   let columns,rows=[],size=0,more=false;
   if(/^\s*(?:begin|commit|rollback|savepoint|attach|detach|vacuum|pragma|end|release)\b/i.test(sql))throw Error('Run one SELECT, table or data statement at a time.');
   for(const statement of db.iterateStatements(sql)){
     if(columns)throw Error('Run one statement at a time.');
     columns=statement.getColumnNames();
     while(statement.step()){
       if(rows.length===100){more=true;break}
       const row=statement.get().map(v=>v instanceof Uint8Array?'[binary]':v);
       size+=JSON.stringify(row).length;
       if(size>500000||columns.length>100)throw Error('Select fewer columns or shorter values.');
       rows.push(row);
     }
   }
   if(!columns)throw Error('Enter a SQL statement.');
   const modified=db.getRowsModified(),bytes=db.export();
   if(bytes.length>2097152)throw Error('Database exceeds 2 MB.');
   postMessage({columns,rows,more,modified,bytes});
 }catch(e){postMessage({error:e.message||String(e)})}
 finally{db?.close()}
};
