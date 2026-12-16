// Check predictions against actual responses from the fixed Python app.
export function lesson(dialog,{start,send,configure,showSource}){
 const find=id=>dialog.querySelector('#flask-'+id);
 const guide=find('lesson'), next=find('next'), feedback=find('feedback');
 const steps=[
  {title:'Ask Flask for a form',
   intro:'Flask is a Python framework for building web apps. A route connects a web address to a Python function. Here, GET /tickets asks the function in app.py for a ticket form.',
   prompt:'Start Flask, then find the route and the response HTML below.',
   action:'Next · Predict a total'},
  {title:'Submit a ticket order',
   intro:'POST sends values from a form to the route. Each ticket costs $4. Try an order for 7 visitors.',
   prompt:'What will the route return?',choices:['$11','$28','400 Bad Request'],
   action:'Next · Change the limit'},
  {title:'Debug an order',
   intro:'The museum now has space for only 6 people. The capacity in tickets.py changed from 30 to 6. Send the same order for 7 again.',
   prompt:'Will the request still succeed?',choices:['200 OK','400 Bad Request'],
   action:'Finish lesson'}
 ];
 let step=0, prediction='', guided=true, answered=false;
 function render(){
  const item=steps[step];
  answered=false;prediction='';
  guide.hidden=!guided;
  find('experiment').hidden=guided;
  find('practice').hidden=guided;
  find('form').hidden=guided;
  find('summary').hidden=guided;
  find('mode').textContent=guided?'Explore freely':'Restart lesson';
  find('form-title').textContent=guided?'Flask response':'Try the ticket form';
  if(!guided)return;
  find('progress').textContent=item?'STEP '+(step+1)+' OF 3  ·  5 MIN':'LESSON COMPLETE';
  find('step').textContent=item?.title||'What did the route decide?';
  find('intro').textContent=item?.intro||'GET returned a form. POST sent the order. Flask checked the capacity before calculating the price.';
  find('question').textContent=item?.prompt||'Explain why 400 was correct. Then explore freely and change the limit to 7. Can you get a 200 response?';
  const choices=find('choices');choices.replaceChildren();
  feedback.textContent='';
  next.hidden=true;
  if(!item)return;
  next.textContent=item.action;
  if(step>0){
   configure(step===2?6:30);
   showSource('tickets.py');
   for(const label of item.choices){
    const b=document.createElement('button');
    b.type='button';b.textContent=label;
    b.onclick=()=>{
     if(prediction||!start.disabled)return;
     prediction=label;
     for(const child of choices.children)child.disabled=true;
     send('7');
    };
    choices.append(b);
   }
  }else showSource('app.py');
 }
 function received(data,result){
  if(!guided||answered||!steps[step])return;
  if(step===0){
   feedback.textContent='GET /tickets returned '+data.status+' OK. Expand Response HTML to see the form Flask created.';
  }else{
   const actual=data.status===400?'400 Bad Request':result.replace('Total cost: ','');
   feedback.textContent='You predicted '+prediction+'. Flask returned '+actual+'. '+
    (step===1?'Seven tickets at $4 each cost $28. Look for the multiplication in total().':
     'The condition count > CAPACITY is true. The function returns None, so the route rejects the order.');
  }
  answered=true;
  next.hidden=false;
  next.focus({preventScroll:true});
 }
 next.onclick=()=>{
  if(!answered)return;
  step++;render();
  (find('choices').querySelector('button')||find('mode')).focus({preventScroll:true});
  guide.scrollIntoView({block:'nearest'});
 };
 find('mode').onclick=()=>{
  guided=!guided;step=0;
  configure(30);render();
  if(guided&&start.disabled)send(null);
 };
 render();
 return {received,reset(){if(guided){step=0;render()}}};
}
