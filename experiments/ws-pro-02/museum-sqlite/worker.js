importScripts('sql-wasm.js');
const ready = initSqlJs({locateFile: file => new URL(file, location.href).href});
let db, report;
async function source(name) {
  const res = await fetch(name);
  if (!res.ok) throw Error('Cannot load ' + name);
  return res.text();
}
onmessage = async ({data}) => {
  try {
    const SQL = await ready;
    if (data.action === 'practice') {
      const copy = new SQL.Database(data.bytes);
      copy.run('PRAGMA foreign_keys=ON; PRAGMA query_only=ON;');
      const stmt = copy.prepare(data.sql);
      const rows = [stmt.getColumnNames()];
      while (rows.length <= 50 && stmt.step()) rows.push(stmt.get().map(v => String(v).slice(0,250)));
      stmt.free();
      copy.close();
      postMessage({rows});
      return;
    }
    if (data.action === 'start') {
      db = new SQL.Database();
      report = await source('results.sql');
      db.run(await source('starter.sql'));
    } else if (data.action === 'vote') {
      db.run('INSERT INTO votes(exhibit_id) VALUES (?)',[data.id]);
    }
    const choices = db.exec('SELECT id,name FROM exhibits ORDER BY id')[0].values;
    const tally = db.exec(report)[0].values;
    const bytes = db.export();
    db.run('PRAGMA foreign_keys=ON');
    postMessage({choices,tally,bytes,report},[bytes.buffer]);
  } catch (e) { postMessage({error:e.message}); }
};
