import { validImage } from './model.js';

export function makeRunner(workerUrl, hooks) {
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
