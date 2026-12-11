// Initial audio profile: bounded, ordinary PCM WAV (16-bit, mono/stereo).
export function validateWav(bytes){
 const fail=m=>{throw Error('Unsupported WAV audio: '+m)};
 if(!(bytes instanceof Uint8Array)||bytes.length<44||bytes.length>1000000)fail('file size');
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),tag=i=>String.fromCharCode(...bytes.subarray(i,i+4));
 if(tag(0)!=='RIFF'||tag(8)!=='WAVE'||v.getUint32(4,true)!==bytes.length-8)fail('RIFF/WAVE header or size');
 let fmt=null,data=null,offset=12,chunks=0;
 while(offset<bytes.length){
  if(++chunks>128||offset+8>bytes.length)fail('chunk bounds');
  const kind=tag(offset),size=v.getUint32(offset+4,true),start=offset+8,end=start+size,next=end+(size&1);
  if(next>bytes.length)fail('truncated chunk');
  if(kind==='fmt '){
   if(fmt||size!==16&&size!==18)fail('format chunk');
   const type=v.getUint16(start,true),channels=v.getUint16(start+2,true),sampleRate=v.getUint32(start+4,true),byteRate=v.getUint32(start+8,true),align=v.getUint16(start+12,true),bits=v.getUint16(start+14,true);
   if(type!==1||![1,2].includes(channels)||sampleRate<8000||sampleRate>48000||bits!==16||align!==channels*2||byteRate!==sampleRate*align||(size===18&&v.getUint16(start+16,true)!==0))fail('only 16-bit PCM mono/stereo at 8–48 kHz');
   fmt={channels,sampleRate,byteRate,align,bits};
  }else if(kind==='data'){if(data!==null||!fmt||!size)fail('data chunk');data=size}
  else if(!['LIST','JUNK','PAD ','fact'].includes(kind))fail('unsupported chunk '+kind);
  offset=next;
 }
 if(!fmt||data===null||data%fmt.align)fail('missing or misaligned PCM data');
 const duration=data/fmt.byteRate;if(duration<=0||duration>20)fail('duration must be at most 20 seconds');
 return {duration,channels:fmt.channels,sampleRate:fmt.sampleRate,bits:fmt.bits};
}
