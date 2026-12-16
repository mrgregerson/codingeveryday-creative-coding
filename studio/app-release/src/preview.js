import { appEventTypes, stageSize } from './model.js';
import { paintOperation } from './paint.js';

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

export function makePreview(stage, onEvent, onPick = () => {}, onMove = null) {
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

export function applyRuntimeUpdate(preview, live, changes, nextScreen) {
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
