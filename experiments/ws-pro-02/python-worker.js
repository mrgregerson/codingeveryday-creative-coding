// Appended to the verified MicroPython ES module inside a disposable worker.
self.onmessage=async({data:{wasm,code,input}})=>{
 const send=self.postMessage.bind(self);
 let count=0;
 const buffer=new Uint8Array(16384);
 const write=chunk=>{
  if(count>=buffer.length){send({state:'limit',text:new TextDecoder().decode(buffer)});throw Error('Output limit')}
  buffer[count++]=chunk[0];
 };
 const output=()=>new TextDecoder().decode(buffer.subarray(0,count));
 try{
  const url=URL.createObjectURL(new Blob([wasm],{type:'application/wasm'}));
  const mp=await loadMicroPython({url,linebuffer:false,stdout:write,stderr:write});
  URL.revokeObjectURL(url);
  send({state:'running',memory:globalThis.Module.HEAPU8.byteLength});
  try{
   mp.globals.set('_studio_input',input);
   mp.runPython(`def input(prompt=""):
    global _studio_input
    if _studio_input is None:
        raise EOFError("Only one line of input is available")
    value = _studio_input
    _studio_input = None
    print(prompt, value, sep="")
    return value`);
   mp.runPython(code);
   send({state:'done',text:output()});
  }catch(error){
   send({state:'error',text:output(),detail:String(error).slice(0,1500)});
  }
 }catch(error){send({state:'failed'})}
};
