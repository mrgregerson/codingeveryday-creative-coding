const limits = { actions: 180000, slice: 600, events: 100 };
const allowedProps = new Map(Object.entries(propertyMap));
let machine;
let elements;
let canvases;
let activeCanvas;
let screenIds;
let activeScreen;
let turtle;
let runtimeData;
let subscribers;
let queue;
let mutations;
let pendingScreen;
let timer;
let steps;
let paused;
let busy;
let logCount;
let baseLength;
let timers;
let nextTimerId;
let nextEffectId;
let effects;
const send = (type, payload = {}) => self.postMessage({ type, ...payload });

function flush() {
  turtle?.flush(activeScreen, pendingScreen);
  if (mutations?.size || pendingScreen) {
    send('update', { changes: [...mutations], screen: pendingScreen });
    mutations.clear();
    pendingScreen = undefined;
  }
}
function fail(error) {
  clearTimeout(timer);
  for (const id of timers?.keys() ?? []) cancelTimer(id);
  flush();
  send('error', { message: String(error.message || error).slice(0, 1500) });
  machine = undefined;
}
function scalar(value) {
  return value == null ? undefined : value.isPrimitive ? value.data : value.toString();
}
function primitive(value) {
  return machine.createPrimitive(value);
}
function lookup(id) {
  const item = elements.get(String(scalar(id)));
  if (!item) throw new Error(`Unknown component ID "${String(scalar(id)).slice(0, 60)}".`);
  return item;
}
function property(name) {
  const key = allowedProps.get(String(scalar(name)));
  if (!key) throw new Error(`Unknown property "${String(scalar(name)).slice(0, 60)}".`);
  return key;
}
function write(item, key, value) {
  changeProperty(item, key, value);
  const patch = mutations.get(item.id) || {};
  patch[key] = item[key];
  mutations.set(item.id, patch);
}
function textKey(item) {
  return ['input', 'textarea', 'dropdown', 'slider'].includes(item.type) ? 'value' : 'text';
}
function enqueueCallback(fn, ...args) {
  if (fn?.type === 'function' && queue.length < limits.events) queue.push({ callback: fn, args });
}

