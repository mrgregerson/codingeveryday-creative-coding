import { dataLimits } from './model.js';

const examples = [
  ['Animals', 'Backyard birds', ['Bird', 'Food'], [['Robin', 'Worms'], ['Goldfinch', 'Seeds']]],
  ['Science', 'Rock types', ['Type', 'Example'], [['Igneous', 'Basalt'], ['Sedimentary', 'Sandstone'], ['Metamorphic', 'Slate']]],
  ['Transportation', 'Ways to school', ['Mode', 'Students'], [['Walk', '8'], ['Bus', '12'], ['Bike', '5']]]
];

function node(tag, text = '') {
  return Object.assign(document.createElement(tag), { textContent: text });
}

function input(label, maxLength, value = '') {
  const field = Object.assign(node('input'), { placeholder: label, maxLength, value });
  field.setAttribute('aria-label', label);
  return field;
}

function action(label, click, primary = false) {
  const button = Object.assign(node('button', label), { type: 'button', className: primary ? 'primary' : '' });
  button.addEventListener('click', click);
  return button;
}

function grid(labels) {
  const table = node('table');
  const header = table.createTHead().insertRow();
  for (const label of labels) {
    const cell = node('th', label);
    cell.scope = 'col';
    header.append(cell);
  }
  return table;
}

