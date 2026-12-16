// A constrained Python exercise. Only validated settings enter the worker.
window.GreetingLab = (() => {
  const starter = `from flask import Flask
from markupsafe import escape

app = Flask(__name__)

@app.get("/")
def home():
    return escape("Welcome!")

# @app.get("/about")
def about():
    return "Our museum"

# @app.get("/hello/<name>")
def hello(name):
    return f"Hello, {escape(name)}!"
`;
  const home = starter.replace('Welcome!', 'Welcome to our museum!');
  const about = home.replace('# @app.get("/about")','@app.get("/about")');
  const hello = about.replace('# @app.get','@app.get');
  function step(title, goal, tasks, test, hint, start, finish) {
    return {title,goal,tasks,test,hint,start,finish,starter:{'app.py':start},complete:{'app.py':finish}};
  }
  const profile = {
    id:'flask-greeting', title:'Greet a visitor', runtime:'flask-guided',
    files:['app.py'], entry:'app.py', lessons:[
      step('Return a greeting',
        'Flask connects an address to a Python function. A request for / calls home().',
        ['In Code, replace Welcome! inside the quotes with a short greeting.',
         'In Preview, leave the path at / and choose Run. The first run loads about 13 MB.'],
        'Look for 200 OK and your greeting. Change one word and run again.',
        'Keep escape() and the double quotes. This lab supports the greeting and two route switches only.',starter,home),
      step('Add a second page',
        'A route tells Flask which function to call. A # makes Python ignore a line.',
        ['In Preview, run /about before editing. What does 404 mean?',
         'In Code, remove # and the following space from the /about line. Run /about again.'],
        'Expect Our museum. Try / and check that your greeting is still there.',
        'The line should begin at the left edge with @app.get("/about"). A 404 means no route matched.',home,about),
      step('Greet a visitor by name',
        'A variable in the path supplies a value to the function.',
        ['Remove # and the following space from the /hello/<name> line.',
         'Run /hello/Sam, then /hello/Jo. Use fictional names.'],
        'Two greetings, one function. Explain what <name> captures. Save a local copy and try a new name.',
        'Enter /hello/Ari in Preview. The angle brackets belong in the code, not the address.',about,hello)
    ]
  };

  function settings(source, path) {
    if (!/^\/(?!\/)[a-zA-Z0-9_/-]{0,79}$/.test(path))
      throw Error('Enter a local path like /about or /hello/Jo. Use letters, digits, hyphens and underscores.');
    const lines = source.replace(/\r\n/g,'\n').trimEnd().split('\n');
    const reference = starter.trimEnd().split('\n');
    const data = {path};
    for (let i=0; i<Math.max(lines.length,reference.length); i++) {
      const original = reference[i], line = (lines[i] || '').trimEnd();
      if (original?.includes('Welcome!')) {
        const match = /^    return escape\("([^"\\\x00-\x1f]{1,80})"\)$/.exec(line);
        if (!match || !match[1].trim()) throw Error('Line 8 needs a greeting inside double quotes, up to 80 characters. Keep return escape("…") and its four spaces.');
        data.message = match[1];
      } else if (original?.startsWith('# @app.get') && [original,original.slice(2)].includes(line)) {
        data[original.includes('/about')?'about':'hello'] = line[0] !== '#';
      } else if (original !== line) {
        throw Error('Check line '+(i+1)+'. Only change the greeting or remove “# ” from the two routes. Compare with completed code in Learn.');
      }
    }
    return data;
  }
  const el = id => document.getElementById(id);
  let worker, timeout, revision = 0;
  function stop() {
    revision++;
    clearTimeout(timeout);
    worker?.terminate();
    worker = null;
    el('run').disabled = false;
    el('route').disabled = false;
    el('route-state').textContent = '';
  }
  function disablePoll(){
    for(const el of document.querySelectorAll('.poll-preview select,.poll-preview button'))el.disabled=true;
  }
  let resetPoll=false;
  function changed(poll=false) {
    if(poll===true)resetPoll=true;
    disablePoll();
    if (el('run').disabled) stop();
    el('route-state').textContent = 'Preview out of date. Choose Run.';
  }
  function showPoll(host,result,source,vote){
    const page=document.createElement('section');
    page.className='poll-preview';
    const heading=document.createElement('h2');
    const note=document.createElement('p');
    if(!result.status.startsWith('200')){
      heading.textContent='405 · Method not allowed';
      note.textContent='The form sent POST. Add POST to the route, then choose Run to load the form again.';
      page.append(heading,note);
    } else {
      // Rebuild only the known controls and text. Never inject a response into the Studio document.
      const html=new DOMParser().parseFromString(result.text,'text/html');
      heading.textContent=html.querySelector('h2').textContent;
      const form=document.createElement('form'), label=document.createElement('label');
      const choices=document.createElement('select'), submit=document.createElement('button');
      label.textContent='Exhibit';
      choices.name='exhibit';
      for(const option of html.querySelectorAll('option'))choices.add(new Option(option.textContent));
      if(vote)choices.value=vote;
      label.append(choices);
      submit.type='submit';
      submit.textContent='Vote';
      form.append(label,submit);
      form.onsubmit=e=>{
        e.preventDefault();
        if(!submit.disabled)run(source,true,choices.value);
      };
      const reply=document.createElement('p');
      reply.setAttribute('role','status');
      reply.textContent=html.querySelector('p')?.textContent || 'Pick an exhibit and send your vote.';
      const results=document.createElement('ul');
      for(const item of html.querySelectorAll('li')){
        const li=document.createElement('li');
        li.textContent=item.textContent;
        results.append(li);
      }
      note.textContent='Preview totals only. Stop or edit the code to clear them.';
      page.append(heading,form,reply,results,note);
      if(vote)requestAnimationFrame(()=>{if(submit.isConnected)submit.focus({preventScroll:true});});
    }
    host.replaceChildren(page);
    host.scrollTop=0;
  }
  function run(source,poll=false,vote) {
    if (el('run').disabled) return;
    const status = el('route-state'), host = el('framehost');
    let data;
    try {
      data = (poll ? MuseumPoll.settings : settings)(source,el('route').value.trim());
      if(poll){data.reset=resetPoll; if(vote)data.vote=vote;}
    }
    catch(e) { status.textContent = 'Preview unchanged. '+e.message; return; }
    disablePoll();
    const token = ++revision;
    const fail = () => {
      if (token !== revision) return;
      stop();
      status.textContent='Preview unchanged. Could not start Flask. Check your connection and choose Run to retry.';
    };
    try {
      status.textContent = worker ? 'Getting a response…' : 'Loading Python and Flask · about 13 MB. Stop cancels.';
      worker ??= new Worker('flask/worker.js');
      el('run').disabled = true;
      el('route').disabled = true;
      timeout = setTimeout(fail,90000);
      worker.onerror = fail;
      worker.onmessage = ({data:result}) => {
        if (token !== revision) return;
        if (result.failed) return fail();
        clearTimeout(timeout);
        el('run').disabled = el('route').disabled = false;
        if(poll){
          status.textContent=(vote?'POST':'GET')+' / → '+result.status;
          return showPoll(host,result,source,vote);
        }
        const page = document.createElement('div');
        page.className='greeting-response';
        const title = document.createElement('h2');
        title.textContent = result.status.startsWith('200') ? result.text : 'No matching route';
        page.append(title);
        if (!result.status.startsWith('200')) {
          const help = document.createElement('p');
          help.textContent = 'Check the spelling of the path. If the route starts with #, Python skips it. Try / to return home.';
          page.append(help);
        }
        host.replaceChildren(page);
        status.textContent='GET '+data.path+' → '+result.status;
      };
      worker.postMessage(data);
      resetPoll=false;
    } catch { fail(); }
  }
  return {profile,run,stop,changed,settings};
})();
