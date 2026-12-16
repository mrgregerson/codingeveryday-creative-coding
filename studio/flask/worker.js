// Only a trusted Flask application runs here. No source, URLs or packages from the editor.
let ready;
async function load() {
  importScripts('./package/pyodide.js');
  const py = await loadPyodide({indexURL:new URL('./package/',location.href).href});
  const zip = await fetch('./flask.zip');
  if (!zip.ok) throw Error('Flask package unavailable');
  py.unpackArchive(await zip.arrayBuffer(),'zip');
  py.runPython(`
from flask import Flask
from markupsafe import escape
from html import unescape
import json

def visit(payload):
    cfg = json.loads(payload)
    app = Flask('greeting')
    @app.get("/")
    def home():
        return escape(cfg["message"])
    if cfg["about"]:
        @app.get("/about")
        def about():
            return "Our museum"
    if cfg["hello"]:
        @app.get("/hello/<name>")
        def hello(name):
            return f"Hello, {escape(name)}!"
    response = app.test_client().get(cfg["path"])
    text = unescape(response.get_data(as_text=True)) if response.status_code == 200 else ""
    return json.dumps(dict(status=response.status, text=text))
`);
  const greeting = py.globals.get('visit');
  return data => greeting(JSON.stringify(data));
}
onmessage = async ({data}) => {
  try {
    const visit = await (ready ??= load());
    postMessage(JSON.parse(visit(data)));
  } catch {
    postMessage({failed:true});
  }
};