export function makeDataBrowser(panel, data, status) {
  let view = 'tables';
  let selected = null;
  panel.innerHTML = `
    <aside class="mode-sidebar" aria-label="Data library">
      <h2 class="panel-heading">Data Library</h2>
      <div class="mode-sidebar-content">
        <label class="library-label">Sample datasets
          <input type="search" placeholder="Search datasets">
        </label>
        <div class="dataset-list"></div>
      </div>
    </aside>
    <section class="mode-workspace" aria-label="Data browser">
      <h2 class="panel-heading">Data Browser</h2>
      <div class="mode-body">
        <div class="mode-tabs" role="group" aria-label="Data view">
          <button type="button" data-view="tables">Data Tables</button>
          <button type="button" data-view="pairs">Key/Value Pairs</button>
        </div>
        <div class="mode-content data-content"></div>
      </div>
    </section>`;
  const workspace = panel.querySelector('.data-content');
  const search = panel.querySelector('input');
  const tabs = panel.querySelectorAll('[data-view]');
  for (const tab of tabs) tab.addEventListener('click', () => {
    view = tab.dataset.view;
    render();
  });

  function addTable(name, columns = [], rows = []) {
    if (!name) return status('Enter a table name.');
    if (data().tables.some(table => table.name === name)) return status('That table name is already in use.');
    if (data().tables.length >= dataLimits.tables) return status(`Each project supports up to ${dataLimits.tables} tables.`);
    data().tables.push(structuredClone({ name, columns, rows }));
    status('');
    return true;
  }

  function renderLibrary() {
    const matches = examples.filter(([category, name]) =>
      `${category} ${name}`.toLowerCase().includes(search.value.trim().toLowerCase()));
    const list = panel.querySelector('.dataset-list');
    list.replaceChildren();
    for (const [category, name, columns, rows] of matches) {
      const group = node('details');
      group.open = Boolean(search.value.trim());
      group.append(node('summary', category), action(`Import ${name}`, () => {
        if (!addTable(name, columns, rows)) return;
        selected = name;
        view = 'tables';
        render();
      }));
      list.append(group);
    }
    if (!matches.length) list.append(node('p', 'No matching datasets.'));
  }
  search.addEventListener('input', renderLibrary);
  renderLibrary();

  function tableList() {
    const name = input('Table name', dataLimits.name);
    const create = node('form');
    create.className = 'data-add';
    create.append(name, Object.assign(node('button', 'Add'), { className: 'primary' }));
    create.addEventListener('submit', event => {
      event.preventDefault();
      if (addTable(name.value.trim())) {
        render();
        workspace.querySelector('input').focus();
      }
    });
    const table = grid(['Table name', 'Actions']);
    table.className = 'table-list';
    const body = table.createTBody();
    for (const entry of data().tables) {
      const row = body.insertRow();
      row.insertCell().textContent = entry.name;
      row.insertCell().append(action('Open', () => { selected = entry.name; render(); }));
    }
    workspace.append(node('p', 'Create tables to store rows of data with multiple columns.'), create, table);
  }

  function tableDetail(entry) {
    const name = input('Column name', dataLimits.name);
    const controls = node('div');
    controls.className = 'data-add';
    controls.append(action('All tables', () => { selected = null; render(); }), name,
      action('Add column', () => {
        const column = name.value.trim();
        if (!column || entry.columns.includes(column)) return status('Enter a unique column name.');
        if (entry.columns.length >= dataLimits.columns) return status(`Each table supports up to ${dataLimits.columns} columns.`);
        entry.columns.push(column);
        entry.rows.forEach(row => row.push(''));
        status('');
        render();
      }),
      action('Add row', () => {
        if (!entry.columns.length) return status('Add a column first.');
        if (entry.rows.length >= dataLimits.rows) return status(`Each table supports up to ${dataLimits.rows} rows.`);
        entry.rows.push(entry.columns.map(() => ''));
        status('');
        render();
        workspace.querySelector('tbody tr:last-child input')?.focus();
      }),
      action('Delete table', () => {
        if (!window.confirm(`Delete “${entry.name}” and all its rows?`)) return;
        data().tables.splice(data().tables.indexOf(entry), 1);
        selected = null;
        render();
      }));
    workspace.append(node('h3', entry.name), controls);
    if (!entry.columns.length) return;
    const table = grid([...entry.columns, 'Actions']);
    const body = table.createTBody();
    entry.rows.forEach((values, index) => {
      const row = body.insertRow();
      values.forEach((value, column) => {
        const field = input(`${entry.columns[column]}, row ${index + 1}`, dataLimits.value, value);
        field.placeholder = '';
        field.addEventListener('input', () => { values[column] = field.value; });
        row.insertCell().append(field);
      });
      row.insertCell().append(action('Remove row', () => { entry.rows.splice(index, 1); render(); }));
    });
    workspace.append(table);
  }

  function keyValuePairs() {
    const table = grid(['Key', 'Value', 'Actions']);
    const body = table.createTBody();
    const row = body.insertRow();
    const key = input('Key', dataLimits.name);
    const value = input('Value', dataLimits.value);
    function add() {
      const name = key.value.trim();
      if (!name || data().pairs.some(pair => pair.key === name)) return status('Enter a unique key.');
      if (data().pairs.length >= dataLimits.pairs) return status(`Each project supports up to ${dataLimits.pairs} pairs.`);
      data().pairs.push({ key: name, value: value.value });
      status('');
      render();
      workspace.querySelector('input').focus();
    }
    key.placeholder = value.placeholder = 'Enter text';
    for (const field of [key, value]) {
      field.addEventListener('keydown', event => { if (event.key === 'Enter') add(); });
      row.insertCell().append(field);
    }
    row.insertCell().append(action('Add pair', add, true));
    for (const [index, pair] of data().pairs.entries()) {
      const saved = body.insertRow();
      saved.insertCell().textContent = pair.key;
      const field = input(`Value for ${pair.key}`, dataLimits.value, pair.value);
      field.addEventListener('input', () => { pair.value = field.value; });
      saved.insertCell().append(field);
      saved.insertCell().append(action('Remove', () => { data().pairs.splice(index, 1); render(); }));
    }
    workspace.append(table);
  }

  function render() {
    for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab.dataset.view === view));
    workspace.replaceChildren();
    if (view === 'pairs') return keyValuePairs();
    const entry = data().tables.find(table => table.name === selected);
    if (entry) tableDetail(entry);
    else tableList();
  }
  return { render, reset() { selected = null; view = 'tables'; } };
}
