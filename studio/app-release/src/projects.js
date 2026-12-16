import { normalizeProject } from './model.js';

const key = 'codingeveryday-app-studio.v1';
export const workerUrl = new URL('../runtime-worker.js', import.meta.url);

export function savedProjects() {
  try { return JSON.parse(localStorage.getItem(key))?.projects || []; }
  catch { return []; }
}

export function lastProject() {
  try {
    const store = JSON.parse(localStorage.getItem(key));
    return normalizeProject(store.projects.find(project => project.id === store.active));
  } catch { return null; }
}

export function saveProject(project) {
  const safe = normalizeProject(project);
  const projects = [safe, ...savedProjects().filter(item => item.id !== safe.id)];
  localStorage.setItem(key, JSON.stringify({ projects, active: safe.id }));
  return safe;
}

export async function readProject(file) {
  if (file.size > 8_000_000) throw new Error('Project files must be smaller than 8 MB.');
  const imported = normalizeProject(JSON.parse(await file.text()));
  imported.id = crypto.randomUUID();
  return imported;
}

function download(contents, name, type) {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const link = Object.assign(document.createElement('a'), { download: name, href: url });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}
const filename = name => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'project';

export function downloadProject(project) {
  const safe = normalizeProject(project);
  download(JSON.stringify(safe, null, 2), filename(safe.name) + '.cedapp.json', 'application/json');
}

const pack = value => JSON.stringify(value).replaceAll('<', '\\u003c');
export async function exportApp(project) {
  const safe = normalizeProject(project);
  const get = async path => {
    const response = await fetch(new URL(path, import.meta.url));
    if (!response.ok) throw new Error('An export resource is unavailable.');
    return response.text();
  };
  const [runtime, worker, styles, license, credits] = await Promise.all([
    get('../export-runtime.js'), get('../runtime-worker.js'), get('./preview.css'), get('../licenses/JS-Interpreter.txt'), get('../asset-library/CREDITS.txt')
  ]);
  const escapedName = safe.name.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  download(`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; worker-src blob:; img-src data:; media-src data:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">
<title>${escapedName}</title>
<style>${styles}
body{color:#17354d;background:#e6f0ff;font:16px system-ui;margin:0;padding:28px 16px}
main{max-width:320px;margin:auto}h1{overflow-wrap:anywhere}#message{color:#902931}summary{cursor:pointer}pre{white-space:pre-wrap}
.stage-frame{border-radius:12px;box-shadow:0 6px 20px #17354d25}
</style>
<main><h1>${escapedName}</h1><div class="stage-frame"><div id="stage"></div></div>
<p><button id="restart" type="button">Restart app</button></p><p id="message" role="status"></p>
<details><summary>Runtime license</summary><pre>${license.replaceAll('&','&amp;').replaceAll('<','&lt;')}</pre></details><details><summary>Artwork credits</summary><pre>${credits.replaceAll('&','&amp;').replaceAll('<','&lt;')}</pre></details></main>
<script type="application/json" id="project-data">${pack(safe)}</script>
<script type="application/json" id="worker-source">${pack(worker)}</script>
<script>${runtime.replaceAll('</script', '<\\/script')}</script></html>`,
  filename(safe.name) + '.html', 'text/html');
}
