import { makeDesigner } from './designer.js';
import { makeDataBrowser } from './data.js';
import { counterCode, createEditor } from './editor.js';
import { appEventTypes, blankProject, exampleProject, normalizeProject } from './model.js';
import { openSharedWorkspace } from './workspace-client.js';
import { applyRuntimeUpdate, makePreview } from './preview.js';
import { downloadProject, exportApp, readProject, savedProjects, saveProject, workerUrl } from './projects.js';
import { makeRunner } from './runner.js';

const root = document.querySelector('#app');
const home = new URL('../', import.meta.url).href;
root.innerHTML = `
  <header class="site-header studio-header">
    <a href="${home}">CodingEveryday App Studio</a>
    <div class="project-bar">
      <input id="project-name" aria-label="Project name" maxlength="70">
      <button id="save" title="Keep your work in this browser">Save locally</button>
      <button id="new-project">New project</button>
      <details id="project-menu">
        <summary>Local files ▾</summary>
        <div class="project-actions">
          <select id="saved" aria-label="Open from this browser"></select>
          <button id="import">Import project file</button>
          <input id="file" type="file" accept=".json" hidden>
          <button id="download">Download backup</button>
          <button id="example">Click Counter example</button>
        </div>
      </details>
      <button id="online-projects" type="button" hidden>Online projects</button>
      <button id="export" type="button" title="Share your app">Share</button>
      <button id="project-help" type="button" title="Help with saving and sharing" aria-label="Help with saving and sharing">?</button>
    </div>
    <nav class="studio-switcher" aria-label="CodingEveryday studios"><a href="https://studio.codingeveryday.com/" title="Open Web Studio">Web Studio</a><span aria-current="page">App Studio</span><a href="https://studio.codingeveryday.com/interactive/" title="Open Game Studio">Game Studio</a></nav>
  </header>
  <main id="main"></main>
  <footer class="site-footer studio-footer">
    <small>© ${new Date().getFullYear()} CodingEveryday</small>
  </footer>`;
const main = root.querySelector('main');

openStudio();

