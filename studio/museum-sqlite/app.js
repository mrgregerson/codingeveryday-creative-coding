const el = id => document.getElementById(id);
let kiosk, practice, timer, bytes, started;
function state(message, busy=false) {
  el('status').textContent = message;
  for(const id of ['vote','run','slow','choice']) el(id).disabled = busy || !bytes;
  el('stop').disabled = !practice;
}
function show(id,rows) {
  el(id).replaceChildren();
  for (const row of rows) {
    const tr = el(id).insertRow();
    for(const value of row) tr.insertCell().textContent = value;
  }
}
function finish(message) {
  clearTimeout(timer);
  practice?.terminate();
  practice = null;
  state(message);
}
function start() {
  bytes = null;
  finish('Opening SQLite…');
  kiosk?.terminate();
  show('output',[]);
  show('tally',[]);
  el('time').textContent = '';
  started = performance.now();
  kiosk = new Worker('worker.js');
  kiosk.onerror = () => state('SQLite could not start. Check browser policy and retry with Reset.');
  kiosk.onmessage = ({data}) => {
    if(data.error) return state(data.error);
    if(!bytes) {
      el('choice').replaceChildren(...data.choices.map(([id,name])=>new Option(name,id)));
      el('sql').value = data.report;
      el('time').textContent = 'SQLite ready in ' + Math.round(performance.now()-started) + ' ms';
    }
    state(bytes ? 'Vote recorded.' : 'Sample ready.');
    bytes = data.bytes;
    show('tally',data.tally);
    state(el('status').textContent);
  };
  kiosk.postMessage({action:'start'});
}
function query(sql) {
  show('output',[]);
  practice = new Worker('worker.js');
  state('Running query…',true);
  practice.onerror = () => finish('Practice worker unavailable.');
  practice.onmessage = ({data}) => {
    if(data.error) return finish(data.error);
    show('output',data.rows);
    finish('Query complete. Showing up to 50 rows.');
  };
  timer = setTimeout(()=>finish('Time limit reached. Your votes are unchanged.'),5000);
  practice.postMessage({action:'practice',bytes,sql});
}
el('run').onclick = ()=>query(el('sql').value);
el('slow').onclick = ()=>query('WITH RECURSIVE n(x) AS (VALUES(1) UNION ALL SELECT x+1 FROM n WHERE x<1000000000) SELECT sum(x) FROM n');
el('stop').onclick = ()=>finish('Stopped. Your votes are unchanged.');
el('vote').onclick = ()=>{
  state('Recording…',true);
  kiosk.postMessage({action:'vote',id:Number(el('choice').value)});
};
el('reset').onclick = ()=>{ if(confirm('Replace this session with the three sample votes?')) start(); };
start();