function install(interpreter, scope) {
  const native = (target, name, handler) =>
    interpreter.setProperty(target, name, interpreter.createNativeFunction(handler));
  function effect(name, payload, complete) {
    if (effects.size >= limits.events) throw new Error('Too many pending requests.');
    const id = ++nextEffectId;
    effects.set(id, complete);
    send('effect', { id, name, ...payload });
  }
  function dataValue(value, depth = 0) {
    if (value == null || value.isPrimitive) return scalar(value);
    if (depth > 5) throw new Error('Data values can be nested up to five levels.');
    const keys = Object.keys(value.properties).filter(key => !value.notEnumerable[key]);
    if (keys.length > 250) throw new Error('A data value has too many entries.');
    if (interpreter.isa(value, interpreter.ARRAY)) {
      const length = interpreter.getProperty(value, 'length').data;
      if (length > 250) throw new Error('A data list has too many items.');
      return Array.from({ length }, (_, i) => dataValue(interpreter.getProperty(value, String(i)), depth + 1));
    }
    // These names have special behavior in the interpreter's object storage.
    return Object.fromEntries(keys.filter(key => !['__proto__', 'constructor', 'prototype'].includes(key))
      .map(key => [key, dataValue(interpreter.getProperty(value, key), depth + 1)]));
  }
  const create = (type, id, key, value) => {
    id = String(scalar(id));
    if (!validId(id) || elements.has(id) || screenIds.has(id) ||
        [...elements.values()].filter(item => item.screenId === activeScreen).length >= 120) {
      throw new Error('New components need a unique ID and room on the current screen.');
    }
    const item = { ...component(type, id), screenId: activeScreen };
    elements.set(id, item);
    changeProperty(item, key, value);
    mutations.set(id, { ...item });
    return item;
  };
  const arrayEdit = (list, index, item, insert) => {
    if (!list || !interpreter.isa(list, interpreter.ARRAY)) throw new Error('Expected a list.');
    const length = Number(interpreter.getProperty(list, 'length').data);
    if (!Number.isInteger(index) || index < 0 || index > length || (!insert && index === length)) {
      throw new Error('List index is out of range.');
    }
    if (length - index > 10000) throw new Error('Too many list items to move.');
    const copy = (to, from) => interpreter.setProperty(list, String(to), interpreter.getProperty(list, String(from)));
    if (insert) {
      for (let i = length; i > index; i--) copy(i, i - 1);
      interpreter.setProperty(list, String(index), item ?? primitive(undefined));
    } else {
      for (let i = index; i < length - 1; i++) copy(i, i + 1);
      interpreter.setProperty(list, 'length', primitive(length - 1));
    }
  };
  const canvas = () => {
    const state = canvases.get(activeCanvas);
    if (!state) throw new Error('Create or select a canvas first.');
    return state;
  };
  function context() {
    const state = canvas();
    if (typeof OffscreenCanvas !== 'function') throw new Error('This browser does not support canvas pixel operations.');
    const item = elements.get(activeCanvas);
    if (!state.surface || state.surface.width !== item.width || state.surface.height !== item.height) {
      state.surface = new OffscreenCanvas(item.width, item.height);
      const painter = state.surface.getContext('2d', { willReadFrequently: true });
      for (const operation of state.operations) paintOperation(painter, operation);
    }
    return state.surface.getContext('2d', { willReadFrequently: true });
  }
  const images = new WeakMap();
  function imagePixels(image) {
    const pixels = images.get(image);
    if (!pixels) throw new Error('Use an image returned by getImageData().');
    return pixels;
  }
  function pixelOffset(image, x, y) {
    x = Math.floor(Number(scalar(x)));
    y = Math.floor(Number(scalar(y)));
    if (!(x >= 0 && x < image.width && y >= 0 && y < image.height)) throw new Error('Pixel is outside the image.');
    return (y * image.width + x) * 4;
  }
  const appendDrawing = (state, operation) => {
    if (state.count >= 5000) throw new Error('Canvas drawing limit reached. Call clearCanvas() to start again.');
    if (typeof OffscreenCanvas === 'function') paintOperation(context(), operation);
    const patch = mutations.get(activeCanvas) || {};
    (patch.drawing ??= []).push(operation);
    mutations.set(activeCanvas, patch);
    state.operations.push(operation);
    state.count++;
  };
  const draw = (shape, ...values) => {
    const state = canvas();
    const coordinates = values.map(value => Number(scalar(value)));
    if (!coordinates.every(Number.isFinite) || (shape === 'circle' && coordinates[2] < 0)) {
      throw new Error('Canvas coordinates and dimensions must be valid numbers.');
    }
    appendDrawing(state, [shape, coordinates, state.stroke, state.fill, state.width]);
  };
  const paintPixels = (image, x, y) => {
    const state = canvas();
    const bytes = image.data.byteLength;
    if ((state.pixelBytes ?? 0) + bytes > 8_000_000) throw new Error('Canvas pixel drawing limit reached.');
    appendDrawing(state, ['pixels', [x, y, image.width, image.height, image.data.slice()]]);
    state.pixelBytes = (state.pixelBytes ?? 0) + bytes;
  };
  for (const [name, handler] of Object.entries({
    onEvent(id, type, callback) {
      const target = String(scalar(id));
      if (!screenIds.has(target)) lookup(id);
      type = String(scalar(type));
      if (!appEventTypes.includes(type) || callback?.type !== 'function') {
        throw new Error('onEvent needs a supported event and a function.');
      }
      if (subscribers.length >= 250) throw new Error('Too many event listeners.');
      const index = subscribers.length;
      subscribers.push({ id: target, type });
      interpreter.setProperty(scope, `__ced_handler_${index}`, callback);
    },
    setText(id, text) { const item = lookup(id); write(item, textKey(item), scalar(text)); return primitive(true); },
    getText(id) {
      const item = lookup(id);
      const value = item[textKey(item)];
      return primitive(item.type === 'dropdown' && !item.options.includes(value) ? item.options[0] || '' : value);
    },
    setNumber(id, value) {
      const item = lookup(id);
      write(item, textKey(item), Number(scalar(value)));
      return primitive(true);
    },
    getNumber(id) { const item = lookup(id); return primitive(parseFloat(item[textKey(item)])); },
    button(id, text) { create('button', id, 'text', scalar(text)); },
    textLabel(id, text) { create('label', id, 'text', scalar(text)); },
    textInput(id, text) { create('input', id, 'value', scalar(text)); },
    textArea(id, text) { create('textarea', id, 'value', scalar(text)); },
    checkbox(id, checked) { create('checkbox', id, 'checked', scalar(checked)); },
    radioButton(id, checked, group) {
      const item = create('radio', id, 'checked', scalar(checked));
      write(item, 'group', scalar(group));
    },
    dropdown(id, ...options) { create('dropdown', id, 'options', options.slice(0, 50).map(scalar)); },
    image(id, url) { create('image', id, 'image', scalar(url)); },
    setImageURL(id, url) { write(lookup(id), 'image', scalar(url)); },
    getImageURL(id) { return primitive(lookup(id).image); },
    setPosition(id, x, y, width, height) {
      const item = lookup(id);
      write(item, 'x', scalar(x));
      write(item, 'y', scalar(y));
      if (width !== undefined) write(item, 'width', scalar(width));
      if (height !== undefined) write(item, 'height', scalar(height));
    },
    setSize(id, width, height) {
      const item = lookup(id);
      write(item, 'width', scalar(width));
      write(item, 'height', scalar(height));
    },
    getXPosition(id) { return primitive(lookup(id).x); },
    getYPosition(id) { return primitive(lookup(id).y); },
    deleteElement(id) {
      const item = lookup(id);
      elements.delete(item.id);
      canvases.delete(item.id);
      mutations.set(item.id, { removed: true });
      for (const subscriber of subscribers) {
        if (subscriber.id === item.id) subscriber.id = null;
      }
    },
    setChecked(id, value) { write(lookup(id), 'checked', scalar(value)); },
    getChecked(id) { return primitive(lookup(id).checked); },
    setProperty(id, name, value) {
      const item = lookup(id);
      let key = property(name);
      if (key === 'text') key = textKey(item);
      let data = scalar(value);
      if (key === 'options' && value && interpreter.isa(value, interpreter.ARRAY)) {
        const length = Math.min(50, Number(interpreter.getProperty(value, 'length').data));
        data = Array.from({ length }, (_, i) => scalar(interpreter.getProperty(value, String(i))));
      }
      write(item, key, data);
    },
    getProperty(id, name) {
      const item = lookup(id);
      const key = property(name);
      const value = item[key === 'text' ? textKey(item) : key];
      return Array.isArray(value) ? interpreter.nativeToPseudo(value) : primitive(value);
    },
    setScreen(id) {
      const target = String(scalar(id));
      if (!screenIds.has(target)) throw new Error(`Unknown screen "${target.slice(0, 60)}".`);
      turtle.flush(activeScreen, pendingScreen);
      activeScreen = pendingScreen = target;
    },
    showElement(id) { write(lookup(id), 'hidden', false); },
    hideElement(id) { write(lookup(id), 'hidden', true); },
    randomNumber(min, max) {
      const low = Math.ceil(Number(scalar(min)));
      const high = Math.floor(Number(scalar(max)));
      return primitive(low + Math.floor(Math.random() * (high - low + 1)));
    },
    rgb(r, g, b, a) {
      const channels = [r, g, b].map(value => Math.round(Math.max(0, Math.min(255, Number(scalar(value))))));
      const alpha = a === undefined ? 1 : Math.max(0, Math.min(1, Number(scalar(a))));
      return primitive(`rgba(${channels.join(', ')}, ${alpha})`);
    },
    createCanvas(id, width, height) {
      if (canvases.size >= 8) throw new Error('This app supports up to eight runtime canvases.');
      const item = create('canvas', id, 'width', width === undefined ? stageSize.width : scalar(width));
      write(item, 'height', height === undefined ? stageSize.height : scalar(height));
      write(item, 'x', 0);
      write(item, 'y', 0);
      canvases.set(item.id, { count: 0, stroke: 'black', fill: 'white', width: 1, operations: [] });
      activeCanvas = item.id;
    },
    setActiveCanvas(id) {
      const target = lookup(id).id;
      if (!canvases.has(target)) throw new Error('Choose an existing canvas ID.');
      activeCanvas = target;
    },
    line(x1, y1, x2, y2) { draw('line', x1, y1, x2, y2); },
    circle(x, y, radius) { draw('circle', x, y, radius); },
    rect(x, y, width, height) { draw('rect', x, y, width, height); },
    setStrokeWidth(width) { canvas().width = Math.max(0, Math.min(450, Number(scalar(width)) || 0)); },
    setStrokeColor(stroke) { const state = canvas(); state.stroke = color(scalar(stroke), state.stroke); },
    setFillColor(fill) { const state = canvas(); state.fill = color(scalar(fill), state.fill); },
    getImageData(x, y, width, height) {
      const values = [x, y, width, height].map(value => Math.trunc(Number(scalar(value))));
      if (!values.every(Number.isFinite) || values[2] < 1 || values[3] < 1 || values[2] > 320 || values[3] > 450) {
        throw new Error('Image dimensions must be between 1 × 1 and 320 × 450.');
      }
      const image = context().getImageData(...values);
      const handle = interpreter.nativeToPseudo({ width: image.width, height: image.height });
      images.set(handle, image);
      return handle;
    },
    putImageData(image, x, y) { paintPixels(imagePixels(image), Number(scalar(x)), Number(scalar(y))); },
    setRGB(image, x, y, ...channels) {
      const pixels = imagePixels(image);
      const index = pixelOffset(pixels, x, y);
      channels.slice(0, 4).forEach((channel, offset) => { pixels.data[index + offset] = Number(scalar(channel)); });
    },
    clearCanvas() {
      const state = canvas();
      if (state.surface) context().clearRect(0, 0, state.surface.width, state.surface.height);
      state.count = state.pixelBytes = 0;
      state.operations.length = 0;
      const patch = mutations.get(activeCanvas) || {};
      patch.drawing = [];
      patch.clearDrawing = true;
      mutations.set(activeCanvas, patch);
    },
    getTime() { return primitive(Date.now()); },
    setTimeout(callback, ms) { return primitive(schedule('timeout', callback, ms)); },
    clearTimeout(id) { cancelTimer(Number(scalar(id))); },
    setInterval(callback, ms) { return primitive(schedule('interval', callback, ms)); },
    clearInterval(id) { cancelTimer(Number(scalar(id))); },
    timedLoop(ms, callback) { return primitive(schedule('loop', callback, ms)); },
    stopTimedLoop(id) {
      for (const [key, entry] of timers) {
        if (entry.kind === 'loop' && (id === undefined || key === Number(scalar(id)))) cancelTimer(key);
      }
    },
    insertItem(list, index, item) { arrayEdit(list, Number(scalar(index)), item, true); },
    appendItem(list, item) {
      if (!list || !interpreter.isa(list, interpreter.ARRAY)) throw new Error('Expected a list.');
      arrayEdit(list, Number(interpreter.getProperty(list, 'length').data), item, true);
    },
    removeItem(list, index) { arrayEdit(list, Number(scalar(index)), undefined, false); },
    getValue(object, key) { return interpreter.getProperty(object, String(scalar(key))); },
    addPair(object, key, value) { interpreter.setProperty(object, String(scalar(key)), value ?? primitive(undefined)); },
    write(text) { send('write', { screen: activeScreen, text: String(scalar(text)).slice(0, 4000) }); },
    startWebRequest(url, fn) {
      effect('request', { url: scalar(url) }, result => enqueueCallback(fn, ...(result ?? [0, '', 'Request failed.'])));
    },
    getPrediction() {
      throw new Error('Predictions require a connected model service.');
    },
  })) native(scope, name, handler);
  for (const [name, command] of Object.entries(turtle.commands)) {
    native(scope, name, (...args) => primitive(command(...args.map(scalar))));
  }
  for (const [name, command] of Object.entries(runtimeData)) {
    native(scope, name, (...args) => interpreter.nativeToPseudo(command(...args.map(arg =>
      arg?.type === 'function' ? arg : dataValue(arg)))));
  }
  for (const name of ['playSound', 'stopSound', 'playSpeech', 'open']) {
    native(scope, name, (...args) => send('media', { name, screen: activeScreen, args: args.map(scalar) }));
  }
  for (const [channel, offset] of Object.entries({ Red: 0, Green: 1, Blue: 2, Alpha: 3 })) {
    native(scope, 'get' + channel, (image, x, y) => {
      const pixels = imagePixels(image);
      return primitive(pixels.data[pixelOffset(pixels, x, y) + offset]);
    });
    native(scope, 'set' + channel, (image, x, y, value) => {
      const pixels = imagePixels(image);
      pixels.data[pixelOffset(pixels, x, y) + offset] = Number(scalar(value));
    });
  }
  function asyncCommand(name, handler) {
    interpreter.setProperty(scope, name, interpreter.createAsyncFunction(function (...args) {
      const done = args.pop();
      handler(args.map(scalar), result => {
        done(primitive(result));
        if (!paused) { send('busy'); slice(); }
        else slice(true);
      });
    }));
  }
  for (const name of ['prompt', 'promptNum']) {
    asyncCommand(name, ([text], done) => effect('prompt', { text }, value => {
      done(name === 'promptNum' && value !== null ? Number(value) : value);
    }));
  }
  asyncCommand('drawImageURL', ([url, x = 0, y = 0, width, height], done) => {
    canvas();
    effect('image', { url, width, height }, result => {
      if (!result) throw new Error('The canvas image could not be loaded.');
      paintPixels(result, Number(x), Number(y));
      done();
    });
  });
  native(interpreter.STRING.properties.prototype, 'includes', function (search, start) {
    return primitive(String(scalar(this)).includes(String(scalar(search)), Number(scalar(start) || 0)));
  });
  const output = interpreter.nativeToPseudo({});
  for (const level of ['log', 'warn', 'error']) {
    native(output, level, function () {
      if (logCount++ >= 150) return;
      const message = Array.from(arguments, value => String(scalar(value)).slice(0, 600)).join(' ');
      send('log', { level, message: message.slice(0, 1200) });
    });
  }
  native(output, 'clear', () => send('clearLog'));
  interpreter.setProperty(scope, 'console', output);
}

