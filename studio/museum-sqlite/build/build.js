import {pollSession} from './poll-host.js';
const steps=[
  [
    "Make the page",
    "HTML",
    "What should a visitor do here?",
    "Create the page heading and invite visitors to choose an exhibit. Make the question your own.",
    "<p class=\"eyebrow\">MUSEUM PICKS</p>\n<h1>Which exhibit should return?</h1>\n<p>Choose one exhibit for next Saturday.</p>",
    "A question appears in the preview."
  ],
  [
    "Give results a home",
    "HTML",
    "Where will the sorted rows go?",
    "Add an empty ordered list under a Results heading. Give it the ID results so JavaScript can find it. Leave space above this section for a form.",
    "<section>\n  <h2>Results</h2>\n  <ol id=\"results\" aria-live=\"polite\"></ol>\n</section>",
    "The heading appears. The list is still empty because we have not supplied any data."
  ],
  [
    "Style the list",
    "CSS",
    "How can the results stand out?",
    "Style the section and its list. Try a different border color. The li rule will apply to every row we add later.",
    "body { margin: 18px; background: #f3f5ed; color: #173c3a; font: 16px/1.5 system-ui; }\nh1 { font: bold 1.8rem Georgia; }\n.eyebrow { letter-spacing: .12em; color: #875023; }\nsection { padding: 16px; background: white; border: 2px solid #167568; border-radius: 12px; }\nh2 { margin: 0; }\nli { padding: 8px; border-bottom: 1px solid #d3e0db; }\nform { margin: 16px 0; }\nlabel { display: block; font-weight: bold; }\nselect, button { font: inherit; padding: 9px; border: 1px solid #076357; border-radius: 8px; margin: 4px 0; }\nbutton { background: #076357; color: white; cursor: pointer; }\n#message { color: #096353; margin: 4px 0; }\n:focus-visible { outline: 3px solid #ce6616; outline-offset: 2px; }",
    "A bordered panel separates results from the question."
  ],
  [
    "Count the votes",
    "SQL",
    "Which exhibit received no votes?",
    "The starter has three exhibits. The votes point to IDs 1, 2 and 1. Match those IDs to exhibits and count each group. Look at Query rows below the page.",
    "SELECT exhibits.name, COUNT(votes.id) AS total\nFROM exhibits\nINNER JOIN votes ON votes.exhibit_id = exhibits.id\nGROUP BY exhibits.id, exhibits.name;",
    "The rows show Fossils 2 and Space 1. Robotics has no match. The page list is still empty."
  ],
  [
    "Keep the zeroes",
    "SQL",
    "How do we include Robotics?",
    "Replace INNER JOIN with LEFT JOIN. Start with every exhibit and count only matched vote IDs. Try COUNT(*) and then put COUNT(votes.id) back.",
    "SELECT exhibits.name, COUNT(votes.id) AS total\nFROM exhibits\nLEFT JOIN votes ON votes.exhibit_id = exhibits.id\nGROUP BY exhibits.id, exhibits.name;",
    "Robotics appears with zero. COUNT(*) would count the unmatched row as one."
  ],
  [
    "Draw each row",
    "JS",
    "How does a database row become part of the page?",
    "Studio provides the query output as resultRows. Find #results, clear the old list, then turn each pair of values into a list item.",
    "function showResults(rows) {\n  const list = document.querySelector('#results');\n  list.replaceChildren();\n  for (const [name, total] of rows) {\n    const item = document.createElement('li');\n    item.textContent = name + ' · ' + total;\n    list.append(item);\n  }\n}\nshowResults(resultRows);",
    "The same three rows now appear in the page and the query output."
  ],
  [
    "Sort the results",
    "SQL",
    "Should sorting happen before or after we build the list?",
    "Place ORDER BY after GROUP BY, before the final semicolon. Choose DESC for most votes first or ASC for fewest first. Break ties by name. Try both and finish with DESC.",
    "SELECT exhibits.name, COUNT(votes.id) AS total\nFROM exhibits\nLEFT JOIN votes ON votes.exhibit_id = exhibits.id\nGROUP BY exhibits.id, exhibits.name\nORDER BY total DESC, exhibits.name;",
    "The list follows the query order. With DESC you should see Fossils, Space and Robotics."
  ],
  [
    "Build a ballot",
    "HTML",
    "How does the database recognize a choice?",
    "Insert the form before the results section. The three option values match exhibit IDs. The required field prevents empty votes. Wait for the next step to submit.",
    "<form id=\"ballot\">\n  <label for=\"choice\">Choose an exhibit</label>\n  <select id=\"choice\" required>\n    <option value=\"\">Choose…</option>\n    <option value=\"1\">Fossils</option>\n    <option value=\"2\">Space</option>\n    <option value=\"3\">Robotics</option>\n  </select>\n  <button type=\"button\">Vote</button>\n  <p id=\"message\" role=\"status\"></p>\n</form>",
    "A label, selector and Vote button appear above the results."
  ],
  [
    "Connect the button",
    "JS",
    "What happens when someone clicks Vote?",
    "Add the click listener below showResults. Validate the selection. The supplied recordVote helper sends the selected ID to SQLite and returns freshly sorted rows for showResults.",
    "const ballot = document.querySelector('#ballot');\nballot.querySelector('button').addEventListener('click', async () => {\n  if (!ballot.reportValidity()) return;\n  const choice = ballot.querySelector('select');\n  const button = ballot.querySelector('button');\n  const message = ballot.querySelector('#message');\n  if (button.disabled) return;\n  button.disabled = true;\n  try {\n    const rows = await recordVote(Number(choice.value));\n    showResults(rows);\n    message.textContent = 'Vote recorded. Next visitor!';\n    ballot.reset();\n    choice.focus();\n  } catch (error) {\n    message.textContent = error.message;\n  } finally {\n    button.disabled = false;\n  }\n});",
    "Choose Robotics and vote. Its count increases. The list updates without duplicate rows."
  ],
  [
    "Test your museum",
    "JS",
    "Can a second visitor use your page?",
    "Reset votes. Use the keyboard to vote for Robotics three times. Compare the page and query rows. Then personalize the heading or colors and run your project again.",
    "",
    "Robotics leads with 3, followed by Fossils 2 and Space 1. Explain how one choice traveled from the form to the results list."
  ]
];
const bridge="// The Studio runs SQLite outside the preview. Only an exhibit ID crosses over.\nfunction recordVote(id) {\n  return new Promise((resolve, reject) => {\n    if (parent === window) return reject(Error('Open this project in Studio to vote.'));\n    function receive(event) {\n      if (event.source !== parent || event.data?.kind !== 'museum-result') return;\n      window.removeEventListener('message', receive);\n      if (event.data.error) reject(Error(event.data.error));\n      else resolve(event.data.rows);\n    }\n    window.addEventListener('message', receive);\n    parent.postMessage({kind: 'museum-vote', id}, '*');\n  });\n}";
const $=id=>document.getElementById(id);
const say=message=>$('status').textContent=message;
const key='museum-picks-source-v1';
const fresh=()=>({HTML:'',CSS:'',SQL:'',JS:''});
let files=fresh(),step=0,tab='HTML',dirty=false,generation=0;
const poll=pollSession(()=>$('page'),'../poll-worker.js',(rows,id,n)=>{
  display(rows);
  if(step===9 && JSON.stringify(rows)===JSON.stringify([['Robotics',3],['Fossils',2],['Space',1]])){
    say('The query passed the three-vote test. Does the page also show Robotics first?');
  }else say('Saved vote '+n+' for exhibit '+id+'. Compare the list and query order.');
});
function display(rows){
  $('count').textContent=(3+poll.count)+' votes in session';
  $('data').replaceChildren();
  for(const row of rows){
    const tr=$('data').insertRow();
    for(const value of row)tr.insertCell().textContent=value;
  }
}
function openTab(name){
  tab=name;
  $('code').value=files[tab];
  $('code').setAttribute('aria-label',tab+' source code');
  for(const b of $('tabs').children)b.setAttribute('aria-pressed',b.textContent===name);
}
function show(n){
  step=n;
  const [,file,question,task,code,expect]=steps[n];
  $('step').value=n;
  $('progress').value=n+1;
  $('question').textContent=question;
  $('task').textContent=task;
  $('snippet').textContent=code;
  $('example').hidden=!code;
  $('example').open=false;
  $('expect').textContent=expect;
  $('prev').disabled=!n;
  $('next').hidden=n===steps.length-1;
  $('add').textContent=file==='SQL'?'Use this query':'Add to '+file;
  openTab(file);
}
function addExample(target,n){
  const [,file,,,snippet]=steps[n];
  if(!snippet||target[file].includes(snippet))return;
  if(file==='SQL')target.SQL=snippet;
  else if(n===7&&target.HTML.includes('<section>'))target.HTML=target.HTML.replace('<section>',snippet+'\n<section>');
  else target[file]+=(target[file]?'\n\n':'')+snippet;
}
function stop(){
  generation++;
  poll.stop();
  $('page').srcdoc='';
  display([]);
}
function safe(value){return JSON.stringify(value).replaceAll('<','\\u003c')}
async function run(){
  stop();
  const id=generation;
  const source={...files};
  say('Running…');
  try{
    const rows=source.SQL.trim()?await poll.run(source.SQL):[];
    if(id!==generation)return;
    display(rows);
    const setup="const resultRows="+safe(rows)+";\n"+bridge;
    const safety="window.onerror=(message)=>parent.postMessage({kind:'issue',message:String(message)},'*'); document.addEventListener('submit',e=>e.preventDefault());";
    $('page').srcdoc='<!doctype html><html lang="en"><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; form-action \'none\'; base-uri \'none\'">'+
      '<style>'+source.CSS+'</style><script>'+safety+'</script><body>'+source.HTML+
      '<script>'+setup+'\n'+source.JS.replace(/<\/script/gi,'<\\/script')+'</script></body></html>';
    say(source.SQL.trim()?rows.length+' rows returned. Compare the preview and query rows.':'Page ready. Add SQL in step 4 to see data.');
  }catch(e){if(id===generation)say('SQLite: '+e.message+' Edit your query and run again.')}
}
window.addEventListener('message',e=>{
  if(e.source===$('page').contentWindow&&e.data?.kind==='issue')say('Page: '+String(e.data.message).slice(0,220));
});
for(const name of Object.keys(files)){
  const button=document.createElement('button');
  button.textContent=name;
  button.onclick=()=>openTab(name);
  $('tabs').append(button);
}
steps.forEach(([title],i)=>$('step').add(new Option((i+1)+' · '+title,i)));
$('code').oninput=()=>{dirty=true;files[tab]=$('code').value;say('Edited '+tab+'. Run to update the preview.')};
$('step').onchange=()=>show(Number($('step').value));
$('prev').onclick=()=>show(step-1);
$('next').onclick=()=>show(step+1);
$('add').onclick=()=>{
  const file=steps[step][1];
  if(file==='SQL'&&files.SQL&&!confirm('Replace the SQL tab with this example?'))return;
  addExample(files,step);
  dirty=true;
  openTab(file);
  $('code').scrollTop=$('code').scrollHeight;
  say('Example ready. Run the project to see what changed.');
};
$('before').onclick=()=>{
  if(!confirm('Replace the current code with the starting point for this step? Your saved draft stays unchanged.'))return;
  files=fresh();
  for(let i=0;i<step;i++)addExample(files,i);
  dirty=true;
  poll.clear();
  show(step);
  run();
};
$('run').onclick=run;
$('stop').onclick=()=>{stop();say('Stopped. Code and votes retained.')};
$('reset').onclick=()=>{poll.clear();run()};
$('save').onclick=()=>{
  try{localStorage.setItem(key,JSON.stringify({files,step}));dirty=false;say('Code and step saved on this browser. Votes are session only.')}
  catch{say('Storage unavailable. Keep this tab open.')}
};
$('clear').onclick=()=>{
  if(confirm('Delete the saved Museum Picks draft on this browser? The editor will stay open.')){
    try{localStorage.removeItem(key);dirty=true;say('Saved draft cleared.')}catch{say('Storage unavailable.')}
  }
};
$('close').onclick=()=>{
  if((dirty||poll.count)&&!confirm('Leave the project? Unsaved edits and session votes will be lost.'))return;
  dirty=false;
  if(parent!==window)parent.postMessage('museum-close',location.origin);
  else location.href='../../';
};
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=true}});
try{
 const saved=JSON.parse(localStorage.getItem(key));
 if(saved&&Number.isInteger(saved.step)&&steps[saved.step]&&Object.keys(files).every(k=>typeof saved.files[k]==='string')){
   files=saved.files;step=saved.step;say('Draft restored. Press Run to start a fresh vote session.');
 }
}catch{say('Session only. Saved code unavailable.')}
show(step);
fetch('../starter.sql').then(r=>r.text()).then(s=>$('seed').textContent=s).catch(()=>$('seed').textContent='Starter unavailable.');
