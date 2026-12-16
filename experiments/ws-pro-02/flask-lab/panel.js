import './panel.css';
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
 function enableForm(enabled){
  for(const control of form.elements)control.disabled=!enabled;
 }
 function select(file){
  for(const button of dialog.querySelectorAll('[data-file-name]')){
   button.setAttribute('aria-pressed',String(button.dataset.fileName===file));
  }
  el('source').textContent=source[file];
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
 function reset(message){
  dispose();
  enableForm(false);
  form.reset();
  start.disabled=false;
  stop.disabled=true;
  el('status').textContent=message;
  el('result').textContent='Start to request the form with GET.';
  el('request').textContent=el('code').textContent='—';
  el('body').textContent='No request yet';
  el('type').textContent='Waiting for Flask';
  el('reason').textContent='Start a new session to try another request.';
  el('details').open=false;
  el('details').hidden=true;
  el('html').textContent='';
  start.focus();
 }
 const fail=()=>reset('Flask could not load. Check your connection and the local lab files, then retry.');
 function send(value){
  if(!worker||timeout)return;
  const active=worker;
  const get=value===null;
  enableForm(false);
  el('status').textContent=get?'Requesting the form…':'Checking the ticket count…';
  if(get&&el('request').textContent==='—')el('status').textContent='Loading Python and Flask · about 13 MB. You can stop at any time.';
  timeout=setTimeout(()=>reset('Request timed out. Start again to retry.'),90000);
  active.onmessage=({data})=>{
   if(active!==worker)return;
   clearTimeout(timeout);
   timeout=null;
   if(data.error||!data.html||![200,400].includes(data.status)){fail();return}
   const doc=new DOMParser().parseFromString(data.html,'text/html');
   el('result').textContent=doc.querySelector('p:last-of-type')?.textContent||'No message';
   el('request').textContent=data.method+' '+data.path;
   el('body').textContent=get?'No form data':new URLSearchParams({count:value}).toString();
   el('code').textContent=data.statusText.replace('BAD REQUEST','Bad Request');
   el('type').textContent=data.contentType;
   el('reason').textContent=get?'GET returned the form. Send POST to submit a ticket count.':
    data.status===400?'Flask rejected the entry. Use one or two digits from 0 to 30.':'Flask accepted the count and returned the calculated total.';
   el('details').hidden=false;
   el('html').textContent=data.html;
   el('status').textContent='Ready · request '+data.calls+' · Flask test client';
   enableForm(true);
   if(document.activeElement===document.body||document.activeElement===dialog)count.focus();
  };
  active.postMessage(value);
 }
 start.onclick=()=>{
  if(worker)return;
  start.disabled=true;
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
 dialog.showModal();
}
