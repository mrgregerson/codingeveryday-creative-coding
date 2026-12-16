importScripts('../sql-wasm.js');
const runtime=initSqlJs({locateFile:()=>new URL('../sql-wasm.wasm',location.href).href});
async function source(file){
  const response=await fetch('../'+file);
  if(!response.ok) throw Error('Could not load '+file);
  return response.text();
}
onmessage=async ({data})=>{
  try{
    const [SQL,seed,answer]=await Promise.all([runtime,source('starter.sql'),source('results.sql')]);
    function read(sql,ocean=false,extra=false){
      const db=new SQL.Database();
      try{
        db.run(seed);
        if(ocean) db.run("INSERT INTO exhibits(name) VALUES ('Ocean')");
        if(extra) db.run("INSERT INTO votes(exhibit_id) VALUES (3),(2)");
        db.run('PRAGMA query_only=ON');
        const stmt=db.prepare(sql);
        const columns=stmt.getColumnNames();
        if(!columns.length || columns.length>8) throw Error('Choose a SELECT query with one to eight columns.');
        const rows=[];
        while(rows.length<51 && stmt.step()){
          rows.push(stmt.get().map(x=>typeof x==='number'?x:String(x??'NULL').slice(0,100)));
        }
        stmt.free();
        return {columns,rows};
      }finally{db.close()}
    }
    const result=read(data.report?answer:data.sql,data.ocean);
    const matches=(a,b)=>a.rows.length===b.rows.length && b.rows.every(
      ([name,total])=>a.rows.some(row=>row.length===2 && row[0]===name && row[1]===total));
    const correct=matches(result,read(answer,data.ocean));
    const flexible=!data.report && correct && matches(read(data.sql,true,true),read(answer,true,true));
    postMessage({...result,answer,correct,flexible});
  }catch(e){postMessage({error:e.message})}
};
