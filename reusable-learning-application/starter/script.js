
// Pure function: compare corresponding positions, including spaces and case.
// Counts missing and extra characters as nonmatching positions.
function compareText(target, typed) {
  const expected = Array.from(target), actual = Array.from(typed);
  const total = Math.max(expected.length, actual.length);
  const cells = [];
  let correct = 0;
  for (let i = 0; i < total; i++) {
    const e = expected[i], a = actual[i];
    const kind = e === undefined ? 'extra' : a === undefined ? 'missing' : e === a ? 'ok' : 'bad';
    if (kind === 'ok') correct++;
    cells.push({expected:e, actual:a, kind});
  }
  return {cells, correct, total, accuracy: total ? Math.round(100 * correct / total) : 100, exact: target === typed};
}
const $ = id => document.getElementById(id);
const showChar = c => c === undefined ? '—' : c === ' ' ? '␣' : c;
function showComparison(result) {
  $('cells').replaceChildren();
  const words = {ok:'match',bad:'wrong',missing:'missing',extra:'extra'};
  for (const c of result.cells) {
    const cell = document.createElement('span');
    cell.className = 'cell ' + c.kind;
    cell.textContent = showChar(c.expected) + '/' + showChar(c.actual);
    const label = document.createElement('small');
    label.textContent = words[c.kind];
    cell.append(label);
    $('cells').append(cell);
  }
  $('status').textContent = `${result.correct} of ${result.total} positions match (${result.accuracy}%). ` + (result.exact ? 'Exact match!' : 'Edit your text and check again.');
}
// The same engine reads each lesson's cards. Keep IDs unique and texts nonempty.
const lessons = [
  {id:'home',title:'Home row',cards:[{title:'Focus',text:'asdf jkl;'},{title:'Mix',text:'fj fj dk'},{title:'Apply',text:'a sad lad'}]},
  {id:'upper',title:'Upper row',cards:[{title:'Focus',text:'qwer uiop'},{title:'Mix',text:'type write'},{title:'Apply',text:'we write'}]},
  {id:'review',title:'Review',cards:[{title:'Focus',text:'jkl; asdf'},{title:'Mix',text:'a red kite'},{title:'Quick check',text:'write a letter'}]}
];
let lessonIndex=0, cardIndex=0, passed=false, finished=false;
const completed = new Set(); // session only; cleared by Reset all
const key = () => lessons[lessonIndex].id + ':' + cardIndex;
const current = () => lessons[lessonIndex].cards[cardIndex];
const total = lessons.reduce((n,l)=>n+l.cards.length,0);
for (let i=0;i<lessons.length;i++) { const o=document.createElement('option'); o.value=String(i); o.textContent=lessons[i].title; $('lessonSelect').append(o); }
function renderCard() {
  $('lessonSelect').value=String(lessonIndex);
  $('cardTitle').textContent=lessons[lessonIndex].title+' — '+current().title;
  $('target').textContent=current().text;
  $('progressText').textContent=`Lesson ${lessonIndex+1}/${lessons.length} • Card ${cardIndex+1}/${lessons[lessonIndex].cards.length} • ${completed.size}/${total} cards completed`;
  $('progress').max=total; $('progress').value=completed.size;
  $('entry').value=''; $('entry').disabled=false; $('check').disabled=false; $('cells').replaceChildren();
  passed=false; finished=false; $('next').disabled=true; $('next').textContent='Next';
  $('previous').disabled=cardIndex===0; $('entry').focus();
}
$('practice').addEventListener('submit', event=>{
  event.preventDefault(); if(finished) return;
  const result=compareText(current().text,$('entry').value); showComparison(result);
  passed=result.exact; $('next').disabled=!passed;
  if(passed) $('next').textContent=cardIndex===lessons[lessonIndex].cards.length-1?(lessonIndex===lessons.length-1?'Finish':'Next lesson'):'Next card';
});
$('entry').addEventListener('input',()=>{passed=false;$('next').disabled=true;$('cells').replaceChildren();$('status').textContent='Ready to check.';});
$('next').addEventListener('click',()=>{
  if(!passed||finished)return;
  completed.add(key());
  if(cardIndex<lessons[lessonIndex].cards.length-1){cardIndex++;renderCard();$('status').textContent='Next practice card.';}
  else if(lessonIndex<lessons.length-1){$('status').textContent='TODO: advance lessonIndex, reset cardIndex, render the next lesson.';}
  else{finished=true;$('entry').disabled=true;$('check').disabled=true;$('next').disabled=true;$('progress').value=completed.size;$('progressText').textContent=`${completed.size}/${total} cards completed`; $('status').textContent=completed.size===total?'All lessons complete!':'Last lesson complete. Choose another lesson to finish remaining cards.';$('lessonSelect').focus();}
});
$('previous').addEventListener('click',()=>{if(cardIndex>0){cardIndex--;renderCard();$('status').textContent='Review previous card.';}});
$('lessonSelect').addEventListener('change',()=>{lessonIndex=Number($('lessonSelect').value);cardIndex=0;renderCard();$('status').textContent='Lesson selected.';});
$('restart').addEventListener('click',()=>{completed.clear();lessonIndex=0;cardIndex=0;renderCard();$('status').textContent='All progress reset.';});
renderCard();
