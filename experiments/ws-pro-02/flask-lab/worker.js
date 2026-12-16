// Local experiment with fixed trusted source. Never evaluate user-supplied code.
async function read(path){
 const r=await fetch(path);
 if(!r.ok)throw Error('Missing '+path);
 return r;
}
let ready;
async function initialize(){
 importScripts('./package/pyodide.js');
 const py=await loadPyodide({indexURL:new URL('./package/',location.href).href});
 py.unpackArchive(await (await read('flask.zip')).arrayBuffer(),'zip');
 for(const path of ['tickets.py','app.py'])py.FS.writeFile(path,await (await read(path)).text());
 py.runPython(`
from app import app
import json, sys
client = app.test_client()
calls = 0
def submit(is_get,raw):
    global calls
    calls += 1
    response = client.get('/tickets') if is_get else client.post('/tickets',data={'count': raw})
    return json.dumps(dict(status=response.status_code,html=response.get_data(as_text=True),
                           method=response.request.method,path=response.request.path,
                           contentType=response.content_type,statusText=response.status,
                           calls=calls,version=sys.version.split()[0]))
`);
 return py;
}
onmessage=async({data})=>{
 try{
  const py=await (ready??=initialize());
  py.globals.set('is_get',data===null);py.globals.set('ticket_count',data??'');
  const result=JSON.parse(py.runPython('submit(is_get,ticket_count)'));
  postMessage({...result,wasm:py._module.HEAPU8.byteLength});
 }catch(e){postMessage({error:String(e)})}
};
