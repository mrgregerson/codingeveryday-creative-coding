// Palette prototypes and mode options follow App Lab's dropletConfig.js and
// dropletUtils.js. See COMMANDS.md for the reference and runtime coverage.
const colors = {
  'UI controls': '#fff176', Canvas: '#ff8080',
  Data: '#d0e965', Turtle: '#4dd0e1',
  Control: '#64b5f6', Math: '#ffb74d',
  Variables: '#bb77c7', Functions: '#68d995'
};

const call = (name, params = []) => `${name}(${params.join(', ')})`;
const quote = JSON.stringify;
const callback = 'function() {\n  \n}';

export function makeToolbox({ listIds, listScreens, listCanvases, listData, eventTypes }) {
  const functions = {};
  const palette = Object.entries(colors).map(([name, color]) => ({ name, color, blocks: [] }));
  const group = name => palette.find(item => item.name === name);
  const syntax = (category, ...blocks) => group(category).blocks.push(
    ...blocks.map(block => typeof block === 'string' ? { block } : block)
  );
  function add(category, name, labels, params, options = {}) {
    const { modeName = name, property, ...details } = options;
    syntax(category, {
      block: property ? name : call(name, labels === undefined ? params : labels.split(' ').map(quote)),
      expansion: !property && labels !== undefined ? call(name, params) : undefined,
      title: modeName
    });
    functions[modeName] = { color: colors[category], property, title: modeName, ...details };
  }

  const value = { value: true };
  const ids = { dropdown: { 0: () => listIds().map(id => quote(id)) } };
  const idValue = { ...ids, ...value };
  const checks = ['true', 'false'];
  const checked = { dropdown: { 0: ids.dropdown[0], 1: checks } };
  const properties = ['text', 'x', 'y', 'width', 'height', 'text-color', 'background-color',
    'font-size', 'hidden', 'value', 'checked', 'options', 'image'].map(name => quote(name));
  const propertyMenu = { dropdown: { 0: ids.dropdown[0], 1: properties } };
  const ui = (...args) => add('UI controls', ...args);
  ui('onEvent', 'id type callback', ['"id"', '"click"', callback], {
    allowFunctionDrop: { 2: true },
    dropdown: { 0: () => [...listIds(), ...listScreens()].map(id => quote(id)), 1: eventTypes.map(type => quote(type)) }
  });
  for (const name of ['button', 'textInput', 'textLabel']) ui(name, 'id text', ['"id"', '"text"']);
  functions.textArea = { color: colors['UI controls'], title: 'textArea' };
  ui('dropdown', 'id option1 etc', ['"id"', '"option1"', '"etc"'], { minArgs: 1 });
  ui('getText', 'id', ['"id"'], idValue);
  ui('setText', 'id text', ['"id"', '"text"'], ids);
  ui('getNumber', 'id', ['"id"'], idValue);
  ui('setNumber', 'id number', ['"id"', '0'], ids);
  ui('checkbox', 'id checked', ['"id"', 'false'], { dropdown: { 1: checks } });
  ui('radioButton', 'id checked', ['"id"', 'false', '"group"'], { minArgs: 2, maxArgs: 3, dropdown: { 1: checks } });
  ui('getChecked', 'id', ['"id"'], idValue);
  ui('setChecked', 'id checked', ['"id"', 'true'], checked);
  // The runtime accepts embedded image data in these blocks.
  ui('image', 'id url', ['"id"', '""']);
  ui('getImageURL', 'id', ['"id"'], idValue);
  ui('setImageURL', 'id url', ['"id"', '""'], ids);
  ui('playSound', 'url loop', ['""', 'false'], { minArgs: 1, maxArgs: 3 });
  ui('stopSound', 'url', ['""'], { minArgs: 0, maxArgs: 1 });
  ui('playSpeech', 'text gender language', ['"Hello"', '"female"', '"en-US"']);
  for (const name of ['showElement', 'hideElement', 'deleteElement']) ui(name, 'id', ['"id"'], ids);
  ui('setPosition', 'id x y width height', ['"id"', '0', '0', '100', '100'], { ...ids, minArgs: 3, maxArgs: 5 });
  ui('setSize', 'id width height', ['"id"', '100', '100'], ids);
  ui('setProperty', 'id property value', ['"id"', '"width"', '100'], propertyMenu);
  ui('getProperty', 'id property', ['"id"', '"width"'], { ...propertyMenu, ...value });
  ui('write', 'text', ['"Hello"']);
  ui('getXPosition', 'id', ['"id"'], idValue);
  ui('getYPosition', 'id', ['"id"'], idValue);
  ui('setScreen', 'screenId', ['"screen1"'], { dropdown: { 0: () => listScreens().map(id => quote(id)) } });
  ui('rgb', 'r g b a', ['250', '0', '75', '0.5'], { ...value, minArgs: 3, maxArgs: 4 });
  ui('open', 'url', ['"https://example.com"']);

  const canvas = (...args) => add('Canvas', ...args);
  canvas('createCanvas', 'id width height', ['"id"', '320', '450'], { minArgs: 1, maxArgs: 3 });
  canvas('setActiveCanvas', 'id', ['"id"'], { dropdown: { 0: () => listCanvases().map(id => quote(id)) } });
  canvas('line', 'x1 y1 x2 y2', ['0', '0', '160', '225']);
  canvas('circle', 'x y radius', ['160', '225', '100']);
  canvas('rect', 'x y width height', ['80', '120', '160', '225']);
  canvas('setStrokeWidth', 'width', ['3']);
  canvas('setStrokeColor', 'color', ['"red"'],
    { dropdown: { 0: ['"red"', 'rgb(255,0,0)', 'rgb(255,0,0,0.5)', '"#FF0000"'] } });
  canvas('setFillColor', 'color', ['"yellow"'],
    { dropdown: { 0: ['"yellow"', 'rgb(255,255,0)', 'rgb(255,255,0,0.5)', '"#FFFF00"'] } });
  canvas('drawImageURL', 'url', ['""'], { minArgs: 1, maxArgs: 5 });
  canvas('getImageData', 'x y width height', ['0', '0', '100', '100'], value);
  canvas('putImageData', 'imgData x y', ['imgData', '0', '0']);
  canvas('clearCanvas');
  const pixel = ['imgData', '0', '0'];
  for (const channel of ['Red', 'Green', 'Blue', 'Alpha']) {
    canvas('get' + channel, 'imgData x y', pixel, value);
  }
  for (const channel of ['Red', 'Green', 'Blue', 'Alpha']) {
    canvas('set' + channel, 'imgData x y value', [...pixel, '255']);
  }
  canvas('setRGB', 'imgData x y r g b a', [...pixel, '255', '0', '0', '255'], { minArgs: 6, maxArgs: 7 });

  const data = (...args) => add('Data', ...args);
  data('getColumn', 'table column', ['"mytable"', '"mycolumn"'], {
    ...value, dropdown: {
      0: () => listData().map(table => quote(table.name)),
      1: () => [...new Set(listData().flatMap(table => table.columns))].map(column => quote(column))
    }
  });
  data('startWebRequest', 'url callback', ['"COMMANDS.md"', 'function(status, type, content) {\n  \n}'],
    { allowFunctionDrop: { 1: true } });
  const recordCallback = 'function(record) {\n  \n}';
  data('setKeyValue', 'key value callback', ['"key"', '"value"', callback], { allowFunctionDrop: { 2: true } });
  data('getKeyValue', 'key callback', ['"key"', 'function(value) {\n  \n}'], { allowFunctionDrop: { 1: true } });
  data('createRecord', 'table record callback', ['"table"', '{}', recordCallback], { allowFunctionDrop: { 2: true } });
  data('readRecords', 'table terms callback', ['"table"', '{}', 'function(records) {\n  \n}'], { allowFunctionDrop: { 2: true } });
  data('updateRecord', 'table record callback', ['"table"', '{id: 1}', 'function(record, success) {\n  \n}'],
    { allowFunctionDrop: { 2: true } });
  data('deleteRecord', 'table record callback', ['"table"', '{id: 1}', 'function(success) {\n  \n}'],
    { allowFunctionDrop: { 2: true } });
  data('getUserId', undefined, [], value);
  data('drawChart', 'chartId chartType data options', ['"chartId"', '"bar"', '[]', '{}'], { minArgs: 3, maxArgs: 4 });
  data('drawChartFromRecords', 'chartId chartType table columns options', ['"chartId"', '"bar"', '"table"', '[]', '{}'],
    { minArgs: 4, maxArgs: 5 });
  data('getPrediction', 'name id data callback', ['"name"', '"id"', '{}', 'function(result) {\n  \n}'],
    { allowFunctionDrop: { 3: true } });

  const turtle = (...args) => add('Turtle', ...args);
  turtle('moveForward', 'pixels', ['25']);
  turtle('moveBackward', 'pixels', ['25']);
  turtle('move', 'x y', ['25', '25']);
  turtle('moveTo', 'x y', ['160', '225']);
  turtle('dot', 'radius', ['5']);
  for (const name of ['turnRight', 'turnLeft', 'turnTo']) {
    turtle(name, 'angle', ['90'], name === 'turnTo' ? {} : { minArgs: 0, maxArgs: 1 });
  }
  turtle('arcRight', 'angle radius', ['90', '25']);
  turtle('arcLeft', 'angle radius', ['90', '25']);
  for (const name of ['getX', 'getY', 'getDirection']) turtle(name, undefined, [], value);
  turtle('penUp');
  turtle('penDown');
  turtle('penWidth', 'width', ['3']);
  turtle('penColor', 'color', ['"red"']);
  turtle('penRGB', 'r g b', ['255', '0', '0'], { minArgs: 3, maxArgs: 4 });
  turtle('show');
  turtle('hide');
  turtle('speed', 'value', ['5']);

  syntax('Control', 'for (var i = 0; i < 4; i++) {\n  __;\n}',
    'while (__) {\n  __;\n}', 'if (__) {\n  __;\n}', 'if (__) {\n  __;\n} else {\n  __;\n}');
  add('Control', 'getTime', undefined, [], value);
  const timer = { ...value, command: true, allowFunctionDrop: { 0: true } };
  add('Control', 'setTimeout', 'callback ms', [callback, '1000'], timer);
  add('Control', 'clearTimeout', '__', ['__']);
  functions.setInterval = { ...timer, color: colors.Control, title: 'setInterval' };
  functions.clearInterval = { color: colors.Control, title: 'clearInterval' };
  add('Control', 'timedLoop', 'ms callback', ['1000', callback], { ...value, command: true, allowFunctionDrop: { 1: true } });
  add('Control', 'stopTimedLoop', undefined, [], { minArgs: 0, maxArgs: 1 });

  syntax('Math', ...['+', '-', '*', '/', '%', '==', '!=', '>', '>=', '<', '<=', '&&', '||']
    .map(operator => `__ ${operator} __`), '!__');
  add('Math', 'randomNumber', undefined, ['1', '10'], value);
  for (const name of ['round', 'abs', 'max', 'min', 'random', 'pow', 'sqrt']) {
    add('Math', 'Math.' + name, undefined, { random: [], pow: ['__', '__'] }[name] ?? ['__'], value);
  }

  const variable = (...args) => add('Variables', ...args);
  syntax('Variables', 'var x = __;', 'var x;', 'x = __;',
    'var x = prompt("Enter a value");', 'var x = promptNum("Enter a value");');
  for (const name of ['prompt', 'promptNum']) {
    functions[name] = { ...value, color: colors.Variables, title: name };
  }
  variable('console.log', 'message', ['"message"']);
  variable('console.clear');
  syntax('Variables', 'var str = "Hello World";');
  variable('str.substring', 'start end', ['6', '11'], { ...value, modeName: '*.substring' });
  variable('str.indexOf', 'searchValue', ['"World"'], { ...value, modeName: '*.indexOf' });
  variable('str.includes', 'searchValue', ['"World"'], { ...value, modeName: '*.includes' });
  variable('str.length', undefined, [], { ...value, property: true, modeName: '*.length' });
  variable('str.toUpperCase', undefined, [], { ...value, modeName: '*.toUpperCase' });
  variable('str.toLowerCase', undefined, [], { ...value, modeName: '*.toLowerCase' });
  syntax('Variables', 'var list = [1, 2, 3];', 'var list = ["a", "b", "d"];', 'list[0]', 'list.length');
  variable('list.join', 'separator', ['"-"'], { ...value, modeName: '*.join' });
  variable('insertItem', 'list index item', ['list', '2', '"c"']);
  variable('appendItem', 'list item', ['list', '"f"']);
  variable('removeItem', 'list index', ['list', '0']);
  syntax('Variables', 'var object = {"key": "value"};');
  variable('getValue', 'object key', ['{"key": "value"}', '"key"'], value);
  variable('addPair', 'object key value', ['object', '"key"', '"value"']);

  syntax('Functions', 'function myFunction() {\n  __;\n}', 'function myFunction(n) {\n  __;\n}',
    'myFunction()', 'myFunction(n)', 'return __;', { block: '// Comment', expansion: '// ' });

  const categories = {
    arithmetic: 'Math', logic: 'Math', conditionals: 'Control', loops: 'Control',
    functions: 'Functions', returns: 'Functions', containers: 'Variables',
    value: 'Variables', assignments: 'Variables', command: 'Functions'
  };
  return {
    palette,
    modeOptions: {
      functions,
      categories: { ...Object.fromEntries(Object.entries(categories).map(([type, category]) =>
        [type, { color: colors[category] }])), comments: { color: '#ddd' } },
      createSocketForKnownBlock: true,
      paramButtonsForUnknownFunctions: true
    }
  };
}
