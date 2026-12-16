'use strict';
const el=id=>document.getElementById(id);
const note=message=>el('notice').textContent=message;
const preview=PollProject.preview({root:'./',host:el('preview'),status:el('result'),scope:()=>'pro-poll',
  busy:value=>{el('run').disabled=value;}});
const inputs=()=>[...el('options').querySelectorAll('input')];
function read(){
  return PollProject.design({kind:'ced-poll-1',question:el('question').value.trim(),choices:inputs().map(x=>x.value.trim())});
}
function saved(){return el('keep').checked;}
function stop(message){
  preview.stop();el('stop').disabled=true;
  el('preview').textContent=message;
  el('result').textContent='Choose Run poll to start Flask.';
}
let dirty=false;
function change(){
  dirty=true;note('');
  stop('Run the updated design to test it.');
  el('storage').textContent=saved()?'This browser remembers counts for this exact question and choices. Turn saving back on to reopen them.':'Temporary votes clear when you edit or stop.';
  try{el('source').textContent=PollProject.source(read(),saved());}
  catch(e){el('source').textContent=e.message;}
}
function number(){
  inputs().forEach((input,i)=>{
    input.setAttribute('aria-label','Choice '+(i+1));
    const remove=input.nextElementSibling;
    remove.setAttribute('aria-label','Remove choice '+(i+1));
    remove.hidden=inputs().length<=2;
  });
  el('add').disabled=inputs().length>=5;
}
function add(value){
  const row=document.createElement('div'),input=document.createElement('input'),remove=document.createElement('button');
  row.className='choice';input.value=value;input.required=true;input.maxLength=32;
  remove.type='button';remove.textContent='×';
  remove.onclick=()=>{row.remove();number();change();inputs().at(-1).focus();};
  row.append(input,remove);el('options').append(row);number();
}
function load(d){
  el('question').value=d.question;el('options').replaceChildren();d.choices.forEach(add);
  el('keep').checked=false;change();dirty=false;
  el('result').textContent='Run loads Python and Flask on this device (about 13 MB).';
  el('preview').textContent='Choose Run poll to try your first vote.';
}
el('add').onclick=()=>{add('');change();inputs().at(-1).focus();};
el('design').oninput=event=>{const previous=dirty;change();if(event.target===el('keep'))dirty=previous;};
el('design').onsubmit=event=>{
  event.preventDefault();
  try{
    const d=read();note('');el('stop').disabled=false;
    preview.run(d,saved());
    if(matchMedia('(max-width:750px)').matches)el('result').scrollIntoView({block:'start'});
  }catch(e){note(e.message);}
};
el('stop').onclick=()=>stop('Poll stopped. Your design is still here.');
el('open').onclick=()=>el('file').click();
el('file').onchange=async()=>{
  try{
    const f=el('file').files[0];if(!f)return;
    if(f.size>4096)throw Error();
    const d=PollProject.design(JSON.parse(await f.text()));
    if(dirty&&!confirm('Replace your unsaved poll design with this file?'))return;
    load(d);note('Design opened. Make your changes or run the poll.');
  }catch{note('Choose a valid .poll.json design from Web Studio or the poll builder.');}
  finally{el('file').value='';}
};
function download(python){
  try{
    const d=read(),a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([python?PollProject.source(d,saved()):JSON.stringify(d,null,2)],{type:python?'text/plain':'application/json'}));
    a.download=python?'app.py':'my-design.poll.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    if(!python)dirty=false;
    note(python?'Check Downloads for app.py. Counts are excluded.':'Check Downloads for my-design.poll.json. Only the question and choices travel.');
  }catch(e){note(e.message);}
}
el('save').onclick=()=>download(false);
el('python').onclick=()=>download(true);
window.addEventListener('beforeunload',event=>{if(dirty){event.preventDefault();event.returnValue='';}});
load(PollProject.base);
