const stageSize = { width: 320, height: 450 };
const appEventTypes = ['click', 'change', 'keyup', 'keydown', 'keypress',
  'mousemove', 'mousedown', 'mouseup', 'mouseover', 'mouseout', 'input'];
const tools = {
  button: ['Button', '▣'], input: ['Text Input', 'Ⅰ'], label: ['Label', 'A'],
  dropdown: ['Dropdown', '▾'], radio: ['Radio Button', '◉'], checkbox: ['Checkbox', '☑'],
  image: ['Image', '▧'], textarea: ['Text Area', '≡'], slider: ['Slider', '☷']
};
const propertyMap = {
  text: 'text', x: 'x', y: 'y', width: 'width', height: 'height',
  'background-color': 'background', 'text-color': 'color', 'font-size': 'fontSize',
  hidden: 'hidden', value: 'value', checked: 'checked', options: 'options', image: 'image'
};
const validId = value => /^[A-Za-z][\w-]{0,47}$/.test(value);
const validImage = value => typeof value === 'string' &&
  /^data:image\/(?:png|jpeg|webp|gif);base64,[a-z\d+/=]+$/i.test(value) && value.length <= 1_400_000;
const color = (value, fallback) => typeof value === 'string' &&
  /^(?:#[a-f\d]{3,8}|[a-z]{1,24}|rgba?\([\d\s.,%]+\))$/i.test(value) ? value : fallback;
const number = (value, min, max, fallback) => Number.isFinite(Number(value)) ?
  Math.min(max, Math.max(min, Number(value))) : fallback;
const plainText = (value, max = 4000) => ['string', 'number', 'boolean'].includes(typeof value)
  ? String(value).slice(0, max) : '';

const dataLimits = { tables: 40, columns: 20, rows: 250, pairs: 250, name: 70, value: 250 };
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

function component(type, id, x = 20, y = 20) {
  return { type, id, x, y, width: ['checkbox', 'radio'].includes(type) ? 24 : 140,
    height: ({ label: 36, textarea: 72, image: 100, checkbox: 24, radio: 24 })[type] ?? 38,
    text: ({ label: 'Label', button: 'Button' })[type] ?? '',
    color: type === 'button' ? '#ffffff' : '#162e45',
    background: type === 'button' ? '#0b5b92' : 'transparent', fontSize: 16,
    hidden: false, checked: false, options: ['Option 1', 'Option 2'],
    value: type === 'slider' ? '50' : '', image: '' };
}

function changeProperty(item, key, value) {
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

function normalizeProject(input) {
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

function blankProject() {
  return normalizeProject({ format: 'codingeveryday-app-studio', version: 1,
    name: 'Untitled project', code: '', screens: [{ id: 'screen1', elements: [] }] });
}

function exampleProject(code) {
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

function paintOperation(context, [shape, coordinates, stroke, fill, width]) {
  if (shape === 'pixels') {
    const [x, y, imageWidth, imageHeight, pixels] = coordinates;
    context.putImageData(new ImageData(pixels, imageWidth, imageHeight), x, y);
    return;
  }
  context.strokeStyle = stroke;
  context.fillStyle = fill;
  context.lineWidth = width || 1;
  context.beginPath();
  if (shape === 'line') {
    context.moveTo(coordinates[0], coordinates[1]);
    context.lineTo(coordinates[2], coordinates[3]);
  } else if (shape === 'circle') {
    context.arc(...coordinates, 0, 2 * Math.PI);
  } else {
    context.rect(...coordinates);
  }
  if (shape !== 'line') context.fill();
  if (width > 0) context.stroke();
}


const tags = { button: 'button', label: 'div', input: 'input', textarea: 'textarea',
  image: 'div', checkbox: 'input', radio: 'input', dropdown: 'select', slider: 'input', canvas: 'canvas' };
const withValue = ['input', 'textarea', 'dropdown', 'slider'];

function paint(canvas, item, cursor) {
  if (canvas.width !== item.width || canvas.height !== item.height) {
    canvas.width = item.width;
    canvas.height = item.height;
    cursor = undefined;
  }
  const context = canvas.getContext('2d');
  const drawing = item.drawing || [];
  if (cursor?.version !== item.drawingVersion) {
    context.clearRect(0, 0, canvas.width, canvas.height);
    cursor = undefined;
  }
  for (let i = cursor?.index ?? 0; i < drawing.length; i++) paintOperation(context, drawing[i]);
  return { version: item.drawingVersion, index: drawing.length };
}

function makePreview(stage, onEvent, onPick = () => {}, onMove = null) {
  let displayed;
  let editing = false;
  const nodes = new Map();
  const painted = new WeakMap();
  const overlays = new Map();
  let turtle;
  const layer = screen => {
    if (!overlays.has(screen)) overlays.set(screen, document.createElement('div'));
    return overlays.get(screen);
  };
  function turtleUpdate({ screen, x, y, direction, visible, pace, drawing }) {
    const overlay = layer(screen);
    let canvas = overlay.querySelector('canvas');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.className = 'runtime-drawing';
      canvas.width = stageSize.width;
      canvas.height = stageSize.height;
      overlay.prepend(canvas);
    }
    for (const operation of drawing) paintOperation(canvas.getContext('2d'), operation);
    if (!turtle) {
      turtle = document.createElement('div');
      turtle.className = 'runtime-turtle';
      turtle.setAttribute('aria-label', 'Turtle');
      turtle.textContent = '▲';
    }
    turtle.hidden = !visible;
    turtle.style.transitionDuration = pace ? `${(11 - pace) * 20}ms` : '0ms';
    turtle.style.transform = `translate(${x - 8}px, ${y - 8}px) rotate(${direction}deg)`;
    overlay.append(turtle);
    if (displayed?.id === screen) stage.append(overlay);
  }
  function writeText({ screen, text }) {
    const overlay = layer(screen);
    let output = overlay.querySelector('output');
    if (!output) {
      output = document.createElement('output');
      output.className = 'runtime-output';
      overlay.prepend(output);
    }
    output.textContent = (output.textContent + text).slice(-8000);
    if (displayed?.id === screen) stage.append(overlay);
  }
  function showLink({ screen, url }) {
    const overlay = layer(screen);
    let link = overlay.querySelector('a.runtime-link');
    if (!link) {
      link = document.createElement('a');
      link.className = 'runtime-link';
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      overlay.append(link);
    }
    link.textContent = 'Open ' + new URL(url).hostname;
    link.href = url;
    if (displayed?.id === screen) stage.append(overlay);
  }
  function chart({ screen, id, chartType, values, options }) {
    const overlay = layer(screen);
    const key = String(id).slice(0, 48);
    let canvas = [...overlay.querySelectorAll('.runtime-chart')].find(node => node.dataset.chart === key);
    if (!canvas) {
      if (overlay.querySelectorAll('.runtime-chart').length >= 8) return;
      canvas = document.createElement('canvas');
      canvas.className = 'runtime-chart';
      canvas.dataset.chart = key;
      canvas.width = 300;
      canvas.height = 190;
      overlay.append(canvas);
    }
    const title = String(options?.title ?? chartType ?? 'Chart').slice(0, 45);
    canvas.setAttribute('aria-label', title);
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#22354a';
    ctx.font = '14px system-ui';
    ctx.fillText(title, 12, 18, 276);
    const rows = Array.isArray(values) ? values.slice(0, 50) : [];
    const points = rows.map(row => Array.isArray(row) ? [String(row[0]), Number(row[1])] : ['', Number(row)])
      .filter(([, amount]) => Number.isFinite(amount));
    const kind = String(chartType).toLowerCase();
    const colors = ['#5a52c8', '#137856', '#b35606', '#126e9a', '#a62e67'];
    if (kind === 'pie') {
      const total = points.reduce((sum, [, amount]) => sum + Math.max(0, amount), 0);
      let start = -Math.PI / 2;
      points.forEach(([, amount], index) => {
        const end = start + (total ? Math.max(0, amount) / total : 0) * Math.PI * 2;
        ctx.fillStyle = colors[index % colors.length];
        ctx.beginPath();
        ctx.moveTo(150, 104);
        ctx.arc(150, 104, 69, start, end);
        ctx.fill();
        start = end;
      });
    } else {
      const max = Math.max(1, ...points.map(([, amount]) => amount));
      const min = Math.min(0, ...points.map(([, amount]) => amount));
      const y = amount => 155 - 122 * ((amount - min) / (max - min));
      const step = 272 / Math.max(1, points.length);
      ctx.font = '10px system-ui';
      ctx.strokeStyle = colors[0];
      ctx.beginPath();
      points.forEach(([label, amount], index) => {
        const x = 14 + step * (index + 0.5);
        ctx.fillStyle = colors[index % colors.length];
        if (kind === 'line' || kind === 'scatter') {
          if (kind === 'line') {
            if (index) ctx.lineTo(x, y(amount));
            else ctx.moveTo(x, y(amount));
          }
          ctx.fillRect(x - 2, y(amount) - 2, 4, 4);
        } else ctx.fillRect(x - step * 0.35, Math.min(y(amount), y(0)), step * 0.7, Math.abs(y(amount) - y(0)));
        if (step > 18) ctx.fillText(label.slice(0, 15), x - step * 0.35, 172, step * 0.7);
      });
      ctx.stroke();
    }
    if (displayed?.id === screen) stage.append(overlay);
  }
  stage.setAttribute('aria-label', 'App screen');
  function eventInfo(event) {
    const rect = stage.getBoundingClientRect();
    return {
      eventType: event.type, key: event.key,
      x: rect.width && event.clientX !== undefined ? Math.round((event.clientX - rect.left) * stageSize.width / rect.width) : 0,
      y: rect.height && event.clientY !== undefined ? Math.round((event.clientY - rect.top) * stageSize.height / rect.height) : 0
    };
  }
  for (const type of appEventTypes) {
    stage.addEventListener(type, event => {
      if (editing) {
        if (type === 'click' && event.target === stage) onPick('');
      } else if (displayed) {
        onEvent({ id: displayed.id, targetId: event.target.closest('[data-id]')?.dataset.id, ...eventInfo(event) });
      }
    });
  }
  const fit = () => {
    const width = stage.parentElement.clientWidth;
    if (!width) return;
    const scale = width / stageSize.width;
    stage.style.transform = `scale(${scale})`;
    stage.parentElement.style.height = `${stageSize.height * scale}px`;
  };
  new ResizeObserver(fit).observe(stage.parentElement);

  function update(item) {
    const node = nodes.get(item.id);
    if (!node) return;
    const pixels = value => value + 'px';
    Object.assign(node.style, { left: pixels(item.x), top: pixels(item.y), width: pixels(item.width),
      height: pixels(item.height), color: item.color, backgroundColor: item.background,
      fontSize: pixels(item.fontSize) });
    node.hidden = !editing && item.hidden;
    if (item.type === 'label' || item.type === 'button') node.textContent = item.text;
    if (withValue.includes(item.type) && item.type !== 'dropdown' && node.value !== item.value) node.value = item.value;
    if (['checkbox', 'radio'].includes(item.type)) node.checked = item.checked;
    if (item.type === 'radio') node.name = item.group || '';
    if (item.type === 'canvas') painted.set(node, paint(node, item, painted.get(node)));
    if (item.type === 'dropdown') {
      if (JSON.stringify(item.options) !== node.dataset.options) {
        node.dataset.options = JSON.stringify(item.options);
        node.replaceChildren(...item.options.map(option => new Option(option, option)));
      }
      node.value = item.options.includes(item.value) ? item.value : item.options[0] || '';
    }
    if (item.type === 'image') {
      if (!item.image) node.textContent = 'Image';
      else if (node.firstElementChild?.getAttribute('src') !== item.image) {
        const image = new Image();
        image.alt = '';
        image.src = item.image;
        node.replaceChildren(image);
      }
    }
  }

  function render(screen, { design = false, selected = '' } = {}) {
    editing = design;
    displayed = screen;
    stage.tabIndex = design ? -1 : 0;
    stage.style.backgroundColor = screen.background;
    stage.style.backgroundImage = screen.image ? `url("${screen.image}")` : '';
    stage.classList.toggle('designing', design);
    stage.replaceChildren();
    nodes.clear();
    for (const item of screen.elements) {
      const node = document.createElement(tags[item.type]);
      node.className = `app-element element-${item.type}`;
      node.dataset.id = item.id;
      if (['checkbox', 'radio'].includes(item.type)) node.type = item.type;
      if (item.type === 'slider') node.type = 'range';
      if (item.type === 'button') node.type = 'button';
      if ([...withValue, 'checkbox', 'radio'].includes(item.type)) node.setAttribute('aria-label', item.id);
      if (design && selected === item.id) node.classList.add('selected-element');
      node.addEventListener('pointerdown', event => {
        if (!editing) return;
        event.preventDefault();
        onMove?.(event, item, node);
      });
      node.addEventListener('click', event => {
        if (editing) {
          event.preventDefault();
          onPick(item.id);
        }
      });
      for (const type of appEventTypes) {
        node.addEventListener(type, event => {
          if (editing) return;
          if (withValue.includes(item.type)) item.value = node.value;
          if (['checkbox', 'radio'].includes(item.type)) item.checked = node.checked;
          onEvent({ id: item.id, ...eventInfo(event), value: item.value, checked: item.checked });
        });
      }
      nodes.set(item.id, node);
      stage.append(node);
      update(item);
    }
    if (overlays.has(screen.id)) stage.append(overlays.get(screen.id));
    fit();
  }
  return {
    render, update, visible: () => displayed, fit, turtle: turtleUpdate, write: writeText, link: showLink, chart,
    reset() { overlays.clear(); turtle = undefined; }
  };
}

function applyRuntimeUpdate(preview, live, changes, nextScreen) {
  let redraw = false;
  const visible = preview.visible();
  for (const [id, { drawing, clearDrawing, ...patch }] of changes) {
    const page = live.screens.find(screen => screen.elements.some(item => item.id === id));
    if (patch.screenId || patch.removed) {
      if (page) page.elements = page.elements.filter(item => item.id !== id);
      const destination = live.screens.find(screen => screen.id === patch.screenId);
      if (destination) destination.elements.push({ ...patch, drawing });
      redraw ||= page === visible || destination === visible;
    } else if (page) {
      const item = page.elements.find(item => item.id === id);
      Object.assign(item, patch);
      if (clearDrawing) {
        item.drawing = [];
        item.drawingVersion = (item.drawingVersion || 0) + 1;
      }
      if (drawing) (item.drawing ??= []).push(...drawing);
      if (page === visible) preview.update(item);
    }
  }
  if (nextScreen || redraw) preview.render(nextScreen ? live.screens.find(screen => screen.id === nextScreen) : visible);
}


function makeRunner(workerUrl, hooks) {
  let worker;
  let deadline;
  let requests;
  const sounds = new Map();
  const stop = () => {
    clearTimeout(deadline);
    worker?.terminate();
    worker = undefined;
    requests?.abort();
    for (const audio of sounds.values()) audio.pause();
    sounds.clear();
    window.speechSynthesis?.cancel();
  };
  const fail = message => {
    stop();
    hooks.error(message);
  };
  const watchdog = () => {
    clearTimeout(deadline);
    deadline = setTimeout(() => fail('Execution timed out. Check for an infinite loop or expression.'), 2200);
  };
  function resource(value, pattern) {
    const raw = String(value ?? '');
    if (pattern?.test(raw)) return raw;
    if (!raw) throw new Error('Enter a resource URL.');
    const base = new URL(workerUrl, location.href);
    const url = new URL(raw, base.protocol === 'blob:' ? location.href : base);
    if (!['https:', 'http:'].includes(url.protocol) || url.origin !== location.origin) {
      throw new Error('This resource needs a same-origin URL or embedded data.');
    }
    // On a shared host, learner resource requests must stay within App Studio's release path.
    if (base.protocol !== 'blob:' && (!url.pathname.startsWith(new URL('.', base).pathname) || /%(?:2f|5c|25)/i.test(url.pathname))) {
      throw new Error('This resource must be within the App Studio directory.');
    }
    return url.href;
  }
  async function perform({ name, text, url, width, height }) {
    if (name === 'prompt') return window.prompt(String(text ?? '').slice(0, 500));
    if (name === 'request') {
      try {
        const response = await fetch(resource(url), { signal: requests.signal, credentials: 'omit', redirect: 'error' });
        return [response.status, response.headers.get('content-type') || '', (await response.text()).slice(0, 100000)];
      } catch (error) {
        return [0, 'text/plain', error.message];
      }
    }
    let blob;
    if (validImage(url)) {
      const [header, encoded] = url.split(',', 2);
      const bytes = Uint8Array.from(atob(encoded), character => character.charCodeAt(0));
      blob = new Blob([bytes], { type: header.slice(5, header.indexOf(';')) });
    } else {
      const response = await fetch(resource(url), { signal: requests.signal, credentials: 'omit', redirect: 'error' });
      if (!response.ok) return null;
      blob = await response.blob();
    }
    const bitmap = await createImageBitmap(blob);
    try {
      const size = (value, fallback, max) => Math.min(max, Math.max(1, Math.trunc(Number(value) || fallback)));
      const destination = document.createElement('canvas');
      destination.width = size(width, bitmap.width, 320);
      destination.height = size(height, bitmap.height, 450);
      const context = destination.getContext('2d');
      context.drawImage(bitmap, 0, 0, destination.width, destination.height);
      return context.getImageData(0, 0, destination.width, destination.height);
    } finally {
      bitmap.close();
    }
  }
  function media({ name, screen, args: [source, option, language] }) {
    if (name === 'stopSound') {
      const target = source ? resource(source, /^data:audio\//i) : null;
      for (const [id, audio] of sounds) {
        if (!target || id === target) {
          audio.pause();
          sounds.delete(id);
        }
      }
    } else if (name === 'playSound') {
      const url = resource(source, /^data:audio\//i);
      sounds.get(url)?.pause();
      if (sounds.size >= 16 && !sounds.has(url)) throw new Error('Too many sounds are playing.');
      const audio = new Audio(url);
      sounds.set(url, audio);
      audio.loop = option === true || option === 'true';
      const release = () => { if (sounds.get(url) === audio) sounds.delete(url); };
      audio.addEventListener('ended', release, { once: true });
      audio.play().catch(error => {
        if (sounds.get(url) === audio) hooks.log?.({ level: 'warn', message: error.message });
        release();
      });
    } else if (name === 'playSpeech') {
      const speech = new SpeechSynthesisUtterance(String(source ?? '').slice(0, 1000));
      if (language) speech.lang = String(language);
      window.speechSynthesis.speak(speech);
    } else if (name === 'open') {
      const url = new URL(String(source), location.href);
      if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Use an HTTP or HTTPS link.');
      hooks.link?.({ screen, url: url.href });
    }
  }
  return {
    start(project, paused = false) {
      stop();
      try {
        const active = new Worker(workerUrl);
        worker = active;
        requests = new AbortController();
        active.onmessage = ({ data }) => {
          if (active !== worker) return;
          if (['busy', 'progress'].includes(data.type)) watchdog();
          if (['idle', 'step', 'waiting'].includes(data.type)) clearTimeout(deadline);
          if (data.type === 'effect') {
            perform(data).then(reply, () => reply(null));
            function reply(result) {
              if (active === worker) active.postMessage({ type: 'effect', id: data.id, result });
            }
          } else if (data.type === 'media') {
            try { media(data); }
            catch (error) { hooks.log?.({ level: 'warn', message: error.message }); }
          } else if (data.type === 'error') fail(data.message);
          else hooks[data.type]?.(data);
        };
        active.onerror = event => fail(event.message || 'The program worker could not start.');
        watchdog();
        active.postMessage({ type: 'start', project, paused });
        return true;
      } catch (error) {
        fail(error.message);
        return false;
      }
    },
    stop,
    event(event) { worker?.postMessage({ type: 'event', event }); },
    step() { if (worker) { watchdog(); worker.postMessage({ type: 'step' }); } },
    resume() { worker?.postMessage({ type: 'resume' }); }
  };
}

const project = normalizeProject(JSON.parse(document.querySelector('#project-data').textContent));
const source = JSON.parse(document.querySelector('#worker-source').textContent);
const workerUrl = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
const message = document.querySelector('#message');
const stage = document.querySelector('#stage');
const preview = makePreview(stage, event => runner.event(event));
let live;
const runner = makeRunner(workerUrl, {
  turtle: preview.turtle, write: preview.write, link: preview.link, chart: preview.chart,
  update({ changes, screen }) {
    applyRuntimeUpdate(preview, live, changes, screen);
  },
  error(text) { message.textContent = text; },
  log({ message: text, level }) { console[level](text); },
  clearLog() { console.clear(); }
});
function start() {
  message.textContent = '';
  preview.reset();
  live = structuredClone(project);
  preview.render(live.screens.find(screen => screen.id === live.startScreen));
  runner.start(live);
}
document.querySelector('#restart').addEventListener('click', start);
start();
