import { changeProperty, component, stageSize, tools, validId, validImage } from './model.js';
import {makeImageLibrary} from './image-library.js';

export function makeDesigner({ stage, panel, project, screen, redraw, status, insertEvent }) {
  let selected = '';
  let enabled = false;
  let view = 'properties';
  const imageLibrary=makeImageLibrary();
  function currentTarget(){const page=screen();return page?.elements.find(item=>item.id===selected)||page;}
  function isCurrent(target,owner){return enabled&&view==='properties'&&project()===owner&&currentTarget()===target;}
  panel.innerHTML = `
    <aside class="mode-sidebar" aria-label="Design toolbox">
      <h2 class="panel-heading">Design Toolbox</h2>
      <div class="mode-sidebar-content">
        <p>Drag elements onto the preview or click to add them.</p>
        <div class="component-list"></div>
      </div>
    </aside>
    <section class="mode-workspace" aria-label="Selected element">
      <h2 class="panel-heading">Workspace</h2>
      <div class="mode-body">
        <p>Select a screen or element to edit its properties or add an event.</p>
        <div class="mode-tabs" role="group" aria-label="Design view">
          <button type="button" data-view="properties">Properties</button>
          <button type="button" data-view="events">Events</button>
          <select aria-label="Selected element"></select>
        </div>
        <div class="mode-content properties"></div>
      </div>
    </section>`;
  const list = panel.querySelector('.component-list');
  const props = panel.querySelector('.properties');
  const picker = panel.querySelector('select');
  const tabs = panel.querySelectorAll('[data-view]');
  picker.addEventListener('change', () => select(picker.value));
  for (const tab of tabs) tab.addEventListener('click', () => {
    view = tab.dataset.view;
    update();
  });
  const stagePoint = event => {
    const box = stage.getBoundingClientRect();
    return [(event.clientX - box.left) * stageSize.width / box.width,
      (event.clientY - box.top) * stageSize.height / box.height];
  };
  const allIds = () => project().screens.flatMap(page => [page.id, ...page.elements.map(item => item.id)]);
  function available(base) {
    const used = allIds();
    let count = 1;
    while (used.includes(base + count)) count++;
    return base + count;
  }
  function add(type, point = [24, 24]) {
    if (type === 'screen') return addScreen();
    if (!Object.hasOwn(tools, type)) return;
    const items = screen().elements;
    if (items.length >= 120) return status('This screen already has 120 components.');
    const item = component(type, available(type));
    item.x = Math.round(Math.max(0, Math.min(320 - item.width, point[0])));
    item.y = Math.round(Math.max(0, Math.min(450 - item.height, point[1])));
    items.push(item);
    selected = item.id;
    redraw();
  }
  function select(id) {
    selected = id;
    redraw();
  }
  stage.addEventListener('dragover', event => {
    if (enabled && event.dataTransfer.types.includes('application/x-ced-component')) event.preventDefault();
  });
  stage.addEventListener('drop', event => {
    if (!enabled) return;
    event.preventDefault();
    add(event.dataTransfer.getData('application/x-ced-component'), stagePoint(event));
  });

  function move(event, item, node) {
    const [x, y] = stagePoint(event);
    const initialX = item.x;
    const initialY = item.y;
    node.setPointerCapture(event.pointerId);
    const drag = e => {
      const [left, top] = stagePoint(e);
      item.x = Math.round(Math.max(0, Math.min(320 - item.width, initialX + left - x)));
      item.y = Math.round(Math.max(0, Math.min(450 - item.height, initialY + top - y)));
      node.style.left = item.x + 'px';
      node.style.top = item.y + 'px';
    };
    const done = () => {
      node.removeEventListener('pointermove', drag);
      select(item.id);
    };
    node.addEventListener('pointermove', drag);
    node.addEventListener('lostpointercapture', done, { once: true });
  }
  function field(container, label, type, value, change) {
    const wrap = document.createElement('label');
    wrap.textContent = label;
    const input = document.createElement(type === 'textarea' ? 'textarea' : 'input');
    if (type !== 'textarea') input.type = type;
    if (type === 'checkbox') input.checked = value;
    else input.value = value;
    input.addEventListener('change', () => change(type === 'checkbox' ? input.checked : input.value, input));
    wrap.append(input);
    container.append(wrap);
    return input;
  }
  const button = (text, callback, className = 'button') => {
    const node = Object.assign(document.createElement('button'), { type: 'button', textContent: text, className });
    node.addEventListener('click', callback);
    return node;
  };
  for (const [type, [name, icon]] of [...Object.entries(tools), ['screen', ['Screen', '▯']]]) {
    const tile = button(name, () => add(type), 'component-tile');
    const glyph = Object.assign(document.createElement('span'), { textContent: icon });
    glyph.setAttribute('aria-hidden', 'true');
    tile.prepend(glyph);
    tile.draggable = true;
    tile.addEventListener('dragstart', event => event.dataTransfer.setData('application/x-ced-component', type));
    list.append(tile);
  }

  function addScreen(duplicate = false) {
    if (project().screens.length >= 24) return status('This project already has 24 screens.');
    const id = available('screen');
    const source = screen();
    const next = { id, background: duplicate ? source.background : '#ffffff',
      image: duplicate ? source.image : '', elements: [] };
    project().screens.push(next);
    if (duplicate) {
      for (const item of source.elements) next.elements.push({ ...structuredClone(item), id: available(item.type) });
    }
    selected = '';
    redraw(id);
  }

  function imageField(target) {
    const owner=project();
    const label=target===screen()?'Screen background image':'Component image';
    const section=document.createElement('section');section.className='design-image-field';
    const heading=document.createElement('h3');heading.textContent=label;section.append(heading);
    if(target.image){const thumb=document.createElement('img');thumb.className='design-image-thumb';thumb.src=target.image;thumb.alt='Current image';section.append(thumb);}
    const controls=document.createElement('div');controls.className='design-image-actions';section.append(controls);
    const browse=button('Choose from library',()=>{
      if(!isCurrent(target,owner))return;
      imageLibrary.open({targetLabel:label,preferredCategory:target===screen()?'Backgrounds':'',
        apply(data,name){
          if(!isCurrent(target,owner))throw Error('Selection changed. Reopen the image library.');
          if(!validImage(data))throw Error('Unsupported image.');
          target.image=data;redraw();status('Added '+name+'. Save locally or download a backup.');
        }});
    });browse.setAttribute('aria-haspopup','dialog');controls.append(browse);
    const input = field(section, 'Upload image', 'file', '', (_, fileInput) => {
      const file = fileInput.files[0];fileInput.value='';
      if (!file||!isCurrent(target,owner)) return;
      if (file.size > 1_000_000) return status('Choose an image smaller than 1 MB.');
      const reader = new FileReader();
      reader.onload = () => {
        if(!isCurrent(target,owner))return;
        if (!validImage(reader.result)) return status('Choose a PNG, JPEG, WebP or GIF image.');
        target.image = reader.result;
        redraw();
      };
      reader.onerror = () => status('The image could not be read.');
      reader.readAsDataURL(file);
    });
    input.accept = 'image/png,image/jpeg,image/webp,image/gif';
    if (target.image) controls.append(button('Remove image', () => { if(isCurrent(target,owner)){target.image = ''; redraw();} }));
    props.append(section);
  }

  function update() {
    const current = screen();
    const item = current.elements.find(element => element.id === selected);
    for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab.dataset.view === view));
    props.replaceChildren();
    picker.replaceChildren(new Option(current.id, ''), ...current.elements.map(entry => new Option(entry.id, entry.id)));
    picker.value = item?.id || '';
    const target = item || current;
    const identity = document.createElement('div');
    identity.className = 'design-identity';
    props.append(identity);
    field(identity, 'ID', 'text', target.id, (value, input) => {
      if (!validId(value) || (value !== target.id && allIds().includes(value))) {
        input.value = target.id;
        return status('Use a unique ID starting with a letter, with letters, digits, dashes or underscores.');
      }
      if (project().startScreen === target.id) project().startScreen = value;
      target.id = value;
      if (item) selected = value;
      redraw(current.id);
    });
    if (view === 'events') {
      const hint = document.createElement('p');
      hint.textContent = 'Insert a function to run when an event happens.';
      props.append(hint);
      const events = [
        ['Click', 'click', 'When clicked or tapped.'],
        ['Key', 'keydown', 'When a key is pressed in the preview.']
      ];
      if (item && ['input', 'textarea', 'dropdown', 'checkbox', 'radio', 'slider'].includes(item.type)) {
        events.push(['Change', 'change', 'When the value changes.']);
      }
      for (const [label, event, description] of events) {
        const group = document.createElement('section');
        const heading = Object.assign(document.createElement('h3'), { textContent: label });
        const detail = Object.assign(document.createElement('p'), { textContent: description });
        const insert = button('Insert and show code', () => insertEvent(target.id, event));
        insert.setAttribute('aria-describedby', `design-event-${event}`);
        detail.id = `design-event-${event}`;
        group.append(heading, detail, insert);
        props.append(group);
      }
      return;
    }
    if (!item) {
      identity.append(button('Duplicate screen', () => addScreen(true)));
      field(props, 'Background color', 'text', current.background, value => {
        changeProperty(current, 'background', value);
        redraw();
      });
      imageField(current);
      if (project().startScreen !== current.id) props.append(button('Make starting screen', () => {
        project().startScreen = current.id;
        redraw();
      }));
      return;
    }
    const columns = document.createElement('div');
    columns.className = 'property-grid';
    props.append(columns);
    for (const [label, key] of [['X', 'x'], ['Y', 'y'], ['Width', 'width'], ['Height', 'height'], ['Font size', 'fontSize']]) {
      field(columns, label, 'number', item[key], value => { changeProperty(item, key, value); redraw(); });
    }
    if (['button', 'label'].includes(item.type)) field(props, 'Text', 'text', item.text, value => {
      changeProperty(item, 'text', value); redraw();
    });
    if (['input', 'textarea', 'slider', 'dropdown'].includes(item.type)) field(props, 'Initial value', 'text', item.value, value => {
      changeProperty(item, 'value', value); redraw();
    });
    if (item.type === 'dropdown') field(props, 'Options (one per line)', 'textarea', item.options.join('\n'), value => {
      changeProperty(item, 'options', value.split('\n')); redraw();
    });
    if (['checkbox', 'radio'].includes(item.type)) field(props, 'Checked', 'checkbox', item.checked, value => {
      item.checked = value; redraw();
    });
    if (item.type === 'image') imageField(item);
    field(props, 'Text color', 'text', item.color, value => { changeProperty(item, 'color', value); redraw(); });
    field(props, 'Background', 'text', item.background, value => { changeProperty(item, 'background', value); redraw(); });
    field(props, 'Hidden at runtime', 'checkbox', item.hidden, value => { item.hidden = value; redraw(); });
    props.append(button('Delete component', () => {
      current.elements = current.elements.filter(element => element !== item);
      select('');
    }, 'button danger'));
  }
  return { update, move, select, selected: () => selected,
    enable: value => { enabled = value; if(!enabled)imageLibrary.close(); },
    clear: () => { selected = ''; }
  };
}
