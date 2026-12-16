importScripts('sql-wasm.js');
const runtime=initSqlJs({locateFile:()=>new URL('sql-wasm.wasm',location.href).href});
const seed=fetch('starter.sql').then(r=>{if(!r.ok)throw Error('Missing museum data');return r.text()});
onmessage=async ({data:{sql,votes}})=>{
  let db;
  try{
    const [SQL,starter]=await Promise.all([runtime,seed]);
    db=new SQL.Database();
    db.run(starter);
    const insert=db.prepare('INSERT INTO votes (exhibit_id) VALUES (?)');
    for(const id of votes)insert.run([id]);
    insert.free();
    db.run('PRAGMA query_only=ON');
    const report=db.prepare(sql);
    if(report.getColumnNames().length!==2)throw Error('Select the exhibit name and its vote count.');
    const rows=[];
    while(report.step()){
      const [name,total]=report.get();
      if(typeof name!=='string'||name.length>120||!Number.isSafeInteger(total)||total<0||rows.length>=50)
        throw Error('Return up to 50 names with whole vote counts.');
      rows.push([name,total]);
    }
    report.free();
    postMessage({rows});
  }catch(e){postMessage({error:e.message})}
  finally{db?.close()}
};