function schedule(kind, callback, delay) {
  if (callback?.type !== 'function' || !Number.isFinite(Number(scalar(delay)))) {
    throw new Error('A timer needs a function and a delay in milliseconds.');
  }
  if (timers.size >= 100) throw new Error('Too many active timers.');
  const id = ++nextTimerId;
  const ms = Math.max(10, Math.min(2147483647, Number(scalar(delay))));
  const tick = () => {
    if (queue.length < limits.events && !queue.some(job => job.timerId === id)) {
      queue.push({ timerId: id });
      nextEvent();
    } else if (kind === 'timeout') {
      // A busy queue can delay a one-shot callback, but must not discard it.
      const entry = timers.get(id);
      if (entry) entry.handle = setTimeout(tick, ms);
    }
  };
  const handle = kind === 'timeout' ? setTimeout(tick, ms) : setInterval(tick, ms);
  timers.set(id, { kind, handle, callback });
  return id;
}

function cancelTimer(id) {
  const entry = timers.get(id);
  if (!entry) return;
  clearTimeout(entry.handle);
  clearInterval(entry.handle);
  timers.delete(id);
}

function slice(singleStep = false) {
  try {
    if (!machine || !busy || machine.paused_) return;
    for (let i = 0; i < (singleStep ? 1 : limits.slice); i++) {
      if (++steps > limits.actions) throw new Error('Execution limit reached. Check for a loop that never ends.');
      if (!machine.step()) {
        busy = false;
        flush();
        send('idle', { paused });
        if (!paused) nextEvent();
        return;
      }
      if (machine.paused_) {
        flush();
        send('waiting');
        return;
      }
    }
    flush();
    if (singleStep) {
      const node = machine.stateStack.at(-1)?.node;
      send('step', { offset: node?.start ?? null, steps });
    } else {
      send('progress');
      timer = setTimeout(slice, 0);
    }
  } catch (error) {
    fail(error);
  }
}