function openStudio() {
  main.className = 'studio';
  main.innerHTML = `
    <div class="studio-view-row">
        <div class="toolbar view-toolbar" role="group" aria-label="Editing mode">
          <button id="code" class="primary" aria-controls="code-panel" aria-pressed="true">Code</button>
          <button id="design" aria-controls="design-panel" aria-pressed="false">Design</button>
          <button id="data" aria-controls="data-panel" aria-pressed="false">Data</button>
        </div>
      <div class="workspace-actions" role="group" aria-label="Studio information">
        <button type="button" data-action="about" title="About App Studio" aria-label="About App Studio">i</button>
      </div>
    </div>
    <div class="workspace">
      <div class="preview-column">

        <section class="preview-pane" aria-label="App preview">
          <div class="preview-header">
            <select id="screens" aria-label="Preview screen"></select>
          </div>
          <div class="stage-frame"><div id="stage"></div></div>
          <div class="toolbar">
            <button id="run" class="primary"><span aria-hidden="true">▶</span> Run</button>
            <button id="stop" class="primary" hidden>Stop</button>
          </div>
        </section>
        <p id="status" role="status"></p>
      </div>
      <section class="workspace-pane" aria-labelledby="workspace-title">
        <div id="code-panel">
        <div class="toolbar workspace-toolbar">
          <div class="toolbox-toolbar" id="toolbox-toolbar">
            <button id="toolbox-toggle" aria-label="Hide toolbox" aria-controls="editor" aria-expanded="true">‹</button>
            <span class="toolbox-title">Toolbox</span>
            <button id="toolbox-help" aria-label="Block availability">?</button>
          </div>
          <h1 id="workspace-title">Workspace</h1>
          <button id="mode">Show Text</button>
        </div>
          <div id="editor"><div id="editor-surface"></div></div>
          <div class="console-panel">
            <details id="console-details">
              <summary aria-label="Debug console and commands"><span class="debug-label" aria-hidden="true">Show Debug Commands</span><span>Debug Console</span></summary>
              <div class="toolbar console-toolbar">
                <button id="reset">Reset</button>
                <button id="step">Step</button>
                <button id="resume" disabled>Continue</button>
              </div>
              <pre id="console" aria-live="polite"></pre>
            </details>
            <button id="clear-console" aria-label="Clear debug console">Clear</button>
          </div>
        </div>
        <div id="design-panel" class="mode-panel" aria-label="Design workspace" hidden></div>
        <div id="data-panel" class="mode-panel" aria-label="Data browser" hidden></div>
      </section>

    </div>
    <dialog id="block-info">
      <h2>Block availability</h2>
      <p>Drag a block into the workspace, then edit its arguments or choose from a dropdown. Use Show Text to edit the same program as JavaScript.</p>
      <p>Open Project → Click Counter example to try an event that updates the preview. See the <a href="${home}COMMANDS.md">command compatibility inventory</a> for this build.</p>
      <form method="dialog"><button>Close</button></form>
    </dialog>
    <dialog id="share-options" aria-labelledby="share-heading">
      <div class="share-title"><h2 id="share-heading">Share your app</h2><button id="close-share" type="button" aria-label="Close sharing">×</button></div>
      <p>Choose how others can experience your creation.</p>
      <section id="share-online-option" hidden>
        <h3>Share an online link</h3>
        <p>Save your app online or choose a saved app, then create a link anyone can open. Unsaved changes are not included. People with the link can inspect its code and saved data.</p>
        <button id="share-online" type="button">Create share link</button>
      </section>
      <section>
        <h3>Download HTML file</h3>
        <p>Download the current app as a working HTML file. Open the downloaded file in a browser, send it to someone else, or upload it to an approved website host. No online workspace is required.</p>
        <button id="share-download" type="button">Download HTML</button>
        <p id="share-download-status" role="status"></p>
      </section>
      <p class="share-note">For an editable backup, use Local files → Download backup instead.</p>
    </dialog>
    <dialog id="project-help-dialog" aria-labelledby="project-help-heading">
       <h2 id="project-help-heading">Save or share my app</h2>
       <dl class="project-help-list">
         <dt>Save locally</dt><dd>Keep your code, screens, images and design-time data in this browser. Save often while working.</dd>
         <dt>Local files</dt><dd>Open from this browser, import a project file, or download an editable backup (.cedapp.json). Keep backups outside the browser.</dd>
         <dt>Share</dt><dd>Download a working HTML file or create an online link to a saved app. Online recipients can use the app without an editor or account; anyone with the link can inspect its contents. Download HTML uses your current editor, while online sharing uses the selected saved revision.</dd>
         <dt>Online projects</dt><dd>The hosted shared workspace uses the same recovery file and combined storage as Game and Web Studio. Keep a local backup. Online App Studio supports PNG images up to 512 × 512, up to 60 images and 4 million total pixels, subject to storage limits. Library images are prepared for this format; custom uploads may need conversion. Share online links only for nonpersonal projects; links expire or stop working when the saved version changes or is revoked.</dd>
       </dl>
       <p><button id="about" type="button">About App Studio and licenses</button></p>
       <button id="close-project-help" type="button">Close</button>
     </dialog>
     <dialog id="info">
      <h2>About CodingEveryday App Studio</h2>
      <p>Use the studio without signing in. Save projects in this browser or download a copy to keep.</p>
      <p>© ${new Date().getFullYear()} CodingEveryday</p>
      <ul>
        <li><a href="${home}licenses/Code.org-NOTICE.txt">Code.org attribution</a> and <a href="${home}licenses/Code.org.txt">license</a></li>
        <li><a href="${home}licenses/Droplet.txt">Droplet license</a></li>
        <li><a href="${home}licenses/JS-Interpreter.txt">JS-Interpreter license</a></li>
        <li>Image library artwork from <a href="https://kenney.nl/assets" target="_blank" rel="noopener noreferrer">Kenney</a> (CC0 1.0). <a href="${home}asset-library/CREDITS.txt" target="_blank" rel="noopener">Artwork credits and license information</a>.</li>
      </ul>
      <button id="close-about">Close</button>
    </dialog>`;

  const get = id => document.getElementById(id);
  const click = (id, callback) => get(id).addEventListener('click', callback);
  const status = text => { get('status').textContent = text; };
  // Start fresh; saved projects are opened only by explicit selection.
  let project = blankProject();
  let navigationBaseline;
  let screenId = project.startScreen;
  let mode = 'code';
  let toolboxVisible = true;
  let live;
  const screen = () => project.screens.find(page => page.id === screenId);
  const stage = get('stage');
  const preview = makePreview(stage, event => runner.event(event), id => designer.select(id),
    (event, item, node) => designer.move(event, item, node));
  const designer = makeDesigner({
    stage, panel: get('design-panel'), project: () => project, screen, redraw, status,
    insertEvent(id, event) {
      const original = editor.value().trimEnd();
      const handler = `onEvent(${JSON.stringify(id)}, ${JSON.stringify(event)}, function(event) {\n  \n});`;
      project.code = original ? `${original}\n\n${handler}` : handler;
      setMode('code');
      editor.load(project.code, editor.isBlocks());
      get('mode').textContent = editor.isBlocks() ? 'Show Text' : 'Show Blocks';
    }
  });
  const dataBrowser = makeDataBrowser(get('data-panel'), () => project.data, status);
  const editor = createEditor(get('editor-surface'), {
    listIds: () => project.screens.flatMap(page => page.elements.map(item => item.id)),
    listScreens: () => project.screens.map(page => page.id),
    listCanvases: () => {
      try {
        const tree = window.acorn.parse(editor.value(), { ecmaVersion: 5 });
        const ids = new Set();
        const visit = node => {
          if (!node || typeof node !== 'object') return;
          if (node.type === 'CallExpression' && node.callee.name === 'createCanvas' &&
              typeof node.arguments[0]?.value === 'string') ids.add(node.arguments[0].value);
          for (const child of Object.values(node)) visit(child);
        };
        visit(tree);
        return [...ids];
      } catch {
        return [];
      }
    },
    listData: () => project.data.tables,
    eventTypes: appEventTypes,
    change: code => { project.code = code; },
    error: status
  });
  const runner = makeRunner(workerUrl, {
    turtle: preview.turtle, write: preview.write, link: preview.link, chart: preview.chart,
    update({ changes, screen: nextScreen }) {
      if (!live) return;
      applyRuntimeUpdate(preview, live, changes, nextScreen);
      if (nextScreen) get('screens').value = nextScreen;
    },
    log({ level, message }) {
      get('console-details').open = true;
      get('console').append(document.createTextNode(`${level}: ${message}\n`));
    },
    clearLog() { get('console').textContent = ''; },
    step({ steps }) { status(`Paused after ${steps} steps.`); },
    idle({ paused }) {
      get('resume').disabled = !paused;
      if (paused) status('Paused. Select Step or Continue.');
    },
    error(message) {
      stop();
      status(message);
    }
  });

  function redraw(nextScreen = screenId) {
    screenId = nextScreen;
    get('screens').replaceChildren(...project.screens.map(page => new Option(page.id, page.id)));
    get('screens').value = screenId;
    preview.render(screen(), { design: mode === 'design', selected: designer.selected() });
    if (mode === 'design') designer.update();
  }

  function stop() {
    runner.stop();
    preview.reset();
    live = undefined;
    designer.enable(mode === 'design');
    get('screens').disabled = false;
    get('stop').hidden = true;
    get('run').hidden = false;
    get('resume').disabled = true;
    redraw();
  }

  function setMode(next) {
    mode = next;
    for (const view of ['code', 'design', 'data']) {
      const active = mode === view;
      get(view + '-panel').hidden = !active;
      get(view).classList.toggle('primary', active);
      get(view).setAttribute('aria-pressed', active);
    }
    stop();
    if (mode === 'code') editor.resize();
    if (mode === 'data') dataBrowser.render();
  }

  function run(paused) {
    project.code = editor.commit();
    if (paused) setMode('code');
    else stop();
    status(paused ? 'Starting debugger…' : 'Running.');
    get('console').textContent = '';
    live = structuredClone(project);
    designer.enable(false);
    const start = live.screens.find(page => page.id === live.startScreen);
    get('screens').value = start.id;
    preview.render(start);
    if (runner.start(live, paused)) {
      get('screens').disabled = true;
      get('stop').hidden = false;
      get('run').hidden = true;
      get('resume').disabled = !paused;
    } else stop();
  }

  function projectSnapshot() {
    project.code = editor.commit();
    return JSON.stringify(project);
  }

  function hasUnsavedChanges() {
    try { return projectSnapshot() !== navigationBaseline; }
    catch { return true; }
  }

  function replaceProject(next, clean = true) {
    if (hasUnsavedChanges() && !window.confirm(
      'Replace the current project with unsaved changes? Save or download it first to keep your work.'
    )) return false;
    setProject(next, clean);
    return true;
  }

  function setProject(next, clean = true) {
    project = next;
    screenId = project.startScreen;
    designer.clear();
    dataBrowser.reset();
    get('project-name').value = project.name;
    editor.load(project.code);
    get('mode').textContent = editor.isBlocks() ? 'Show Text' : 'Show Blocks';
    setMode('code');
    navigationBaseline = clean ? projectSnapshot() : null;
  }

  function listSaved() {
    get('saved').replaceChildren(new Option('Open from this browser', ''),
      ...savedProjects().map(item => new Option(item.name, item.id)));
  }

  function doProjectAction(action, success) {
    return async () => {
      try {
        await action();
        status(success);
      } catch (error) {
        status(error.message);
      }
    };
  }

  for (const view of ['code', 'design', 'data']) click(view, () => setMode(view));
  click('run', () => run(false));
  click('stop', () => { stop(); status('Stopped.'); });
  click('reset', () => { stop(); get('console').textContent = ''; status('Preview reset.'); });
  click('clear-console', () => { get('console').textContent = ''; });
  click('step', () => {
    if (get('resume').disabled) run(true);
    else runner.step();
  });
  click('resume', () => { runner.resume(); get('resume').disabled = true; status('Running.'); });
  click('mode', () => {
    status('');
    editor.switchMode(!editor.isBlocks());
    get('mode').textContent = editor.isBlocks() ? 'Show Text' : 'Show Blocks';
  });
  click('toolbox-toggle', () => {
    if (!editor.setPaletteVisible(!toolboxVisible)) return;
    toolboxVisible = !toolboxVisible;
    const toggle = get('toolbox-toggle');
    toggle.textContent = toolboxVisible ? '‹' : '›';
    toggle.setAttribute('aria-expanded', String(toolboxVisible));
    toggle.setAttribute('aria-label', toolboxVisible ? 'Hide toolbox' : 'Show toolbox');
    get('toolbox-toolbar').classList.toggle('collapsed', !toolboxVisible);
  });
  click('toolbox-help', () => get('block-info').showModal());
  get('screens').addEventListener('change', event => {
    designer.clear();
    redraw(event.target.value);
  });
  get('project-name').addEventListener('input', event => { project.name = event.target.value; });
  click('new-project', () => {
    if (replaceProject(blankProject())) status('New project.');
  });
  click('example', () => {
    if (replaceProject(exampleProject(counterCode), false)) status('Example loaded.');
  });
  click('save', doProjectAction(() => {
    project.code = editor.commit();
    const saved = saveProject(project);
    project.name = saved.name;
    get('project-name').value = saved.name;
    navigationBaseline = JSON.stringify(project);
    listSaved();
  }, 'Saved in this browser, including screens and images. Download a backup to keep a separate copy.'));
  get('saved').addEventListener('change', event => {
    const chosen = savedProjects().find(item => item.id === event.target.value);
    event.target.value = '';
    if (chosen && replaceProject(chosen)) status('Opened ' + chosen.name + '.');
  });
  click('download', doProjectAction(() => {
    project.code = editor.commit();
    downloadProject(project);
  }, 'Project downloaded.'));
  click('export', () => {
    get('project-menu').open=false;
    get('share-online-option').hidden=location.origin!=='https://studio.codingeveryday.com';
    get('share-download-status').textContent='';
    get('share-options').showModal();
  });
  click('close-share', () => get('share-options').close());
  click('share-download', async () => {
    const button=get('share-download'),message=get('share-download-status');
    button.disabled=true;message.textContent='Preparing HTML file…';
    try{project.code=editor.commit();await exportApp(project);message.textContent='HTML downloaded. Open the file in your browser or send it to someone else.';status('HTML export downloaded.')}
    catch(error){message.textContent=error.message||'HTML download failed.'}
    finally{button.disabled=false}
  });
  click('import', () => get('file').click());
  get('file').addEventListener('change', async () => {
    const input = get('file');
    const file = input.files[0];
    input.value = '';
    if (!file) return;
    try {
      const next = await readProject(file);
      if (replaceProject(next, false)) status('Project imported.');
    } catch (error) { status(error.message); }
  });
  const online = get('online-projects');
  online.hidden = location.origin !== 'https://studio.codingeveryday.com';
  function openOnline(sharing=false) {
    get('project-menu').open = false;
    try {
      openSharedWorkspace({kind:'app', sharing, capture:() => normalizeProject(JSON.parse(projectSnapshot())),
        restore:raw => { const next=normalizeProject(raw); if(!replaceProject(next))return false; status('Opened online project. Save locally or download a separate backup if needed.'); return true; }});
    } catch(error) { status(error.message); }
  }
  click('online-projects',()=>openOnline(false));
  click('share-online',()=>{get('share-options').close();openOnline(true)});
  click('project-help', () => { get('project-menu').open = false; get('project-help-dialog').showModal(); });
  click('close-project-help', () => get('project-help-dialog').close());
  click('about', () => { if (get('project-help-dialog').open) get('project-help-dialog').close(); get('info').showModal(); });
  click('close-about', () => get('info').close());
  main.querySelectorAll('.workspace-actions button').forEach(button => {
    button.addEventListener('click', () => get(button.dataset.action).click());
  });
  get('project-menu').addEventListener('click', event => {
    if (event.target.closest('button')) get('project-menu').open = false;
  });
  // One native warning covers refresh, close, Back, and all same-tab links.
  // Avoid an additional link-click prompt, which would ask twice on navigation.
  window.addEventListener('beforeunload', event => {
    if (hasUnsavedChanges()) {
      event.preventDefault();
      event.returnValue = '';
    }
  });
  listSaved();
  setProject(project);
}
