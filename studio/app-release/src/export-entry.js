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