function nextEvent(singleStep = false) {
  if (busy || (paused && !singleStep) || !queue.length || !machine) return;
  try {
    const event = queue.shift();
    let calls;
    if (event.callback) {
      machine.setProperty(machine.global, '__ced_callback', event.callback);
      machine.setProperty(machine.global, '__ced_args', machine.nativeToPseudo(event.args));
      calls = ['__ced_callback.apply(undefined, __ced_args);'];
    } else if (event.timerId !== undefined) {
      const entry = timers.get(event.timerId);
      if (!entry) return nextEvent(singleStep);
      if (entry.kind === 'timeout') cancelTimer(event.timerId);
      machine.setProperty(machine.global, '__ced_timer', entry.callback);
      calls = ['__ced_timer();'];
    } else {
      const item = elements.get(event.id);
      if (!item && !screenIds.has(event.id)) return nextEvent(singleStep);
      if (item && event.value !== undefined) changeProperty(item, 'value', event.value);
      if (item && event.checked !== undefined) changeProperty(item, 'checked', event.checked);
      calls = subscribers.flatMap(({ id, type }, index) =>
        id === event.id && type === event.eventType ? [`__ced_handler_${index}(__ced_event);`] : []);
      if (!calls.length) return nextEvent(singleStep);
      const data = { targetId: event.targetId || event.id, currentTargetId: event.id, type: event.eventType,
        key: event.key || '', x: event.x ?? 0, y: event.y ?? 0 };
      machine.setProperty(machine.global, '__ced_event', machine.nativeToPseudo(data));
    }
    const program = machine.stateStack[0];
    program.node.body.length = baseLength;
    program.n_ = baseLength;
    machine.appendCode(calls.join('\n'));
    steps = 0;
    logCount = 0;
    busy = true;
    send('busy');
    slice(singleStep);
  } catch (error) {
    fail(error);
  }
}

