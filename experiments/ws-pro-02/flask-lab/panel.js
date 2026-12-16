import './panel.css';
import {lesson} from './lesson.js';
import markup from './panel.html?raw';
import app from './app.py?raw';
import tickets from './tickets.py?raw';

export function openLab(launcher){
 const dialog=document.createElement('dialog');
 dialog.id='flask-lab';
 dialog.setAttribute('aria-labelledby','flask-heading');
 dialog.innerHTML=markup;
 document.body.append(dialog);
 const el=id=>dialog.querySelector('#flask-'+id);
 const source={'app.py':app,'tickets.py':tickets};
 const form=el('form'), count=el('count'), start=el('start'), stop=el('stop');
 let worker=null,timeout;
 const original=Object.freeze({price:4,capacity:30,fifthFree:false,message:''});
 let rules=original;
 const fields=el('fields'),ruleForm=el('rules');
 function showSource(){
  // Mirror the four module settings passed as data to the worker. Use text
  // nodes for the displayed Python literals, including the student's message.
  const values={PRICE:rules.price,CAPACITY:rules.capacity,
   FIFTH_FREE:rules.fifthFree?'True':'False',ERROR_MESSAGE:JSON.stringify(rules.message)};
  const host=el('source');
  host.replaceChildren();
  for(const line of tickets.split('\n')){
   const key=line.split(' = ')[0];
   if(Object.hasOwn(values,key)){
    const literal=key+' = '+values[key];
    const span=document.createElement(literal===line?'span':'mark');
    span.textContent=literal;
    host.append(span,'\n');
   }else host.append(line+'\n');
  }
 }
 function clearResponse(){
  el('request').textContent=el('code').textContent='—';
  el('body').textContent='No request yet';
  el('type').textContent='Waiting for Flask';
  el('details').open=false;
  el('details').hidden=true;
  el('html').textContent='';
 }
 function updateRules(next,note){
  rules=next;
  el('summary').textContent='$'+rules.price+' per visitor · '+(rules.fifthFree?'Every fifth ticket free':'Standard price');
  el('label').textContent='Number of tickets · 0 to '+rules.capacity;
  el('rule-note').textContent=note;
  clearResponse();
  el('result').textContent=worker?'Predict the total, then send POST.':'Start to request the form with GET.';
  el('reason').textContent='Use GET to see the new form or POST to test your count.';
  if(worker)el('status').textContent='Ready · new rules';
  select('tickets.py');
  enableForm(!!worker);
  start.disabled=!!worker;
 }
 ruleForm.oninput=()=>{
  el('rule-note').textContent='Changes pending. Apply rules or restore the original before testing.';
  enableForm(false);
  start.disabled=true;
 };
 ruleForm.onsubmit=event=>{
  event.preventDefault();
  if(timeout||!ruleForm.reportValidity())return;
  updateRules({price:el('price').valueAsNumber,capacity:el('capacity').valueAsNumber,
   fifthFree:el('discount').value==='fifth',message:el('message').value.trim()},
   'Applied. Highlighted lines in tickets.py show your changes.');
 };
 el('restore').onclick=()=>{
  if(timeout)return;
  ruleForm.reset();
  form.reset();
  updateRules(original,'Original rules restored. No new download needed to change rules.');
 };

 function enableForm(enabled){
  for(const control of form.elements)control.disabled=!enabled;
 }
 function select(file){
  for(const button of dialog.querySelectorAll('[data-file-name]')){
   button.setAttribute('aria-pressed',String(button.dataset.fileName===file));
  }
  if(file==='tickets.py')showSource();else el('source').textContent=source[file];
  el('source').scrollTop=0;
 }
 for(const button of dialog.querySelectorAll('[data-file-name]'))button.onclick=()=>select(button.dataset.fileName);
 select('app.py');
 function dispose(){
  clearTimeout(timeout);
  timeout=null;
  worker?.terminate();
  worker=null;
 }
 function reset(message,keepRules=false){
  dispose();
  enableForm(false);
  form.reset();
  start.disabled=false;
  stop.disabled=true;
  el('status').textContent=message;
  el('result').textContent='Start to request the form with GET.';
  fields.disabled=false;
  if(keepRules){
   updateRules(rules,'Your rules are still here. Try starting the lab again.');
  }else{
   ruleForm.reset();
   updateRules(original,'Original rules restored.');
   select('app.py');
  }
  el('reason').textContent='Start a new session to try another request.';
  el('mode').disabled=false;
  guide.reset();
  start.focus();
 }
 const fail=()=>reset('Flask could not load. Check your connection and the local lab files, then retry.',true);
 function send(value){
  if(!worker||timeout)return;
  const active=worker;
  fields.disabled=true;
  el('mode').disabled=true;
  const get=value===null;
  enableForm(false);
  el('status').textContent=get?'Requesting the form…':'Checking the ticket count…';
  if(get&&el('status').dataset.loading==='yes')el('status').textContent='Loading Python and Flask · about 13 MB. You can stop at any time.';
  timeout=setTimeout(()=>reset('Request timed out. Start again to retry.',true),90000);
  active.onmessage=({data})=>{
   if(active!==worker)return;
   clearTimeout(timeout);
   timeout=null;
   if(data.error||!data.html||![200,400].includes(data.status)){fail();return}
   if(!data.rules||Object.keys(rules).some(key=>data.rules[key]!==rules[key])){
    reset('The Flask files do not match the lesson. Rebuild and restage the lab.');return
   }
   delete el('status').dataset.loading;
   fields.disabled=false;
   el('mode').disabled=false;
   const doc=new DOMParser().parseFromString(data.html,'text/html');
   el('result').textContent=doc.querySelector('p:last-of-type')?.textContent||'No message';
   el('request').textContent=data.method+' '+data.path;
   el('body').textContent=get?'No form data':new URLSearchParams({count:value}).toString();
   el('code').textContent=data.statusText.replace('BAD REQUEST','Bad Request');
   el('type').textContent=data.contentType;
   el('reason').textContent=get?'GET returned the form. Send POST to submit a ticket count.':
    data.status===400?'Flask rejected the entry. Use one or two digits from 0 to '+rules.capacity+'.':'Flask accepted the count and returned the calculated total.';
   el('details').hidden=false;
   el('html').textContent=data.html;
   el('status').textContent='Ready · request '+data.calls+' · Flask test client';
   enableForm(true);
   if(document.activeElement===document.body||document.activeElement===dialog)count.focus();
   guide.received(data,el('result').textContent);
  };
  active.postMessage({count:value,rules});
 }
 start.onclick=()=>{
  if(worker)return;
  start.disabled=true;
  el('status').dataset.loading='yes';
  stop.disabled=false;
  try{
   const session=new Worker(new URL('flask-lab/worker.js',document.baseURI).href);
   worker=session;
   session.onerror=()=>{if(session===worker)fail()};
   send(null);
  }catch{fail()}
 };
 form.onsubmit=event=>{event.preventDefault();send(count.value)};
 el('get').onclick=()=>send(null);
 stop.onclick=()=>reset('Stopped. Restarting may download files again.');
 el('close').onclick=()=>dialog.close();
 dialog.onclose=()=>{dispose();dialog.remove();launcher.focus()};
 dialog.addEventListener('keydown',event=>{
  if(event.key==='Escape'){event.preventDefault();dialog.close()}
 });
 const guide=lesson(dialog,{start,send,showSource:select,configure(capacity){
  ruleForm.reset();form.reset();el('capacity').value=String(capacity);
  updateRules({...original,capacity},'Change one value, apply the rules and test your prediction.');
 }});
 dialog.showModal();
}
