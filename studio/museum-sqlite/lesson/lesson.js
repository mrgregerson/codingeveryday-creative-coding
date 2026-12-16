const el=id=>document.getElementById(id);
const starter=el('sql').value;
let worker,timer;
function finish(message){
  clearTimeout(timer);
  worker?.terminate();
  worker=null;
  el('status').textContent=message;
  el('stop').disabled=true;
  for(const id of ['sql','run','ocean','reset','use']) el(id).disabled=false;
  el('use').disabled=!el('answer').textContent;
}
function render({columns,rows}){
  const table=el('output');
  table.replaceChildren();
  for(const [i,row] of [columns,...rows.slice(0,50)].entries()){
    const tr=table.insertRow();
    for(const value of row){
      const cell=document.createElement(i?'td':'th');
      cell.textContent=value;
      tr.append(cell);
    }
  }
}
function run(){
  worker=new Worker('practice.js');
  el('stop').disabled=false;
  for(const id of ['sql','run','ocean','reset','use']) el(id).disabled=true;
  el('status').textContent='Running on a fresh copy…';
  const ocean=el('ocean').checked;
  const sql=el('sql').value.trim();
  timer=setTimeout(()=>finish('Time limit reached. Shorten the query and retry.'),12000);
  worker.onerror=()=>finish('Could not start SQLite. Check browser permissions and try again.');
  worker.onmessage=({data})=>{
    if(data.error) return finish('SQLite: '+data.error+'. Check the query and retry. Any earlier result stays below.');
    el('answer').textContent=data.answer;
    render(data);
    if(data.flexible) return finish(ocean?'Complete! Robotics and Ocean both appear at zero. Why did the original report miss them?':'All three totals match. Include Ocean and run this same query again.');
    if(data.correct) return finish('The totals match this time. Calculate them from the tables so the report still works when new votes arrive.');
    if(sql===starter.trim()) return finish('Two rows. Robotics has no row in votes. How can you start with every exhibit instead?');
    if(data.rows.some(r=>r[0]==='Robotics'&&r[1]===1)) return finish('Robotics has no votes. Does your count include the unmatched row? See hint 2.');
    finish('Check for '+(ocean?4:3)+' rows, with exhibit names first and numeric totals second. Try the hints. Up to 50 rows are shown.');
  };
  worker.postMessage({sql,ocean});
}
el('run').onclick=run;
el('stop').onclick=()=>finish('Stopped. Your query is still in the editor.');
el('ocean').onchange=()=>{el('status').textContent='Run again to update the last result with your new practice data.'};
el('sql').oninput=()=>{el('status').textContent='Run query to check your edit.'};
function replaceEditor(sql){
  if(el('sql').value!==starter && el('sql').value!==sql && !confirm('Replace your edited query?')) return false;
  el('sql').value=sql;
  el('output').replaceChildren();
  el('sql').focus();
  el('status').textContent='Run query to see the result.';
  return true;
}
el('use').onclick=()=>replaceEditor(el('answer').textContent);
el('reset').onclick=()=>{
  if(!replaceEditor(starter))return;
  el('ocean').checked=false;
  document.querySelectorAll('[name=guess]').forEach(r=>r.checked=false);
  el('reason').textContent='';
};
document.querySelectorAll('[name=guess]').forEach(r=>r.onchange=()=>{
  el('reason').textContent='You predicted '+r.value+' rows. Run the starter and compare.';
});
fetch('../results.sql').then(r=>{if(!r.ok)throw Error();return r.text()}).then(s=>{
  el('answer').textContent=s;
  el('use').disabled=false;
}).catch(()=>{el('status').textContent='Run the starter to load the example.'});
