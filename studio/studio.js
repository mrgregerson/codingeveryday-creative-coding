(() => {
'use strict';
const $=id=>document.getElementById(id), runtime=window.STUDIO_PHASER_RUNTIME, media=window.STUDIO_WEB_ASSETS;
const blankProfile={id:'web-blank',title:'Untitled project',runtime:'web-javascript',entry:'script.js',html:'index.html',css:'style.css',files:['index.html','style.css','script.js'],lessons:[]};
const blankFiles={'index.html':'<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>My website</title>\n  <link rel="stylesheet" href="style.css">\n</head>\n<body>\n\n  <script src="script.js"></script>\n</body>\n</html>','style.css':'','script.js':''};
const savedPoll={
  id:'flask-saved-poll',title:'Save a tally',runtime:'flask-guided',files:['app.py'],entry:'app.py',
  lessons:[{
    title:'Keep votes after Stop',editLine:4,
    goal:'A variable lasts while the app runs. A file can keep totals for the next run.',
    tasks:['Run the poll and vote once. Choose Stop, then Run. What happened to the vote?',
      'On line 5, change KEEP_VOTES = False to KEEP_VOTES = True. Run and vote twice.',
      'Stop and Run again. Look for your votes. Find the lines that read and write votes.json.'],
    test:'Choose Run without voting. The count should stay the same. Clear saved votes when done on a shared device.',
    hint:'Studio keeps the file’s counts in this browser for this project and design. A different question or list of choices has its own tally. Downloaded Python uses a local votes.json file.',
  }]
};
// Museum Picks uses the same profile, file tabs and guide as the other projects.
const museumTasks=[
  [
    "Make the page",
    "HTML",
    "What should a visitor do here?",
    "In the HTML tab, replace Sample heading inside <h1> with “Which exhibit should return?” Keep the opening and closing tags.",
    "<p class=\"eyebrow\">MUSEUM PICKS</p>\n<h1>Which exhibit should return?</h1>\n<p>Choose one exhibit for next Saturday.</p>",
    "A question appears in the preview.",
    "Sample heading",
    "Which exhibit should return?"
  ],
  [
    "Give results a home",
    "HTML",
    "Where will the sorted rows go?",
    "Find the new ordered list under Results. Change id=\"display\" to id=\"results\". Later, JavaScript will use this ID to find the list.",
    "<section>\n  <h2>Results</h2>\n  <ol id=\"results\" aria-live=\"polite\"></ol>\n</section>",
    "The heading appears. The list is still empty because we have not supplied any data.",
    "display",
    "results"
  ],
  [
    "Style the list",
    "CSS",
    "How can the results stand out?",
    "Find the section rule. Change the border width from 0px to 2px so visitors can see the results panel.",
    "body { margin: 18px; background: #f3f5ed; color: #173c3a; font: 16px/1.5 system-ui; }\nh1 { font: bold 1.8rem Georgia; }\n.eyebrow { letter-spacing: .12em; color: #875023; }\nsection { padding: 16px; background: white; border: 2px solid #167568; border-radius: 12px; }\nh2 { margin: 0; }\nli { padding: 8px; border-bottom: 1px solid #d3e0db; }\nform { margin: 16px 0; }\nlabel { display: block; font-weight: bold; }\nselect, button { font: inherit; padding: 9px; border: 1px solid #076357; border-radius: 8px; margin: 4px 0; }\nbutton { background: #076357; color: white; cursor: pointer; }\n#message { color: #096353; margin: 4px 0; }\n:focus-visible { outline: 3px solid #ce6616; outline-offset: 2px; }",
    "A bordered panel separates results from the question.",
    "0px solid",
    "2px solid"
  ],
  [
    "Count the votes",
    "SQL",
    "Which exhibit received no votes?",
    "The starter counts distinct exhibits within each group. Instead, count the individual votes. Replace COUNT(DISTINCT votes.exhibit_id) with COUNT(votes.id). Check Query rows.",
    "SELECT exhibits.name, COUNT(votes.id) AS total\nFROM exhibits\nINNER JOIN votes ON votes.exhibit_id = exhibits.id\nGROUP BY exhibits.id, exhibits.name;",
    "Query rows show Fossils 2 and Space 1. Robotics has no matching vote.",
    "COUNT(DISTINCT votes.exhibit_id)",
    "COUNT(votes.id)"
  ],
  [
    "Keep the zeroes",
    "SQL",
    "How do we include Robotics?",
    "Change INNER JOIN to LEFT JOIN. Start with every exhibit, including those without a vote. Why does COUNT(votes.id) leave Robotics at zero?",
    "SELECT exhibits.name, COUNT(votes.id) AS total\nFROM exhibits\nLEFT JOIN votes ON votes.exhibit_id = exhibits.id\nGROUP BY exhibits.id, exhibits.name;",
    "Robotics appears with zero. COUNT(*) would count the unmatched row as one.",
    "INNER JOIN",
    "LEFT JOIN"
  ],
  [
    "Draw each row",
    "JS",
    "How does a database row become part of the page?",
    "In showResults, replace #display with #results in querySelector. This connects the query rows to the ordered list you created in step 2.",
    "function showResults(rows) {\n  const list = document.querySelector('#results');\n  if (!list) return;\n  list.replaceChildren();\n  for (const [name, total] of rows) {\n    const item = document.createElement('li');\n    item.textContent = name + ' · ' + total;\n    list.append(item);\n  }\n}\nshowResults(resultRows);",
    "Each query row now appears as a list item in the page.",
    "#display",
    "#results"
  ],
  [
    "Sort the results",
    "SQL",
    "Should sorting happen before or after we build the list?",
    "The new ORDER BY line puts the fewest votes first. Change ASC to DESC to put the most votes first. The exhibit name breaks ties.",
    "SELECT exhibits.name, COUNT(votes.id) AS total\nFROM exhibits\nLEFT JOIN votes ON votes.exhibit_id = exhibits.id\nGROUP BY exhibits.id, exhibits.name\nORDER BY total DESC, exhibits.name;",
    "The list follows the query order. With DESC you should see Fossils, Space and Robotics.",
    "ASC",
    "DESC"
  ],
  [
    "Build a ballot",
    "HTML",
    "How does the database recognize a choice?",
    "Look at the new form above the results. Change the Robotics option from value=\"0\" to value=\"3\" to match its ID in the starter tables.",
    "<form id=\"ballot\">\n  <label for=\"choice\">Choose an exhibit</label>\n  <select id=\"choice\" required>\n    <option value=\"\">Choose…</option>\n    <option value=\"1\">Fossils</option>\n    <option value=\"2\">Space</option>\n    <option value=\"3\">Robotics</option>\n  </select>\n  <button type=\"button\">Vote</button>\n  <p id=\"message\" role=\"status\"></p>\n</form>",
    "A label, selector and Vote button appear above the results.",
    "value=\"0\"",
    "value=\"3\""
  ],
  [
    "Connect the button",
    "JS",
    "What happens when someone clicks Vote?",
    "The button listens for the wrong event. Replace 'change' with 'click'. Run and check, then vote once for Robotics. The helper inserts the ID and returns the updated rows.",
    "const ballot = document.querySelector('#ballot');\nballot.querySelector('button').addEventListener('click', async () => {\n  if (!ballot.reportValidity()) return;\n  const choice = ballot.querySelector('select');\n  const button = ballot.querySelector('button');\n  const message = ballot.querySelector('#message');\n  if (button.disabled) return;\n  button.disabled = true;\n  try {\n    const rows = await recordVote(Number(choice.value));\n    showResults(rows);\n    message.textContent = 'Vote recorded. Next visitor!';\n    ballot.reset();\n    choice.focus();\n  } catch (error) {\n    message.textContent = error.message;\n  } finally {\n    button.disabled = false;\n  }\n});",
    "Robotics has one vote and moves ahead of Space because tied results sort by name.",
    "'change'",
    "'click'"
  ],
  [
    "Test your museum",
    "JS",
    "Can a second visitor use your page?",
    "Run the poll, then vote for Robotics three times. Use Reset votes for a fresh tally. Why does the list reorder?",
    "",
    "Robotics leads with 3, followed by Fossils 2 and Space 1. Explain how one choice traveled from the form to the results list.",
    "",
    ""
  ]
];
const museumKeys={HTML:'index.html',CSS:'style.css',SQL:'report.sql',JS:'script.js'};
function museumStarter(previous,n,answer=false){
 const out={...previous};
 const [,kind,,,sample,,placeholder,edit]=museumTasks[n];
 const key=museumKeys[kind];
 let snippet=answer?sample:sample.replace(edit,placeholder);
 if(n===4){
   if(answer)out[key]=out[key].replace(/\bINNER\s+JOIN\b/i,'LEFT JOIN');
 }else if(n===6){
   out[key]=out[key].trim().replace(/;$/,'')+'\nORDER BY total '+(answer?'DESC':'ASC')+', exhibits.name;';
 }else if(n===7){
   out[key]=out[key].replace(/<section\b/i,match=>snippet+'\n\n'+match);
 }else if(snippet){
   out[key]+=(out[key]?'\n\n':'')+snippet;
 }
 return out;
}
const museumProfile={...blankProfile,id:'museum-sqlite-guided',title:'Museum Picks',files:Object.values(museumKeys),lessons:[]};
let museumExample=Object.fromEntries(museumProfile.files.map(k=>[k,'']));
museumTasks.forEach(([title,kind,goal,task,sample,test,find,edit],i)=>{
 const key=museumKeys[kind],starter=museumStarter(museumExample,i);
 const complete=museumExample=museumStarter(museumExample,i,true);
 museumProfile.lessons.push({title,goal,key,starter,complete,test,find,edit,start:starter[key],finish:complete[key],
   tasks:[task,i===9?'Check the page against Query rows.':'Press Run to check your work.'],
   hint:i===9?'The form sends an exhibit ID to SQLite. The SELECT sorts the new tally. JavaScript rebuilds the list.':'Open Compare with completed code and check '+key+'. Switch tabs to review other files.'});
});
const isMuseum=(p=project)=>p===museumProfile;
const museumReview=()=>isMuseum()&&state.lesson<(state.history?.length||0);
let museumPoll=null,museumRows=[],museumVote=0;
const museumBridge="// The Studio runs SQLite outside the preview. Only an exhibit ID crosses over.\nfunction recordVote(id) {\n  return new Promise((resolve, reject) => {\n    if (parent === window) return reject(Error('Open this project in Studio to vote.'));\n    function receive(event) {\n      if (event.source !== parent || event.data?.kind !== 'museum-result') return;\n      window.removeEventListener('message', receive);\n      if (event.data.error) reject(Error(event.data.error));\n      else resolve(event.data.rows);\n    }\n    window.addEventListener('message', receive);\n    parent.postMessage({kind: 'museum-vote', id}, '*');\n  });\n}";
function museumGate(message){
 if(!isMuseum())return;
 const n=state.lesson,review=museumReview(),done=!!state.tested[n];
 $('tested').checked=done;
 $('next').disabled=n===lessons.length-1||!done;
 $('museum-reset').hidden=n<8;
 $('next').textContent=n===9?(done?'Completed ✓':'Final test'):review?'Next step →':'Next lesson →';
 $('code').readOnly=review;
 $('museum-feedback').textContent=review?'Review copy · Next returns to your work.':message||(done?(n===9?'Poll complete!':'Checked. Next lesson is unlocked.'):'Make the edit and press Run.');
}
function museumMove(index){
 const old=state.lesson,history=state.history??=[];
 if(index<0||index>=lessons.length||index===old)return;
 if(index>history.length){
   if(old!==history.length||!state.tested[old]||index!==old+1)return;
   history.push(clone(state.files));
   state.files=museumStarter(state.files,index);
   delete state.pending;
 }else{
   if(old===history.length)state.pending=clone(state.files);
   state.files=clone(history[index]||state.pending);
   if(index===history.length)delete state.pending;
 }
 stop();museumPoll?.clear();
 state.lesson=index;state.active=lessons[index].key;
 render();$('guided-content').scrollTop=0;
 $('guided-content').querySelectorAll('details').forEach(d=>d.open=false);
 $('title').focus({preventScroll:true});
 $('framehost').textContent='Press Run to preview this step.';
 status(museumReview()?'Earlier work is read-only.':'Your earlier code is in place. Complete the new task.');
}
function museumFocus(){
 const l=lessons[state.lesson];
 if(compact.matches||viewMode==='preview')setView('code');
 state.active=l.key;renderEditor();renderReference();
 const c=$('code'),start=c.value.lastIndexOf(l.find);
 c.focus();
 if(start>=0){
   c.setSelectionRange(start,start+l.find.length);
   c.scrollTop=Math.max(0,(c.value.slice(0,start).split('\n').length-2)*parseFloat(getComputedStyle(c).lineHeight));
 }else status('That starter text has changed. Compare with completed code or press Run.');
 gutter();
}
function museumCheck(facts){
 const i=state.lesson;
 if(museumReview()||previewFailed)return;
 const sql=files()['report.sql'].replace(/--[^\n]*|\/\*[\s\S]*?\*\//g,' ');
 const rows=museumRows,totals=Object.fromEntries(rows);
 let problem='';
 if(!facts.heading)problem='Put “Which exhibit should return?” inside the h1.';
 else if(i>=1&&!facts.list)problem='The results section needs an ordered list with id="results".';
 else if(i>=2&&!facts.border)problem='Use a 2px solid border on the results section.';
 else if(i>=3&&(!/\bCOUNT\s*\(/i.test(sql)||!/\bGROUP\s+BY\b/i.test(sql)))problem='Count votes for each exhibit using COUNT and GROUP BY.';
 else if(i===3&&(!/\bINNER\s+JOIN\b/i.test(sql)||rows.length!==2||totals.Fossils!==2||totals.Space!==1))problem='Use INNER JOIN and count individual vote IDs. Fossils should have 2.';
 else if(i>=4&&(!/\bLEFT\s+(?:OUTER\s+)?JOIN\b/i.test(sql)||rows.length!==3||totals.Fossils!==2||totals.Space!==1||totals.Robotics!==museumVote))problem='Keep every exhibit with LEFT JOIN. Count vote IDs so unmatched exhibits show zero.';
 else if(i>=5&&(facts.items.length!==rows.length||!rows.every(([name,count],j)=>facts.items[j]===name+' · '+count)))problem='Connect #results to the query. Check the name and count on each line.';
 else if(i>=6&&(!/\bORDER\s+BY\s+total\s+DESC\b/i.test(sql)||rows.some((r,j)=>j&&r[1]>rows[j-1][1])))problem='Sort with ORDER BY total DESC so the highest count appears first.';
 else if(i>=7&&!facts.ballot)problem='Check the ballot. Robotics needs value="3".';
 else if(i===8&&files()['script.js'].includes("addEventListener('change'"))problem="The Vote button needs a click listener. Change 'change' to 'click'.";
 else if(i>=8&&museumVote!==(i===8?1:3))problem=museumVote>(i===8?1:3)?'Reset votes and try again.':'Vote for Robotics '+(i===8?'once.':(3-museumVote)+(museumVote===2?' more time.':' more times.'));
 state.tested[i]=!problem;
 museumGate(problem);persist();
}
function museumInspect(){
 const section=document.querySelector('section'),list=section?.querySelector('ol#results');
 const css=section&&getComputedStyle(section);
 const choice=document.querySelector('#ballot #choice');
 parent.postMessage({kind:'museum-check',heading:document.querySelector('h1')?.textContent.trim()==='Which exhibit should return?',
   list:!!list,border:css?.borderTopWidth==='2px'&&css.borderTopStyle==='solid',
   items:Array.from(list?.querySelectorAll('li')||[],li=>li.textContent.trim()),
   ballot:!!(choice?.required&&choice.querySelector('option[value="3"]')?.textContent.trim()==='Robotics'&&document.querySelector('#ballot button[type="button"]'))},'*');
}
function showMuseumRows(rows){
 museumRows=rows;
 $('museum-rows').textContent=rows.length?'Query rows · '+rows.map(r=>r.join(' ')).join('   /   '):'';
}
async function runMuseum(){
 stop();clear();
 const id=runGeneration;
 if(!museumReview()){state.tested[state.lesson]=false;persist()}
 museumGate('Checking…');
 try{
   if(!museumPoll){
     const mod=await import('./museum-sqlite/build/poll-host.js');
     if(id!==runGeneration)return;
     museumPoll=mod.pollSession(()=>isMuseum()?frame:null,'./museum-sqlite/poll-worker.js',(rows,id,count)=>{
       showMuseumRows(rows);
       museumVote=count;
     });
   }
   const query=files()['report.sql'];
   const rows=query.trim()?await museumPoll.run(query):[];
   if(id!==runGeneration)return;
   museumVote=museumPoll.count;
   showMuseumRows(rows);
   const compiled=compile();
   compiled.js='const resultRows='+JSON.stringify(rows)+';\n'+museumBridge+'\n'+compiled.js+
     '\n;(()=>{const check='+museumInspect.toString()+';check();new MutationObserver(check).observe(document.body,{childList:true,subtree:true});})();';
   startPreview(compiled);
   frame.title='Museum Picks preview';
 }catch(e){if(id===runGeneration){museumGate('Check report.sql · '+e.message);status(e.message);}}
}
window.addEventListener('message',e=>{
 if(isMuseum()&&frame&&e.source===frame.contentWindow&&e.data?.kind==='museum-check'&&Array.isArray(e.data.items))museumCheck(e.data);
});

const profiles=[blankProfile,window.STUDIO_PROJECT,window.STUDIO_PHASER_PROJECT,window.STUDIO_PARABOLIC_PROJECT,GreetingLab.profile,MuseumPoll.profile,savedPoll,museumProfile];
const isFlask=(p=project)=>p.runtime==='flask-guided';
const isPoll=(p=project)=>p===MuseumPoll.profile;
const isSavedPoll=(p=project)=>p===savedPoll;
const flaskTotal=GreetingLab.profile.lessons.length+MuseumPoll.profile.lessons.length+savedPoll.lessons.length;
const levelNumber=(p,i)=>isSavedPoll(p)?flaskTotal:i+1+(isPoll(p)?GreetingLab.profile.lessons.length:0);
const memory=new Map(),legacyKey='codingeveryday-studio-prototype-01',savedPrefix='codingeveryday.web-studio.v1.';
let project=blankProfile,lessons=project.lessons,keys=project.files,projectId=project.id,storeKey='codingeveryday-studio-prototype-02:'+projectId,autoGuide=false;
const isPhaser=()=>project.runtime==='phaser-typescript';
const isJavaScript=()=>project.runtime==='web-javascript';
const isFree=()=>project===blankProfile;
const clone=o=>JSON.parse(JSON.stringify(o));
function fresh(p=project){return {version:2,projectId:p.id,id:crypto.randomUUID(),name:p===blankProfile?'Untitled project':p.title.slice(0,70),lesson:0,active:p.runtime==='web-javascript'?p.html:p.entry,files:clone(p===blankProfile?blankFiles:p.lessons[0].starter),notes:{},tested:{},assets:{}};}
let state=fresh(),migrationNotice='',baseline=JSON.stringify(state);
let frame=null,runToken='',timer=null,logs=0,escapeTab=false,runGeneration=0,bootTimer=null,previewFailed=false;
const validFiles=(f,p)=>f&&p.files.every(k=>Object.hasOwn(f,k)&&typeof f[k]==='string'&&f[k].length<=250000);
const validIndex=(s,p)=>s&&Number.isInteger(s.lesson)&&s.lesson>=0&&s.lesson<Math.max(1,p.lessons.length)&&p.files.includes(s.active);
const validNotes=(n,p)=>n&&typeof n==='object'&&Object.keys(n).every(k=>/^\d+$/.test(k)&&Number(k)<p.lessons.length&&typeof n[k]==='string'&&n[k].length<=10000);
function validate(s,p=project){return (!isMuseum(p)||(s&&Array.isArray(s?.history??[])&&(s.history??[]).length<10&&(s.history??[]).every(f=>validFiles(f,p))&&s.lesson<=(s.history??[]).length&&(s.lesson===(s.history??[]).length||validFiles(s.pending,p))))&&(!isFlask(p)||(!Object.keys(s?.assets||{}).length&&Object.keys(s?.files||{}).length===1))&&media.valid(s?.assets)&&validIndex(s,p)&&s.version===2&&s.projectId===p.id&&validFiles(s.files,p)&&validNotes(s.notes,p)&&s.tested&&typeof s.tested==='object'&&Object.keys(s.tested).every(k=>/^\d+$/.test(k)&&Number(k)<p.lessons.length&&typeof s.tested[k]==='boolean');}
function normalize(s,p=project){
  if(!validate(s,p))throw Error('Invalid project data.');
  const id=typeof s.id==='string'&&/^[a-zA-Z0-9-]{1,80}$/.test(s.id)?s.id:crypto.randomUUID();
  const name=typeof s.name==='string'&&s.name.trim()?s.name.trim().slice(0,70):p.title.slice(0,70);
  return {version:2,projectId:p.id,id,name,lesson:s.lesson,active:s.active,files:Object.fromEntries(p.files.map(k=>[k,s.files[k]])),notes:clone(s.notes),...(isMuseum(p)?{history:clone(s.history||[]),...(s.pending?{pending:clone(s.pending)}:{})}:{}),tested:clone(s.tested),...(Object.keys(s.assets||{}).length?{assets:media.normalize(s.assets)}:{})};
}
function migrate(s,p=project){if(validate(s,p))return normalize(s,p);if(p.id==='endless-runner-canvas'&&validIndex(s,p)&&s.version===1&&s.work&&validNotes(s.notes,p)&&validFiles(s.work[s.lesson],p))return normalize({...fresh(p),lesson:s.lesson,active:s.active,files:clone(s.work[s.lesson]),notes:clone(s.notes)},p);return null;}
function recover(p,opening=false){
  if(opening)migrationNotice='';
  const cached=memory.get(p.id);if(validate(cached,p))return normalize(cached,p);
  try{const v=JSON.parse(localStorage.getItem('codingeveryday-studio-prototype-02:'+p.id)||'null');if(validate(v,p))return normalize(v,p);if(p.id==='endless-runner-canvas'){const old=JSON.parse(localStorage.getItem(legacyKey)||'null'),m=migrate(old,p);if(m){if(opening)migrationNotice='Recovered v0.1 active lesson files into one Canvas project.';return m;}}}catch{}
  return null;
}
function files(){return state.files;}
function persist(){if(!autoGuide)return false;memory.set(projectId,clone(state));try{localStorage.setItem(storeKey,JSON.stringify(state));localStorage.setItem(lastKey,projectId);return true;}catch{return false;}}
function dirty(){return JSON.stringify(state)!==baseline;}
function canLeave(){return !dirty()||persist()||confirm('Leave this project with unsaved changes? Save or download it first to keep your work.');}
function namedProjects(){
  const result=[];
  try{for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(!key?.startsWith(savedPrefix))continue;try{const raw=JSON.parse(localStorage.getItem(key)),p=profiles.find(x=>x.id===raw?.projectId);if(p&&validate(raw,p)&&key===savedPrefix+raw.id)result.push(normalize(raw,p));}catch{}}}catch{}
  return result.sort((a,b)=>a.name.localeCompare(b.name)||a.id.localeCompare(b.id));
}
function listSaved(){$('saved-project').replaceChildren(new Option('Select a project',''),...namedProjects().map(p=>new Option(p.name+' — '+(p.projectId==='web-blank'?'Website':p.projectId.startsWith('flask-')?'Flask':p.projectId==='endless-runner-phaser'?'Phaser':p.projectId==='endless-runner-canvas'?'Canvas':'Parabolic String Art'),p.id)));}
function filename(name){return name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')||'website';}
function setProject(p,next,resume=false,clean=true){
  const safe=normalize(next,p);stop();museumPoll?.clear();if(project!==p)viewMode="split";project=p;lessons=p.lessons;keys=p.files;projectId=p.id;storeKey='codingeveryday-studio-prototype-02:'+p.id;autoGuide=resume&&p!==blankProfile;
  assetPicker.close();state=safe;baseline=clean?JSON.stringify(state):null;
  $('project-name').value=state.name;setupProject();
}
function status(t){$('status').textContent=t;}
function log(t){if(logs++>=100)return;const c=$('console');$('console-empty').hidden=true;c.textContent+=(c.textContent?'\n':'')+String(t).slice(0,1500);c.parentElement.scrollTop=c.parentElement.scrollHeight;}
function clear(){logs=0;$('console').textContent='';$('console-empty').hidden=false;$('network-log').textContent='';}
let tally;
async function prepareTally(){
  if(tally)return true;
  try{
    await import('./flask/poll-project.js');
    if(tally)return true;
    const start=PollProject.source(PollProject.base,false),finish=PollProject.source(PollProject.base,true);
    Object.assign(savedPoll.lessons[0],{start,finish,starter:{'app.py':start},complete:{'app.py':finish}});
    tally=PollProject.preview({root:'flask/',host:$('framehost'),status:$('route-state'),scope:()=>state.id,
      busy:loading=>{$('run').disabled=loading;}});
    return true;
  }catch{
    const message='Could not load the saved poll. Check your connection and try again.';
    if(picker.open)$('learn-intro').textContent=message;
    else status(message);
    return false;
  }
}
function stop(){if(isMuseum()){museumPoll?.stop();showMuseumRows([])}if(isSavedPoll())tally.stop();GreetingLab.stop();setInspector(false);runGeneration++;clearTimeout(timer);clearTimeout(bootTimer);if(frame){frame.remove();frame=null;}runToken='';$('framehost').textContent='Preview stopped. Press Run to restart.';status('Preview stopped.');}
function gutter(){const c=$('code');$('gutter').textContent=Array.from({length:c.value.split('\n').length},(_,i)=>i+1).join('\n');$('gutter').scrollTop=c.scrollTop;const p=c.value.slice(0,c.selectionStart).split('\n');$('position').textContent=`Line ${p.length}, column ${p.at(-1).length+1}`;}
function renderEditor(){ $('active-file').textContent=state.active; if($('code').value!==files()[state.active])$('code').value=files()[state.active];document.querySelectorAll('[data-file]').forEach(b=>{b.classList.toggle('active',b.dataset.file===state.active);b.setAttribute('aria-pressed',String(b.dataset.file===state.active));});gutter();}
function diff(before,after){const a=before.split('\n'),b=after.split('\n'),dp=Array.from({length:a.length+1},()=>new Uint32Array(b.length+1));for(let i=a.length-1;i>=0;i--)for(let j=b.length-1;j>=0;j--)dp[i][j]=a[i]===b[j]?dp[i+1][j+1]+1:Math.max(dp[i+1][j],dp[i][j+1]);let i=0,j=0,rows=[];while(i<a.length||j<b.length){if(i<a.length&&j<b.length&&a[i]===b[j])rows.push([' ',a[i++],j++]);else if(i<a.length&&(j===b.length||dp[i+1][j]>=dp[i][j+1]))rows.push(['−',a[i++],null]);else rows.push(['+',b[j++],null]);}const el=$('changes');el.replaceChildren(...rows.flatMap((r,k)=>{if(r[0]===' '&&!rows.slice(Math.max(0,k-2),k+3).some(x=>x[0]!==' '))return [];const span=document.createElement('span');span.textContent=r[0]+' '+r[1];span.className=r[0]==='+'?'added':r[0]==='−'?'removed':'context';return [span];}));}
function renderReference(){if(isFree())return;const l=lessons[state.lesson];$('referenceFile').textContent=state.active;$('solution').textContent=l.complete[state.active];}
function render(){const free=isFree();$('guided-content').hidden=free;$('current-step').hidden=free;if(free){$('progress').textContent='';renderEditor();return;}const l=lessons[state.lesson];$('progress').textContent=isFlask()?`Level ${levelNumber(project,state.lesson)} of ${flaskTotal}`:`Lesson ${state.lesson+1} of ${lessons.length}`;$('title').textContent=`${String(levelNumber(project,state.lesson)).padStart(2,'0')} ${l.title}`;$('goal').textContent=l.goal;$('tasks').replaceChildren(...l.tasks.map(t=>{const li=document.createElement('li');li.textContent=t;return li}));$('hint').textContent=l.hint;$('test').textContent=l.test;renderReference();diff(l.start,l.finish);$('reflection').value=state.notes[state.lesson]||'';$('tested').checked=!!state.tested[state.lesson];const end=state.lesson===lessons.length-1;
  $('find-edit').hidden=!(isPoll()||isSavedPoll()||isMuseum()&&l.find&&!museumReview());
  $('poll-handoff').hidden=!isSavedPoll();
  if(isPoll()||isSavedPoll())$('find-edit').textContent='Find line '+(l.editLine+1)+' in app.py';
  $('next').disabled=end&&!isFlask();
  $('next').textContent=end&&isFlask()?'Finish ✓':'Next lesson →';
  $('previous').disabled=state.lesson===0;$('current-step').textContent='Guide · '+levelNumber(project,state.lesson)+'/'+(isFlask()?flaskTotal:lessons.length)+' · '+l.title;renderEditor();persist(); 
  if(isMuseum()){
    $('find-edit').textContent='Find the edit in '+l.key;
    museumGate();
  }
}
function select(i){if(isMuseum())return museumMove(i);if(i<0||i>=lessons.length||i===state.lesson)return;state.lesson=i;render();$('guided-content').scrollTop=0;
  $('guided-content').querySelectorAll('details').forEach(d=>d.open=false);
  $('title').focus({preventScroll:true});status('Lesson changed. Your project code is unchanged.');}
function update(){if(isMuseum()){
 if(museumReview()){renderEditor();return}
 state.tested[state.lesson]=false;stop();museumGate('Code changed. Run again to check it.');
}if(isSavedPoll())tally.stop();if(isFlask())GreetingLab.changed(isPoll());files()[state.active]=$('code').value;gutter();const saved=persist();status(saved?'Tutorial progress saved in this browser.':'Unsaved changes — use Save locally to keep this project.');if(!isMuseum()&&!isFlask()&&$('auto').checked){clearTimeout(timer);timer=setTimeout(run,650);}}
function compile(){if(isFlask())throw Error("Use a project backup for Flask.");const f=files(),assets=media.normalize(state.assets);if(isJavaScript())return {html:f[project.html],css:f[project.css],js:f[project.entry],library:'',license:'',assets};if(!window.ts)throw Error('TypeScript compiler not loaded. Extract all files before opening index.html.');const source=ts.createSourceFile(project.entry,f[project.entry],ts.ScriptTarget.ES2020,true);if(ts.isExternalModule(source))throw Error('This prototype supports a single TypeScript script; import/export modules are not yet supported.');const r=ts.transpileModule(f[project.entry],{fileName:project.entry,compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.None},reportDiagnostics:true});const errors=(r.diagnostics||[]).filter(d=>d.category===ts.DiagnosticCategory.Error);if(errors.length){throw Error(errors.map(d=>{const loc=d.file&&d.start!==undefined?d.file.getLineAndCharacterOfPosition(d.start):null;return `${loc?'Line '+(loc.line+1)+': ':''}${ts.flattenDiagnosticMessageText(d.messageText,' ')}`}).join('\n'));}if(isPhaser()&&!runtime.source)throw Error('Load the approved Phaser library first.');return {html:f[project.html],css:f[project.css],js:r.outputText,library:isPhaser()?runtime.source:'',license:isPhaser()?runtime.license:'',assets};}
// Payload is encoded as JSON with all literal '<' removed, preventing a user string from closing the trusted script tag.
const json=v=>JSON.stringify(v).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
function makePage(payload,token=null){const preview=token!==null;const csp=preview?`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; connect-src 'none'; frame-src 'none'; object-src 'none'; form-action 'none'; base-uri 'none'">`:'';
return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${csp}<title>Website preview</title>${Object.keys(payload.assets||{}).length?'<!-- Project library artwork: Kenney, CC0 1.0, https://kenney.nl/assets -->':''}</head><body><script>\n(()=>{const p=${json(payload)}, token=${json(token)};const send=(kind,message)=>{if(token!==null)parent.postMessage({studio:token,kind,message:String(message).slice(0,1500)},'*')};window.addEventListener('error',e=>send('error',e.message||'Runtime error'));window.addEventListener('unhandledrejection',e=>send('error',String(e.reason)));window.addEventListener('securitypolicyviolation',e=>{send('warn','Preview blocked '+e.violatedDirective+' ('+e.blockedURI+')');if(e.violatedDirective==='connect-src'||/^https?:/.test(e.blockedURI))send('network','Blocked '+e.violatedDirective+' ('+e.blockedURI+')');});if(token!==null){let inspecting=false;let outlined=null,previousOutline='';const clearOutline=()=>{if(outlined){outlined.style.outline=previousOutline;outlined=null;}};window.addEventListener('message',e=>{if(e.source!==parent||e.data?.studio!==token||e.data?.kind!=='inspect-mode')return;inspecting=e.data.enabled===true;clearOutline();});document.addEventListener('pointerover',e=>{if(!inspecting||!(e.target instanceof Element))return;clearOutline();outlined=e.target;previousOutline=outlined.style.outline;outlined.style.outline='2px solid #1688e5';},true);document.addEventListener('click',e=>{if(!inspecting||!(e.target instanceof Element))return;e.preventDefault();e.stopImmediatePropagation();const el=e.target,r=el.getBoundingClientRect();send('inspect',el.tagName.toLowerCase()+(el.id?'#'+el.id:'')+(el.getAttribute('class')?' .'+el.getAttribute('class').trim().split(/\\s+/).join('.'):'')+' — '+Math.round(r.width)+' × '+Math.round(r.height)+' px');},true);for(const method of ['log','warn','error']){const old=console[method].bind(console);console[method]=(...args)=>{old(...args);send(method,args.map(x=>{try{return typeof x==='string'?x:JSON.stringify(x)}catch{return String(x)}}).join(' '))}}}try{const doc=new DOMParser().parseFromString(p.html,'text/html');document.title=doc.title||'Website preview';for(const node of doc.querySelectorAll('script,base,meta[http-equiv]'))node.remove();const resolvedCSS=(${media.installPreviewAssets.toString()})(doc,p.css,p.assets,${json(media.references(payload.assets))});document.body.replaceChildren(...Array.from(doc.body.childNodes));const style=document.createElement('style');style.textContent=resolvedCSS;document.head.append(style);if(token!==null&&p.library){const fit=document.createElement('style');fit.textContent='#app{max-width:min(100%,720px,max(100px,calc(100vh - 100px)));}';document.head.append(fit);}if(p.library){const lib=document.createElement('script');lib.textContent=p.library;document.body.append(lib);if(!window.Phaser||Phaser.VERSION!=='3.90.0')throw Error('Phaser 3.90.0 did not initialize.');send('library','Phaser '+Phaser.VERSION+' initialized. Waiting for game canvas.');}const script=document.createElement('script');script.textContent=p.js;document.body.append(script);if(p.library){const start=Date.now();const poll=()=>{if(document.querySelector('canvas')?.width>0){requestAnimationFrame(()=>send('ready','Phaser game canvas created.'));}else if(Date.now()-start>8000){send('error','Phaser loaded but no game canvas was created. Check the console and run Test Phaser engine.');}else setTimeout(poll,100);};poll();}else send('ready','Preview initialized.')}catch(e){send('error',String(e));}})();\n<\/script></body></html>`;}
async function run(){
  if(isMuseum())return runMuseum();
  if(isSavedPoll()){
    clearTimeout(timer);status('');
    try{
      const {d,keep}=PollProject.parse(files()['app.py']);
      await tally.run(d,keep);
    }catch(e){$('route-state').textContent=e.message;}
    return;
  }
  if(isFlask()){clearTimeout(timer);status('');GreetingLab.run(files()['app.py'],isPoll());return;}
  runGeneration++;clearTimeout(timer);clearTimeout(bootTimer);clear();if(isPhaser()&&!runtime.source){$('framehost').textContent='Load the approved Phaser library to start the game preview.';status('Phaser library required. Open Phaser library & diagnostics below the preview.');return;}let compiled;try{compiled=compile();log(isJavaScript()?'Running HTML, CSS and JavaScript.':'TypeScript '+ts.version+' — transpiled successfully (syntax check only).');}catch(e){log(e.message);status('Compilation failed; previous preview retained.');setDebug(true);return;}startPreview(compiled);}
function startPreview(compiled, diagnostic=false){setInspector(false);clearTimeout(bootTimer);if(frame)frame.remove();previewFailed=false;runToken=crypto.getRandomValues(new Uint32Array(4)).join('-');frame=document.createElement('iframe');frame.title=diagnostic?'Phaser engine diagnostic':'Learner game preview';frame.setAttribute('sandbox','allow-scripts');frame.srcdoc=makePage(compiled,runToken);$('framehost').replaceChildren(frame);status(diagnostic?'Testing Phaser without changing your code…':'Starting preview…');bootTimer=setTimeout(()=>{if(!previewFailed){status('Preview did not confirm startup. Inspect console; try Test Phaser engine.');log('No preview-ready signal within 12 seconds.');}},12000);}
$('smoke').onclick=()=>{if(!runtime.source)return;runGeneration++;clearTimeout(timer);clear();log('Engine diagnostic — learner source unchanged.');startPreview({html:'<html><body><div id="app"></div></body></html>',css:'body{margin:0;background:#edf6f2}#app{width:100%;aspect-ratio:1}',js:`new Phaser.Game({type:Phaser.CANVAS,width:360,height:360,parent:'app',scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},audio:{noAudio:true},scene:{create(){this.add.rectangle(180,180,360,360,0x24674d);this.add.text(180,180,'PHASER READY',{fontSize:'24px',color:'white'}).setOrigin(0.5);console.log('Engine test scene created.');}}});`,library:runtime.source,license:runtime.license},true);};
window.addEventListener('message',e=>{if(!frame||e.source!==frame.contentWindow||!e.data||e.data.studio!==runToken||!['library','ready','log','warn','error','network','inspect'].includes(e.data.kind)||typeof e.data.message!=='string')return;if(e.data.kind==='inspect'){if($('inspect-element').getAttribute('aria-pressed')==='true')$('inspect-status').textContent=e.data.message.slice(0,500);return;}if(e.data.kind==='network'){const n=$('network-log');n.textContent=(n.textContent+e.data.message.slice(0,1500)+'\n').slice(-18000);return;}log(e.data.kind+': '+e.data.message);if(e.data.kind==='error'){previewFailed=true;if(isMuseum()&&!museumReview()){state.tested[state.lesson]=false;museumGate('Check the error in Console, then run again.');persist()}clearTimeout(bootTimer);status('Runtime error — inspect the console.');setDebug(true);}else if(e.data.kind==='ready'){clearTimeout(bootTimer);if(!previewFailed)status(isMuseum()?$('museum-feedback').textContent:'');}else if(e.data.kind==='library'&&!previewFailed)status(e.data.message);});
function download(name,content,type){const a=document.createElement('a');const url=URL.createObjectURL(content instanceof Blob?content:new Blob([content],{type}));a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
$('run').onclick=run;$('stop').onclick=stop;$('clear').onclick=clear;$('focus').onclick=()=>frame?.focus();$('next').onclick=()=>{
  if(!isFlask()||state.lesson<lessons.length-1)return select(state.lesson+1);
  $('finish-title').textContent=isPoll()?'What does the poll remember?':'One function, many greetings';
  $('exit-question').textContent=isPoll()?'Which request adds a vote? Explain why Run keeps the tally but Stop clears it.':'Can you greet Ari without changing the code? Explain why /hello/Ari and /hello/Jo reach the same function.';
  $('next-flask').hidden=isSavedPoll();
  $('next-flask').textContent=isPoll()?'Try saving votes →':'Explore the museum poll →';
  if(isSavedPoll()){
    $('finish-title').textContent='What travels with your design?';
    $('exit-question').textContent='Why can this browser remember votes while a new design starts at zero? Close this window to download your design for Pro.';
  }
  $('finish-guide').showModal();
};
$('next-flask').onclick=()=>{$('finish-guide').close();outline(isPoll()?savedPoll:MuseumPoll.profile);};
$('return-guide').onclick=()=>$('finish-guide').close();
$('finish-save').onclick=()=>{$('finish-guide').close();$('save').click();};
$('previous').onclick=()=>select(state.lesson-1);
$('reset').onclick=()=>{if(!canLeave())return;tutorialsOpen=false;viewMode='split';setProject(blankProfile,fresh(blankProfile));syncLayout();status('New blank website.');};
$('restart-tutorial').onclick=()=>{if(isFree()||!confirm('Restart this tutorial from lesson 1? Save or download your current project first.'))return;setProject(project,fresh(project),autoGuide,false);status('Tutorial restarted.');};
$('tested').onchange=()=>{if(isMuseum())return museumGate();state.tested[state.lesson]=$('tested').checked;render();status(autoGuide?'Self-check updated in the tutorial draft.':'Self-check updated. Save locally to keep your changes.');};
$('project-name').oninput=()=>{state.name=$('project-name').value;const saved=persist();status(saved?'Tutorial progress saved in this browser.':'Unsaved changes — use Save to keep this project.');};
$('save').onclick=()=>{try{const safe=normalize(state);localStorage.setItem(savedPrefix+safe.id,JSON.stringify(safe));state=safe;$('project-name').value=state.name;baseline=JSON.stringify(state);persist();listSaved();status('Saved in this browser: '+state.name+'.');}catch(e){status('Save failed: '+e.message+'. Download project instead.');}};
$('saved-project').onchange=async()=>{const id=$('saved-project').value;$('saved-project').value='';if(!id)return;const next=namedProjects().find(p=>p.id===id);if(!next){status('Saved project not found.');return;}const p=profiles.find(x=>x.id===next.projectId);if(isSavedPoll(p)&&!await prepareTally())return;if(!canLeave())return;tutorialsOpen=p!==blankProfile;setProject(p,next);syncLayout();$('web-project-menu').open=false;status('Opened '+state.name+'.');};
$('download-project').onclick=()=>{try{const safe=normalize(state),data=JSON.stringify(safe);if(new TextEncoder().encode(data).length>4000000)throw Error('Backup exceeds 4 MB. Remove assets or shorten source.');download(filename(safe.name)+'.cedweb.json',data,'application/json');status('Project backup downloaded.');}catch(e){status('Download failed: '+e.message);}};
$('open').onclick=()=>$('file').click();
$('file').onchange=async()=>{const f=$('file').files[0];try{if(!f)return;if(f.size>4000000)throw Error('Choose a valid project JSON smaller than 4 MB.');const raw=JSON.parse(await f.text()),p=profiles.find(x=>x.id===raw?.projectId)||(raw?.version===1?profiles[1]:null);const next=p&&migrate(raw,p);if(!next)throw Error('This file is not a supported Web Studio project.');if(isSavedPoll(p)&&!await prepareTally())return;if(!canLeave())return;next.id=crypto.randomUUID();tutorialsOpen=p!==blankProfile;setProject(p,next,false,false);syncLayout();status('Imported '+state.name+'. Save locally to keep this copy.');}catch(e){status('Import failed: '+e.message);}finally{$('file').value='';}};
$('export').onclick=()=>{if(isMuseum())return $('download-project').click();if(isFlask()){$('download-source-zip').click();return;}$('web-project-menu').open=false;$('share-online-option').hidden=location.origin!=='https://studio.codingeveryday.com';$('share-download-status').textContent='';$('share-options').showModal();};
$('close-share').onclick=()=>$('share-options').close();
$('share-download').onclick=()=>{try{const p=compile();download(filename(state.name)+'.html',makePage(p),'text/html');$('share-download-status').textContent='HTML downloaded. Open it in your browser or send the file to someone else.';status('Exported independent HTML file'+(isPhaser()?' with Phaser 3.90.0 included':'')+'. Test it before publishing.');}catch(e){log(e.message);$('share-download-status').textContent='Export failed. '+e.message;status('Export failed. Fix compilation errors first.');}};
$('auto').onchange=()=>{clearTimeout(timer);if($('auto').checked)timer=setTimeout(run,650);};
$('reflection').oninput=()=>{state.notes[state.lesson]=$('reflection').value.slice(0,10000);persist();};
const emptyAssets=Object.freeze({});
const assetPicker=STUDIO_WEB_PICKER.setup({current:()=>state.assets||emptyAssets,add(path,data){state.assets=media.normalize({...state.assets,[path]:data});persist();status('Added '+media.references(state.assets)[path]+'. Select its thumbnail for code examples.');},remove(path){const next={...state.assets};delete next[path];state.assets=next;persist();status('Image removed. Run to refresh your preview.');},status});
$('download-source-zip').onclick=()=>{try{const safe=normalize(state),items=Object.entries(safe.files);if(isSavedPoll())PollProject.parse(safe.files['app.py']);else if(isFlask())(isPoll()?MuseumPoll:GreetingLab).settings(safe.files['app.py'],'/');for(const [path,data] of Object.entries(safe.assets||{}))items.push([path,Uint8Array.from(atob(data.slice(22)),c=>c.charCodeAt(0))]);if(Object.keys(safe.assets||{}).length){
  const refs=media.references(safe.assets);
  items.push(['IMAGE-PATHS.txt','Web Studio short names and original PNG paths\n\n'+Object.entries(refs).map(([path,name])=>name+'  =  '+path).join('\n')+'\n']);
}items.push(['ASSET-CREDITS.txt',assetPicker.credits],['README.txt',isMuseum()?'Museum Picks source files. Use Local files and Download backup to reopen the guided project with SQLite in Web Studio.':isFlask()?'Guided Flask project. Levels 4–7 count in memory. Level 8 with KEEP_VOTES enabled writes votes.json. Run each app in its own folder. Exported projects exclude the tally. In an environment with Flask 3.1.2 installed, use flask --app app run for local development. Use the Studio JSON backup to restore the guide.':'Source archive from CodingEveryday Web Studio. Files are the learner’s exact source, not a compiled website. In Studio and Download HTML, short image names and full paths work. For hosting the separate files, replace short names with the PNG paths in IMAGE-PATHS.txt in HTML, CSS and JavaScript. Replace assetURL("assets/...png") with the quoted path itself. TypeScript projects need compilation and the approved Phaser runtime if used. Use Download HTML for a runnable independent export.']);download(filename(safe.name)+'-source.zip',media.zipFiles(items),'application/zip');status('Source files and selected assets downloaded.');}catch(e){status('Source export failed: '+e.message);}};
const checkLabel=$('tested').parentElement,checkNote=checkLabel.nextElementSibling;

const feedback=document.createElement('span');feedback.id='museum-feedback';feedback.setAttribute('role','status');
$('next').parentElement.before(feedback);
feedback.style.cssText='padding:6px 12px;font:600 13px/1.35 system-ui;overflow-wrap:anywhere';
const rowsLabel=document.createElement('div');rowsLabel.id='museum-rows';rowsLabel.className='micro';
const resetVotes=document.createElement('button');resetVotes.type='button';resetVotes.textContent='Reset votes';resetVotes.id='museum-reset';
resetVotes.onclick=()=>{museumPoll?.clear();runMuseum()};
$('preview-note').after(rowsLabel,resetVotes);
function setupProject(){
  $('code').readOnly=false;
  checkLabel.style.display=checkNote.style.display=isMuseum()?'none':'';feedback.hidden=!isMuseum();
  checkLabel.parentElement.hidden=isMuseum();
  const continuity=document.querySelector('.continuity');
  if(continuity){continuity.dataset.original??=continuity.textContent;continuity.textContent=isMuseum()?'Run to unlock Next. Each step keeps your code and adds a new task.':continuity.dataset.original;}
  $('tested').disabled=isMuseum();
  rowsLabel.hidden=resetVotes.hidden=!isMuseum();
  $('solution').parentElement.querySelector('summary').textContent=isMuseum()?'Compare full code through this step':'Compare with completed code';
  assetPicker.renderProject();
  $('projectTitle').textContent=project.title;$('project-name').value=state.name;
  $('file-note').textContent=isJavaScript()?'HTML, CSS and JavaScript are combined automatically in the preview.':'Guided project files';
  $('preview-note').textContent=isJavaScript()?'Edit index.html, style.css and script.js. Run refreshes the preview.':'Click inside the game for keyboard controls. Run restarts the preview; manual Run is recommended for active games.';
  document.body.classList.toggle('phaser-project',isPhaser());
  $('runtimePanel').hidden=!isPhaser();$('runtimeStatus').textContent=runtime.source?'Library bytes verified — run to test engine.':'Checking hosted library…';$('smoke').disabled=!runtime.source;
  $('colorHelp').textContent=isJavaScript()?'Use a CSS color name or a hex value in style.css.':isPhaser()?'Use color("royalblue") for Phaser shapes, or a quoted color in text styles. In CSS use unquoted color names.':'Use ctx.fillStyle = "royalblue" in Canvas; in CSS use color: royalblue.';
  $('tabs').replaceChildren(...keys.map(key=>{const b=document.createElement('button');b.type='button';b.dataset.file=key;b.textContent=key;return b;}));
  document.querySelectorAll('[data-file]').forEach(b=>b.onclick=()=>{state.active=b.dataset.file;renderEditor();renderReference();persist();});
  $('guided-content').scrollTop=0;
  $('guided-content').querySelectorAll('details').forEach(d=>d.open=false);
  const flask=isFlask();
  phoneGuide=compact.matches&&tutorialsOpen;
  $('route-panel').hidden=!flask;
  $('route').value='/';
  $('route').readOnly=isPoll()||isSavedPoll();
  $('auto').disabled=flask||isMuseum();
  document.querySelector('.auto').hidden=flask||isMuseum();
  document.querySelector('.palette').hidden=flask;
  document.querySelector('.preview-filename').textContent=flask?'Flask':'index.html';
  workspace.classList.toggle('one-file',flask);
  document.querySelector('#project-help-dialog .project-help-list').hidden=flask;
  $('flask-help').hidden=!flask;
  $('project-help-title').textContent=flask?'Keep your Flask project':'Save or share my website';
  for(const id of ['focus','inspect-element','desktop-view','mobile-view'])$(id).hidden=flask;
  $('online-projects').hidden=flask||location.origin!=='https://studio.codingeveryday.com';
  $('export').textContent=flask?'Source ZIP':'Share';
  $('export').title=flask?'Download Python source. Use Local files for an editable Studio backup.':'Share your website';
  if(flask){
    status(isSavedPoll()?'Save a tally · Use fictional examples. Only this browser can restore your counts.':isPoll()?'Museum poll · Run to open the form. Use the edits in the guide.':'Flask guide · Edit the greeting or turn on the two routes. Run checks your changes.');
    $('framehost').textContent='Choose Run to start Python and Flask (about 13 MB on first use).';
    $('file-note').textContent=isPoll()?'Guided edits only. Use Show exact changes for each level.':'Guided edits only. Change the greeting or activate the two routes.';
    $('preview-note').replaceChildren('Flask runs locally. Use Local files → Download backup to keep your progress. ');
    const a=document.createElement('a');
    a.href='flask/notices.txt';a.target='_blank';a.rel='noopener';a.textContent='Notices';
    $('preview-note').append(a);
  }
  if(isMuseum()){
    $('export').textContent='Backup';$('export').title='Download your code and progress';
    $('file-note').textContent='Make the edit, then press Run. Compare the completed code for each file in Learn.';
    $('preview-note').textContent='SQLite · Votes stay in this step. Run checks your code.';
    $('framehost').textContent='Edit the starter and press Run to check your work.';
    status('Follow the current step in Learn.');
  }
  render();
  syncLayout();
  if(!flask&&!isMuseum())run();
  if(isPhaser()&&!runtime.source&&location.protocol.startsWith('http'))loadRuntime();if(migrationNotice)status(migrationNotice);
}
// Browsing never calls setProject. Only an explicit start/resume may leave a project.
const picker = $('learn-picker');
const compact = matchMedia('(max-width:1000px)');
const lastKey = 'codingeveryday.web-studio.last-guide';
// The menu describes each category. Starter code, titles and progress stay with the project.
const menu = [
  {profile:window.STUDIO_PARABOLIC_PROJECT, title:'String art', icon:'∿',
   project:'Draw curves with lines', tool:'HTML, CSS & JavaScript', practice:2, challenge:4,
   goals:['Change the heading above your drawing.', 'Adjust the frame and trace four strings.',
          'Reverse the order of points to make a curve.', 'Predict which points repeat, then save your design.']},
  {profile:window.STUDIO_PROJECT, title:'Canvas', icon:'↗',
   project:'Make a runner jump', tool:'TypeScript', practice:3, challenge:5,
   goals:['Draw a player and choose a color.', 'Move an obstacle across the screen.',
          'Make the runner jump and land.', 'Detect a hit and award points for clearing obstacles.',
          'Change a game rule and prepare your own website.']},
  {profile:window.STUDIO_PHASER_PROJECT, title:'Phaser', icon:'◆',
   project:'Build a game with scenes', tool:'TypeScript', practice:4, challenge:9,
   goals:['Create a world and choose the sky color.', 'Give a player solid ground to stand on.',
          'Jump only when the player is on the ground.', 'Move a hurdle toward the player.',
          'End the run on a hit and start again.', 'Let the player duck under an obstacle.',
          'Decide when to jump and when to slide.', 'Award points for time spent running.',
          'Increase the speed without changing jump height.', 'Wait for the player to start the game.',
          'Add swipes for jumping and sliding.', 'Customize the game and test an exported copy.']},
  {profile:GreetingLab.profile, title:'Flask', icon:'/',
   project:'Greet a visitor and build a museum poll', tool:'Python', practice:2, challenge:3,
   goals:['Change the home page greeting.', 'Give /about its own Python function.',
          'Greet different visitors with one route.']},
  {profile:museumProfile,title:"SQLite",icon:"▤",project:"Museum Picks",tool:"HTML, CSS, SQL and JavaScript",practice:4,challenge:8,goals:museumProfile.lessons.map(l=>l.goal)}
];
const pollCategory = {
  profile:MuseumPoll.profile,title:'Flask',project:'Museum poll',practice:1,challenge:4,
  goals:['Let the route accept a form submission.', 'Connect a menu choice to request.form.',
         'Put the chosen exhibit into a Jinja template.', 'Keep a running tally in a Python dictionary.']
};
const saveCategory={profile:savedPoll,title:'Flask',project:'Save a tally',practice:1,challenge:1,
  goals:['Save a tally locally and take your design to Web Studio Pro.']};
const categoryFor=p=>isSavedPoll(p)?saveCategory:isPoll(p)?pollCategory:menu.find(c=>c.profile===p);
let phoneGuide=false;
function guideDraft(p){
  return p===project ? state : recover(p);
}
function part(parent,tag,label,style){
  const el=document.createElement(tag);
  el.textContent=label;
  if(style)el.className=style;
  parent.append(el);
  return el;
}
let pickerViewId=0;
function pickerView(title,intro,details){
  pickerViewId++;
  $('learn-title').textContent=title;
  $('learn-intro').textContent=intro;
  $('learn-cards').hidden=details;
  $('learn-details').hidden=!details;
  $('all-projects').hidden=!details;
  $('picker-label').hidden=details;
  $('resume-guide').hidden=true;
  if(!picker.open)picker.showModal();
  picker.scrollTop=0;
  $('learn-title').focus({preventScroll:true});
}
function browse(){
  $('learn-cards').replaceChildren(...menu.map(category=>{
    const {profile:p,title,tool,icon}=category;
    const b=document.createElement('button');
    b.dataset.project=p.id;
    part(b,'span',icon,'category-icon').setAttribute('aria-hidden','true');
    part(b,'strong',title);
    part(b,'small',(isFlask(p)?flaskTotal:p.lessons.length)+' levels');
    part(b,'span',category.project,'category-project');
    part(b,'span',tool,'category-tool');
    b.onclick=()=>outline(p);
    return b;
  }));


























  pickerView('What would you like to make?', 'Choose a category to see its levels. Museum Picks unlocks each step as you build.',false);
  let active=project;
  if(isFree())try{active=profiles.find(p=>p.id===localStorage.getItem(lastKey));}catch{}
  const draft=active && active!==blankProfile && guideDraft(active);
  if(draft){
    const b=$('resume-guide');
    b.hidden=false;
    b.textContent='Continue · '+categoryFor(active).title+' · Level '+levelNumber(active,draft.lesson)+' · '+active.lessons[draft.lesson].title+' →';
    b.onclick=()=>startGuide(active);
  }
}
function focusGuide(){
  tutorialsOpen=true;phoneGuide=compact.matches;
  syncLayout();
  $('guided-content').focus({preventScroll:true});
}
async function startGuide(p,index,separate=false){
  if(isMuseum(p)){separate=false;index=undefined;}
  if(isSavedPoll(p)){
    const view=pickerViewId;
    if(!await prepareTally() || !picker.open || view!==pickerViewId)return;
  }
  if(p===project && !separate){
    picker.close();
    if(index!==undefined)select(index);
    return focusGuide();
  }
  if(!canLeave())return;
  const next=separate ? null : recover(p,true);
  const level=index ?? next?.lesson ?? 0;
  const guide=next || fresh(p);
  guide.lesson=level;
  if(!next){
    const lesson=p.lessons[level];
    guide.files=clone(lesson.starter);
    guide.active=p.files.find(k=>lesson.starter[k]!==lesson.complete[k])||guide.active;
    if(separate)guide.name=p.title+' · Level '+levelNumber(p,level)+' practice';
  }
  picker.close();
  tutorialsOpen=true;
  setProject(p,guide,!separate);
  if(separate)status('Practice copy opened. Choose Save locally to keep this copy. Your draft is unchanged.');
  focusGuide();
}
function outline(p){
  const category=categoryFor(p);
  $('flask-projects').hidden=!isFlask(p);
  $('greeting-levels').setAttribute('aria-pressed',String(p===GreetingLab.profile));
  $('save-level').setAttribute('aria-pressed',String(isSavedPoll(p)));
  $('poll-levels').setAttribute('aria-pressed',String(isPoll(p)));
  const draft=guideDraft(p);
  const index=draft?.lesson;
  const separate=$('separate-starter');
  separate.checked=false;
  $('practice-choice').hidden=!draft;
  if(isMuseum(p))$('practice-choice').hidden=true;
  const nav=$('nav');
  nav.replaceChildren(...p.lessons.map((lesson,i)=>{
    const number=i+1, tested=draft?.tested[i];
    const difficulty=number>=category.challenge?'Challenge':number>=category.practice?'Intermediate':'Beginner';
    const row=document.createElement('button');
    part(row,'span','Level '+levelNumber(p,i),'level-number');
    part(row,'strong',lesson.title);
    part(row,'span',difficulty,'difficulty '+difficulty.toLowerCase());
    part(row,'span',category.goals[i],'level-goal');
    if(index===i)row.setAttribute('aria-current','step');
    if(index===i||tested){
      const current=index===i?(p===project?'Current':'Last opened'):'';
      part(row,'span',[current,tested?(isMuseum(p)?'✓ Passed':'✓ Self-checked'):''].filter(Boolean).join(' · '),'level-state');
    }
    part(row,'span','›','level-arrow').setAttribute('aria-hidden','true');
    if(isMuseum(p)){
      row.disabled=i!==(index??0);
      if(i>(draft?.history?.length??0))row.title='Complete the previous step first';
    }
    row.onclick=()=>startGuide(p,i,separate.checked);
    return row;
  }));
  const action=$('start-guide');
  action.textContent=p===project?'Back to guide':draft?'Resume level '+levelNumber(p,index):'Start at level '+levelNumber(p,0);
  action.onclick=()=>startGuide(p);
  separate.onchange=()=>{
    action.hidden=separate.checked;
    $('level-hint').textContent=separate.checked?'Pick a level, then use Save locally to keep the copy.':'Choose a level to keep working with your code.';
  };
  separate.onchange();
  if(!draft)$('level-hint').textContent='Choose any level to open its starter code.';
  if(isMuseum(p))$('level-hint').textContent='Start or resume the current step. Run your edit to unlock Next. Use Previous in the guide to review finished steps.';
  const info=isFlask(p)?'Each project keeps a separate draft. Run loads Python and Flask (about 13 MB) the first time.':category.project+' · '+p.lessons.length+' levels';
  pickerView(category.title,info,true);
  nav.scrollTop=0;
  if(index!==undefined)nav.children[index].scrollIntoView({block:'nearest'});
  $('all-projects').onclick=()=>{
    browse();
    const card=isFlask(p)?GreetingLab.profile:p;
    $('learn-cards').querySelector('[data-project="'+card.id+'"]').focus();
  };
}
function toggleGuide(){
  if(isFree())return browse();
  if(!tutorialsOpen || (compact.matches&&!phoneGuide))return focusGuide();
  tutorialsOpen=phoneGuide=false;
  syncLayout();
  $('toggle-tutorials').focus();
}
$('greeting-levels').onclick=()=>outline(GreetingLab.profile);
$('save-level').onclick=()=>outline(savedPoll);
$('send-design').onclick=()=>{
  if(!isSavedPoll())return;
  try{
    const {d}=PollProject.parse(files()['app.py']);
    download('my-design.poll.json',JSON.stringify(d,null,2),'application/json');
    status('Open my-design.poll.json in the Pro poll builder. Your votes and notes stay here.');
  }catch(e){status(e.message);}
};
$('poll-levels').onclick=()=>outline(MuseumPoll.profile);
$('close-picker').onclick=()=>picker.close();
$('browse-lessons').onclick=browse;
$('show-steps').onclick=()=>outline(project);
$('current-step').onclick=focusGuide;
$('find-edit').onclick=()=>{
  if(isMuseum())return museumFocus();
  if(!isPoll()&&!isSavedPoll())return;
  if(compact.matches || viewMode==='preview')setView('code');
  const editor=$('code'), lines=editor.value.split('\n');
  const line=Math.min(lessons[state.lesson].editLine,lines.length-1);
  const start=lines.slice(0,line).reduce((offset,s)=>offset+s.length+1,0);
  editor.focus({preventScroll:true});
  editor.setSelectionRange(start,start);
  editor.scrollTop=Math.max(0,line*parseFloat(getComputedStyle(editor).lineHeight)-editor.clientHeight/3);
  editor.scrollLeft=0;
  gutter();
};
$('guide-code').onclick=()=>{setView('code');$('code').focus();};
$('guide-preview').onclick=()=>{setView('preview');$('run').focus();};
$('route').oninput=GreetingLab.changed;
$('route').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();run();}};
compact.onchange=()=>{phoneGuide=false;syncLayout();};
function fitGuide(){
  if(compact.matches && phoneGuide){
    const top=document.querySelector('.web-workspace').getBoundingClientRect().top + scrollY;
    $('tutorials').style.setProperty('--guide-height',Math.floor(innerHeight-top)+'px');
  }
}
window.addEventListener('resize',fitGuide);
const watchHeader=new ResizeObserver(fitGuide);
watchHeader.observe(document.querySelector('.studio-header'));
watchHeader.observe($('status'));

async function loadRuntime(file){const generation=runGeneration;try{$('runtimeStatus').textContent='Checking approved library…';if(file)await runtime.fromFile(file);else await runtime.load();$('runtimeStatus').textContent='Phaser 3.90.0 bytes verified — engine test available.';$('smoke').disabled=false;if(isPhaser()&&runGeneration===generation)run();else if(isPhaser())status('Library verified. Press Run to start your current project.');}catch(e){$('runtimeStatus').textContent=e.message;if(isPhaser()){$('runtimePanel').open=true;status('Hosted library unavailable — retry or use the verified local file.');}}}
$('loadRuntime').onclick=()=>loadRuntime();$('loadLocal').onclick=()=>$('runtimeFile').click();$('runtimeFile').onchange=()=>{const f=$('runtimeFile').files[0];if(f)loadRuntime(f);$('runtimeFile').value='';};
// The beforeunload guard handles leaving this page; project switches use canLeave().
$('code').addEventListener('input',update);for(const ev of ['scroll','click','keyup','select'])$('code').addEventListener(ev,gutter);
$('code').addEventListener('keydown',e=>{if(e.key==='Escape'){escapeTab=true;return;}if(e.key==='Tab'&&!escapeTab){e.preventDefault();const c=$('code');c.setRangeText('  ',c.selectionStart,c.selectionEnd,'end');update();}escapeTab=false;});
const palette=['royalblue','skyblue','navy','tomato','red','orange','gold','yellow','seagreen','limegreen','teal','purple','orchid','pink','saddlebrown','white','black','gray'];
async function copyColor(value){try{await navigator.clipboard.writeText(value);$('colorStatus').textContent='Copied '+value+'. Paste it into your code.';}catch{$('colorStatus').textContent='Type '+value+' in your code. Clipboard access is unavailable.';}}
$('palette').replaceChildren(...palette.map(name=>{const b=document.createElement('button'),sw=document.createElement('i'),t=document.createElement('code');b.type='button';b.title='Copy '+name;b.setAttribute('aria-label','Copy color '+name);sw.style.backgroundColor=name;sw.setAttribute('aria-hidden','true');t.textContent=name;b.append(sw,t);b.onclick=()=>copyColor(name);return b;}));
$('colorHex').oninput=()=>{$('hexValue').textContent=$('colorHex').value;};$('copyHex').onclick=()=>copyColor($('colorHex').value);

const workspace=document.querySelector('.web-workspace');
let viewMode='split',tutorialsOpen=false,filesOpen=true,debugOpen=false,mobilePreview=false;
function syncLayout(){
  const small=compact.matches&&!isFree();
  const guideOnly=small&&tutorialsOpen&&phoneGuide;
  const showGuide=small?guideOnly:tutorialsOpen;
  if(guideOnly)fitGuide();
  const display=small&&viewMode==='split'?'code':viewMode;
  workspace.dataset.view=display;
  workspace.classList.toggle('compact-guide',small);
  workspace.classList.toggle('guide-only',guideOnly);
  $('view-split').hidden=small;
  $('toggle-tutorials').setAttribute('aria-haspopup',isFree()?'dialog':'false');
  workspace.classList.toggle('tutorials-collapsed',!showGuide);
  $('tutorials').hidden=!showGuide;
  $('toggle-tutorials').setAttribute('aria-expanded',String(showGuide));
  $('toggle-tutorials').setAttribute('aria-label',(showGuide?'Collapse':'Expand')+' guided tutorials');
  if(isFree())$('toggle-tutorials').setAttribute('aria-label','Learn · Browse categories');
  $('toggle-tutorials').title=(showGuide?'Collapse':'Expand')+' guided tutorials';
  workspace.classList.toggle('files-collapsed',!filesOpen||display==='preview');
  $('file-panel').hidden=isFlask()||display==='preview';
  $('file-list-content').hidden=!filesOpen;
  $('files-title').hidden=!filesOpen;
  $('collapse-files').setAttribute('aria-expanded',String(filesOpen));
  $('collapse-files').textContent=filesOpen?'‹':'›';
  $('collapse-files').title=(filesOpen?'Collapse':'Expand')+' files';
  $('collapse-files').setAttribute('aria-label',$('collapse-files').title);
  $('code-pane').hidden=display==='preview';
  $('preview-pane').hidden=display==='code';
  document.querySelectorAll('[data-view-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.display===display)));
  $('debug-panel').hidden=!debugOpen;
  $('toggle-debug').setAttribute('aria-pressed',String(debugOpen));
  $('preview-pane').classList.toggle('mobile-preview',!isFlask()&&mobilePreview);
  $('desktop-view').setAttribute('aria-pressed',String(!mobilePreview));
  $('mobile-view').setAttribute('aria-pressed',String(!isFlask()&&mobilePreview));
}
function setView(mode){if(!['code','preview','split'].includes(mode))return;phoneGuide=false;viewMode=mode;if(mode==='code')setInspector(false);syncLayout();}
function setDebug(open){debugOpen=Boolean(open);syncLayout();}
function debugTab(network){$('debug-console-tab').setAttribute('aria-pressed',String(!network));$('debug-network-tab').setAttribute('aria-pressed',String(network));$('console-output').hidden=network;$('network-output').hidden=!network;}
function setInspector(enabled){const active=Boolean(enabled&&frame);$('inspect-element').setAttribute('aria-pressed',String(active));$('inspect-status').hidden=!active;$('inspect-status').textContent=active?'Click an HTML element in the preview to inspect its tag, class and size. Click the inspect button again to exit.':'';if(frame)frame.contentWindow?.postMessage({studio:runToken,kind:'inspect-mode',enabled:active},'*');}
$('toggle-tutorials').onclick=toggleGuide;
$('show-tutorials').onclick=()=>{$('web-project-menu').open=false;$('toggle-tutorials').focus();browse();};
$('collapse-files').onclick=()=>{filesOpen=!filesOpen;syncLayout();};
document.querySelectorAll('[data-view-mode]').forEach(b=>b.onclick=()=>setView(b.dataset.viewMode));
$('desktop-view').onclick=()=>{mobilePreview=false;syncLayout();};
$('mobile-view').onclick=()=>{mobilePreview=true;syncLayout();};
$('toggle-debug').onclick=()=>setDebug(!debugOpen);
$('close-debug').onclick=()=>setDebug(false);
$('debug-console-tab').onclick=()=>debugTab(false);
$('debug-network-tab').onclick=()=>debugTab(true);
$('inspect-element').onclick=()=>{if(!frame){status('Run your project before inspecting elements.');return;}setInspector($('inspect-element').getAttribute('aria-pressed')!=='true');};
$('fullscreen-preview').onclick=async()=>{if(document.fullscreenElement){await document.exitFullscreen();return;}try{if(!$('preview-pane').requestFullscreen)throw Error('Unavailable');await $('preview-pane').requestFullscreen();}catch{setView('preview');status('Fullscreen is unavailable; showing preview-only view.');}};
$('online-projects').hidden=location.origin!=='https://studio.codingeveryday.com';
async function openOnline(sharing=false){
  $('web-project-menu').open=false;
  try {
    if(Object.keys(state.assets||{}).length)throw Error('Projects containing library images currently support local saves and downloads only. Online image storage is not enabled yet.');
    const {openSharedWorkspace}=await import('./workspace-client.js');
    openSharedWorkspace({kind:'web',sharing,capture:()=>{if(isFlask())throw Error('Use a local backup for Flask.');if(Object.keys(state.assets||{}).length)throw Error('Online image storage is not enabled yet. Download a backup.');return normalize(state);},restore:raw=>{
      const p=profiles.find(x=>x.id===raw?.projectId);if(!p||isFlask(p)||!validate(raw,p))throw Error('Invalid Web Studio project.');
      const next=normalize(raw,p);if(!canLeave())return false;tutorialsOpen=p!==blankProfile;
      setProject(p,next,false,true);syncLayout();status('Opened online project. Save locally or download a separate backup if needed.');return true;
    }});
  }catch(e){status(e.message);}
}
$('online-projects').onclick=()=>openOnline(false);
$('share-online').onclick=()=>{$('share-options').close();openOnline(true);};
$('project-help').onclick=()=>{$('web-project-menu').open=false;$('project-help-dialog').showModal();};
$('close-project-help').onclick=()=>$('project-help-dialog').close();
$('show-about').onclick=()=>{$('web-project-menu').open=false;if($('project-help-dialog').open)$('project-help-dialog').close();if(!$('about-web').open)$('about-web').showModal();};
for(const id of ['close-about-web','done-about-web'])$(id).onclick=()=>$('about-web').close();
$('about-web').addEventListener('close',()=>{$('project-help').focus();});
$('web-project-menu').addEventListener('click',e=>{if(e.target.closest('button'))$('web-project-menu').open=false;});
syncLayout();
listSaved();
window.addEventListener('beforeunload',e=>{if(dirty()&&!persist()){e.preventDefault();e.returnValue='';}});
setupProject();
if(new URLSearchParams(location.search).get('learn')==='museum-picks')startGuide(museumProfile);
})();
