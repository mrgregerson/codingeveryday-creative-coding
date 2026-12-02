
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
// Data: add or edit cards without changing the engine.
const cards = [{title:'Focus',text:'asdf jkl;'}, {title:'Mix',text:'fj fj dk'}, {title:'Apply',text:'a sad lad'}];
let index = 0, passed = false, finished = false;
function renderCard() {
  $('cardTitle').textContent = cards[index].title;
  $('target').textContent = cards[index].text;
  $('progressText').textContent = `Card ${index+1} of ${cards.length}`;
  $('progress').value = index; $('progress').max = cards.length;
  $('entry').value=''; $('entry').disabled=false; $('check').disabled=false;
  $('cells').replaceChildren(); $('next').disabled=true; $('next').textContent='Next card';
  passed=false; $('entry').focus();
}
$('practice').addEventListener('submit', event => {
  event.preventDefault(); if (finished) return;
  const result = compareText(cards[index].text, $('entry').value);
  showComparison(result); passed=false; // TODO: use result.exact to unlock Next
   $('next').disabled=!passed;
  if(passed) { $('next').textContent=index===cards.length-1?'Finish lesson':'Next card'; $('progress').value=index+1; }
  else $('progress').value=index;
});
$('entry').addEventListener('input', () => { passed=false; $('next').disabled=true; $('progress').value=index; $('cells').replaceChildren(); $('status').textContent='Ready to check.'; });
$('next').addEventListener('click', () => {
  if (!passed || finished) return;
  if(index===cards.length-1) { finished=true; $('entry').disabled=true; $('check').disabled=true; $('next').disabled=true; $('status').textContent='Lesson complete! You can restart to practice again.'; $('restart').focus(); }
  else { index++; renderCard(); $('status').textContent='Next practice card.'; }
});
$('restart').addEventListener('click', () => { index=0; finished=false; renderCard(); $('status').textContent='Lesson restarted.'; });
renderCard();
