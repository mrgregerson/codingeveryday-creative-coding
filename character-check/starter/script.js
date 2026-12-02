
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
    // TODO: count matching positions
    if (false) correct++;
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
const target = 'asdf jkl;';
$('target').textContent = target;
$('practice').addEventListener('submit', event => {
  event.preventDefault();
  showComparison(compareText(target, $('entry').value));
});
$('entry').addEventListener('input', () => { $('cells').replaceChildren(); $('status').textContent = 'Ready to check.'; });
$('restart').addEventListener('click', () => { $('entry').value=''; $('cells').replaceChildren(); $('status').textContent='Restarted.'; $('entry').focus(); });
