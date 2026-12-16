// The two studios exchange a small data file. Python source and totals stay separate.
self.PollProject=(()=>{
  const base={kind:'ced-poll-1',question:'Which exhibit should we visit?',choices:['Fossils','Space']};
  function design(value){
    const valid=(s,n)=>typeof s==='string' && s.length<=n && s.trim()===s && s.length && !/[\x00-\x1f\x7f\u2028\u2029\ud800-\udfff]/u.test(s);
    if(!value || value.kind!==base.kind || Object.keys(value).sort().join()!=='choices,kind,question' ||
       !valid(value.question,96)||!Array.isArray(value.choices)||value.choices.length<2||value.choices.length>5||
       !value.choices.every(s=>valid(s,32)))throw Error('Use a question up to 96 characters and 2 to 5 choices up to 32 characters each.');
    if(new Set(value.choices.map(s=>s.toLowerCase())).size!==value.choices.length)throw Error('Give each choice a different name.');
    return {kind:base.kind,question:value.question,choices:[...value.choices]};
  }
  const imports=`from flask import Flask, render_template_string, request
from pathlib import Path
import json

`;
  const body=`
app = Flask(__name__)
store = Path("votes.json")
votes = dict.fromkeys(choices, 0)
if KEEP_VOTES and store.exists():
    saved = json.loads(store.read_text(encoding="utf-8"))
    if saved.get("question") == question and saved.get("choices") == choices:
        votes = saved["votes"]

page = """
<h2>{{ question }}</h2>
<form method="post">
    <label>Choice
        <select name="pick">
        {% for item in votes %}
            <option>{{ item }}</option>
        {% endfor %}
        </select>
    </label>
    <button>Vote</button>
</form>
{% if pick %}<p>You chose {{ pick }}.</p>{% endif %}
<ul>
    {% for item, count in votes.items() %}
    <li>{{ item }} · {{ count }}</li>
    {% endfor %}
</ul>
"""

@app.route("/", methods=["GET", "POST"])
def poll():
    pick = request.form.get("pick", "")
    if pick in votes:
        votes[pick] += 1
        if KEEP_VOTES:
            data = dict(question=question, choices=choices, votes=votes)
            store.write_text(json.dumps(data), encoding="utf-8")
    return render_template_string(page, question=question, votes=votes, pick=pick)
`;
  function source(input,keep){
    const d=design(input);
    return imports+'KEEP_VOTES = '+(keep?'True':'False')+'\nquestion = '+JSON.stringify(d.question)+'\nchoices = '+JSON.stringify(d.choices)+'\n'+body;
  }
  function parse(code){
    const text=code.replace(/\r\n/g,'\n').trimEnd();
    const lines=text.split('\n');
    let d;
    try{
      d=design({kind:base.kind,question:JSON.parse(lines[5].replace(/^question = /,'')),choices:JSON.parse(lines[6].replace(/^choices = /,''))});
    }catch{throw Error('Check lines 6 and 7. Use double quotes around the question and each different choice.');}
    const keep=lines[4]==='KEEP_VOTES = True';
    const ref=source(d,keep).trimEnd().split('\n');
    for(let i=0;i<Math.max(ref.length,lines.length);i++){
      if(i===5&&lines[i]?.startsWith('question = ') || i===6&&lines[i]?.startsWith('choices = '))continue;
      if(lines[i]?.trimEnd()!==ref[i])throw Error('Check line '+(i+1)+'. Edit only the question and choices on lines 6–7.');
    }
    return {d,keep};
  }
  const counts=(list,n)=>Array.isArray(list)&&list.length===n&&list.every(x=>Number.isSafeInteger(x)&&x>=0&&x<=1e9);
  function preview({root,host,status,scope,busy}){
    let generation=0, worker, timeout, config='', pending=false;
    function stop(){
      generation++;clearTimeout(timeout);worker?.terminate();worker=null;pending=false;config='';busy(false);
      host.replaceChildren();
    }
    async function run(input,keep,vote=null){
      if(pending)return;
      const d=design(input), spec=JSON.stringify([d,keep,scope()]);
      if(spec!==config){stop();config=spec;}
      const token=++generation;
      function fail(message){
        if(token!==generation)return;
        stop();status.textContent=message;
      }
      pending=true;busy(true);
      host.querySelectorAll('button,select').forEach(el=>el.disabled=true);
      status.textContent=worker?'Requesting a response…':'Loading Flask · about 13 MB on first use…';
      let key, previous, values;
      if(keep){
        try{
          const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(spec));
          if(token!==generation)return;
          key='ced.poll.v1.'+Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');
          previous=localStorage.getItem(key);
          values=previous===null?d.choices.map(()=>0):JSON.parse(previous);
          if(!counts(values,d.choices.length))throw Error();
        }catch{return fail('Cannot read local totals. Check browser storage or turn off saving for a temporary poll.');}
      }
      try{
        worker??=new Worker(root+'poll-worker.js');
        timeout=setTimeout(()=>fail('Flask timed out. Choose Run to retry.'),90000);
        worker.onerror=()=>fail('Flask could not load. Choose Run to retry.');
        worker.onmessage=({data})=>{
          if(token!==generation)return;
          if(data.failed||!counts(data.totals,d.choices.length))return fail('Flask could not run this poll. Choose Run to retry.');
          clearTimeout(timeout);
          if(keep&&vote!==null){
            try{
              if(localStorage.getItem(key)!==previous)return fail('Totals changed in another tab. Run again before voting.');
              localStorage.setItem(key,JSON.stringify(data.totals));
            }catch{return fail('Vote was not saved. Check local storage, then Run again.');}
          }
          pending=false;busy(false);
          const card=document.createElement('section');
          card.className='poll-preview';
          const add=(tag,text,parent=card)=>{
            const node=document.createElement(tag);node.textContent=text;parent.append(node);return node;
          };
          const doc=new DOMParser().parseFromString(data.html,'text/html');
          add('h2',doc.querySelector('h2').textContent);
          const form=add('form',''), label=add('label','Choice',form);
          const menu=add('select','',label);
          for(const item of d.choices)menu.add(new Option(item,item));
          if(vote!==null)menu.value=vote;
          const send=add('button','Vote',form);
          menu.style.cssText='font:inherit;color:#163b55;background:white;padding:.35em;margin:.3em;border:1px solid #637d91;border-radius:.3em;max-width:95%';
          send.style.cssText='font:inherit;color:white;background:#145e94;padding:.35em 1em;border-radius:.3em';
          form.onsubmit=e=>{e.preventDefault();if(!send.disabled)run(d,keep,menu.value);};
          add('p',doc.querySelector('p')?.textContent || 'Choose an option to vote.').setAttribute('role','status');
          const list=add('ul','');
          for(const item of doc.querySelectorAll('li'))add('li',item.textContent,list);
          add('p',keep?'Local totals for this design in this browser only.':'Temporary totals. Stop clears them.');
          if(keep){
            const clear=add('button','Clear saved votes');
            clear.type='button';clear.className='clear-votes';
            clear.onclick=()=>{
              if(pending||!confirm('Clear the saved totals for this poll in this browser?'))return;
              try{localStorage.removeItem(key);}catch{return fail('Could not clear local storage.');}
              stop();run(d,true);
            };
          }
          host.replaceChildren(card);
          if(vote!==null)send.focus({preventScroll:true});
          status.textContent=(vote===null?'GET':'POST')+' / → '+data.status;
        };
        worker.postMessage({d,keep,values,vote});
      }catch{fail('Flask could not start. Choose Run to retry.');}
    }
    return {stop,run};
  }
  return {base,design,source,parse,counts,body,preview};
})();
