export const stageSize = { width: 320, height: 450 };
export const appEventTypes = ['click', 'change', 'keyup', 'keydown', 'keypress',
  'mousemove', 'mousedown', 'mouseup', 'mouseover', 'mouseout', 'input'];
export const tools = {
  button: ['Button', '▣'], input: ['Text Input', 'Ⅰ'], label: ['Label', 'A'],
  dropdown: ['Dropdown', '▾'], radio: ['Radio Button', '◉'], checkbox: ['Checkbox', '☑'],
  image: ['Image', '▧'], textarea: ['Text Area', '≡'], slider: ['Slider', '☷']
};
export const propertyMap = {
  text: 'text', x: 'x', y: 'y', width: 'width', height: 'height',
  'background-color': 'background', 'text-color': 'color', 'font-size': 'fontSize',
  hidden: 'hidden', value: 'value', checked: 'checked', options: 'options', image: 'image'
};
export const validId = value => /^[A-Za-z][\w-]{0,47}$/.test(value);
export const validImage = value => typeof value === 'string' &&
  /^data:image\/(?:png|jpeg|webp|gif);base64,[a-z\d+/=]+$/i.test(value) && value.length <= 1_400_000;
const color = (value, fallback) => typeof value === 'string' &&
  /^(?:#[a-f\d]{3,8}|[a-z]{1,24}|rgba?\([\d\s.,%]+\))$/i.test(value) ? value : fallback;
const number = (value, min, max, fallback) => Number.isFinite(Number(value)) ?
  Math.min(max, Math.max(min, Number(value))) : fallback;
const plainText = (value, max = 4000) => ['string', 'number', 'boolean'].includes(typeof value)
  ? String(value).slice(0, max) : '';

export const dataLimits = { tables: 40, columns: 20, rows: 250, pairs: 250, name: 70, value: 250 };
function normalizeData(data) {
  const tables = [];
  const pairs = [];
  if (Array.isArray(data?.tables)) {
    for (const table of data.tables.slice(0, dataLimits.tables)) {
      const name = plainText(table?.name, dataLimits.name).trim();
      if (!name || tables.some(entry => entry.name === name)) continue;
      const columns = Array.isArray(table.columns) ? table.columns.slice(0, dataLimits.columns)
        .map(column => plainText(column, dataLimits.name)) : [];
      const rows = Array.isArray(table.rows) ? table.rows.slice(0, dataLimits.rows)
        .filter(Array.isArray).map(row => columns.map((_, index) => plainText(row[index], dataLimits.value))) : [];
      tables.push({ name, columns, rows });
    }
  }
  if (Array.isArray(data?.pairs)) {
    for (const pair of data.pairs.slice(0, dataLimits.pairs)) {
      const key = plainText(pair?.key, dataLimits.name).trim();
      if (key && !pairs.some(entry => entry.key === key)) {
        pairs.push({ key, value: plainText(pair.value, dataLimits.value) });
      }
    }
  }
  return { tables, pairs };
}

export function component(type, id, x = 20, y = 20) {
  return { type, id, x, y, width: ['checkbox', 'radio'].includes(type) ? 24 : 140,
    height: ({ label: 36, textarea: 72, image: 100, checkbox: 24, radio: 24 })[type] ?? 38,
    text: ({ label: 'Label', button: 'Button' })[type] ?? '',
    color: type === 'button' ? '#ffffff' : '#162e45',
    background: type === 'button' ? '#0b5b92' : 'transparent', fontSize: 16,
    hidden: false, checked: false, options: ['Option 1', 'Option 2'],
    value: type === 'slider' ? '50' : '', image: '' };
}

export function changeProperty(item, key, value) {
  if (['x', 'y', 'width', 'height', 'fontSize'].includes(key)) {
    const min = key === 'fontSize' ? 8 : ['width', 'height'].includes(key) ? 8 : 0;
    const max = key === 'fontSize' ? 120 : ['x', 'width'].includes(key) ? 320 : 450;
    item[key] = Math.round(number(value, min, max, item[key]));
  } else if (key === 'background' || key === 'color') {
    item[key] = color(value, item[key]);
  } else if (key === 'image') {
    if (!value || validImage(value)) item.image = value || '';
  } else if (key === 'checked' || key === 'hidden') {
    item[key] = value === true || value === 'true';
  } else if (key === 'options') {
    if (Array.isArray(value)) item.options = value.slice(0, 50).map(option => plainText(option, 200));
  } else if (key === 'value' || key === 'text') {
    item[key] = plainText(value);
  } else if (key === 'group') {
    item.group = plainText(value, 48);
  }
}

export function normalizeProject(input) {
  if (input?.format !== 'codingeveryday-app-studio' || input.version !== 1 ||
      typeof input.code !== 'string' || input.code.length > 150000 ||
      !Array.isArray(input.screens) || !input.screens.length || input.screens.length > 24) {
    throw new Error('Choose a CodingEveryday App Studio project file.');
  }
  const ids = new Set();
  function takeId(id) {
    if (typeof id !== 'string' || !validId(id) || ids.has(id)) {
      throw new Error('Every screen and component needs a unique, valid ID.');
    }
    ids.add(id);
    return id;
  }
  const screens = input.screens.map(screen => {
    if (!Array.isArray(screen?.elements) || screen.elements.length > 120) {
      throw new Error('Each screen supports up to 120 components.');
    }
    return { id: takeId(screen.id), background: color(screen.background, '#ffffff'),
      image: validImage(screen.image) ? screen.image : '',
      elements: screen.elements.map(element => {
        if (!Object.hasOwn(tools, element?.type)) throw new Error('The project has an unknown component.');
        const item = component(element.type, takeId(element.id));
        for (const key of Object.values(propertyMap)) {
          if (Object.hasOwn(element, key)) changeProperty(item, key, element[key]);
        }
        return item;
      }) };
  });
  return { format: 'codingeveryday-app-studio', version: 1, id: plainText(input.id, 80) || crypto.randomUUID(),
    name: plainText(input.name, 70).trim() || 'Untitled project', code: input.code,
    startScreen: screens.some(screen => screen.id === input.startScreen) ? input.startScreen : screens[0].id,
    screens, data: normalizeData(input.data) };
}

export function blankProject() {
  return normalizeProject({ format: 'codingeveryday-app-studio', version: 1,
    name: 'Untitled project', code: '', screens: [{ id: 'screen1', elements: [] }] });
}

export function exampleProject(code) {
  const project = blankProject();
  project.name = 'Click Counter';
  project.code = code;
  project.screens[0].background = '#e6f0ff';
  project.screens[0].elements = [
    { ...component('label', 'titleLabel', 24, 50), text: 'Click Counter', width: 272,
      height: 44, fontSize: 26, color: '#094a77' },
    { ...component('label', 'scoreLabel', 24, 122), text: '0', width: 272,
      height: 96, fontSize: 52, color: '#094a77', background: '#ffffff' },
    { ...component('button', 'countButton', 63, 251), text: 'Count +1', width: 194, height: 46 }
  ];
  return project;
}
