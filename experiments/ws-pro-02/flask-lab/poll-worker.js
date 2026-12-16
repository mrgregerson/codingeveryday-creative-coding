// The only Python executed is the trusted poll template. Design values cross as JSON.
importScripts('./poll-project.js');
let ready;
async function init(){
  importScripts('./package/pyodide.js');
  const py=await loadPyodide({indexURL:new URL('./package/',location.href).href});
  const response=await fetch('./flask.zip');
  if(!response.ok)throw Error();
  py.unpackArchive(await response.arrayBuffer(),'zip');
  return py;
}
let initialized=false;
onmessage=async({data})=>{
  try{
    const py=await (ready??=init());
    const d=PollProject.design(data.d);
    if(data.vote!==null&&!d.choices.includes(data.vote))throw Error();
    if(data.keep&&!PollProject.counts(data.values,d.choices.length))throw Error();
    py.globals.set('payload',JSON.stringify(data));
    if(!initialized||data.keep){
      py.runPython(`
from flask import Flask, render_template_string, request
from pathlib import Path
import json
cfg = json.loads(payload)
question, choices = cfg["d"]["question"], cfg["d"]["choices"]
KEEP_VOTES = cfg["keep"]
if KEEP_VOTES:
    snapshot = dict(question=question, choices=choices, votes=dict(zip(choices, cfg["values"])))
    Path("votes.json").write_text(json.dumps(snapshot), encoding="utf-8")
`+PollProject.body);
      initialized=true;
    }
    const result=py.runPython(`
value = json.loads(payload)["vote"]
client = app.test_client()
result = client.get("/") if value is None else client.post("/", data={"pick":value})
stored = json.loads(store.read_text(encoding="utf-8"))["votes"] if KEEP_VOTES else votes
json.dumps(dict(status=result.status, html=result.get_data(as_text=True), totals=list(stored.values())))
`);
    postMessage(JSON.parse(result));
  }catch{postMessage({failed:true});}
};
