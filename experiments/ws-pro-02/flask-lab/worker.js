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
import json, sys, tickets
client = app.test_client()
calls = 0
def submit(is_get, raw, settings):
    global calls
    if settings:
        rules = json.loads(settings)
        price, capacity = rules['price'], rules['capacity']
        discount, message = rules['fifthFree'], rules['message']
        if not (type(price) is int and 0 <= price <= 99 and
                type(capacity) is int and 1 <= capacity <= 99 and
                type(discount) is bool and isinstance(message, str) and
                len(message) <= 100):
            raise ValueError('Invalid museum rules')
        tickets.PRICE, tickets.CAPACITY = price, capacity
        tickets.FIFTH_FREE, tickets.ERROR_MESSAGE = discount, message
    calls += 1
    response = client.get('/tickets') if is_get else client.post('/tickets',data={'count': raw})
    return json.dumps(dict(status=response.status_code,html=response.get_data(as_text=True),
                           method=response.request.method,path=response.request.path,
                           contentType=response.content_type,statusText=response.status,
                           calls=calls,version=sys.version.split()[0],
                           rules=dict(price=tickets.PRICE,capacity=tickets.CAPACITY,
                                      fifthFree=tickets.FIFTH_FREE,message=tickets.ERROR_MESSAGE)))
`);
 return py;
}
onmessage=async({data})=>{
 try{
  const py=await (ready??=initialize());
  // The standalone demo still sends a count or null. The integrated panel
  // sends a validated settings snapshot alongside the count, never code.
  const integrated=data!==null&&typeof data==='object';
  const count=integrated?data.count:data;
  py.globals.set('is_get',count===null);
  py.globals.set('ticket_count',count??'');
  py.globals.set('settings',integrated?JSON.stringify(data.rules):'');
  const result=JSON.parse(py.runPython('submit(is_get,ticket_count,settings)'));
  postMessage({...result,wasm:py._module.HEAPU8.byteLength});
 }catch(e){postMessage({error:String(e)})}
};