self.onmessage = ({ data }) => {
  try {
    if (data.type === 'start') {
      const project = normalizeProject(data.project);
      if (/\b__ced_\w*/.test(project.code)) throw new Error('Names beginning with __ced_ are reserved.');
      elements = new Map(project.screens.flatMap(screen =>
        screen.elements.map(item => [item.id, { ...item, screenId: screen.id }])));
      canvases = new Map();
      activeCanvas = undefined;
      screenIds = new Set(project.screens.map(screen => screen.id));
      activeScreen = project.startScreen;
      turtle = makeTurtle(send);
      runtimeData = makeRuntimeData(project, enqueueCallback,
        (id, chartType, values, options) => send('chart', { screen: activeScreen, id, chartType, values, options }));
      subscribers = [];
      queue = [];
      mutations = new Map();
      timers = new Map();
      effects = new Map();
      nextEffectId = 0;
      nextTimerId = 0;
      steps = logCount = 0;
      paused = data.paused;
      busy = true;
      machine = new Interpreter(project.code, install);
      baseLength = machine.stateStack[0].node.body.length;
      if (paused) slice(true);
      else slice();
    } else if (machine && data.type === 'effect' && effects.has(data.id)) {
      const complete = effects.get(data.id);
      effects.delete(data.id);
      complete(data.result);
      nextEvent();
    } else if (machine && data.type === 'event' && queue.length < limits.events) {
      queue.push(data.event);
      nextEvent();
    } else if (machine && data.type === 'step' && paused) {
      if (busy) slice(true);
      else {
        nextEvent(true);
        if (!busy) send('idle', { paused });
      }
    } else if (machine && data.type === 'resume' && paused) {
      paused = false;
      if (busy) slice();
      else nextEvent();
    }
  } catch (error) {
    fail(error);
  }
};
